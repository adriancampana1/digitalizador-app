import type { StorageProvider } from '@/features/document/types';

/**
 * Raiz do provedor de armazenamento da sala.
 *
 * Caminho vazio é a única representação neutra de raiz entre os provedores:
 * o backend resolve para a pasta base configurada (SharePoint) ou para o
 * rootFolderId da conexão (Google Drive). Sentinelas como 'root' são
 * específicas do Microsoft Graph e o backend as trata como segmento literal.
 */
export const ROOT_FOLDER_PATH = '';

export interface ListFoldersRequest {
  provider: StorageProvider;
  folderPath?: string;
}

export interface FolderOption {
  id: string;
  name: string;
  path: string;
  hasChildren: boolean;
}

export interface ListFoldersResponse {
  provider: StorageProvider;
  folders: FolderOption[];
}
