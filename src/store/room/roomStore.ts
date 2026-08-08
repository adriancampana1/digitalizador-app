import { create } from 'zustand';

import {
  clearActiveRoomId,
  getActiveRoomId,
  setActiveRoomIdStorage,
} from '@/api';
import { triggerRoomChange } from '@/api/roomCallback';
import roomHttpService from '@/features/room/http/roomHttpService';
import { needsProviderConnection } from '@/features/room/utils';
import { isApiError } from '@/utils/api';

import type { RoomStore } from './types';

export const useRoomStore = create<RoomStore>()((set, get) => ({
  rooms: [],
  activeRoomId: null,
  isLoading: false,

  loadRooms: async () => {
    set({ isLoading: true });
    try {
      const response = await roomHttpService.listMyRooms();
      if (isApiError(response)) throw new Error(response.message);

      const rooms = response.data;
      const current = get().activeRoomId;
      const isCurrentValid = rooms.some(room => room.id === current);

      // A escolha automática só recai sobre salas utilizáveis: ativar uma sala
      // que ainda não conectou o provedor aponta o app inteiro para um destino
      // que falha em toda requisição de storage. Sem nenhuma utilizável,
      // `activeRoomId` fica null e o gate do RootNavigator leva para RoomList.
      //
      // Só o fallback é exigente. Uma sala que já era a ativa continua ativa
      // mesmo se cair para DISCONNECTED — tirar o usuário de onde ele estava
      // seria mais confuso do que deixá-lo ver o estado e reconectar.
      const nextActive = isCurrentValid
        ? current
        : (rooms.find(room => !needsProviderConnection(room))?.id ?? null);

      if (nextActive && nextActive !== current) {
        await setActiveRoomIdStorage(nextActive);
      }
      if (!nextActive) {
        await clearActiveRoomId();
      }

      set({ rooms, activeRoomId: nextActive, isLoading: false });

      // A sala ativa mudou sem passar por setActiveRoom (a anterior sumiu ou
      // esta é a primeira carga): o cache da sala anterior não vale mais.
      if (nextActive !== current) {
        triggerRoomChange();
      }
    } catch {
      set({ isLoading: false });
    }
  },

  setActiveRoom: async roomId => {
    if (get().activeRoomId === roomId) return;

    await setActiveRoomIdStorage(roomId);
    set({ activeRoomId: roomId });
    triggerRoomChange();
  },

  rehydrateActiveRoom: async () => {
    const stored = await getActiveRoomId();
    if (stored) set({ activeRoomId: stored });
  },

  clearRooms: async () => {
    await clearActiveRoomId();
    set({ rooms: [], activeRoomId: null });
  },
}));

export const useActiveRoom = () =>
  useRoomStore(
    state => state.rooms.find(room => room.id === state.activeRoomId) ?? null
  );
