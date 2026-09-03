import { useMutation, useQueryClient } from '@tanstack/react-query';

import { isApiError } from '@/api';
import { useAppToast } from '@/hooks';

import documentHttpService from '../http/document.http.service';
import { getProviderConfig } from '../utils/document';

import type { DocumentResponse } from '../types';

export function useDeleteDocument() {
  const queryClient = useQueryClient();
  const toast = useAppToast();

  return useMutation({
    // Recebe o documento inteiro, não só o id: a resposta é 204 sem corpo, então
    // o texto do feedback precisa vir de quem disparou a exclusão.
    mutationFn: (document: DocumentResponse) =>
      documentHttpService.deleteDocument(document.id),
    onSuccess: (_data, document) => {
      queryClient.invalidateQueries({
        predicate: query => query.queryKey.includes('documents'),
      });
      toast.success(
        'Documento excluído',
        `"${document.title}" saiu do ${getProviderConfig(document.storageProvider).label}.`
      );
    },
    onError: error => {
      toast.error(
        'Falha ao excluir',
        isApiError(error) ? error.message : 'Tente novamente mais tarde.'
      );
    },
  });
}
