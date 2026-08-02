import { Pressable, View } from 'react-native';

import { ArrowLeft } from 'lucide-react-native';

import { AppText } from '@/components/base/AppText';
import { useAppNavigation } from '@/hooks';
import { colors } from '@/theme';

type RoomScreenHeaderProps = {
  title: string;
  description?: string;
};

/**
 * Cabeçalho comum das telas de sala. Existe para que as quatro telas do fluxo
 * tenham o mesmo vocabulário de título e o mesmo botão de voltar.
 */
export const RoomScreenHeader = ({
  title,
  description,
}: RoomScreenHeaderProps) => {
  const navigation = useAppNavigation();
  const canGoBack = navigation.canGoBack();

  return (
    <View className="gap-md">
      {canGoBack && (
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          className="w-9 h-9 rounded-full border border-typography-100 bg-background-card items-center justify-center active:opacity-60"
        >
          <ArrowLeft size={18} color={colors.typography[700]} />
        </Pressable>
      )}

      <View className="gap-2xs">
        <AppText variant="h2" color="primary-500">
          {title}
        </AppText>

        {description && (
          <AppText variant="body" color="muted">
            {description}
          </AppText>
        )}
      </View>
    </View>
  );
};
