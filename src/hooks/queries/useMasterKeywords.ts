/**
 * React Query hook for fetching master keyword values
 * Fetches multiple keywords in a single API call and caches them
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import {
    fetchMasterKeywordValues,
    upsertMasterKeywordValues,
    deleteMasterKeywordValues,
    type KeywordOptionsMap,
} from '@/services/masterKeywordService'

/**
 * Hook to fetch master keyword values for multiple keywords
 * @param keywordNames - Array of keyword names to fetch
 * @returns Query result with data grouped by keyword
 *
 * @example
 * ```tsx
 * const { data, isLoading } = useMasterKeywords(['PAYMENTMETHOD', 'BANKNAME']);
 * const paymentMethods = data?.PAYMENTMETHOD || [];
 * ```
 */
export function useMasterKeywords(keywordNames: string[]) {
    return useQuery({
        queryKey: queryKeys.masterKeywords(keywordNames),
        queryFn: () => fetchMasterKeywordValues(keywordNames),
        ...CACHE_TIMES.STATIC,
        enabled: keywordNames.length > 0,
    })
}

/**
 * Hook to fetch a single keyword's values
 * @param keywordName - Keyword name to fetch
 * @returns Query result with options array
 *
 * @example
 * ```tsx
 * const { data: paymentMethods = [], isLoading } = useMasterKeyword('PAYMENTMETHOD');
 * ```
 */
export function useMasterKeyword(keywordName: string) {
    const query = useMasterKeywords(keywordName ? [keywordName] : [])

    return {
        ...query,
        data: query.data?.[keywordName] || [],
    }
}

/**
 * Hook that returns options formatted for Select component
 * @param keywordNames - Array of keyword names to fetch
 * @returns Object with getOptions function to retrieve formatted options
 *
 * @example
 * ```tsx
 * const { getOptions, isLoading } = useMasterKeywordOptions(['PAYMENTMETHOD', 'BANKNAME']);
 * <Select options={getOptions('PAYMENTMETHOD')} />
 * ```
 */
export function useMasterKeywordOptions(keywordNames: string[]) {
    const query = useMasterKeywords(keywordNames)

    const getOptions = (keywordName: string) => {
        return query.data?.[keywordName] || []
    }

    const getDefaultValue = (keywordName: string): string => {
        const options = query.data?.[keywordName] || []
        const defaultOption = options.find((opt) => opt.isDefault)
        return defaultOption?.value || ''
    }

    return {
        ...query,
        getOptions,
        getDefaultValue,
        data: query.data as KeywordOptionsMap | undefined,
    }
}

// ============================================================================
// Mutations — Generic Upsert & Delete
// ============================================================================

/**
 * Generic hook to upsert (create/update) master keyword values.
 * Invalidates all master keyword caches on success.
 *
 * @example
 * ```tsx
 * const upsert = useUpsertKeywordValues();
 * upsert.mutateAsync([{ keyword: 'COANAME', keywordvalue: 'OFFICE', keyworddisplay: 'Office' }]);
 * ```
 */
export function useUpsertKeywordValues() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: upsertMasterKeywordValues,
        onSuccess: () => {
            queryClient.invalidateQueries({
                predicate: (query) => query.queryKey[0] === 'masterKeywords',
            })
        },
    })
}

/**
 * Generic hook to delete master keyword values by IDs.
 * Invalidates all master keyword caches on success.
 *
 * @example
 * ```tsx
 * const deleteMutation = useDeleteKeywordValues();
 * deleteMutation.mutateAsync([12345, 12346]);
 * ```
 */
export function useDeleteKeywordValues() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: deleteMasterKeywordValues,
        onSuccess: () => {
            queryClient.invalidateQueries({
                predicate: (query) => query.queryKey[0] === 'masterKeywords',
            })
        },
    })
}
