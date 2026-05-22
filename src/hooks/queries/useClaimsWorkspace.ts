/**
 * useClaimsWorkspace - React Query hooks for claims workspace with caching
 *
 * Features:
 * - Separate queries for pool and my queue
 * - REALTIME cache timing for workspace data
 * - Manual refresh capability
 * - Cache invalidation helpers
 * - Workflow parameters (usertype, workspacefilter, wfrolecode, wfuserid)
 */
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient';
import {
  getPoolClaims,
  getMyQueueClaims,
  getClaimById,
  type ClaimItem,
} from '@/services/claimService';

/** Workflow user params required for workspace queries */
export interface WorkflowUserParams {
  /** Workflow role code (e.g., 'CLMH', 'ADMIN') */
  wfrolecode: string;
  /** Workflow user ID */
  wfuserid: string;
}

export interface UseClaimsPoolParams extends Partial<WorkflowUserParams> {
  /** Enable/disable the query */
  enabled?: boolean;
}

export interface UseClaimsMyQueueParams extends Partial<WorkflowUserParams> {
  /** Enable/disable the query */
  enabled?: boolean;
}

export interface UseClaimsWorkspaceResult {
  /** List of claims */
  claims: ClaimItem[];
  /** Loading state */
  isLoading: boolean;
  /** Fetching state (includes background refetch) */
  isFetching: boolean;
  /** Error state */
  error: Error | null;
  /** Is data stale */
  isStale: boolean;
  /** Refetch function */
  refetch: () => Promise<void>;
  /** Invalidate all claims cache */
  invalidate: () => Promise<void>;
}

/**
 * Hook to fetch pool claims with caching
 * Requires wfrolecode and wfuserid for workflow filtering
 */
export function useClaimsPool(params: UseClaimsPoolParams = {}): UseClaimsWorkspaceResult {
  const queryClient = useQueryClient();
  const { wfrolecode, wfuserid, enabled = true } = params;

  const queryKey = queryKeys.claims.pool({ wfrolecode, wfuserid });

  const query = useQuery({
    queryKey,
    queryFn: () => getPoolClaims(wfrolecode!, wfuserid!),
    enabled: enabled && !!wfrolecode && !!wfuserid,
    ...CACHE_TIMES.REALTIME,
    placeholderData: (previousData) => previousData,
  });

  const refetch = async () => {
    await query.refetch();
  };

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.claims.all });
  };

  return {
    claims: query.data ?? [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    isStale: query.isStale,
    refetch,
    invalidate,
  };
}

/**
 * Hook to fetch my queue claims with caching
 * Requires wfrolecode and wfuserid for workflow filtering
 */
export function useClaimsMyQueue(params: UseClaimsMyQueueParams): UseClaimsWorkspaceResult {
  const queryClient = useQueryClient();
  const { wfrolecode, wfuserid, enabled = true } = params;

  const queryKey = queryKeys.claims.myQueue(wfuserid || '', { wfrolecode });

  const query = useQuery({
    queryKey,
    queryFn: () => getMyQueueClaims(wfrolecode!, wfuserid!),
    enabled: enabled && !!wfrolecode && !!wfuserid,
    ...CACHE_TIMES.REALTIME,
    placeholderData: (previousData) => previousData,
  });

  const refetch = async () => {
    await query.refetch();
  };

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.claims.all });
  };

  return {
    claims: query.data ?? [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    isStale: query.isStale,
    refetch,
    invalidate,
  };
}

/**
 * Hook to fetch single claim detail with caching
 */
export function useClaimDetail(claimId: string | undefined, enabled = true) {
  const queryClient = useQueryClient();

  const queryKey = queryKeys.claims.detail(claimId || '');

  const query = useQuery({
    queryKey,
    queryFn: () => getClaimById(claimId!),
    enabled: enabled && !!claimId,
    ...CACHE_TIMES.DETAIL,
    placeholderData: (previousData) => previousData,
  });

  const refetch = async () => {
    await query.refetch();
  };

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey });
  };

  return {
    claim: query.data,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    isStale: query.isStale,
    refetch,
    invalidate,
  };
}

/**
 * Combined hook for claims workspace with both pool and my queue
 * Uses wfrolecode and wfuserid from user for workflow filtering
 */
export function useClaimsWorkspace(wfrolecode: string | undefined, wfuserid: string | undefined) {
  const queryClient = useQueryClient();

  const poolQuery = useClaimsPool({ wfrolecode, wfuserid });
  const myQueueQuery = useClaimsMyQueue({ wfrolecode, wfuserid });

  const refetchAll = async () => {
    await Promise.all([poolQuery.refetch(), myQueueQuery.refetch()]);
  };

  const invalidateAll = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.claims.all });
  };

  return {
    pool: poolQuery,
    myQueue: myQueueQuery,
    refetchAll,
    invalidateAll,
    isLoading: poolQuery.isLoading || myQueueQuery.isLoading,
    isFetching: poolQuery.isFetching || myQueueQuery.isFetching,
  };
}

export default useClaimsWorkspace;
