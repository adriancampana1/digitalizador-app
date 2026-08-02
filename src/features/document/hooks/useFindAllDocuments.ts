import { useQuery } from '@tanstack/react-query';

import { useRoomStore } from '@/store/room';
import { isApiError } from '@/utils/api';

import documentHttpService from '../http/document.http.service';

import type { DocumentResponse, PaginationParams } from '../types';

export const findAllDocumentKeys = {
  all: (roomId: string) => ['room', roomId, 'documents'] as const,
  detail: (roomId: string, id: string) =>
    ['room', roomId, 'documents', id] as const,
  paginated: (roomId: string, params: PaginationParams) =>
    ['room', roomId, 'documents', 'page', params] as const,
};

export function useFindAllDocuments(params?: PaginationParams) {
  const activeRoomId = useRoomStore(state => state.activeRoomId);

  return useQuery<DocumentResponse[]>({
    queryKey: findAllDocumentKeys.paginated(
      activeRoomId ?? 'none',
      params ?? { page: 0, size: 10 }
    ),
    queryFn: async () => {
      const response = await documentHttpService.findAllDocuments(params);
      if (isApiError(response)) throw new Error(response.message);
      return response.data.content;
    },
    enabled: !!activeRoomId,
  });
}
