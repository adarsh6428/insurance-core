/**
 * usePayoutsList - React Query hook for payouts listing with caching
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
    getAllPayouts,
    getPayoutById,
} from '@modules/banking/services/payoutService'
import type {
    PayoutItem,
    PayoutApprovalStatus,
    PayoutPaymentStatus,
    PayoutSource,
    PayoutInfoRequired,
} from '@modules/banking/services/payoutService'

export interface UsePayoutsListParams {
    /** Current page number (1-based) */
    page?: number
    /** Items per page */
    pageSize?: number
    /** Approval status filter */
    approvalstatus?: PayoutApprovalStatus | PayoutApprovalStatus[]
    /** Payment status filter */
    paymentstatus?: PayoutPaymentStatus | PayoutPaymentStatus[]
    /** Payout source filter */
    payoutsource?: PayoutSource | PayoutSource[]
    /** Date range - from date (YYYY-MM-DD) */
    fromDate?: string
    /** Date range - to date (YYYY-MM-DD) */
    toDate?: string
    /** Payout ID filter */
    payoutId?: string
    /** Payee ID filter */
    payeeId?: string
    /** Assigned to filter */
    assignedTo?: string
    /** Policy ID filter */
    policyId?: string
    /** Proposal ID filter */
    proposalId?: string
    /** Endorsement ID filter */
    endorsementId?: string
    /** Claim ID filter */
    claimId?: string
    /** Receipt ID filter */
    receiptId?: string
    /** Commission ID filter */
    commissionId?: string
    /** Payment method filter */
    paymentMethod?: string
    /** Payee name filter */
    payeeName?: string
    /** Payee type filter */
    payeeType?: string
    /** Generic source filter map (key = source type, value = source value) */
    gensource?: Record<string, string>
    /** Enable/disable the query */
    enabled?: boolean
}

export interface UsePayoutsListResult {
    /** List of payouts */
    payouts: PayoutItem[]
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
    /** Invalidate all payouts cache */
    invalidate: () => Promise<void>
    /** Invalidate specific payout */
    invalidatePayout: (payoutId: string) => Promise<void>
    /** Prefetch next page */
    prefetchNextPage: () => Promise<void>
}

/**
 * Default info required for list view - minimal data for performance
 */
const LIST_INFO_REQUIRED: PayoutInfoRequired = {
    PAYOUTDETAILS: {},
    PAYEEDETAILS: {},
    WORKFLOWDETAILS: {
        WFREQUESTMASTER: {},
    },
}

/**
 * Hook to fetch payouts list with caching and server-side pagination
 */
export function usePayoutsList(
    params: UsePayoutsListParams = {}
): UsePayoutsListResult {
    const queryClient = useQueryClient()
    const {
        page = 1,
        pageSize = 25,
        approvalstatus,
        paymentstatus,
        payoutsource,
        fromDate,
        toDate,
        payoutId,
        payeeId,
        assignedTo,
        policyId,
        proposalId,
        endorsementId,
        claimId,
        receiptId,
        commissionId,
        paymentMethod,
        payeeName,
        payeeType,
        gensource,
        enabled = true,
    } = params

    // Build filter params for API
    const filters = {
        STARTFROM: (page - 1) * pageSize,
        NOOFRECORD: pageSize,
        ...(approvalstatus && {
            approvalstatus: Array.isArray(approvalstatus)
                ? approvalstatus
                : [approvalstatus],
        }),
        ...(paymentstatus && {
            paymentstatus: Array.isArray(paymentstatus)
                ? paymentstatus
                : [paymentstatus],
        }),
        ...(payoutsource && {
            payoutsource: Array.isArray(payoutsource)
                ? payoutsource
                : [payoutsource],
        }),
        ...(fromDate && { fromdate: fromDate }),
        ...(toDate && { todate: toDate }),
        ...(payoutId && { payoutid: payoutId }),
        ...(assignedTo && { assignedto: assignedTo }),
        ...(policyId && { policyid: policyId }),
        ...(proposalId && { proposalid: proposalId }),
        ...(endorsementId && { endorsementid: endorsementId }),
        ...(claimId && { claimid: claimId }),
        ...(receiptId && { receiptid: receiptId }),
        ...(commissionId && { commissionid: commissionId }),
        ...(paymentMethod && { paymentmethod: paymentMethod }),
        ...(payeeName && { payeename: payeeName }),
        ...(payeeType && { payeetype: payeeType }),
        ...(gensource && Object.keys(gensource).length > 0 && { gensource }),
    }

    // Create stable query key
    const queryKey = queryKeys.payouts.list({
        page,
        pageSize,
        approvalstatus,
        paymentstatus,
        payoutsource,
        fromDate,
        toDate,
        payoutId,
        payeeId,
        assignedTo,
        policyId,
        proposalId,
        endorsementId,
        claimId,
        receiptId,
        commissionId,
        paymentMethod,
        payeeName,
        payeeType,
        gensource,
    })

    const query = useQuery({
        queryKey,
        queryFn: () => getAllPayouts(filters, LIST_INFO_REQUIRED),
        enabled,
        ...CACHE_TIMES.FINANCIAL,
        // Keep previous data while fetching new page (smooth pagination)
        placeholderData: (previousData) => previousData,
    })

    // Filter by payeeId client-side if provided (API doesn't have direct payee filter)
    const filteredPayouts = payeeId
        ? (query.data ?? []).filter(
              (payout) =>
                  payout.payeedetails?.payeeid
                      ?.toLowerCase()
                      .includes(payeeId.toLowerCase()) ||
                  payout.payeedetails?.payeename
                      ?.toLowerCase()
                      .includes(payeeId.toLowerCase())
          )
        : (query.data ?? [])

    // Refetch helper
    const refetch = async () => {
        await query.refetch()
    }

    // Invalidate all payouts cache
    const invalidate = async () => {
        await queryClient.invalidateQueries({ queryKey: queryKeys.payouts.all })
    }

    // Invalidate specific payout (useful after update)
    const invalidatePayout = async (payoutIdToInvalidate: string) => {
        await queryClient.invalidateQueries({
            queryKey: queryKeys.payouts.detail(payoutIdToInvalidate),
        })
        // Also invalidate lists to reflect changes
        await queryClient.invalidateQueries({
            queryKey: queryKeys.payouts.lists(),
        })
    }

    // Prefetch next page for smooth pagination
    const prefetchNextPage = async () => {
        const nextPageFilters = { ...filters, STARTFROM: page * pageSize }
        const nextQueryKey = queryKeys.payouts.list({
            ...params,
            page: page + 1,
        })

        await queryClient.prefetchQuery({
            queryKey: nextQueryKey,
            queryFn: () => getAllPayouts(nextPageFilters, LIST_INFO_REQUIRED),
            ...CACHE_TIMES.FINANCIAL,
        })
    }

    return {
        payouts: filteredPayouts,
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        error: query.error,
        isStale: query.isStale,
        refetch,
        invalidate,
        invalidatePayout,
        prefetchNextPage,
    }
}

/**
 * Hook to get a single payout with caching
 */
export function usePayoutDetail(payoutId: string | null, enabled = true) {
    const queryClient = useQueryClient()

    const query = useQuery({
        queryKey: payoutId
            ? queryKeys.payouts.detail(payoutId)
            : ['payouts', 'detail', 'none'],
        queryFn: async () => {
            if (!payoutId) return null
            return getPayoutById(payoutId)
        },
        enabled: enabled && !!payoutId,
        ...CACHE_TIMES.DETAIL,
    })

    const invalidate = async () => {
        if (payoutId) {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.payouts.detail(payoutId),
            })
        }
    }

    return {
        payout: query.data,
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        error: query.error,
        refetch: query.refetch,
        invalidate,
    }
}

export default usePayoutsList
