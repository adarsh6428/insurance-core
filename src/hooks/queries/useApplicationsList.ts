import { useQuery } from '@tanstack/react-query';
import { getAllApplications } from '@/services/applicationService';
import { queryKeys } from '@/lib/queryClient';
import { useAuthStore } from '@/store/authStore';

export interface UseApplicationsListParams {
  pagenumber?: number;
  pagesize?: number;
  sortby?: string;
  sortdirection?: 'ASC' | 'DESC';
}

/**
 * Hook to fetch applications list with caching and server-side pagination
 * Shorter cache time as applications change frequently
 */
export const useApplicationsList = (params: UseApplicationsListParams = {}) => {
  const { user } = useAuthStore();
  const { pagenumber = 1, pagesize = 10, sortby = 'quotationid', sortdirection = 'DESC' } = params;

  return useQuery({
    // Include user ID and role in query key for proper cache isolation per user
    queryKey: [...queryKeys.applications.lists(), { pagenumber, pagesize, sortby, sortdirection, userId: user?.id, role: user?.role }],
    queryFn: () => getAllApplications({
      rolecode: user?.role,
      userid: user?.id,
      pagenumber,
      pagesize,
      sortby,
      sortdirection,
    }),
    staleTime: 2 * 60 * 1000, // 2 minutes - Applications change more frequently
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
};
