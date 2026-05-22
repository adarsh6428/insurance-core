/**
 * useCreditLinesList - React Query hook for credit lines listing with caching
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
import type {
    CreditLine,
    CreditLineFilterParams,
    CreditLineInfoRequired,
    InstrumentStatus,
} from '@/types/financialInstruments.types'
import {
    getAllCreditLines,
    getCreditLineById,
} from '@modules/banking/services/financialInstrumentsService'

export interface UseCreditLinesListParams {
    /** Current page number (1-based) */
    page?: number
    /** Items per page */
    pageSize?: number
    /** Status filter */
    status?: InstrumentStatus
    /** Account holder ID filter */
    accountHolderId?: string
    /** Intermediary ID filter */
    intermediaryId?: string
    /** Date range - from date (YYYY-MM-DD) */
    fromDate?: string
    /** Date range - to date (YYYY-MM-DD) */
    toDate?: string
    /** Search term (account number) */
    search?: string
    /** Generic source filter map (key = source type, value = source value) */
    gensource?: Record<string, string>
    /** Enable/disable the query */
    enabled?: boolean
}

export interface UseCreditLinesListResult {
    /** List of credit lines */
    creditLines: CreditLine[]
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
    /** Invalidate all credit lines cache */
    invalidate: () => Promise<void>
    /** Invalidate specific credit line */
    invalidateCreditLine: (accountNo: string) => Promise<void>
    /** Prefetch next page */
    prefetchNextPage: () => Promise<void>
}

/**
 * Default info required for list view - minimal data for performance
 */
const LIST_INFO_REQUIRED: CreditLineInfoRequired = {
    ACCOUNTDETAILS: {},
    ACCOUNTHOLDERDETAILS: {},
}

/**
 * Hook to fetch credit lines list with caching and server-side pagination
 */
export function useCreditLinesList(
    params: UseCreditLinesListParams = {}
): UseCreditLinesListResult {
    const queryClient = useQueryClient()
    const {
        page = 1,
        pageSize = 25,
        status,
        accountHolderId,
        intermediaryId,
        fromDate,
        toDate,
        search,
        gensource,
        enabled = true,
    } = params

    // Build filter params for API
    const filters: CreditLineFilterParams = {
        STARTFROM: (page - 1) * pageSize,
        NOOFRECORD: pageSize,
        ...(status && { STATUS: status }),
        ...(accountHolderId && { accountholderid: accountHolderId }),
        ...(intermediaryId && { intermediaryid: intermediaryId }),
        ...(fromDate && { FROMDATE: fromDate }),
        ...(toDate && { TODATE: toDate }),
        ...(search && { CREDITLINEACCOUNTNO: search }),
        ...(gensource && Object.keys(gensource).length > 0 && { gensource }),
    }

    // Create stable query key
    const queryKey = queryKeys.creditLines.list({
        page,
        pageSize,
        status,
        accountHolderId,
        intermediaryId,
        fromDate,
        toDate,
        search,
        gensource,
    })

    const query = useQuery({
        queryKey,
        queryFn: () => getAllCreditLines(filters, LIST_INFO_REQUIRED),
        enabled,
        ...CACHE_TIMES.FINANCIAL,
        placeholderData: (previousData) => previousData,
    })

    const refetch = async () => {
        await query.refetch()
    }

    const invalidate = async () => {
        await queryClient.invalidateQueries({
            queryKey: queryKeys.creditLines.all,
        })
    }

    const invalidateCreditLine = async (accountNo: string) => {
        await queryClient.invalidateQueries({
            queryKey: queryKeys.creditLines.detail(accountNo),
        })
        await queryClient.invalidateQueries({
            queryKey: queryKeys.creditLines.lists(),
        })
    }

    const prefetchNextPage = async () => {
        const nextPageFilters = { ...filters, STARTFROM: page * pageSize }
        const nextQueryKey = queryKeys.creditLines.list({
            ...params,
            page: page + 1,
        })

        await queryClient.prefetchQuery({
            queryKey: nextQueryKey,
            queryFn: () =>
                getAllCreditLines(nextPageFilters, LIST_INFO_REQUIRED),
            ...CACHE_TIMES.FINANCIAL,
        })
    }

    return {
        creditLines: query.data ?? [],
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        error: query.error,
        isStale: query.isStale,
        refetch,
        invalidate,
        invalidateCreditLine,
        prefetchNextPage,
    }
}

/**
 * Hook to get a single credit line with caching
 */
export function useCreditLineDetail(accountNo: string | null, enabled = true) {
    const queryClient = useQueryClient()

    const query = useQuery({
        queryKey: accountNo
            ? queryKeys.creditLines.detail(accountNo)
            : ['creditLines', 'detail', 'none'],
        queryFn: async () => {
            if (!accountNo) return null
            return getCreditLineById(accountNo)
        },
        enabled: enabled && !!accountNo,
        ...CACHE_TIMES.DETAIL,
    })

    const invalidate = async () => {
        if (accountNo) {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.creditLines.detail(accountNo),
            })
        }
    }

    return {
        creditLine: query.data,
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        error: query.error,
        refetch: query.refetch,
        invalidate,
    }
}

export default useCreditLinesList
