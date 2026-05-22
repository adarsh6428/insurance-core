/**
 * Content Studio Hooks - Data fetching with React Query
 * Features: Smart polling, caching, mutations
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { contentStudioService, knowledgeService } from '../../../services/knowledgeBotService';
import { toast } from '@/utils/toast';
import { useTranslation } from '@/context/LanguageContext';
import type {
  ContentStudioListItem,
  ContentType,
  GenerateContentRequest,
  KnowledgeUnit,
  Category,
} from '../../../types';

// Query Keys
export const contentStudioKeys = {
  all: ['contentStudio'] as const,
  outputs: () => [...contentStudioKeys.all, 'outputs'] as const,
  outputsList: (filters: { contenttype?: string; status?: string; page?: number }) =>
    [...contentStudioKeys.outputs(), filters] as const,
  output: (id: number) => [...contentStudioKeys.all, 'output', id] as const,
  outputByUid: (uid: string) => [...contentStudioKeys.all, 'output', 'uid', uid] as const,
  statusCounts: (companycode?: string) =>
    [...contentStudioKeys.all, 'statusCounts', companycode] as const,
  contentTypes: () => [...contentStudioKeys.all, 'contentTypes'] as const,
  units: () => ['knowledgeUnits'] as const,
  unitsList: (filters: { categorycode?: string; search?: string }) =>
    [...contentStudioKeys.units(), filters] as const,
  categories: () => ['categories'] as const,
};

/**
 * Hook to fetch content outputs list with filters
 */
export function useContentOutputs(
  filters: {
    contenttype?: ContentType;
    status?: string;
    page?: number;
    pagesize?: number;
    unitid?: number;
    categorycode?: string;
    companycode?: string;
  } = {}
) {
  const { contenttype, status, page = 1, pagesize = 50, unitid, categorycode, companycode } = filters;

  return useQuery({
    queryKey: contentStudioKeys.outputsList({ contenttype, status, page }),
    queryFn: () => contentStudioService.getOutputs(contenttype, status, page, pagesize, unitid, categorycode, companycode),
    staleTime: 30 * 1000, // 30 seconds
  });
}

/**
 * Hook to fetch content outputs with smart polling for processing items
 */
export function useContentOutputsWithPolling(
  filters: {
    contenttype?: ContentType;
    status?: string;
    page?: number;
    pagesize?: number;
    unitid?: number;
    categorycode?: string;
    companycode?: string;
  } = {}
) {
  const { contenttype, status, page = 1, pagesize = 50, unitid, categorycode, companycode } = filters;

  return useQuery({
    queryKey: contentStudioKeys.outputsList({ contenttype, status, page }),
    queryFn: () => contentStudioService.getOutputs(contenttype, status, page, pagesize, unitid, categorycode, companycode),
    staleTime: 10 * 1000,
    refetchInterval: (query) => {
      // Poll every 5s if there are processing/queued items
      const data = query.state.data as ContentStudioListItem[] | undefined;
      if (data?.some((item) => item.status === 'processing' || item.status === 'queued')) {
        return 5000;
      }
      return false;
    },
  });
}

/**
 * Hook to fetch single content output by ID
 */
export function useContentOutput(id: number | null) {
  return useQuery({
    queryKey: contentStudioKeys.output(id!),
    queryFn: () => contentStudioService.getOutputById(id!),
    enabled: id !== null && id > 0,
  });
}

/**
 * Hook to fetch single content output by UID
 */
export function useContentOutputByUid(uid: string | null) {
  return useQuery({
    queryKey: contentStudioKeys.outputByUid(uid!),
    queryFn: () => contentStudioService.getOutputByUid(uid!),
    enabled: !!uid,
  });
}

/**
 * Hook to fetch status counts for dashboard
 */
export function useStatusCounts(companycode?: string) {
  return useQuery({
    queryKey: contentStudioKeys.statusCounts(companycode),
    queryFn: () => contentStudioService.getStatusCounts(companycode),
    staleTime: 60 * 1000, // 1 minute
  });
}

/**
 * Hook to fetch available content types
 */
export function useContentTypes() {
  return useQuery({
    queryKey: contentStudioKeys.contentTypes(),
    queryFn: () => contentStudioService.getContentTypes(),
    staleTime: 5 * 60 * 1000, // 5 minutes - content types rarely change
  });
}

/**
 * Hook to fetch knowledge units for selection
 */
export function useKnowledgeUnits(filters: {
  categorycode?: string;
  search?: string;
  page?: number;
  pagesize?: number;
  companycode?: string;
} = {}) {
  const { categorycode, search, page = 1, pagesize = 100, companycode } = filters;

  return useQuery({
    queryKey: contentStudioKeys.unitsList({ categorycode, search }),
    queryFn: () => knowledgeService.getKnowledgeUnits(categorycode, search, page, pagesize, companycode),
    staleTime: 60 * 1000,
  });
}

/**
 * Hook to fetch categories
 */
export function useCategories(companycode?: string) {
  return useQuery({
    queryKey: contentStudioKeys.categories(),
    queryFn: () => knowledgeService.getCategories(companycode),
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Hook to generate content
 */
export function useGenerateContent() {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: (request: GenerateContentRequest) => contentStudioService.generateContent(request),
    onSuccess: () => {
      // Invalidate outputs list to show new item
      queryClient.invalidateQueries({ queryKey: contentStudioKeys.outputs() });
      queryClient.invalidateQueries({ queryKey: contentStudioKeys.statusCounts() });
      toast.success(t('knowledgebot.contentGenerationStarted', 'Content generation started'));
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to start content generation');
    },
  });
}

/**
 * Hook to delete content output
 */
export function useDeleteContent() {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: (id: number) => contentStudioService.deleteOutput(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contentStudioKeys.outputs() });
      queryClient.invalidateQueries({ queryKey: contentStudioKeys.statusCounts() });
      toast.success(t('knowledgebot.contentDeleted', 'Content deleted'));
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete content');
    },
  });
}

/**
 * Hook to get download URL
 */
export function useDownloadUrl(id: number | null) {
  return useQuery({
    queryKey: ['downloadUrl', id],
    queryFn: () => contentStudioService.getDownloadUrl(id!),
    enabled: id !== null && id > 0,
  });
}

/**
 * Group content by knowledge unit
 */
export function groupContentByUnit(
  outputs: ContentStudioListItem[],
  units: KnowledgeUnit[]
): Map<number, { unit: KnowledgeUnit; outputs: ContentStudioListItem[] }> {
  const grouped = new Map<number, { unit: KnowledgeUnit; outputs: ContentStudioListItem[] }>();

  outputs.forEach((output) => {
    output.knowledgeunitids?.forEach((unitId) => {
      if (!grouped.has(unitId)) {
        const unit = units.find((u) => u.id === unitId);
        if (unit) {
          grouped.set(unitId, { unit, outputs: [] });
        }
      }
      grouped.get(unitId)?.outputs.push(output);
    });
  });

  return grouped;
}

/**
 * Group content by category
 */
export function groupContentByCategory(
  outputs: ContentStudioListItem[],
  units: KnowledgeUnit[],
  categories: Category[]
): Map<string, { category: Category; outputs: ContentStudioListItem[] }> {
  const grouped = new Map<string, { category: Category; outputs: ContentStudioListItem[] }>();

  outputs.forEach((output) => {
    output.knowledgeunitids?.forEach((unitId) => {
      const unit = units.find((u) => u.id === unitId);
      if (unit?.categorycode) {
        if (!grouped.has(unit.categorycode)) {
          const category = categories.find((c) => c.categorycode === unit.categorycode);
          if (category) {
            grouped.set(unit.categorycode, { category, outputs: [] });
          }
        }
        // Avoid duplicates
        const entry = grouped.get(unit.categorycode);
        if (entry && !entry.outputs.some((o) => o.id === output.id)) {
          entry.outputs.push(output);
        }
      }
    });
  });

  return grouped;
}
