import { useCallback, useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';

import documentHttpService from '@/features/document/http/document.http.service';
import type { StorageProvider } from '@/features/document/types';
import { useAppToast } from '@/hooks';
import { isApiError } from '@/utils/api';
import { sanitizeFileName } from '@/utils/fileName';

import { convertPagesToPdf } from '../utils/pdfUtils';

import type { OutputFormat, ScannedPage } from '../types';

export type UploadScannedDocumentInput = {
  pages: ScannedPage[];
  documentName: string;
  storageProvider: StorageProvider;
  outputFormat: OutputFormat;
  folderPath?: string;
};

type FilePayload = { uri: string; name: string; type: string };

export function useUploadScannedDocument() {
  const toast = useAppToast();
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(false);

  const upload = useCallback(
    async ({
      pages,
      documentName,
      storageProvider,
      outputFormat,
      folderPath,
    }: UploadScannedDocumentInput): Promise<boolean> => {
      if (pages.length === 0) return false;

      setIsLoading(true);
      try {
        const { files, title } = await buildUploadPayload(
          pages,
          documentName,
          outputFormat
        );

        const response = await documentHttpService.uploadDocument({
          files,
          title,
          storageProvider,
          documentType: 'scanned',
          folderPath,
        });

        if (isApiError(response)) {
          throw new Error(response.message);
        }

        await queryClient.invalidateQueries({
          predicate: query => query.queryKey.includes('documents'),
        });

        const savedCount = response.data.length;
        const toastTitle =
          savedCount === 1
            ? 'Documento enviado!'
            : `${savedCount} documentos enviados!`;
        const toastMessage =
          savedCount === 1
            ? `"${title ?? files[0]?.name}" foi salvo com sucesso.`
            : `${savedCount} documentos foram salvos com sucesso.`;

        toast.success(toastTitle, toastMessage);
        return true;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Erro desconhecido.';
        toast.error('Falha no envio', message);
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [queryClient, toast]
  );

  return { upload, isLoading };
}

async function buildUploadPayload(
  pages: ScannedPage[],
  documentName: string,
  outputFormat: OutputFormat
): Promise<{ files: FilePayload[]; title: string | undefined }> {
  if (outputFormat === 'pdf') {
    return buildSinglePdfPayload(pages, documentName);
  }
  return buildMultipleJpegPayload(pages, documentName);
}

async function buildSinglePdfPayload(
  pages: ScannedPage[],
  documentName: string
): Promise<{ files: FilePayload[]; title: string | undefined }> {
  const trimmedName = documentName.trim();
  const fileName = `${sanitizeFileName(trimmedName)}.pdf`;
  const fileUri = await convertPagesToPdf(pages, fileName);

  return {
    files: [{ uri: fileUri, name: fileName, type: 'application/pdf' }],
    // Nome em branco: o backend gera o título a partir do arquivo.
    title: trimmedName.length > 0 ? trimmedName : undefined,
  };
}

function buildMultipleJpegPayload(
  pages: ScannedPage[],
  documentName: string
): { files: FilePayload[]; title: string | undefined } {
  const trimmedName = documentName.trim();
  // `page.fileName` é o nome técnico gerado pelo scanner (page_1_<timestamp>.jpg).
  // Ele vira o nome do arquivo no provedor de storage, então precisa refletir o
  // nome informado pelo usuário — só cai no nome técnico se o campo vier vazio.
  const baseName =
    trimmedName.length > 0 ? sanitizeFileName(trimmedName) : undefined;

  const files = pages.map((page, index) => ({
    uri: page.uri,
    name: buildJpegFileName(baseName, page.fileName, index, pages.length),
    type: 'image/jpeg',
  }));

  // Com mais de uma página o backend numera os títulos a partir deste base.
  return { files, title: trimmedName.length > 0 ? trimmedName : undefined };
}

function buildJpegFileName(
  baseName: string | undefined,
  fallbackName: string,
  index: number,
  totalPages: number
): string {
  if (!baseName) return fallbackName;
  return totalPages === 1 ? `${baseName}.jpg` : `${baseName}-${index + 1}.jpg`;
}
