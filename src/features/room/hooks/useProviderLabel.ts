import { useCallback } from 'react';

import { formatProviderId } from '../utils';
import { useProviders } from './useProviders';

/**
 * Resolve o nome de exibição de um provider a partir do que `GET /providers`
 * devolveu. A UI nunca conhece providers por nome: se os metadados ainda não
 * chegaram, cai no identificador canônico formatado.
 */
export function useProviderLabel() {
  const { data: providers } = useProviders();

  return useCallback(
    (providerId: string) =>
      providers?.find(provider => provider.id === providerId)?.displayName ??
      formatProviderId(providerId),
    [providers]
  );
}
