/**
 * useCategories - React Query hook for categories
 * Provides caching, auto-refetch, and optimistic updates
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { knowledgeBotService } from '../services';
import { toast } from '@/utils/toast';
import { useTranslation } from '@/context/LanguageContext';
import { logger } from '@/utils/logger';
import type { Category, SaveCategoryRequest } from '../types';

// Query keys
export const categoriesKeys = {
  all: ['categories'] as const,
  lists: () => [...categoriesKeys.all, 'list'] as const,
  list: (companyCode?: string) => [...categoriesKeys.lists(), { companyCode }] as const,
  details: () => [...categoriesKeys.all, 'detail'] as const,
  detail: (id: number) => [...categoriesKeys.details(), id] as const,
};

/**
 * Hook for fetching categories list
 */
export function useCategories(companyCode?: string) {
  return useQuery({
    queryKey: categoriesKeys.list(companyCode),
    queryFn: () => knowledgeBotService.getCategories(companyCode),
    staleTime: 60000, // Categories change less frequently, fresh for 1 minute
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
    placeholderData: (previousData) => previousData, // Show cached data instantly
  });
}

/**
 * Hook for saving (create/update) category
 */
export function useSaveCategory() {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: (data: SaveCategoryRequest) => knowledgeBotService.saveCategory(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: categoriesKeys.lists() });
      toast.success(variables.id ? 'Category updated' : 'Category created');
    },
    onError: (error) => {
      logger.error('useCategories', 'Save failed:', error);
      toast.error(t('knowledgebot.saveCategoryFailed', 'Failed to save category'));
    },
  });
}

/**
 * Hook for deleting category with optimistic update
 */
export function useDeleteCategory(companyCode?: string) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: (id: number) => knowledgeBotService.deleteCategory(id, companyCode),
    onMutate: async (deletedId) => {
      await queryClient.cancelQueries({ queryKey: categoriesKeys.lists() });

      const previousCategories = queryClient.getQueriesData({ queryKey: categoriesKeys.lists() });

      queryClient.setQueriesData<Category[]>(
        { queryKey: categoriesKeys.lists() },
        (old) => old?.filter((cat) => cat.id !== deletedId)
      );

      return { previousCategories };
    },
    onError: (error, _, context) => {
      if (context?.previousCategories) {
        context.previousCategories.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
      logger.error('useCategories', 'Delete failed:', error);
      toast.error(t('knowledgebot.deleteCategoryFailed', 'Failed to delete category'));
    },
    onSuccess: () => {
      toast.success(t('knowledgebot.categoryDeleted', 'Category deleted'));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: categoriesKeys.lists() });
    },
  });
}
