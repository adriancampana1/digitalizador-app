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

      {/*
        `h5` + `caption` é o par de título do app inteiro — folder, home, search
        e os modais usam exatamente este. O `h2` que existia aqui era o único
        uso desse tamanho em todo o app, e destoava das telas vizinhas.
      */}
      <View>
        <AppText variant="h5" color="default">
          {title}
        </AppText>

        {description && (
          <AppText variant="caption" color="muted" className="mt-0.5">
            {description}
          </AppText>
        )}
      </View>
    </View>
  );
};
