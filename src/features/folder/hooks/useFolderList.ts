import { useQuery } from '@tanstack/react-query';

import type { StorageProvider } from '@/features/document/types';
import { useRoomStore } from '@/store/room';
import { isApiError } from '@/utils/api';

import folderHttpService from '../http/folderHttpService';

import type { FolderOption } from '../types';

export const folderListKeys = {
  all: (roomId: string, provider: string, folderPath: string) =>
    ['room', roomId, 'folders', provider, folderPath] as const,
};

export function useFolderList(provider: string, folderPath?: string) {
  const activeRoomId = useRoomStore(state => state.activeRoomId);

  return useQuery<FolderOption[]>({
    queryKey: folderListKeys.all(
      activeRoomId ?? 'none',
      provider,
      folderPath ?? ''
    ),
    queryFn: async () => {
      const response = await folderHttpService.listFolders({
        provider: provider as StorageProvider,
        folderPath,
      });
      if (isApiError(response)) throw new Error(response.message);
      return response.data.folders;
    },
    enabled: !!provider && !!activeRoomId,
  });
}
