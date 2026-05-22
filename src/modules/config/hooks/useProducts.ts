/**
 * Product Hooks
 * React Query hooks for product CRUD operations
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient';
import { productService } from '../services';
import type { ProductListParams, SaveProductData, SaveProductPayload, ProductMaster } from '../types';

// ============================================================================
// Query Hooks
// ============================================================================

/**
 * Hook to fetch paginated list of products
 */
export function useProductList(params: ProductListParams) {
  return useQuery({
    queryKey: queryKeys.configProducts.list(params as unknown as Record<string, unknown>),
    queryFn: () => productService.getList(params),
    ...CACHE_TIMES.STATIC,
  });
}
export function useSaveProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SaveProductPayload) => productService.saveWithCustomPayload(payload),
    onSuccess: () => {
      // Invalidate product lists to refetch and update UI
      queryClient.invalidateQueries({ queryKey: queryKeys.configProducts.lists() });
      queryClient.invalidateQueries({ queryKey: queryKeys.products.list() });
    },
    onError: (error) => {
      console.error('Failed to save product:', error);
    },
  });
}

/**
 * Hook to fetch a single product by ID
 */
export function useProduct(productId: number | null) {
  return useQuery({
    queryKey: queryKeys.configProducts.detail(productId!),
    queryFn: () => productService.getById(productId!),
    enabled: !!productId,
    ...CACHE_TIMES.DETAIL,
  });
}

/**
 * Hook to fetch all versions of a product
 */
export function useProductVersions(productId: number | null) {
  return useQuery({
    queryKey: queryKeys.configProducts.versions(productId!),
    queryFn: () => productService.getVersions(productId!),
    enabled: !!productId,
    ...CACHE_TIMES.STATIC,
  });
}

/**
 * Hook to fetch configuration steps for a product
 */
export function useConfigSteps(productId: number | null, version?: number) {
  return useQuery({
    queryKey: queryKeys.configProducts.configSteps(productId!, version),
    queryFn: () => productService.getConfigSteps(productId!, version),
    enabled: !!productId,
    ...CACHE_TIMES.STANDARD,
  });
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Hook to create a new product
 */
export function useCreateProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: SaveProductData) => productService.create(data),
    onSuccess: () => {
      // Invalidate product lists to refetch
      queryClient.invalidateQueries({ queryKey: queryKeys.configProducts.lists() });
    },
  });
}

/**
 * Hook to update an existing product
 */
export function useUpdateProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ productId, data }: { productId: number; data: SaveProductData }) =>
      productService.update(productId, data),
    onSuccess: (_, variables) => {
      // Invalidate specific product and lists
      queryClient.invalidateQueries({ queryKey: queryKeys.configProducts.detail(variables.productId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.configProducts.lists() });
    },
  });
}

/**
 * Hook to clone a product
 */
export function useCloneProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ sourceProductId, newName }: { sourceProductId: number; newName: string }) =>
      productService.clone(sourceProductId, newName),
    onSuccess: () => {
      // Invalidate product lists to refetch
      queryClient.invalidateQueries({ queryKey: queryKeys.configProducts.lists() });
    },
  });
}

/**
 * Hook to save config step status
 */
export function useSaveConfigStepStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      productId,
      stepCode,
      isComplete,
      version,
    }: {
      productId: number;
      stepCode: string;
      isComplete: boolean;
      version?: number;
    }) => productService.saveConfigStepStatus(productId, stepCode, isComplete, version),
    onSuccess: (_, variables) => {
      // Invalidate config steps
      queryClient.invalidateQueries({
        queryKey: queryKeys.configProducts.configSteps(variables.productId, variables.version),
      });
    },
  });
}

// ============================================================================
// Helper Hooks
// ============================================================================

/**
 * Hook to invalidate all product-related queries
 * Useful after bulk operations
 */
export function useInvalidateProducts() {
  const queryClient = useQueryClient();

  return () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.configProducts.all });
  };
}

/**
 * Hook to prefetch a product (for hover previews, etc.)
 */
export function usePrefetchProduct() {
  const queryClient = useQueryClient();

  return (productId: number) => {
    queryClient.prefetchQuery({
      queryKey: queryKeys.configProducts.detail(productId),
      queryFn: () => productService.getById(productId),
      ...CACHE_TIMES.DETAIL,
    });
  };
}

// ============================================================================
// Selector Hooks
// ============================================================================

/**
 * Hook to get a product from cache (if available)
 */
export function useCachedProduct(productId: number | null): ProductMaster | undefined {
  const queryClient = useQueryClient();

  if (!productId) return undefined;

  return queryClient.getQueryData<ProductMaster>(
    queryKeys.configProducts.detail(productId)
  );
}
