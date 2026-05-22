/**
 * useTransactionNames - Resolves transaction codes to human-readable names
 * Makes a SINGLE comma-separated API call for all codes ever requested across the app.
 * New codes trigger one additional call, results are merged into the global cache.
 */
import { useQuery } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'

import { API_ENDPOINTS } from '@/constants/api'
import { apiClient } from '@/utils/apiClient'

interface TransactionInfo {
    transactioncode: string
    transactionname: string
    financialtype?: string
}

interface TransactionCacheEntry {
    name: string
    financialtype: string
}

/** Global set of all codes ever requested — survives across component instances */
const allRequestedCodes = new Set<string>()

/** Global resolved cache — available immediately without waiting for React Query */
const globalCache: Record<string, TransactionCacheEntry> = {}

const QUERY_KEY = ['transactionMaster', 'global']

async function fetchTransactionNames(
    codes: string[]
): Promise<Record<string, TransactionCacheEntry>> {
    if (codes.length === 0) return {}
    const response = await apiClient.post<{ response: TransactionInfo[] }>(
        API_ENDPOINTS.TRANSACTIONMASTER.GET_ALL,
        {
            filterparam: { transactioncode: codes.join(',') },
            inforequired: { FINANCIALDETAILS: {} },
        }
    )
    const list = response.data?.response || []
    const map: Record<string, TransactionCacheEntry> = {}
    for (const item of list) {
        if (item.transactioncode) {
            map[item.transactioncode] = {
                name: item.transactionname || item.transactioncode,
                financialtype: item.financialtype || '',
            }
        }
    }
    return map
}

/**
 * Pass the transaction codes visible on the page.
 * Only codes not already cached will trigger a new (single) API call.
 * Returns helpers to resolve transaction names and financial types.
 */
export function useTransactionNames(codes: string[] = []) {
    // Register new codes into the global set
    const newCodes = codes.filter((c) => c && !allRequestedCodes.has(c))
    for (const c of newCodes) {
        allRequestedCodes.add(c)
    }

    // Determine which codes still need fetching (not in global cache)
    const unfetchedCodes = useMemo(
        () => [...allRequestedCodes].filter((c) => !(c in globalCache)),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [newCodes.length, allRequestedCodes.size]
    )

    const { data, isLoading } = useQuery({
        queryKey: [...QUERY_KEY, unfetchedCodes.sort().join(',')],
        queryFn: () => fetchTransactionNames(unfetchedCodes),
        staleTime: 30 * 60 * 1000,
        enabled: unfetchedCodes.length > 0,
    })

    // Merge results into global cache
    if (data) {
        Object.assign(globalCache, data)
    }

    /** Returns the transaction name or falls back to the raw code */
    const getTransactionLabel = useCallback(
        (code: string): string => {
            if (!code) return '-'
            const entry = globalCache[code]
            return entry?.name || code
        },
        // Re-evaluate when query data changes
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [data]
    )

    /** Returns the financial type ('FIN' | 'NONFIN' | '') for a transaction code */
    const getFinancialType = useCallback(
        (code: string): string => {
            if (!code) return ''
            return globalCache[code]?.financialtype || ''
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [data]
    )

    return {
        transactionMap: globalCache,
        getTransactionLabel,
        getFinancialType,
        isLoading,
    }
}
