/**
 * useHealthCheck - React Query hook for KnowledgeBot health status
 */
import { useQuery } from '@tanstack/react-query';
import { knowledgeService } from '../services/knowledgeBotService';
import type { HealthCheckResponse } from '../types';

const healthCheckKeys = {
  all: ['knowledgebot-health'] as const,
  status: () => [...healthCheckKeys.all, 'status'] as const,
};

export interface UseHealthCheckOptions {
  /** Whether to enable the query (default: true) */
  enabled?: boolean;
  /** Auto-refresh interval in ms (0 = disabled, default: 60000) */
  refetchInterval?: number | false;
}

/**
 * Hook for fetching health check status
 */
export function useHealthCheck(options: UseHealthCheckOptions = {}) {
  const { enabled = true, refetchInterval = 60000 } = options;

  return useQuery<HealthCheckResponse>({
    queryKey: healthCheckKeys.status(),
    queryFn: () => knowledgeService.getHealthStatus(),
    enabled,
    staleTime: 30000, // Fresh for 30 seconds
    gcTime: 2 * 60 * 1000, // Cache for 2 minutes
    refetchInterval: refetchInterval || false, // Auto-refresh (0 or false disables)
    retry: 1, // Only retry once for health checks
  });
}
