import { create } from 'zustand';

import {
  clearActiveRoomId,
  getActiveRoomId,
  setActiveRoomIdStorage,
} from '@/api';
import roomHttpService from '@/features/room/http/roomHttpService';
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
      const nextActive = isCurrentValid ? current : (rooms[0]?.id ?? null);

      if (nextActive && nextActive !== current) {
        await setActiveRoomIdStorage(nextActive);
      }
      if (!nextActive) {
        await clearActiveRoomId();
      }

      set({ rooms, activeRoomId: nextActive, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  setActiveRoom: async roomId => {
    await setActiveRoomIdStorage(roomId);
    set({ activeRoomId: roomId });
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
