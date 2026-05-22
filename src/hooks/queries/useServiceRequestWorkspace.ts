/**
 * useServiceRequestWorkspace - React Query hook for service request workspace with caching
 *
 * Pattern: Single query with workspacefilter (matches Payout/NewBusiness workspace)
 *
 * Features:
 * - Single query per tab with workspacefilter parameter
 * - REALTIME cache timing for workspace data
 * - Manual refresh capability
 * - Cache invalidation helpers
 * - Workflow parameters (usertype, workspacefilter, wfrolecode, wfuserid)
 */
import { useQuery, useQueryClient } from '@tanstack/react-query'

import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import { useAuthStore } from '@/store/authStore'
import {
    getWorkspaceServiceRequests,
    type ServiceRequestItem,
} from '@modules/banking/services/serviceRequestService'

/** Workspace tab type */
export type ServiceRequestWorkspaceTab = 'pool' | 'my_queue' | 'team'

/** Map UI tab names to API filter names */
const TAB_TO_FILTER: Record<
    ServiceRequestWorkspaceTab,
    'pool' | 'mytasks' | 'team'
> = {
    pool: 'pool',
    my_queue: 'mytasks',
    team: 'team',
}

export interface UseServiceRequestWorkspaceParams {
    /** Active tab: pool, my_queue, team */
    tab: ServiceRequestWorkspaceTab
    /** Page number for pagination */
    pageNumber?: number
    /** Items per page */
    pageSize?: number
    /** Whether query is enabled (default: true) */
    enabled?: boolean
}

export interface ServiceRequestWorkspaceQueryResult {
    /** Array of service request items */
    items: ServiceRequestItem[]
    /** Total count for pagination */
    totalCount?: number
}

/**
 * Hook to fetch service request workspace data with caching
 * Automatically includes user role and ID from auth store
 *
 * Usage:
 * ```tsx
 * const { serviceRequests, isLoading, refetch, invalidate } = useServiceRequestWorkspace({ tab: 'pool' });
 * ```
 */
export const useServiceRequestWorkspace = (
    params: UseServiceRequestWorkspaceParams
) => {
    const { user } = useAuthStore()
    const queryClient = useQueryClient()
    const { tab, pageNumber = 1, pageSize = 25, enabled = true } = params

    const workspaceFilter = TAB_TO_FILTER[tab] || 'pool'

    const query = useQuery({
        queryKey: queryKeys.serviceRequests.pool({
            workspacefilter: workspaceFilter,
            wfrolecode: user?.role,
            wfuserid: user?.id,
            pageNumber,
            pageSize,
        }),
        queryFn: async (): Promise<ServiceRequestWorkspaceQueryResult> => {
            const response = await getWorkspaceServiceRequests({
                usertype: 'wf',
                workspacefilter: workspaceFilter,
                wfrolecode: user?.role || '',
                wfuserid: user?.id || '',
                status: ['INPR'],
            })

            return {
                items: response || [],
                totalCount: response?.length || 0,
            }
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

    /** Invalidate all service request workspace queries */
    const invalidate = async () => {
        await queryClient.invalidateQueries({
            queryKey: queryKeys.serviceRequests.all,
        })
    }

    return {
        /** Service request items for current tab */
        serviceRequests: query.data?.items ?? [],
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
        /** Invalidate all service request cache */
        invalidate,
        /** Raw query object for advanced use */
        query,
    }
}

export default useServiceRequestWorkspace
