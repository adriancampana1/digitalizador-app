import { View } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Folha branca que sobe por cima do AuthHero (margem negativa casa com o
 * padding inferior extra do cabeçalho azul).
 */
export const AuthSheet = ({ children }: { children: React.ReactNode }) => {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 bg-background-card rounded-t-3xl -mt-7 px-2xl pt-3xl"
      style={{ paddingBottom: insets.bottom + 16 }}
    >
      {children}
    </View>
  );
};
