import { useCallback } from 'react';

import { useAppNavigation } from '@/hooks';
import { useRoomStore } from '@/store/room';

/**
 * Ativa uma sala e entra no app com ela.
 *
 * Usa `reset` em vez de `navigate` porque o fluxo de salas é um desvio, não um
 * passo: depois de escolher a sala, voltar para "criar sala" ou "entrar com
 * código" não faz sentido. O usuário chega na Home com a pilha limpa.
 */
export function useEnterRoom() {
  const navigation = useAppNavigation();
  const setActiveRoom = useRoomStore(state => state.setActiveRoom);

  return useCallback(
    async (roomId: string) => {
      await setActiveRoom(roomId);
      navigation.reset({
        index: 0,
        routes: [
          {
            name: 'App',
            params: { screen: 'AppTabs', params: { screen: 'Home' } },
          },
        ],
      });
    },
    [navigation, setActiveRoom]
  );
}
