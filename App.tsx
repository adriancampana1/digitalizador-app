import './global.css';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { registerRoomChangeCallback } from './src/api/roomCallback';
import { AppBootstrap } from './src/components/base/AppBootstrap';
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
 * - INSPIRAÇÃO DE DESIGN: https://doc-scanner--adrianphcampana.replit.app
 *
 */

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <GluestackUIProvider mode="light">
        <AppBootstrap />
      </GluestackUIProvider>
    </QueryClientProvider>
  );
}
