import { useMemo } from 'react';

import { Pressable, ScrollView, View } from 'react-native';

import { useRoute } from '@react-navigation/native';
import { RefreshCw } from 'lucide-react-native';

import { AppButton } from '@/components/base/AppButton';
import { AppContainer } from '@/components/base/AppContainer';
import { AppSpacer } from '@/components/base/AppSpacer';
import { AppText } from '@/components/base/AppText';
import { AccessCodeCard } from '@/components/shared/AccessCodeCard';
import type { RootScreenProps } from '@/navigation/types';
import { useRoomStore } from '@/store/room';
import { colors } from '@/theme';

import { RoomScreenHeader } from '../components/RoomScreenHeader';
import { useConnectProvider } from '../hooks/useConnectProvider';
import { useEnterRoom } from '../hooks/useEnterRoom';
import { useProviderLabel } from '../hooks/useProviderLabel';
import {
  CONNECTION_META,
  ROLE_LABEL,
  connectionDetail,
  needsProviderConnection,
} from '../utils';

const RoomDetailScreen = () => {
  const route = useRoute<RootScreenProps<'RoomDetail'>['route']>();
  const { roomId } = route.params;

  const rooms = useRoomStore(state => state.rooms);
  const activeRoomId = useRoomStore(state => state.activeRoomId);
  const enterRoom = useEnterRoom();
  const providerLabel = useProviderLabel();
  const { connect, isConnecting } = useConnectProvider();

  const room = useMemo(
    () => rooms.find(item => item.id === roomId),
    [roomId, rooms]
  );

  if (!room) {
    return (
      <AppContainer
        variant="safeAreaView"
        flex
        backgroundColor="background-light"
        alignItems="stretch"
        spacing="none"
      >
        <RoomScreenHeader title="Sala não encontrada" />
        <AppSpacer size="md" />
        <AppText variant="body" color="muted">
          Ela pode ter sido removida. Volte para a lista e atualize.
        </AppText>
      </AppContainer>
    );
  }

  const connection = CONNECTION_META[room.connectionStatus];
  const ConnectionIcon = connection.Icon;
  const isActive = room.id === activeRoomId;

  const isMaster = room.role === 'MASTER';
  const needsConnection = needsProviderConnection(room);
  // Só o master autoriza a conta: o membro vê o estado, mas não a ação.
  const canConnect = isMaster && room.authMode === 'OAUTH';
  const showConnectAction = canConnect && needsConnection;
  const showReconnectAction = canConnect && !needsConnection;

  return (
    <AppContainer
      variant="safeAreaView"
      flex
      backgroundColor="background-light"
      alignItems="stretch"
      spacing="none"
    >
      <RoomScreenHeader
        title={room.name}
        description={`${providerLabel(room.storageProvider)} · Você é ${ROLE_LABEL[room.role].toLowerCase()}`}
      />

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: 16, paddingBottom: 16 }}
      >
        {/*
          Conexão, conta e pasta base são o mesmo assunto — o estado da sala —
          e vinham em três cartões empilhados, um deles só para uma linha de
          texto. Um cartão só, com linhas separadas por divisor de 1px, é o
          mesmo vocabulário do ProviderPicker e dos blocos do perfil.
        */}
        <View className="gap-lg">
          <View className="rounded-2xl border border-typography-100 bg-background-card overflow-hidden">
            <View className="px-4 py-4 gap-1.5">
              <View className="flex-row items-center gap-2">
                <ConnectionIcon size={16} color={connection.iconColor} />
                <AppText variant="bodySmall" bold color={connection.textColor}>
                  {connection.label}
                </AppText>
              </View>
              <AppText variant="caption" color="typography-600">
                {connectionDetail(room.connectionStatus, room.authMode)}
              </AppText>
            </View>

            {room.connectedAccount && (
              <View className="border-t border-typography-100 px-4 py-3.5 gap-0.5">
                <AppText variant="caption" color="muted">
                  Conta conectada
                </AppText>
                <AppText variant="bodySmall" color="default" numberOfLines={1}>
                  {room.connectedAccount}
                </AppText>
              </View>
            )}

            {room.baseFolderPath && (
              <View className="border-t border-typography-100 px-4 py-3.5 gap-0.5">
                <AppText variant="caption" color="muted">
                  Pasta base
                </AppText>
                <AppText variant="bodySmall" color="default">
                  {room.baseFolderPath}
                </AppText>
              </View>
            )}

            {showReconnectAction && (
              <Pressable
                onPress={() => connect(room.id)}
                disabled={isConnecting}
                accessibilityRole="button"
                accessibilityLabel="Reconectar conta"
                accessibilityState={{ disabled: isConnecting }}
                className={`flex-row items-center gap-2 border-t border-typography-100 px-4 py-3.5 ${
                  isConnecting ? 'opacity-60' : 'active:opacity-70'
                }`}
              >
                <RefreshCw size={15} color={colors.primary[500]} />
                <AppText
                  variant="bodySmall"
                  color="primary-500"
                  className="font-medium"
                >
                  {isConnecting ? 'Abrindo o Google' : 'Reconectar conta'}
                </AppText>
              </Pressable>
            )}
          </View>

          {isMaster && room.accessCode && (
            <AccessCodeCard code={room.accessCode} roomName={room.name} />
          )}
        </View>
      </ScrollView>

      {showConnectAction && (
        <>
          <AppButton
            title={
              room.connectionStatus === 'PENDING'
                ? 'Conectar conta Google'
                : 'Reconectar conta Google'
            }
            fullWidth
            isLoading={isConnecting}
            loadingText="Abrindo o Google"
            onPress={() => connect(room.id)}
            className="rounded-2xl shadow-md"
          />
          <AppSpacer size="sm" />
        </>
      )}

      {/*
        Entrar numa sala sem provedor conectado leva a um app que falha em toda
        chamada de storage: enquanto a conexão não existe, conectar é a única
        ação oferecida ao master, e ao membro, nenhuma.

        O render condicional também dispensa a `key` que existia aqui. O
        NativeWind decide os upgrades de estilo no primeiro render de um
        componente, e trocar `variant`/`className` depois disso imprime um aviso
        que serializa as props com `JSON.stringify`, desce pelo fiber dos
        children e estoura nos getters do contexto do React Navigation, com a
        mensagem enganosa de "Couldn't find a navigation context". Era o que
        acontecia ao voltar do OAuth, quando este botão saltava de `outline`
        para `solid`. Montando e desmontando, o upgrade é sempre no render
        inicial e o variant nunca muda em fiber vivo.
      */}
      {!needsConnection && (
        <AppButton
          title={isActive ? 'Ir para a sala' : 'Usar esta sala'}
          fullWidth
          onPress={() => enterRoom(room.id)}
          className="rounded-2xl shadow-md"
        />
      )}
      <AppSpacer size="md" />
    </AppContainer>
  );
};

export default RoomDetailScreen;
