export type RoomRole = 'MASTER' | 'MEMBER';

export type AuthMode = 'CREDENTIALS' | 'OAUTH';

export type ConnectionStatus = 'PENDING' | 'CONNECTED' | 'DISCONNECTED';

export interface Room {
  id: string;
  name: string;
  /** Identificador canônico do provider: 'sharepoint' | 'google_drive' | 'onedrive' */
  storageProvider: string;
  authMode: AuthMode;
  connectionStatus: ConnectionStatus;
  role: RoomRole;
  /** Preenchido apenas quando role === 'MASTER' */
  accessCode: string | null;
  baseFolderPath: string | null;
  status: string;
  /** E-mail da conta conectada (providers OAUTH). Null para providers de credenciais. */
  connectedAccount: string | null;
}

export interface ProviderField {
  name: string;
  label: string;
  secret: boolean;
  required: boolean;
}

export interface ProviderMetadata {
  id: string;
  displayName: string;
  authMode: AuthMode;
  available: boolean;
  fields: ProviderField[];
}

export interface CreateRoomPayload {
  name: string;
  storageProvider: string;
  baseFolderPath?: string;
  /** Obrigatório para providers CREDENTIALS; omitido para OAUTH. */
  credentials?: Record<string, string>;
}
