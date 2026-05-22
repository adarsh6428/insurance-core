/**
 * useCashDepositsList - React Query hook for cash deposits listing with caching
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
    CashDeposit,
    CashDepositFilterParams,
    CashDepositInfoRequired,
    AccountType,
    InstrumentStatus,
} from '@/types/financialInstruments.types'
import {
    getAllCashDeposits,
    getCashDepositById,
} from '@modules/banking/services/financialInstrumentsService'

export interface UseCashDepositsListParams {
    /** Current page number (1-based) */
    page?: number
    /** Items per page */
    pageSize?: number
    /** Account type filter */
    accountType?: AccountType
    /** Status filter */
    status?: InstrumentStatus
    /** Account holder ID filter */
    accountHolderId?: string
    /** Account holder name filter */
    accountHolderName?: string
    /** Intermediary ID filter */
    intermediaryId?: string
    /** PAN filter */
    pan?: string
    /** Date range - from date (YYYY-MM-DD) */
    fromDate?: string
    /** Date range - to date (YYYY-MM-DD) */
    toDate?: string
    /** Search term (account number) */
    search?: string
    /** Enable/disable the query */
    enabled?: boolean
    /** Generic source filter map (key = source type, value = source value) */
    gensource?: Record<string, string>
    /** LOB filter */
    lob?: string
    /** SubLOB filter */
    sublob?: string
    /** Product ID filter */
    productId?: string
    /** Policy ID filter */
    policyId?: string
    /** VAN IFSC filter */
    vanIfsc?: string
    /** VAN Name filter */
    vanName?: string
    /** VAN Bank Name filter */
    vanBankName?: string
    /** VAN Account Number filter */
    vanAccountNumber?: string
    /** Limit reference scope filter map (key = scope key, value = scope value) */
    limitRefs?: Record<string, string>
}

export interface UseCashDepositsListResult {
    /** List of cash deposits */
    cashDeposits: CashDeposit[]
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
    /** Invalidate all cash deposits cache */
    invalidate: () => Promise<void>
    /** Invalidate specific cash deposit */
    invalidateCashDeposit: (accountNo: string) => Promise<void>
    /** Prefetch next page */
    prefetchNextPage: () => Promise<void>
    /** Get all cached data across pages (for export) */
    getAllCachedData: () => CashDeposit[]
}

const LIST_INFO_REQUIRED: CashDepositInfoRequired = {
    ACCOUNTDETAILS: {},
    ACCOUNTHOLDERDETAILS: {},
}

/**
 * Hook to fetch cash deposits list with caching and server-side pagination
 */
export function useCashDepositsList(
    params: UseCashDepositsListParams = {}
): UseCashDepositsListResult {
    const queryClient = useQueryClient()
    const {
        page = 1,
        pageSize = 25,
        accountType,
        status,
        accountHolderId,
        accountHolderName,
        intermediaryId,
        pan,
        fromDate,
        toDate,
        search,
        enabled = true,
        gensource,
        lob,
        sublob,
        productId,
        policyId,
        vanIfsc,
        vanName,
        vanBankName,
        vanAccountNumber,
        limitRefs,
    } = params

    // Build filter params for API
    const filters: CashDepositFilterParams = {
        STARTFROM: (page - 1) * pageSize,
        NOOFRECORD: pageSize,
        ...(accountType && { ACCOUNTTYPE: accountType }),
        ...(status && { STATUS: status }),
        ...(accountHolderId && { ACCOUNTHOLDERID: accountHolderId }),
        ...(accountHolderName && { ACCOUNTHOLDERNAME: accountHolderName }),
        ...(intermediaryId && { intermediaryid: intermediaryId }),
        ...(pan && { pan: pan }),
        ...(fromDate && { FROMDATE: fromDate }),
        ...(toDate && { TODATE: toDate }),
        ...(search && { CASHDEPOSITACCOUNTNO: search }),
        ...(gensource && Object.keys(gensource).length > 0 && { gensource }),
        ...(lob && { Limit_lob: lob }),
        ...(sublob && { Limit_sublob: sublob }),
        ...(productId && { Limit_productid: productId }),
        ...(policyId && { Limit_policyid: policyId }),
        ...(vanIfsc && { vanifsc: vanIfsc }),
        ...(vanName && { vanname: vanName }),
        ...(vanBankName && { vanbankname: vanBankName }),
        ...(vanAccountNumber && { vanaccountnumber: vanAccountNumber }),
        ...(limitRefs &&
            Object.keys(limitRefs).length > 0 &&
            Object.fromEntries(
                Object.entries(limitRefs).map(([k, v]) => [`Limit_${k}`, v])
            )),
    }

    // Create stable query key
    const queryKey = queryKeys.cashDeposits.list({
        page,
        pageSize,
        accountType,
        status,
        accountHolderId,
        accountHolderName,
        intermediaryId,
        pan,
        fromDate,
        toDate,
        search,
        gensource,
        lob,
        sublob,
        productId,
        policyId,
        vanIfsc,
        vanName,
        vanBankName,
        vanAccountNumber,
        limitRefs,
    })

    const query = useQuery({
        queryKey,
        queryFn: () => getAllCashDeposits(filters, LIST_INFO_REQUIRED),
        enabled,
        ...CACHE_TIMES.FINANCIAL,
        placeholderData: (previousData) => previousData,
    })

    const refetch = async () => {
        await query.refetch()
    }

    const invalidate = async () => {
        await queryClient.invalidateQueries({
            queryKey: queryKeys.cashDeposits.all,
        })
    }

    const invalidateCashDeposit = async (accountNo: string) => {
        await queryClient.invalidateQueries({
            queryKey: queryKeys.cashDeposits.detail(accountNo),
        })
        await queryClient.invalidateQueries({
            queryKey: queryKeys.cashDeposits.lists(),
        })
    }

    const prefetchNextPage = async () => {
        const nextPageFilters = { ...filters, STARTFROM: page * pageSize }
        const nextQueryKey = queryKeys.cashDeposits.list({
            ...params,
            page: page + 1,
        })

        await queryClient.prefetchQuery({
            queryKey: nextQueryKey,
            queryFn: () =>
                getAllCashDeposits(nextPageFilters, LIST_INFO_REQUIRED),
            ...CACHE_TIMES.FINANCIAL,
        })
    }

    // Get all cached data across pages (for export)
    const getAllCachedData = (): CashDeposit[] => {
        const allData: CashDeposit[] = []
        const seenIds = new Set<string>()

        // Get all cached queries matching our filter criteria
        const queries = queryClient.getQueriesData<CashDeposit[]>({
            queryKey: queryKeys.cashDeposits.lists(),
        })

        for (const [, data] of queries) {
            if (data) {
                for (const item of data) {
                    const id = item.cashdepositaccountno
                    if (id && !seenIds.has(id)) {
                        seenIds.add(id)
                        allData.push(item)
                    }
                }
            }
        }

        return allData
    }

    return {
        cashDeposits: query.data ?? [],
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        error: query.error,
        isStale: query.isStale,
        refetch,
        invalidate,
        invalidateCashDeposit,
        prefetchNextPage,
        getAllCachedData,
    }
}

/**
 * Hook to get a single cash deposit with caching
 */
export function useCashDepositDetail(
    accountNo: string | null,
    accountType: AccountType | null,
    enabled = true
) {
    const queryClient = useQueryClient()

    const query = useQuery({
        queryKey: accountNo
            ? queryKeys.cashDeposits.detail(accountNo)
            : ['cashDeposits', 'detail', 'none'],
        queryFn: async () => {
            if (!accountNo || !accountType) return null
            return getCashDepositById(accountNo, accountType)
        },
        enabled: enabled && !!accountNo && !!accountType,
        ...CACHE_TIMES.DETAIL,
    })

    const invalidate = async () => {
        if (accountNo) {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.cashDeposits.detail(accountNo),
            })
        }
    }

    return {
        cashDeposit: query.data,
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        error: query.error,
        refetch: query.refetch,
        invalidate,
    }
}

export default useCashDepositsList
