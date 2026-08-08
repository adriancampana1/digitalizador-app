import { useQuery } from '@tanstack/react-query';

import { useRoomStore } from '@/store/room';
import { isApiError } from '@/utils/api';

import documentHttpService from '../http/document.http.service';

import type { DocumentResponse } from '../types';

export const documentsByFolderKeys = {
  all: (roomId: string, folderPath: string) =>
    ['room', roomId, 'documents', 'folder', folderPath] as const,
};

export function useFindDocumentsByFolder(folderPath: string) {
  const activeRoomId = useRoomStore(state => state.activeRoomId);

  return useQuery<DocumentResponse[]>({
    queryKey: documentsByFolderKeys.all(activeRoomId ?? 'none', folderPath),
    queryFn: async () => {
      const response = await documentHttpService.findDocumentsByFolder({
        folderPath,
      });
      if (isApiError(response)) throw new Error(response.message);
      return response.data.content;
    },
    // folderPath vazio significa raiz, não "ausente" — só o valor nulo desabilita.
    enabled: folderPath != null && !!activeRoomId,
  });
}
