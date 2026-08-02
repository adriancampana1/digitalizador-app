import { Pressable, View } from 'react-native';

import { Building2, ChevronDown } from 'lucide-react-native';

import { AppText } from '@/components/base/AppText';
import { useActiveRoom } from '@/hooks';
import { colors } from '@/theme';

type RoomSwitcherProps = {
  onPress: () => void;
};

/**
 * Mostra a sala ativa no header da Home. É o único lugar do app onde o usuário
 * lê, sem tocar em nada, para onde os documentos vão.
 */
export const RoomSwitcher = ({ onPress }: RoomSwitcherProps) => {
  const activeRoom = useActiveRoom();
  const roomName = activeRoom?.name ?? 'Nenhuma sala ativa';

  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={`Sala ativa: ${roomName}. Tocar para trocar de sala.`}
      className="flex-row items-center gap-1.5 self-start rounded-full border border-typography-100 bg-background-light py-1 pl-2 pr-1.5 active:opacity-60"
    >
      <Building2 size={13} color={colors.primary[500]} />

      <View className="max-w-[200px]">
        <AppText variant="caption" color="typography-600" numberOfLines={1}>
          {roomName}
        </AppText>
      </View>

      <ChevronDown size={14} color={colors.typography[400]} />
    </Pressable>
  );
};
