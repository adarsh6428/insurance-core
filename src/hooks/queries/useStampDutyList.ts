/**
 * useStampDutyList - React Query hook for stamp duty listing with caching
 *
 * Features:
 * - Server-side pagination with cache per page
 * - Filter support with cache isolation
 * - Background refresh on stale
 * - Manual refresh capability
 * - Cache invalidation helpers
 */
import { useQuery, useQueryClient } from '@tanstack/react-query'

import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import {
    getAllStampDuty,
    type StampDutyRecord,
    type StampDutyFilterParams,
} from '@modules/banking/services/stampDutyService'

export interface UseStampDutyListParams {
    /** Stamp ID filter */
    stampId?: string
    /** Line of Business filter */
    lob?: string
    /** Sub Line of Business filter */
    sublob?: string
    /** Product ID filter */
    productId?: string
    /** Policy ID filter */
    policyId?: string
    /** Date range - from date (YYYY-MM-DD) */
    fromDate?: string
    /** Date range - to date (YYYY-MM-DD) */
    toDate?: string
    /** Gensource filter - parsed key/value pairs */
    gensource?: Record<string, string>
    /** Enable/disable the query */
    enabled?: boolean
}

export interface UseStampDutyListResult {
    /** List of stamp duty records */
    stampDutyRecords: StampDutyRecord[]
    /** Loading state */
    isLoading: boolean
    /** Fetching state (includes background refetch) */
    isFetching: boolean
    /** Error state */
    error: Error | null
    /** Is data stale */
    isStale: boolean
    /** Refetch function */
    refetch: () => Promise<void>
    /** Invalidate all stamp duty cache */
    invalidate: () => Promise<void>
    /** Invalidate specific stamp duty record */
    invalidateRecord: (stampId: string) => Promise<void>
}

/**
 * Hook to fetch stamp duty list with caching
 */
export function useStampDutyList(
    params: UseStampDutyListParams = {}
): UseStampDutyListResult {
    const queryClient = useQueryClient()
    const {
        stampId,
        lob,
        sublob,
        productId,
        policyId,
        fromDate,
        toDate,
        gensource,
        enabled = true,
    } = params

    // Build filter params for API
    const filters: StampDutyFilterParams = {
        STARTFROM: 0,
        NOOFRECORD: 100, // Fetch more for client-side filtering
        ...(stampId && { stampid: stampId }),
        ...(lob && { lob }),
        ...(sublob && { sublob }),
        ...(productId && { productid: productId }),
        ...(policyId && { policyid: policyId }),
        ...(fromDate && { fromdate: fromDate }),
        ...(toDate && { todate: toDate }),
        ...(gensource && Object.keys(gensource).length > 0 && { gensource }),
    }

    // Create stable query key
    const queryKey = queryKeys.stampDuty.list({
        stampId,
        lob,
        sublob,
        productId,
        policyId,
        fromDate,
        toDate,
        gensource,
    })

    const query = useQuery({
        queryKey,
        queryFn: () => getAllStampDuty(filters),
        enabled,
        ...CACHE_TIMES.FINANCIAL,
        placeholderData: (previousData) => previousData,
    })

    const refetch = async () => {
        await query.refetch()
    }

    const invalidate = async () => {
        await queryClient.invalidateQueries({
            queryKey: queryKeys.stampDuty.all,
        })
    }

    const invalidateRecord = async (stampId: string) => {
        await queryClient.invalidateQueries({
            queryKey: queryKeys.stampDuty.detail(stampId),
        })
        await queryClient.invalidateQueries({
            queryKey: queryKeys.stampDuty.lists(),
        })
    }

    return {
        stampDutyRecords: query.data ?? [],
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        error: query.error,
        isStale: query.isStale,
        refetch,
        invalidate,
        invalidateRecord,
    }
}

export default useStampDutyList
