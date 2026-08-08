import './global.css';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { registerRoomChangeCallback } from './src/api/roomCallback';
import { AppBootstrap } from './src/components/base/AppBootstrap';
import { AppErrorBoundary } from './src/components/base/AppErrorBoundary';
import { GluestackUIProvider } from './src/components/ui/gluestack-ui-provider';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 1000 * 60 * 5, // 5 minutos
    },
  },
});

// Ao trocar de sala, o cache da sala anterior precisa sumir: sem isso o React
// Query serviria documentos de uma instituição dentro de outra.
registerRoomChangeCallback(() => {
  queryClient.removeQueries({
    predicate: query => query.queryKey[0] === 'room',
  });
});

/**
 * `GestureHandlerRootView` é obrigatório: na nova arquitetura o
 * react-native-gesture-handler não se instala mais sozinho pela MainActivity, e
 * sem esta raiz os handlers nativos ficam órfãos quando uma tela é desmontada
 * no meio de um toque (ex.: o `navigation.reset` ao entrar numa sala),
 * bloqueando todos os toques até o app reiniciar.
 *
 * `SafeAreaProvider` é exigido pelo `SafeAreaView` do AppContainer e pelo
 * `useSafeAreaInsets` da tab bar.
 */
export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <GluestackUIProvider mode="light">
            <AppErrorBoundary>
              <AppBootstrap />
            </AppErrorBoundary>
          </GluestackUIProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
