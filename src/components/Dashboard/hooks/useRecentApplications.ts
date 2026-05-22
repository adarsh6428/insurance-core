import { useMemo } from 'react';
import { formatCurrency } from '../../../constants/currency';
import type { QuotationItem } from './useDashboardStats';

export interface RecentApplication {
  id: string;
  customer: string;
  product: string;
  premium: string;
  status: string;
  date: string;
  wfrequestid?: number; // Workflow request ID for navigation
  // Navigation fields
  quotationid?: string;
  quotationgroupid?: string;
  proposalid?: string;
  prospectid?: string;
  lob?: string;
  sublob?: string;
  productid?: number;
}

/**
 * Hook to format recent applications for display
 * @param quotations - Array of quotation items from API
 * @param limit - Maximum number of applications to return (default: 5)
 */
export const useRecentApplications = (
  quotations: QuotationItem[],
  limit: number = 5
) => {
  const recentApplications = useMemo<RecentApplication[]>(() => {
    return (quotations ?? [])
      .filter((q: QuotationItem) => q?.lob?.toUpperCase() !== 'GHI')
      .slice(0, limit)
      .map((q: QuotationItem) => ({
      id: q?.quotationid ?? q?.proposalid ?? 'N/A',
      customer: q?.name ?? q?.proposername ?? q?.customerid ?? 'N/A',
      product: q?.sublob ?? q?.lob ?? 'N/A',
      premium: q?.premium ? formatCurrency(Number(q.premium)) : 'N/A',
      status: q?.journeystatus ?? (q?.decisioncomplete === 'CMPL' ? 'approved' : (q?.status ?? 'under_review')),
      date: 'N/A',
      wfrequestid: q?.wf_wfrequestid, // Map workflow request ID
      // Navigation fields
      quotationid: q?.quotationid,
      quotationgroupid: q?.quotationgroupid,
      proposalid: q?.proposalid,
      prospectid: q?.prospectid,
      lob: q?.lob,
      sublob: q?.sublob,
      productid: q?.productid,
    }));
  }, [quotations, limit]);

  return recentApplications;
};
