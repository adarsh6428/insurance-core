/**
 * useUserMasterSearch Hook
 * Fetches user master data with pagination and search support
 * Used for autocomplete dropdowns in Account Holder fields
 */
import { useState, useCallback, useEffect } from 'react';
import { apiClient } from '@/utils/apiClient';

export interface UserMasterItem {
  userid?: string;
  username?: string;
  firstname?: string;
  lastname?: string;
  rolecode?: string;
  email?: string;
  mobile?: string;
  status?: string;
  [key: string]: any;
}

interface UserMasterResponse {
  userdata?: UserMasterItem[];
  result?: UserMasterItem[];
  totalcount?: number;
  response?: {
    userdata?: UserMasterItem[];
    result?: UserMasterItem[];
    totalcount?: number;
  };
}

interface UseUserMasterSearchOptions {
  searchField: 'userid' | 'username';
  searchTerm: string;
  roleCode?: string;
  pageSize?: number;
  enabled?: boolean;
}

export const useUserMasterSearch = (options: UseUserMasterSearchOptions) => {
  const {
    searchField,
    searchTerm,
    roleCode = '',
    pageSize = 10,
    enabled = true,
  } = options;

  const [users, setUsers] = useState<UserMasterItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(0);
  const [error, setError] = useState<Error | null>(null);

  // Get logged user ID from auth store
  const loggedUserID = '8816'; // Hardcoded as per requirement

  const fetchUsers = useCallback(
    async (pageNum: number, search: string, append = false) => {
      if (!enabled) {
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const payload: any = {
          pageName: 'HIRING',
          stageCode: 'ALL',
          pageIndex: pageNum.toString(),
          pageSize: pageSize.toString(),
          loggedUserID: loggedUserID,
          rolecode: roleCode,
        };

        // Add search field dynamically if search term is provided
        if (search.trim()) {
          payload[searchField] = search.trim();
        }

        const response = await apiClient.post<UserMasterResponse>(
          '/usermanagement/api/GetALLUserMaster',
          payload
        );

        // Handle both wrapped (response.response.userdata) and unwrapped (response.userdata) formats
        const responseData = response.data?.response || response.data;
        const newUsers = responseData?.userdata || responseData?.result || [];

        if (append) {
          setUsers((prev) => [...prev, ...newUsers]);
        } else {
          setUsers(newUsers);
        }

        // Check if there are more results
        // Only continue if we got a FULL page - if less than pageSize, we've reached the end
        setHasMore(newUsers.length === pageSize);
      } catch (err) {
        setError(err as Error);
        console.error('Error fetching user master:', err);
      } finally {
        setIsLoading(false);
      }
    },
    [enabled, searchField, roleCode, pageSize, loggedUserID]
  );

  // Initial fetch or when search term changes
  useEffect(() => {
    if (enabled) {
      // Fetch with or without search term (allows initial load with empty search)
      setPage(0);
      fetchUsers(0, searchTerm, false);
    }
  }, [enabled, searchTerm, searchField, roleCode, fetchUsers]);

  // Load more function for infinite scroll
  const loadMore = useCallback(() => {
    if (!isLoading && hasMore && searchTerm.trim()) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchUsers(nextPage, searchTerm, true);
    }
  }, [isLoading, hasMore, page, searchTerm, fetchUsers]);

  // Refresh function
  const refresh = useCallback(() => {
    if (searchTerm.trim()) {
      setPage(0);
      fetchUsers(0, searchTerm, false);
    }
  }, [searchTerm, fetchUsers]);

  return {
    users,
    isLoading,
    hasMore,
    error,
    loadMore,
    refresh,
  };
};
