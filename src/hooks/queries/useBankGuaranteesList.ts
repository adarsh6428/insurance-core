/**
 * useBankGuaranteesList - React Query hook for bank guarantees listing with caching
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
    BankGuarantee,
    BankGuaranteeFilterParams,
    BankGuaranteeInfoRequired,
    InstrumentStatus,
} from '@/types/financialInstruments.types'
import {
    getAllBankGuarantees,
    getBankGuaranteeById,
} from '@modules/banking/services/financialInstrumentsService'

export interface UseBankGuaranteesListParams {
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
    /** Search term (guarantee number) */
    search?: string
    /** Generic source filter map (key = source type, value = source value) */
    gensource?: Record<string, string>
    /** Enable/disable the query */
    enabled?: boolean
}

export interface UseBankGuaranteesListResult {
    /** List of bank guarantees */
    bankGuarantees: BankGuarantee[]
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
    /** Invalidate all bank guarantees cache */
    invalidate: () => Promise<void>
    /** Invalidate specific bank guarantee */
    invalidateBankGuarantee: (guaranteeNo: string) => Promise<void>
    /** Prefetch next page */
    prefetchNextPage: () => Promise<void>
}

/**
 * Default info required for list view - minimal data for performance
 */
const LIST_INFO_REQUIRED: BankGuaranteeInfoRequired = {
    ACCOUNTDETAILS: {},
    ACCOUNTHOLDERDETAILS: {},
}

/**
 * Hook to fetch bank guarantees list with caching and server-side pagination
 */
export function useBankGuaranteesList(
    params: UseBankGuaranteesListParams = {}
): UseBankGuaranteesListResult {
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
    const filters: BankGuaranteeFilterParams = {
        STARTFROM: (page - 1) * pageSize,
        NOOFRECORD: pageSize,
        ...(status && { STATUS: status }),
        ...(accountHolderId && { accountholderid: accountHolderId }),
        ...(intermediaryId && { intermediaryid: intermediaryId }),
        ...(fromDate && { FROMDATE: fromDate }),
        ...(toDate && { TODATE: toDate }),
        ...(search && { BANKGUARANTEENO: search }),
        ...(gensource && Object.keys(gensource).length > 0 && { gensource }),
    }

    // Create stable query key
    const queryKey = queryKeys.bankGuarantees.list({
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
        queryFn: () => getAllBankGuarantees(filters, LIST_INFO_REQUIRED),
        enabled,
        ...CACHE_TIMES.FINANCIAL,
        placeholderData: (previousData) => previousData,
    })

    const refetch = async () => {
        await query.refetch()
    }

    const invalidate = async () => {
        await queryClient.invalidateQueries({
            queryKey: queryKeys.bankGuarantees.all,
        })
    }

    const invalidateBankGuarantee = async (guaranteeNo: string) => {
        await queryClient.invalidateQueries({
            queryKey: queryKeys.bankGuarantees.detail(guaranteeNo),
        })
        await queryClient.invalidateQueries({
            queryKey: queryKeys.bankGuarantees.lists(),
        })
    }

    const prefetchNextPage = async () => {
        const nextPageFilters = { ...filters, STARTFROM: page * pageSize }
        const nextQueryKey = queryKeys.bankGuarantees.list({
            ...params,
            page: page + 1,
        })

        await queryClient.prefetchQuery({
            queryKey: nextQueryKey,
            queryFn: () =>
                getAllBankGuarantees(nextPageFilters, LIST_INFO_REQUIRED),
            ...CACHE_TIMES.FINANCIAL,
        })
    }

    return {
        bankGuarantees: query.data ?? [],
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        error: query.error,
        isStale: query.isStale,
        refetch,
        invalidate,
        invalidateBankGuarantee,
        prefetchNextPage,
    }
}

/**
 * Hook to get a single bank guarantee with caching
 */
export function useBankGuaranteeDetail(
    guaranteeNo: string | null,
    enabled = true
) {
    const queryClient = useQueryClient()

    const query = useQuery({
        queryKey: guaranteeNo
            ? queryKeys.bankGuarantees.detail(guaranteeNo)
            : ['bankGuarantees', 'detail', 'none'],
        queryFn: async () => {
            if (!guaranteeNo) return null
            return getBankGuaranteeById(guaranteeNo)
        },
        enabled: enabled && !!guaranteeNo,
        ...CACHE_TIMES.DETAIL,
    })

    const invalidate = async () => {
        if (guaranteeNo) {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.bankGuarantees.detail(guaranteeNo),
            })
        }
    }

    return {
        bankGuarantee: query.data,
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        error: query.error,
        refetch: query.refetch,
        invalidate,
    }
}

export default useBankGuaranteesList
