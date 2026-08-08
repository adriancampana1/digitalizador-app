import { useCallback } from 'react';

import { StackActions } from '@react-navigation/native';

import { useAppNavigation } from '@/hooks';
import { useRoomStore } from '@/store/room';

/**
 * Ativa uma sala e entra no app com ela.
 *
 * O fluxo de salas é um desvio, não um passo: depois de escolher a sala, voltar
 * para "criar sala" ou "entrar com código" não faz sentido. A pilha precisa
 * terminar com `App` sozinha.
 *
 * Usa `popTo` em vez de `reset`. O payload de `reset` não carrega a `key` da
 * rota `App` que já está na base da pilha, então o router a lê como uma rota
 * removida somada a uma rota nova: dispara `beforeRemove` em toda a subárvore
 * (AppStack -> Tabs -> FolderStack) e remonta App/Tabs/Home inteiro. Na prática
 * a ação era engolida e a navegação não saía do lugar.
 *
 * `popTo('App')`:
 * - se `App` já está na pilha, reaproveita a rota (mesma key, sem remontar) e
 *   descarta tudo acima dela;
 * - se não está (boot direto em `RoomList`, usuário ainda sem sala), corta a
 *   pilha no índice atual e insere `App` na base.
 *
 * Os dois casos terminam com `App` como única rota, sem passar por `reset`.
 */
export function useEnterRoom() {
  const navigation = useAppNavigation();
  const setActiveRoom = useRoomStore(state => state.setActiveRoom);

  return useCallback(
    async (roomId: string) => {
      await setActiveRoom(roomId);

      // Params montados a cada chamada de propósito: o router só marca a rota
      // como alterada quando a referência dos params muda, e é essa mudança que
      // faz o navigator aninhado voltar para a aba Home. Um objeto constante
      // deixaria o usuário na aba em que estava.
      navigation.dispatch(
        StackActions.popTo('App', {
          screen: 'AppTabs',
          params: { screen: 'Home' },
        })
      );
    },
    [navigation, setActiveRoom]
  );
}
