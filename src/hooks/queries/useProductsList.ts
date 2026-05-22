import { useQuery } from '@tanstack/react-query';
import { getProductsList, type ProductsListFilter } from '@/services/productService';
import { queryKeys } from '@/lib/queryClient';

/**
 * Hook to fetch products list with React Query caching
 * Data is cached for 30 minutes (config data rarely changes)
 * @param filter - Optional filter parameters (lob, prodtype)
 */
export const useProductsList = (filter?: ProductsListFilter) => {
  return useQuery({
    queryKey: queryKeys.products.list(filter?.lob, filter?.prodtype),
    queryFn: () => getProductsList(filter),
    staleTime: 30 * 60 * 1000, // 30 minutes - Products don't change often
    gcTime: 60 * 60 * 1000, // 1 hour - keep in cache even when unused
  });
};
