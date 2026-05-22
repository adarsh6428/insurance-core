/**
 * React Query hook for master data
 * Fetches ALL finance master data in ONE API call
 * Cached for 30 minutes (master data rarely changes)
 */

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getFinanceMasterData, MasterData, FINANCE_MASTER_KEYWORDS } from '@/services/masterDataService';
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient';

/**
 * Hook return type
 */
export interface UseMasterDataResult {
  /** Master data instance with helper methods */
  masterData: MasterData | undefined;

  /** Loading state */
  isLoading: boolean;

  /** Error state */
  error: Error | null;

  /** Is data stale and refetching */
  isFetching: boolean;

  /** Refetch master data */
  refetch: () => Promise<void>;

  /** Invalidate cache and refetch */
  invalidate: () => Promise<void>;

  /** Helper: Get options for a specific keyword */
  getOptions: (keyword: string) => Array<{ value: string; label: string }>;

  /** Helper: Get label for a specific value */
  getLabel: (keyword: string, value: string) => string;

  /** Helper: Get default value for a keyword */
  getDefault: (keyword: string) => string | undefined;
}

/**
 * Hook to fetch and cache all finance master data
 *
 * @example
 * ```tsx
 * const { masterData, isLoading, getOptions, getLabel } = useMasterData();
 *
 * // Get dropdown options
 * const statusOptions = getOptions(FINANCE_MASTER_KEYWORDS.ACCOUNT_STATUS);
 *
 * // Get display label
 * const statusLabel = getLabel(FINANCE_MASTER_KEYWORDS.ACCOUNT_STATUS, 'ACTV');
 * ```
 */
export function useMasterData(): UseMasterDataResult {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: queryKeys.masterData.finance,
    queryFn: getFinanceMasterData,
    staleTime: CACHE_TIMES.STATIC.staleTime, // 30 minutes - master data rarely changes
    gcTime: CACHE_TIMES.STATIC.gcTime, // 1 hour
    retry: 2, // Retry failed requests twice
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000), // Exponential backoff
  });

  const refetch = async () => {
    await query.refetch();
  };

  const invalidate = async () => {
    await queryClient.invalidateQueries({
      queryKey: queryKeys.masterData.finance,
    });
  };

  // Helper functions that work even when data is loading
  const getOptions = (keyword: string): Array<{ value: string; label: string }> => {
    if (!query.data) return [];
    return query.data.getOptions(keyword);
  };

  const getLabel = (keyword: string, value: string): string => {
    if (!query.data) return value;
    return query.data.getLabel(keyword, value);
  };

  const getDefault = (keyword: string): string | undefined => {
    if (!query.data) return undefined;
    return query.data.getDefault(keyword);
  };

  return {
    masterData: query.data,
    isLoading: query.isLoading,
    error: query.error,
    isFetching: query.isFetching,
    refetch,
    invalidate,
    getOptions,
    getLabel,
    getDefault,
  };
}

/**
 * Hook to get specific master data values
 * Convenience hook for components that only need one keyword
 *
 * @param keyword - The master keyword to fetch values for
 *
 * @example
 * ```tsx
 * const { options, getLabel, isLoading } = useMasterValues(FINANCE_MASTER_KEYWORDS.ACCOUNT_STATUS);
 * ```
 */
export function useMasterValues(keyword: string) {
  const { masterData, isLoading, error, getOptions, getLabel, getDefault } = useMasterData();

  return {
    /** Dropdown options for the keyword */
    options: getOptions(keyword),

    /** Get label for a value */
    getLabel: (value: string) => getLabel(keyword, value),

    /** Get default value */
    defaultValue: getDefault(keyword),

    /** All values for the keyword */
    values: masterData?.getValues(keyword) || [],

    /** Loading state */
    isLoading,

    /** Error state */
    error,
  };
}

// Re-export constants for convenience
export { FINANCE_MASTER_KEYWORDS };
