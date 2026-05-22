/**
 * useKnowledgeUnits - React Query hook for knowledge units
 * Provides caching, auto-refetch, and optimistic updates
 */
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { knowledgeBotService } from '../services';
import { toast } from '@/utils/toast';
import { useTranslation } from '@/context/LanguageContext';
import { logger } from '@/utils/logger';
import type { KnowledgeUnit, SaveKnowledgeUnitRequest, SearchKnowledgeRequest } from '../types';

/**
 * Debounce hook for search input
 */
export function useDebounce<T>(value: T, delay: number = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

/**
 * Normalize search query for consistent cache keys
 */
function normalizeSearchQuery(query: string): string {
  return query.trim().toLowerCase().replace(/\s+/g, ' ');
}

// Query keys
export const knowledgeUnitsKeys = {
  all: ['knowledgeUnits'] as const,
  lists: () => [...knowledgeUnitsKeys.all, 'list'] as const,
  list: (filters: { categorycode?: string; page?: number; pageSize?: number }) =>
    [...knowledgeUnitsKeys.lists(), filters] as const,
  details: () => [...knowledgeUnitsKeys.all, 'detail'] as const,
  detail: (id: number) => [...knowledgeUnitsKeys.details(), id] as const,
  search: (query: string) => [...knowledgeUnitsKeys.all, 'search', normalizeSearchQuery(query)] as const,
};

interface UseKnowledgeUnitsOptions {
  categorycode?: string;
  page?: number;
  pageSize?: number;
  searchQuery?: string;
  companyCode?: string;
  enabled?: boolean;
}

/**
 * Hook for fetching knowledge units list with optional search
 */
export function useKnowledgeUnits(options: UseKnowledgeUnitsOptions = {}) {
  const { categorycode, page = 1, pageSize = 25, searchQuery, companyCode, enabled = true } = options;

  return useQuery({
    queryKey: searchQuery
      ? knowledgeUnitsKeys.search(searchQuery)
      : knowledgeUnitsKeys.list({ categorycode, page, pageSize }),
    queryFn: async () => {
      if (searchQuery && searchQuery.trim()) {
        const results = await knowledgeBotService.searchKnowledge({
          query: searchQuery,
          maxresults: 50,
          categorycode,
          companycode: companyCode,
        });
        // Map search results to KnowledgeUnit format
        return results.map(r => ({
          id: r.knowledgeunitid,
          title: r.title,
          summary: r.summary,
          content: r.content,
          categorycode: r.categorycode,
          confidencescore: r.similarity,
          // Required fields with defaults for search results
          sourcetype: 'knowledge',
          status: 'active',
          isdeleted: false,
        } as KnowledgeUnit));
      }
      return knowledgeBotService.getKnowledgeUnits(categorycode, undefined, page, pageSize, companyCode);
    },
    enabled,
    staleTime: 30000, // Consider data fresh for 30 seconds
    gcTime: 5 * 60 * 1000, // Keep in cache for 5 minutes
    placeholderData: (previousData) => previousData, // Show stale data instantly while refetching
  });
}

/**
 * Hook for fetching a single knowledge unit
 */
export function useKnowledgeUnit(id: number, companyCode?: string, enabled = true) {
  return useQuery({
    queryKey: knowledgeUnitsKeys.detail(id),
    queryFn: () => knowledgeBotService.getKnowledgeUnitById(id, companyCode),
    enabled: enabled && id > 0,
  });
}

/**
 * Hook for searching knowledge units with built-in debounce
 */
export function useSearchKnowledge(
  query: string,
  options?: Partial<SearchKnowledgeRequest> & { debounceMs?: number }
) {
  const { debounceMs = 300, ...searchOptions } = options || {};
  const debouncedQuery = useDebounce(query, debounceMs);
  const normalizedQuery = normalizeSearchQuery(debouncedQuery);

  return useQuery({
    queryKey: knowledgeUnitsKeys.search(normalizedQuery),
    queryFn: () => knowledgeBotService.searchKnowledge({ query: debouncedQuery, maxresults: 50, ...searchOptions }),
    enabled: normalizedQuery.length > 0,
    staleTime: 60000, // Search results fresh for 1 minute
    gcTime: 5 * 60 * 1000, // Keep in cache for 5 minutes
  });
}

/**
 * Hook for saving (create/update) knowledge unit
 */
export function useSaveKnowledgeUnit() {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: (data: SaveKnowledgeUnitRequest) => knowledgeBotService.saveKnowledgeUnit(data),
    onSuccess: (_, variables) => {
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: knowledgeUnitsKeys.lists() });
      if (variables.id) {
        queryClient.invalidateQueries({ queryKey: knowledgeUnitsKeys.detail(variables.id) });
      }
      toast.success(variables.id ? 'Knowledge unit updated' : 'Knowledge unit created');
    },
    onError: (error) => {
      logger.error('useKnowledgeUnits', 'Save failed:', error);
      toast.error(t('knowledgebot.saveKnowledgeUnitFailed', 'Failed to save knowledge unit'));
    },
  });
}

/**
 * Hook for deleting knowledge unit with optimistic update
 */
export function useDeleteKnowledgeUnit(companyCode?: string) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: (id: number) => knowledgeBotService.deleteKnowledgeUnit(id, companyCode),
    onMutate: async (deletedId) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: knowledgeUnitsKeys.lists() });

      // Snapshot previous value
      const previousUnits = queryClient.getQueriesData({ queryKey: knowledgeUnitsKeys.lists() });

      // Optimistically remove from all list caches
      queryClient.setQueriesData<KnowledgeUnit[]>(
        { queryKey: knowledgeUnitsKeys.lists() },
        (old) => old?.filter((unit) => unit.id !== deletedId)
      );

      return { previousUnits };
    },
    onError: (error, _, context) => {
      // Rollback on error
      if (context?.previousUnits) {
        context.previousUnits.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
      logger.error('useKnowledgeUnits', 'Delete failed:', error);
      toast.error(t('knowledgebot.deleteKnowledgeUnitFailed', 'Failed to delete knowledge unit'));
    },
    onSuccess: () => {
      toast.success(t('knowledgebot.knowledgeUnitDeleted', 'Knowledge unit deleted'));
    },
    onSettled: () => {
      // Refetch to ensure consistency
      queryClient.invalidateQueries({ queryKey: knowledgeUnitsKeys.lists() });
    },
  });
}

/**
 * Hook for bulk deleting knowledge units with optimistic update
 */
export function useBulkDeleteKnowledgeUnits(companyCode?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: number[]) => {
      // Delete sequentially to avoid overloading the server
      const failed: number[] = [];
      for (const id of ids) {
        try {
          await knowledgeBotService.deleteKnowledgeUnit(id, companyCode);
        } catch {
          failed.push(id);
        }
      }
      if (failed.length > 0) {
        throw new Error(`Failed to delete ${failed.length} item(s)`);
      }
      return ids;
    },
    onMutate: async (deletedIds) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: knowledgeUnitsKeys.lists() });

      // Snapshot previous value
      const previousUnits = queryClient.getQueriesData({ queryKey: knowledgeUnitsKeys.lists() });

      // Optimistically remove from all list caches
      const idsSet = new Set(deletedIds);
      queryClient.setQueriesData<KnowledgeUnit[]>(
        { queryKey: knowledgeUnitsKeys.lists() },
        (old) => old?.filter((unit) => !idsSet.has(unit.id))
      );

      return { previousUnits };
    },
    onError: (error, _, context) => {
      // Rollback on error
      if (context?.previousUnits) {
        context.previousUnits.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
      logger.error('useKnowledgeUnits', 'Bulk delete failed:', error);
    },
    onSettled: () => {
      // Refetch to ensure consistency
      queryClient.invalidateQueries({ queryKey: knowledgeUnitsKeys.lists() });
    },
  });
}
