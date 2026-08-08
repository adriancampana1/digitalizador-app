import type { Room } from '@/features/room/types';

export type RoomState = {
  rooms: Room[];
  activeRoomId: string | null;
  isLoading: boolean;
};

export type RoomActions = {
  loadRooms: () => Promise<void>;
  setActiveRoom: (roomId: string) => Promise<void>;
  rehydrateActiveRoom: () => Promise<void>;
  clearRooms: () => Promise<void>;
};

export type RoomStore = RoomState & RoomActions;
