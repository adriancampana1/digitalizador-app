import { useQuery } from '@tanstack/react-query';

import { useRoomStore } from '@/store/room';
import { isApiError } from '@/utils/api';

import documentHttpService from '../http/document.http.service';

import type { DocumentResponse } from '../types';

export const searchDocumentKeys = {
  byText: (roomId: string, searchText: string) =>
    ['room', roomId, 'documents', 'search', searchText] as const,
};

export function useSearchDocuments(searchText: string) {
  const activeRoomId = useRoomStore(state => state.activeRoomId);

  return useQuery<DocumentResponse[]>({
    queryKey: searchDocumentKeys.byText(activeRoomId ?? 'none', searchText),
    queryFn: async () => {
      const response = await documentHttpService.searchDocuments({
        searchText,
      });

      if (isApiError(response)) throw new Error(response.message);

      return response.data;
    },
    enabled: searchText.trim().length > 0 && !!activeRoomId,
    staleTime: 1000 * 30,
  });
}
