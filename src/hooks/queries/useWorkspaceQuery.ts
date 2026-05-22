import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getWorkspaceItems, type WorkspaceFilters, type WorkspaceItem } from '@/services/applicationService';
import { useAuthStore } from '@/store/authStore';

export type WorkspaceTab = 'pool' | 'my_queue' | 'team';

// Map UI tab names to API filter names
const TAB_TO_FILTER: Record<WorkspaceTab, WorkspaceFilters['workspacefilter']> = {
  pool: 'pool',
  my_queue: 'mytasks',
  team: 'team',
};

export interface UseWorkspaceQueryParams {
  /** Active tab: pool, my_queue, team */
  tab: WorkspaceTab;
  /** Page number for pagination */
  pageNumber?: number;
  /** Items per page */
  pageSize?: number;
  /** Optional LOB filter */
  lob?: string;
  /** Optional Sub-LOB filter */
  sublob?: string;
  /** Whether query is enabled (default: true) */
  enabled?: boolean;
}

export interface WorkspaceQueryResult {
  /** Array of workspace items */
  items: WorkspaceItem[];
  /** Total count for pagination */
  totalCount?: number;
}

/**
 * Hook to fetch UW workspace data with caching
 * Automatically includes user role and ID from auth store
 */
export const useWorkspaceQuery = (params: UseWorkspaceQueryParams) => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const { tab, pageNumber = 1, pageSize = 10, lob, sublob, enabled = true } = params;

  const workspaceFilter = TAB_TO_FILTER[tab] || 'pool';

  const query = useQuery({
    queryKey: [
      'workspace',
      workspaceFilter,
      { pageNumber, pageSize, lob, sublob, userId: user?.id, role: user?.role },
    ],
    queryFn: async (): Promise<WorkspaceQueryResult> => {
      const response = await getWorkspaceItems({
        workspacefilter: workspaceFilter,
        wfrolecode: user?.role || '',
        wfuserid: user?.id || '',
        pagesize: pageSize,
        pagenumber: pageNumber,
        ...(lob && { lob }),
        ...(sublob && { sublob }),
      });
      return {
        items: response.data || [],
        totalCount: response.totalcount,
      };
    },
    enabled: enabled && !!user?.id && !!user?.role,
    staleTime: 30 * 1000, // 30 seconds - workspace changes frequently
    gcTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: true,
  });

  // Helper to invalidate all workspace queries (useful after assignment changes)
  const invalidateWorkspace = () => {
    queryClient.invalidateQueries({ queryKey: ['workspace'] });
  };

  return {
    ...query,
    invalidateWorkspace,
  };
};

// Query keys factory for workspace
export const workspaceQueryKeys = {
  all: ['workspace'] as const,
  tab: (tab: WorkspaceTab, userId?: string) => ['workspace', TAB_TO_FILTER[tab], userId] as const,
};
