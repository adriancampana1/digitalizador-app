import { useMemo } from 'react';

import { ScrollView, Share, View } from 'react-native';

import { useRoute } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import { Copy, RefreshCw, Share2 } from 'lucide-react-native';

import { AppButton } from '@/components/base/AppButton';
import { AppContainer } from '@/components/base/AppContainer';
import { AppSpacer } from '@/components/base/AppSpacer';
import { AppText } from '@/components/base/AppText';
import { useAppToast } from '@/hooks';
import type { RootScreenProps } from '@/navigation/types';
import { useRoomStore } from '@/store/room';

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
  const { success: showSuccess } = useAppToast();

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

  const handleCopyCode = async () => {
    if (!room.accessCode) return;
    await Clipboard.setStringAsync(room.accessCode);
    showSuccess('Código copiado');
  };

  const handleShareCode = async () => {
    if (!room.accessCode) return;
    try {
      await Share.share({
        message: `Código de acesso da sala ${room.name}: ${room.accessCode}`,
        title: 'Código de acesso',
      });
    } catch {
      // usuário fechou a folha de compartilhamento
    }
  };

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
        contentContainerStyle={{ paddingTop: 24, paddingBottom: 16 }}
      >
        <View className="rounded-2xl border border-typography-100 bg-background-card p-4 gap-2">
          <View className="flex-row items-center gap-2">
            <ConnectionIcon size={16} color={connection.iconColor} />
            <AppText variant="bodySmall" bold color={connection.textColor}>
              {connection.label}
            </AppText>
          </View>
          <AppText variant="caption" color="typography-600">
            {connectionDetail(room.connectionStatus, room.authMode)}
          </AppText>

          {room.connectedAccount && (
            <View className="gap-1 pt-1">
              <AppText variant="caption" color="muted">
                Conta conectada
              </AppText>
              <AppText variant="bodySmall" color="default" numberOfLines={1}>
                {room.connectedAccount}
              </AppText>
            </View>
          )}

          {showReconnectAction && (
            <AppButton
              title="Reconectar conta"
              leftIcon={RefreshCw}
              variant="outline"
              fullWidth
              isLoading={isConnecting}
              loadingText="Abrindo o Google"
              onPress={() => connect(room.id)}
              className="rounded-2xl mt-1"
            />
          )}
        </View>

        {room.baseFolderPath && (
          <>
            <AppSpacer size="md" />
            <View className="rounded-2xl border border-typography-100 bg-background-card p-4 gap-1">
              <AppText variant="caption" color="muted">
                Pasta base
              </AppText>
              <AppText variant="bodySmall" color="default">
                {room.baseFolderPath}
              </AppText>
            </View>
          </>
        )}

        {room.role === 'MASTER' && room.accessCode && (
          <>
            <AppSpacer size="md" />
            <View className="rounded-2xl border border-typography-100 bg-background-card p-4 gap-3">
              <View className="gap-1">
                <AppText
                  variant="label"
                  color="muted"
                  bold
                  className="tracking-widest uppercase"
                >
                  Código de acesso
                </AppText>
                <AppText variant="caption" color="typography-600">
                  Quem tiver este código entra na sala como membro.
                </AppText>
              </View>

              <View className="rounded-xl border border-primary-100 bg-primary-50 items-center py-4">
                <AppText
                  variant="h3"
                  color="primary-500"
                  bold
                  className="tracking-widest"
                >
                  {room.accessCode}
                </AppText>
              </View>

              <View className="flex-row gap-2">
                <View className="flex-1">
                  <AppButton
                    title="Copiar"
                    leftIcon={Copy}
                    variant="outline"
                    fullWidth
                    onPress={handleCopyCode}
                    className="rounded-2xl"
                  />
                </View>
                <View className="flex-1">
                  <AppButton
                    title="Compartilhar"
                    leftIcon={Share2}
                    variant="outline"
                    fullWidth
                    onPress={handleShareCode}
                    className="rounded-2xl"
                  />
                </View>
              </View>
            </View>
          </>
        )}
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

      <AppButton
        title={isActive ? 'Ir para a sala' : 'Usar esta sala'}
        variant={showConnectAction ? 'outline' : 'solid'}
        fullWidth
        onPress={() => enterRoom(room.id)}
        className={showConnectAction ? 'rounded-2xl' : 'rounded-2xl shadow-md'}
      />
      <AppSpacer size="md" />
    </AppContainer>
  );
};

export default RoomDetailScreen;
