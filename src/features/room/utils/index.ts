import { CircleCheck, CircleX, Clock } from 'lucide-react-native';

import { colors } from '@/theme';

import type { AuthMode, ConnectionStatus, Room } from '../types';
import type { LucideIcon } from 'lucide-react-native';

type ConnectionMeta = {
  /** Rótulo curto, usado em listas */
  label: string;
  /** Explicação do que o estado significa, usada no detalhe da sala */
  detail: string;
  Icon: LucideIcon;
  iconColor: string;
  /** Cor de texto com contraste AA tanto sobre branco quanto sobre primary-50 */
  textColor: 'success-700' | 'warning-800' | 'error-600';
};

export const CONNECTION_META: Record<ConnectionStatus, ConnectionMeta> = {
  CONNECTED: {
    label: 'Conectada',
    detail:
      'A sala está conectada ao provedor e pronta para receber documentos.',
    Icon: CircleCheck,
    iconColor: colors.success[700],
    textColor: 'success-700',
  },
  PENDING: {
    label: 'Aguardando conexão',
    detail: 'A sala foi criada, mas o provedor ainda não foi conectado.',
    Icon: Clock,
    iconColor: colors.warning[800],
    textColor: 'warning-800',
  },
  DISCONNECTED: {
    label: 'Desconectada',
    detail:
      'As credenciais do provedor pararam de funcionar. Atualize-as para voltar a enviar documentos.',
    Icon: CircleX,
    iconColor: colors.error[600],
    textColor: 'error-600',
  },
};

/**
 * Salas OAUTH se resolvem por login na conta, não por credenciais digitadas.
 * O `detail` genérico de CONNECTION_META fala em credenciais e mandaria o
 * usuário para o lugar errado.
 */
const OAUTH_CONNECTION_DETAIL: Partial<Record<ConnectionStatus, string>> = {
  PENDING:
    'A sala ainda não tem uma conta conectada. Autorize o acesso para começar a enviar documentos.',
  DISCONNECTED:
    'O acesso à conta conectada expirou ou foi revogado. Reconecte para voltar a enviar documentos.',
};

export function connectionDetail(
  status: ConnectionStatus,
  authMode: AuthMode
): string {
  if (authMode === 'OAUTH') {
    return OAUTH_CONNECTION_DETAIL[status] ?? CONNECTION_META[status].detail;
  }
  return CONNECTION_META[status].detail;
}

/** A sala usa OAuth e ainda não está utilizável: conectar é o próximo passo. */
export function needsProviderConnection(room: Room): boolean {
  return room.authMode === 'OAUTH' && room.connectionStatus !== 'CONNECTED';
}

export const ROLE_LABEL = {
  MASTER: 'Master',
  MEMBER: 'Membro',
} as const;

/**
 * Fallback para exibir o identificador canônico de um provider quando
 * `GET /providers` ainda não respondeu: 'google_drive' vira 'Google Drive'.
 * Nunca substitui o `displayName` que o backend devolve.
 */
export function formatProviderId(providerId: string): string {
  return providerId
    .split(/[_-]/)
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
