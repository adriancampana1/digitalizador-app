import { useAppStore } from '@/store/app';
import { useAuthStore } from '@/store/auth';
import { useRoomStore } from '@/store/room';

/**
 * Hook para acessar o estado e ações de autenticação
 */
export const useAuth = useAuthStore;

/**
 * Hook para acessar o estado e ações de salas (rooms)
 */
export const useRoom = useRoomStore;

/**
 * Seletor da sala ativa do usuário
 */
export { useActiveRoom } from '@/store/room';

/**
 * Hook para acessar o estado e ações globais do app
 */
export const useApp = useAppStore;

/**
 * Hook para exibir toasts de feedback ao usuário
 */
export { useAppToast } from './useAppToast';

/**
 * Hook para acessar tokens do Design System via código
 */
export { theme, useTheme } from './useTheme';

/**
 * Hook para navegação entre telas com tipagem
 */
export { useAppNavigation } from './useAppNavigation';

/**
 * Hook para carregar as fontes customizadas
 */
export { useFonts, fontFamily } from './useFonts';

/**
 * Hook de debounce para componentes de pesquisa
 */
export { useDebounce } from './useDebounce';

/**
 * Hook de validação de formulários
 */
export { useFormValidation } from './useFormValidation';

/**
 * Hook para gerenciar máscaras em input de telefone
 */
export { usePhoneMask } from './usePhoneMask';

/**
 * Hook para verificar se o usuário está em modo somente leitura (ambiente não configurado)
 */
export { useViewOnlyMode } from './useViewOnlyMode';
