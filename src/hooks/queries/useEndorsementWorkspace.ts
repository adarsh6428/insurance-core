/**
 * useEndorsementWorkspace - React Query hook for endorsement workspace with caching
 *
 * Pattern: Single query with workspacefilter (matches Payout workspace)
 *
 * Features:
 * - Single query per tab with workspacefilter parameter
 * - REALTIME cache timing for workspace data
 * - Manual refresh capability
 * - Cache invalidation helpers
 * - Workflow parameters (usertype, workspacefilter, wfrolecode, wfuserid)
 */
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient';
import { getWorkspaceEndorsements } from '@/services/endorsementService';
import type { EndorsementRequestItem } from '@/types/endorsement.types';
import { useAuthStore } from '@/store/authStore';

/** Workspace tab type */
export type EndorsementWorkspaceTab = 'pool' | 'my_queue' | 'team';

/** Map UI tab names to API filter names */
const TAB_TO_FILTER: Record<EndorsementWorkspaceTab, 'pool' | 'mytasks' | 'team'> = {
  pool: 'pool',
  my_queue: 'mytasks',
  team: 'team',
};

export interface UseEndorsementWorkspaceParams {
  /** Active tab: pool, my_queue, team */
  tab: EndorsementWorkspaceTab;
  /** Status filter */
  status?: string | string[];
  /** Transaction code filter */
  transactionCode?: string | string[];
  /** Page number for pagination */
  pageNumber?: number;
  /** Items per page */
  pageSize?: number;
  /** Whether query is enabled (default: true) */
  enabled?: boolean;
}

export interface EndorsementWorkspaceQueryResult {
  /** Array of endorsement items */
  items: EndorsementRequestItem[];
  /** Total count for pagination */
  totalCount?: number;
}

/**
 * Hook to fetch endorsement workspace data with caching
 * Automatically includes user role and ID from auth store
 *
 * Usage:
 * ```tsx
 * const { data, isLoading, refetch, invalidate } = useEndorsementWorkspace({ tab: 'pool' });
 * ```
 */
export const useEndorsementWorkspace = (params: UseEndorsementWorkspaceParams) => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const { tab, status, transactionCode, pageNumber = 1, pageSize = 25, enabled = true } = params;

  const workspaceFilter = TAB_TO_FILTER[tab] || 'pool';

  const query = useQuery({
    queryKey: queryKeys.endorsements.pool({
      workspacefilter: workspaceFilter,
      wfrolecode: user?.role,
      wfuserid: user?.id,
      status,
      transactionCode,
      pageNumber,
      pageSize,
    }),
    queryFn: async (): Promise<EndorsementWorkspaceQueryResult> => {
      const response = await getWorkspaceEndorsements({
        usertype: 'wf',
        workspacefilter: workspaceFilter,
        wfrolecode: user?.role || '',
        wfuserid: user?.id || '',
        status,
        transactioncode: transactionCode,
      });

      return {
        items: response || [],
        totalCount: response?.length || 0,
      };
    },
    enabled: enabled && !!user?.id && !!user?.role && tab !== 'team',
    ...CACHE_TIMES.REALTIME,
    refetchOnWindowFocus: true,
    placeholderData: (previousData) => previousData,
  });

  /** Refetch current query */
  const refetch = async () => {
    await query.refetch();
  };

  /** Invalidate all endorsement workspace queries */
  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.endorsements.all });
  };

  return {
    /** Endorsement items for current tab */
    endorsements: query.data?.items ?? [],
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
    /** Invalidate all endorsement cache */
    invalidate,
    /** Raw query object for advanced use */
    query,
  };
};

export default useEndorsementWorkspace;
