/**
 * useStatistics - React Query hook for KnowledgeHub statistics
 */
import { useQuery } from '@tanstack/react-query';
import { CACHE_TIMES } from '@/lib/queryClient';
import { knowledgeBotService } from '../services';

export const statisticsKeys = {
  all: ['statistics'] as const,
  detail: (companyCode?: string) => [...statisticsKeys.all, { companyCode }] as const,
};

/**
 * Hook for fetching KnowledgeHub statistics
 */
export function useStatistics(companyCode?: string) {
  return useQuery({
    queryKey: statisticsKeys.detail(companyCode),
    queryFn: () => knowledgeBotService.getStatistics(companyCode),
    ...CACHE_TIMES.DASHBOARD,
  });
}
