/**
 * useCustomerSearch Hook
 * Fetches customer data from GetAllCustomerInfo API with pagination and search support
 * Used for Customer autocomplete in Account Holder fields
 */
import { useState, useCallback, useEffect, useRef } from 'react';
import { apiClient } from '@/utils/apiClient';

export interface CustomerItem {
  customerid?: string;
  basicdetails?: {
    title?: string;
    firstname?: string;
    middlename?: string;
    lastname?: string;
    fullname?: string;
    customertype?: string;
    holdingtype?: string | null;
  };
  [key: string]: any;
}

interface CustomerResponse {
  statusCode?: number;
  statusMsg?: string;
  response?: CustomerItem[];
  message?: any[];
}

interface UseCustomerSearchOptions {
  searchField: 'customerid' | 'fullname';
  searchTerm: string;
  pageSize?: number;
  enabled?: boolean;
}

export const useCustomerSearch = (options: UseCustomerSearchOptions) => {
  const {
    searchField,
    searchTerm,
    pageSize = 20,
    enabled = true,
  } = options;

  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(0);
  const [error, setError] = useState<Error | null>(null);
  const isFetchingRef = useRef(false);

  const fetchCustomers = useCallback(
    async (pageNum: number, search: string, append = false) => {
      if (!enabled || isFetchingRef.current) {
        return;
      }

      isFetchingRef.current = true;
      setIsLoading(true);
      setError(null);

      try {
        const trimmedSearch = search.trim();
        const startFrom = pageNum * pageSize;
        const payload: Record<string, unknown> = {
          filterparam: {
            isdeleted: false,
            STARTFROM: startFrom,
            NOOFRECORD: pageSize,
          },
          inforequired: {
            BASICDETAILS: '',
          },
        };

        if (trimmedSearch) {
          if (searchField === 'customerid') {
            (payload.filterparam as Record<string, unknown>).CUSTID = trimmedSearch;
          } else if (searchField === 'fullname') {
            (payload.filterparam as Record<string, unknown>).CUSTNAME = trimmedSearch;
          }
        }

        const response = await apiClient.post<CustomerResponse>(
          '/customer/api/GetAllCustomerInfo',
          payload
        );

        const newCustomers = response.data?.response || [];

        if (append) {
          setCustomers((prev) => [...prev, ...newCustomers]);
        } else {
          setCustomers(newCustomers);
        }

        setHasMore(newCustomers.length === pageSize);
      } catch (err) {
        setError(err as Error);
        console.error('Error fetching customer data:', err);
      } finally {
        isFetchingRef.current = false;
        setIsLoading(false);
      }
    },
    [enabled, searchField, pageSize]
  );

  // Initial fetch or when search term changes
  useEffect(() => {
    if (enabled) {
      // Reset guard so a fresh search is not blocked by an in-flight request
      isFetchingRef.current = false;
      setPage(0);
      fetchCustomers(0, searchTerm, false);
    }
  }, [enabled, searchTerm, searchField, fetchCustomers]);

  // Load more function for infinite scroll
  const loadMore = useCallback(() => {
    if (!isLoading && hasMore) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchCustomers(nextPage, searchTerm, true);
    }
  }, [isLoading, hasMore, page, searchTerm, fetchCustomers]);

  // Refresh function
  const refresh = useCallback(() => {
    setPage(0);
    fetchCustomers(0, searchTerm, false);
  }, [searchTerm, fetchCustomers]);

  return {
    customers,
    isLoading,
    hasMore,
    error,
    loadMore,
    refresh,
  };
};
