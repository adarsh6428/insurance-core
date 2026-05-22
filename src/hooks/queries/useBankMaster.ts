/**
 * useBankMaster Hook
 * Fetches bank master data with pagination and search support
 */
import { useState, useCallback, useEffect } from 'react';
import { apiClient, getSelectedConfig } from '@/utils/apiClient';

export interface BankMasterItem {
  bankname?: string;
  bankcode?: string;
  ifsccode?: string;
  branchname?: string;
  [key: string]: any;
}

interface BankMasterResponse {
  result?: BankMasterItem[];
  totalcount?: number;
}

interface UseBankMasterOptions {
  pageSize?: number;
  enabled?: boolean;
  searchTerm?: string;
}

export const useBankMaster = (options: UseBankMasterOptions = {}) => {
  const { pageSize = 50, enabled = true, searchTerm = '' } = options;

  const [banks, setBanks] = useState<BankMasterItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<Error | null>(null);

  const fetchBanks = useCallback(async (pageNum: number, search: string, append = false) => {
    if (!enabled) return;

    const { companycode } = getSelectedConfig();
    if (!companycode) return;

    setIsLoading(true);
    setError(null);

    try {
      const payload: any = {
        companycode,
      };

      // Add search filter if provided
      if (search.trim()) {
        payload.filterparam = {
          bankname: search.trim(),
        };
      }

      // Add pagination
      payload.selector = [(pageNum - 1) * pageSize, pageSize];

      const response = await apiClient.post<BankMasterResponse>(
        '/common/api/GetBankMaster',
        payload
      );

      const newBanks = response.data?.result || [];

      // Sort results: prioritize banks that start with search term, then contain it
      const sortedBanks = search.trim()
        ? [...newBanks].sort((a, b) => {
            const searchLower = search.trim().toLowerCase();
            const aName = (a.bankname || '').toLowerCase();
            const bName = (b.bankname || '').toLowerCase();

            const aStartsWith = aName.startsWith(searchLower);
            const bStartsWith = bName.startsWith(searchLower);

            // Prioritize exact prefix matches
            if (aStartsWith && !bStartsWith) return -1;
            if (!aStartsWith && bStartsWith) return 1;

            // If both start with or both don't start with, sort alphabetically
            return aName.localeCompare(bName);
          })
        : newBanks;

      if (append) {
        setBanks(prev => [...prev, ...sortedBanks]);
      } else {
        setBanks(sortedBanks);
      }

      // Check if there are more results
      setHasMore(newBanks.length === pageSize);
    } catch (err) {
      setError(err as Error);
      console.error('Error fetching bank master:', err);
    } finally {
      setIsLoading(false);
    }
  }, [enabled, pageSize]);

  // Initial fetch or when search changes
  useEffect(() => {
    if (enabled) {
      setPage(1);
      fetchBanks(1, searchTerm, false);
    }
  }, [enabled, searchTerm, fetchBanks]);

  // Load more function for infinite scroll
  const loadMore = useCallback(() => {
    if (!isLoading && hasMore) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchBanks(nextPage, searchTerm, true);
    }
  }, [isLoading, hasMore, page, searchTerm, fetchBanks]);

  // Refresh function
  const refresh = useCallback(() => {
    setPage(1);
    fetchBanks(1, searchTerm, false);
  }, [searchTerm, fetchBanks]);

  return {
    banks,
    isLoading,
    hasMore,
    error,
    loadMore,
    refresh,
  };
};
