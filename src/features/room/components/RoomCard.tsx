import { Pressable, View } from 'react-native';

import { Building2, ChevronRight } from 'lucide-react-native';

import { AppButton } from '@/components/base/AppButton';
import { AppText } from '@/components/base/AppText';
import { colors } from '@/theme';

import { CONNECTION_META, ROLE_LABEL, needsProviderConnection } from '../utils';

import type { Room } from '../types';

type RoomCardProps = {
  room: Room;
  /** Nome de exibição do provider, resolvido via useProviderLabel */
  providerLabel: string;
  isActive: boolean;
  /** Toque no corpo. Entra na sala, ou abre o detalhe quando ela não conecta. */
  onPress: () => void;
  /** Chevron. Abre o detalhe em qualquer estado da sala. */
  onOpenDetail: () => void;
  /** Autoriza a conta do provedor. Só chega preenchido para o master. */
  onConnect?: () => void;
  isConnecting?: boolean;
};

export const RoomCard = ({
  room,
  providerLabel,
  isActive,
  onPress,
  onOpenDetail,
  onConnect,
  isConnecting = false,
}: RoomCardProps) => {
  const connection = CONNECTION_META[room.connectionStatus];
  const ConnectionIcon = connection.Icon;

  const needsConnection = needsProviderConnection(room);
  // Só o master autoriza a conta. O membro lê o estado e sabe a quem recorrer.
  const canConnect = room.role === 'MASTER' && Boolean(onConnect);
  const showConnectAction = needsConnection && canConnect;
  const showMemberHint = needsConnection && !canConnect;

  // Sala sem conexão não é um destino válido: o toque leva ao detalhe, onde a
  // ação de resolver mora. O hint precisa dizer isso, porque o mesmo card faz
  // coisas diferentes conforme o estado.
  const actionHint = needsConnection
    ? 'Abre os detalhes da sala.'
    : 'Entra na sala.';

  return (
    <View
      className={`rounded-2xl border p-4 gap-3 ${
        isActive
          ? 'border-primary-500 bg-primary-50'
          : 'border-typography-100 bg-background-card'
      }`}
    >
      <View className="flex-row items-center gap-3">
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={`Sala ${room.name}`}
          accessibilityHint={`${actionHint} ${providerLabel}. ${ROLE_LABEL[room.role]}. ${connection.label}.${
            room.connectedAccount ? ` Conta ${room.connectedAccount}.` : ''
          }`}
          accessibilityState={{ selected: isActive }}
          className="flex-1 flex-row items-center gap-3 active:opacity-70"
        >
          <View
            className={`w-9 h-9 rounded-md items-center justify-center ${
              isActive ? 'bg-background-card' : 'bg-primary-50'
            }`}
          >
            <Building2 size={18} color={colors.primary[500]} />
          </View>

          <View className="flex-1 gap-1">
            <AppText variant="bodySmall" bold color="default" numberOfLines={1}>
              {room.name}
            </AppText>

            <View className="flex-row items-center gap-2">
              <AppText
                variant="caption"
                color="typography-600"
                numberOfLines={1}
                className="shrink"
              >
                {providerLabel}
              </AppText>
              <View className="w-1 h-1 rounded-full bg-typography-300" />
              <AppText variant="caption" color="typography-600">
                {ROLE_LABEL[room.role]}
              </AppText>
            </View>

            <View className="flex-row items-center gap-1.5">
              <ConnectionIcon size={13} color={connection.iconColor} />
              <AppText variant="caption" color={connection.textColor}>
                {connection.label}
              </AppText>
              {room.connectedAccount && (
                <>
                  <View className="w-1 h-1 rounded-full bg-typography-300" />
                  <AppText
                    variant="caption"
                    color="typography-600"
                    numberOfLines={1}
                    className="shrink"
                  >
                    {room.connectedAccount}
                  </AppText>
                </>
              )}
            </View>
          </View>
        </Pressable>

        {isActive && (
          <View className="rounded-full bg-primary-500 px-3 py-1">
            <AppText variant="caption" color="inverted">
              Ativa
            </AppText>
          </View>
        )}

        <Pressable
          onPress={onOpenDetail}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={`Detalhes da sala ${room.name}`}
          className="w-11 h-11 items-center justify-center -mr-2 active:opacity-60"
        >
          <ChevronRight size={20} color={colors.typography[400]} />
        </Pressable>
      </View>

      {showConnectAction && (
        <AppButton
          title="Conectar conta"
          fullWidth
          size="sm"
          isLoading={isConnecting}
          loadingText="Abrindo o Google"
          onPress={onConnect}
          className="h-12 rounded-xl"
        />
      )}

      {showMemberHint && (
        <AppText variant="caption" color="typography-600">
          Peça ao master para conectar a conta desta sala.
        </AppText>
      )}
    </View>
  );
};
