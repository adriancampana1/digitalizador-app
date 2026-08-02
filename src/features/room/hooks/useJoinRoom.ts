import { useState } from 'react';

import { useAppToast } from '@/hooks';
import { useRoomStore } from '@/store/room';
import { isApiError } from '@/utils/api';

import roomHttpService from '../http/roomHttpService';

import type { Room } from '../types';

export function useJoinRoom() {
  const [isLoading, setIsLoading] = useState(false);
  const loadRooms = useRoomStore(state => state.loadRooms);
  const setActiveRoom = useRoomStore(state => state.setActiveRoom);
  const { error: showError, success: showSuccess } = useAppToast();

  const join = async (accessCode: string): Promise<Room | null> => {
    setIsLoading(true);
    try {
      const response = await roomHttpService.joinRoom(accessCode.trim());
      if (isApiError(response)) throw response;

      const room = response.data;
      await loadRooms();
      await setActiveRoom(room.id);
      showSuccess('Você entrou na sala', room.name);
      return room;
    } catch (err) {
      showError(
        'Não foi possível entrar',
        isApiError(err) ? err.message : 'Verifique o código e tente de novo.'
      );
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  return { join, isLoading };
}
