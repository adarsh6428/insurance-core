/**
 * useAccountingList - React Query hook for accounting entries listing
 *
 * Features:
 * - Server-side pagination with cache per page
 * - Filter support with cache isolation
 * - Background refresh on stale
 * - Manual refresh capability
 * - Cache invalidation helpers
 */
import { useQuery, useQueryClient } from '@tanstack/react-query'

import { CACHE_TIMES } from '@/lib/queryClient'
import type {
    AccountingEntry,
    AccountingListFilterParams,
} from '@/types/accounts.types'
import { getAllAccountingList } from '@modules/banking/services/accountsService'

// Query key factory for accounting
export const accountingQueryKeys = {
    all: ['accounting'] as const,
    lists: () => [...accountingQueryKeys.all, 'list'] as const,
    list: (filters: Record<string, unknown>) =>
        [...accountingQueryKeys.all, 'list', filters] as const,
    details: () => [...accountingQueryKeys.all, 'detail'] as const,
    detail: (id: string) => [...accountingQueryKeys.all, 'detail', id] as const,
}

export interface UseAccountingListParams {
    /** Current page number (1-based) */
    page?: number
    /** Items per page */
    pageSize?: number
    /** Account entry ID filter */
    accountsentryid?: string
    /** Account code filter */
    acccode?: string
    /** Ledger code filter */
    ledgercode?: string
    /** Transaction type filter */
    transactionType?: 'DR' | 'CR'
    /** Transaction code filter */
    transactioncode?: string
    /** Transaction type code filter */
    transactiontypecode?: string
    /** Date range - from date (YYYY-MM-DD) */
    fromDate?: string
    /** Date range - to date (YYYY-MM-DD) */
    toDate?: string
    /** Receipt ID filter */
    receiptid?: string
    /** Cash deposit account number filter */
    cashdepositaccountno?: string
    /** Bank guarantee number filter */
    bankguaranteeno?: string
    /** Credit line account number filter */
    creditlineaccountno?: string
    /** Proposal ID filter */
    proposalid?: string
    /** Policy ID filter */
    policyid?: string
    /** Endorsement ID filter */
    endorsementid?: string
    /** Enable/disable the query */
    enabled?: boolean
}

export interface UseAccountingListResult {
    /** List of accounting entries */
    entries: AccountingEntry[]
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
    /** Invalidate all accounting cache */
    invalidate: () => Promise<void>
    /** Invalidate specific entry */
    invalidateEntry: (entryId: string) => Promise<void>
    /** Prefetch next page */
    prefetchNextPage: () => Promise<void>
}

/**
 * Hook to fetch accounting entries list with caching and server-side pagination
 */
export function useAccountingList(
    params: UseAccountingListParams = {}
): UseAccountingListResult {
    const queryClient = useQueryClient()
    const {
        page = 1,
        pageSize = 25,
        accountsentryid,
        acccode,
        ledgercode,
        transactionType,
        transactioncode,
        transactiontypecode,
        fromDate,
        toDate,
        receiptid,
        cashdepositaccountno,
        bankguaranteeno,
        creditlineaccountno,
        proposalid,
        policyid,
        endorsementid,
        enabled = true,
    } = params

    // Build filter params for API
    const filters: AccountingListFilterParams = {
        STARTFROM: (page - 1) * pageSize,
        NOOFRECORD: pageSize,
        ...(accountsentryid && { accountsentryid }),
        ...(acccode && { acccode }),
        ...(ledgercode && { ledgercode }),
        ...(transactionType && { accountingtransactiontype: transactionType }),
        ...(transactioncode && { transactioncode }),
        ...(transactiontypecode && { transactiontypecode }),
        ...(fromDate && { fromdate: fromDate }),
        ...(toDate && { todate: toDate }),
        ...(receiptid && { receiptid }),
        ...(cashdepositaccountno && { cashdepositaccountno }),
        ...(bankguaranteeno && { bankguaranteeno }),
        ...(creditlineaccountno && { creditlineaccountno }),
        ...(proposalid && { proposalid }),
        ...(policyid && { policyid }),
        ...(endorsementid && { endorsementid }),
    }

    // Create stable query key
    const queryKey = accountingQueryKeys.list({
        page,
        pageSize,
        accountsentryid,
        acccode,
        ledgercode,
        transactionType,
        transactioncode,
        transactiontypecode,
        fromDate,
        toDate,
        receiptid,
        cashdepositaccountno,
        bankguaranteeno,
        creditlineaccountno,
        proposalid,
        policyid,
        endorsementid,
    })

    const query = useQuery({
        queryKey,
        queryFn: () => getAllAccountingList(filters),
        enabled,
        ...CACHE_TIMES.FINANCIAL,
        // Keep previous data while fetching new page (smooth pagination)
        placeholderData: (previousData) => previousData,
    })

    // Refetch helper
    const refetch = async () => {
        await query.refetch()
    }

    // Invalidate all accounting cache
    const invalidate = async () => {
        await queryClient.invalidateQueries({
            queryKey: accountingQueryKeys.all,
        })
    }

    // Invalidate specific entry (useful after update)
    const invalidateEntry = async (entryId: string) => {
        await queryClient.invalidateQueries({
            queryKey: accountingQueryKeys.detail(entryId),
        })
        // Also invalidate lists to reflect changes
        await queryClient.invalidateQueries({
            queryKey: accountingQueryKeys.lists(),
        })
    }

    // Prefetch next page for smooth pagination
    const prefetchNextPage = async () => {
        const nextPageFilters = { ...filters, STARTFROM: page * pageSize }
        const nextQueryKey = accountingQueryKeys.list({
            ...params,
            page: page + 1,
        })

        await queryClient.prefetchQuery({
            queryKey: nextQueryKey,
            queryFn: () => getAllAccountingList(nextPageFilters),
            ...CACHE_TIMES.FINANCIAL,
        })
    }

    return {
        entries: query.data ?? [],
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        error: query.error,
        isStale: query.isStale,
        refetch,
        invalidate,
        invalidateEntry,
        prefetchNextPage,
    }
}

/**
 * Hook to get a single accounting entry with caching
 */
export function useAccountingDetail(
    accountsentryid: string | null,
    enabled = true
) {
    const queryClient = useQueryClient()

    const query = useQuery({
        queryKey: accountsentryid
            ? accountingQueryKeys.detail(accountsentryid)
            : ['accounting', 'detail', 'none'],
        queryFn: async () => {
            if (!accountsentryid) return null
            const { getAccountingInfoById } =
                await import('@modules/banking/services/accountsService')
            const entries = await getAccountingInfoById(accountsentryid)
            return entries.length > 0 ? entries[0] : null
        },
        enabled: enabled && !!accountsentryid,
        ...CACHE_TIMES.DETAIL,
    })

    const invalidate = async () => {
        if (accountsentryid) {
            await queryClient.invalidateQueries({
                queryKey: accountingQueryKeys.detail(accountsentryid),
            })
        }
    }

    return {
        entry: query.data,
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        error: query.error,
        refetch: query.refetch,
        invalidate,
    }
}

export default useAccountingList
