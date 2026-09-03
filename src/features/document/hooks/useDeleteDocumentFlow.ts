import { useCallback, useState } from 'react';

import { useDeleteDocument } from './useDeleteDocument';

import type { DocumentResponse } from '../types';

/**
 * Estado da confirmação de exclusão. Três telas listam documentos e todas
 * abrem a mesma folha — manter o estado aqui evita que cada uma reimplemente
 * (e divirja) o fluxo.
 *
 * Uso:
 *
 * ```tsx
 * const { requestDelete, sheetProps } = useDeleteDocumentFlow();
 * <DocumentCard onDelete={isMaster ? () => requestDelete(item) : undefined} />
 * <DeleteDocumentSheet {...sheetProps} />
 * ```
 */
export function useDeleteDocumentFlow() {
  const deleteDocument = useDeleteDocument();
  // `target` e `visible` são separados de propósito: o documento continua no
  // estado enquanto a folha desliza para fora, senão a saída anima um cartão
  // vazio. Ele só é trocado na próxima abertura.
  const [target, setTarget] = useState<DocumentResponse | null>(null);
  const [visible, setVisible] = useState(false);

  const requestDelete = useCallback((document: DocumentResponse) => {
    setTarget(document);
    setVisible(true);
  }, []);

  const close = useCallback(() => setVisible(false), []);

  const confirm = useCallback(() => {
    if (!target || deleteDocument.isPending) return;
    // A folha fica aberta com o botão em carregamento até a resposta. A exclusão
    // vai até o provedor de storage e pode levar segundos: fechar antes deixaria
    // o usuário sem saber se a ação pegou.
    deleteDocument.mutate(target, { onSettled: () => setVisible(false) });
  }, [deleteDocument, target]);

  return {
    requestDelete,
    sheetProps: {
      document: target,
      visible,
      isDeleting: deleteDocument.isPending,
      onConfirm: confirm,
      onClose: close,
    },
  };
}
