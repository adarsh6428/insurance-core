import { useQuery } from '@tanstack/react-query';
import { getQuotationInfo, parseQuotationInfo } from '@/services/applicationService';
import type { ParsedQuotationInfo } from '@/services/applicationService';
import { queryKeys } from '@/lib/queryClient';

interface UseQuotationDetailParams {
  /** Quotation ID to fetch */
  quotationId: string | null | undefined;
  /** Workflow request ID (for UW workspace filtering) */
  wfrequestid?: number;
}

/**
 * Hook to fetch and parse quotation details with caching
 * Returns parsed data ready for UI consumption
 */
export const useQuotationDetail = (params: UseQuotationDetailParams) => {
  const { quotationId, wfrequestid } = params;

  return useQuery({
    queryKey: wfrequestid
      ? [...queryKeys.quotations.detail(quotationId || ''), wfrequestid]
      : queryKeys.quotations.detail(quotationId || ''),
    queryFn: async (): Promise<ParsedQuotationInfo> => {
      if (!quotationId) {
        throw new Error('Quotation ID is required');
      }

      const response = await getQuotationInfo({
        quotationId,
        ...(wfrequestid && { filterparam: { wfrequestid } }),
      });
      return parseQuotationInfo(response);
    },
    enabled: !!quotationId, // Only fetch when quotationId exists
    staleTime: 5 * 60 * 1000, // 5 minutes - quotation data may change
    gcTime: 15 * 60 * 1000, // 15 minutes
  });
};
