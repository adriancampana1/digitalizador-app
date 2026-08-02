import { useQuery } from '@tanstack/react-query';

import { isApiError } from '@/utils/api';

import roomHttpService from '../http/roomHttpService';

import type { ProviderMetadata } from '../types';

export const providerKeys = {
  all: ['providers'] as const,
};

export function useProviders() {
  return useQuery<ProviderMetadata[]>({
    queryKey: providerKeys.all,
    queryFn: async () => {
      const response = await roomHttpService.listProviders();
      if (isApiError(response)) throw new Error(response.message);
      return response.data;
    },
    staleTime: 1000 * 60 * 60, // metadados mudam raramente
  });
}
