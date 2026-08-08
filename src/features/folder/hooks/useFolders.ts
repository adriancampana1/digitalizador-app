import { useQuery } from '@tanstack/react-query';

import { type StorageProvider } from '@/features/document/types';
import { useRoomStore } from '@/store/room';
import { isApiError } from '@/utils/api';

import folderHttpService from '../http/folderHttpService';

export const folderKeys = {
  all: (roomId: string, provider: StorageProvider) =>
    ['room', roomId, 'folders', provider] as const,
  list: (roomId: string, provider: StorageProvider, folderPath: string) =>
    [...folderKeys.all(roomId, provider), folderPath] as const,
};

export const useFolders = (provider: StorageProvider, folderPath: string) => {
  const activeRoomId = useRoomStore(state => state.activeRoomId);

  return useQuery({
    queryKey: folderKeys.list(activeRoomId ?? 'none', provider, folderPath),
    queryFn: async () => {
      const response = await folderHttpService.listFolders({
        provider,
        folderPath,
      });
      if (isApiError(response)) throw new Error(response.message);
      return response.data.folders;
    },
    enabled: !!folderPath && !!activeRoomId,
    select: data => data,
  });
};
