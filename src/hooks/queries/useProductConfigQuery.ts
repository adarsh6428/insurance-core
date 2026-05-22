/**
 * useProductConfigQuery - React Query hook for fetching product configuration
 * Used in ApplicationDetail and other pages that need product field definitions
 */
import { useQuery } from '@tanstack/react-query';
import { fetchProductConfig } from '@/services/productConfig/api';
import type { ProductConfig } from '@/services/productConfig/types';
import { queryKeys } from '@/lib/queryClient';

interface UseProductConfigQueryParams {
  productId: number | null | undefined;
  lob: string | null | undefined;
  sublob: string | null | undefined;
}

/**
 * Hook to fetch product configuration with caching
 * Returns field definitions, dependencies, and coverage sections
 */
export const useProductConfigQuery = (params: UseProductConfigQueryParams) => {
  const { productId, lob, sublob } = params;

  return useQuery({
    queryKey: queryKeys.productConfig.detail(productId || 0, lob || '', sublob || ''),
    queryFn: async (): Promise<ProductConfig> => {
      if (!productId || !lob || !sublob) {
        throw new Error('Product ID, LOB, and SubLOB are required');
      }
      return fetchProductConfig(productId, lob, sublob);
    },
    enabled: !!productId && !!lob && !!sublob,
    staleTime: 30 * 60 * 1000, // 30 minutes - product config rarely changes
    gcTime: 60 * 60 * 1000, // 1 hour
  });
};
