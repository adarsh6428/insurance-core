/**
 * usePayoutWorkspace - React Query hook for payout workspace with caching
 *
 * Pattern: Single query with workspacefilter (matches New Business workspace)
 *
 * Features:
 * - Single query per tab with workspacefilter parameter
 * - REALTIME cache timing for workspace data
 * - Server-side pagination via STARTFROM / NOOFRECORD
 * - Manual refresh capability
 * - Cache invalidation helpers
 * - Workflow parameters (usertype, workspacefilter, wfrolecode, wfuserid)
 */
import { useQuery, useQueryClient } from '@tanstack/react-query'

import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import { useAuthStore } from '@/store/authStore'
import {
    getWorkspacePayouts,
    type PayoutWorkspaceResult,
    type PayoutSource,
} from '@modules/banking/services/payoutService'

/** Workspace tab type */
export type PayoutWorkspaceTab = 'pool' | 'my_queue' | 'team'

/** Map UI tab names to API filter names */
const TAB_TO_FILTER: Record<PayoutWorkspaceTab, 'pool' | 'mytasks' | 'team'> = {
    pool: 'pool',
    my_queue: 'mytasks',
    team: 'team',
}

/** Sidebar filter params passed to server */
export interface PayoutWorkspaceSidebarFilters {
    payoutid?: string
    payeename?: string
    payoutsource?: PayoutSource
    fromdate?: string
    todate?: string
}

export interface UsePayoutWorkspaceParams {
    /** Active tab: pool, my_queue, team */
    tab: PayoutWorkspaceTab
    /** Page number for pagination (1-based) */
    pageNumber?: number
    /** Items per page */
    pageSize?: number
    /** Server-side sidebar filters */
    sidebarFilters?: PayoutWorkspaceSidebarFilters
    /** Whether query is enabled (default: true) */
    enabled?: boolean
}

/**
 * Hook to fetch payout workspace data with caching
 * Automatically includes user role and ID from auth store
 * Passes STARTFROM / NOOFRECORD for server-side pagination
 */
export const usePayoutWorkspace = (params: UsePayoutWorkspaceParams) => {
    const { user } = useAuthStore()
    const queryClient = useQueryClient()
    const {
        tab,
        pageNumber = 1,
        pageSize = 25,
        sidebarFilters,
        enabled = true,
    } = params

    const workspaceFilter = TAB_TO_FILTER[tab] || 'pool'
    // 1-based: page 1 → STARTFROM:1 (Skip 0), page 2 → STARTFROM:26 (Skip 25)
    // Backend: .Skip(startFrom - 1).Take(noOfRecords)
    const startFrom = (pageNumber - 1) * pageSize + 1

    const query = useQuery({
        queryKey: queryKeys.payouts.pool({
            workspacefilter: workspaceFilter,
            wfrolecode: user?.role,
            wfuserid: user?.id,
            pageNumber,
            pageSize,
            ...sidebarFilters,
        }),
        queryFn: async (): Promise<PayoutWorkspaceResult> => {
            return getWorkspacePayouts({
                usertype: 'wf',
                workspacefilter: workspaceFilter,
                wfrolecode: user?.role || '',
                wfuserid: user?.id || '',
                STARTFROM: startFrom,
                NOOFRECORD: pageSize,
                ...(sidebarFilters?.payoutid && {
                    payoutid: sidebarFilters.payoutid,
                }),
                ...(sidebarFilters?.payeename && {
                    payeename: sidebarFilters.payeename,
                }),
                ...(sidebarFilters?.payoutsource && {
                    payoutsource: sidebarFilters.payoutsource,
                }),
                ...(sidebarFilters?.fromdate && {
                    fromdate: sidebarFilters.fromdate,
                }),
                ...(sidebarFilters?.todate && {
                    todate: sidebarFilters.todate,
                }),
            })
        },
        enabled: enabled && !!user?.id && !!user?.role && tab !== 'team',
        ...CACHE_TIMES.REALTIME,
        refetchOnWindowFocus: true,
        placeholderData: (previousData) => previousData,
    })

    /** Refetch current query */
    const refetch = async () => {
        await query.refetch()
    }

    /** Invalidate all payout workspace queries */
    const invalidate = async () => {
        await queryClient.invalidateQueries({ queryKey: queryKeys.payouts.all })
    }

    return {
        /** Payout items for current tab */
        payouts: query.data?.items ?? [],
        /** Total count for pagination */
        totalCount: query.data?.totalCount ?? 0,
        /** Loading state (initial load) */
        isLoading: query.isLoading,
        /** Fetching state (includes background refetch) */
        isFetching: query.isFetching,
        /** Error state */
        error: query.error,
        /** Is data stale */
        isStale: query.isStale,
        /** Refetch current tab data */
        refetch,
        /** Invalidate all payout cache */
        invalidate,
        /** Raw query object for advanced use */
        query,
    }
}

export default usePayoutWorkspace
