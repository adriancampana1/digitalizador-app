import { Pressable, View } from 'react-native';

import { Building2 } from 'lucide-react-native';

import { AppText } from '@/components/base/AppText';
import { colors } from '@/theme';

import { CONNECTION_META, ROLE_LABEL } from '../utils';

import type { Room } from '../types';

type RoomCardProps = {
  room: Room;
  /** Nome de exibição do provider, resolvido via useProviderLabel */
  providerLabel: string;
  isActive: boolean;
  onPress: () => void;
};

export const RoomCard = ({
  room,
  providerLabel,
  isActive,
  onPress,
}: RoomCardProps) => {
  const connection = CONNECTION_META[room.connectionStatus];
  const ConnectionIcon = connection.Icon;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Sala ${room.name}`}
      accessibilityHint={`${providerLabel}. ${ROLE_LABEL[room.role]}. ${connection.label}.${
        room.connectedAccount ? ` Conta ${room.connectedAccount}.` : ''
      }`}
      accessibilityState={{ selected: isActive }}
      className={`flex-row items-center gap-3 rounded-2xl border p-4 active:opacity-70 ${
        isActive
          ? 'border-primary-500 bg-primary-50'
          : 'border-typography-100 bg-background-card'
      }`}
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

      {isActive && (
        <View className="rounded-full bg-primary-500 px-3 py-1">
          <AppText variant="caption" color="inverted">
            Ativa
          </AppText>
        </View>
      )}
    </Pressable>
  );
};
