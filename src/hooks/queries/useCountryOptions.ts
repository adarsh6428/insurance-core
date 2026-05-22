/**
 * useCountryOptions - Hook to fetch country options from API
 * Fetches from GetCountryMasterList API and formats for dropdown use
 *
 * Features:
 * - Cached for entire session (countries rarely change)
 * - Memoized dropdown options to prevent re-renders
 */
import { useMemo, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient, getSelectedConfig } from '@/utils/apiClient';
import { API_ENDPOINTS } from '@/constants/api';

// Country master DTO from API
interface CountryMasterDTO {
  countrycode: string;
  countryname: string;
  currencycode?: string;
  metadata?: string;
}

// Country option for dropdowns
export interface CountryOption {
  value: string;
  label: string;
  description?: string;
  descriptionClassName?: string;
  currencyCode?: string;
}

// Stable query key
const COUNTRY_QUERY_KEY = ['countries', 'list'] as const;

/**
 * Fetch country list from API
 */
const fetchCountries = async (): Promise<CountryOption[]> => {
  try {
    const { companycode } = getSelectedConfig();
    const response = await apiClient.post(
      API_ENDPOINTS.COMMON.GET_COUNTRY_MASTER_LIST,
      { companycode }
    );

    const data = (response as { data?: { statusCode?: number; response?: CountryMasterDTO[] } })
      ?.data?.response;

    if (!data || !Array.isArray(data) || data.length === 0) {
      console.warn('[useCountryOptions] Empty response');
      return [];
    }

    return data.map((country) => ({
      value: country.countrycode,
      label: country.countryname,
      description: country.countrycode,
      descriptionClassName: 'text-slate-400 dark:text-slate-500',
      currencyCode: country.currencycode,
    }));
  } catch (error) {
    console.error('[useCountryOptions] API error:', error);
    return [];
  }
};

/**
 * Hook to get country options for dropdowns
 * Returns formatted options ready for Select
 * Caches data for the session - countries rarely change
 */
export const useCountryOptions = () => {
  const { data, isLoading, error, isError } = useQuery({
    queryKey: COUNTRY_QUERY_KEY,
    queryFn: fetchCountries,
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchOnReconnect: false,
    retry: 2,
    retryDelay: 1000,
  });

  const countries = data || [];

  // Memoize dropdown options for Select (includes description for country code)
  const dropdownOptions = useMemo(
    () => countries.map((c) => ({
      value: c.value,
      label: c.label,
      description: c.description,
      descriptionClassName: c.descriptionClassName,
    })),
    [countries]
  );

  const getCountry = useCallback(
    (code: string) => countries.find((c) => c.value === code),
    [countries]
  );

  return {
    /** Full country data */
    countries,
    /** Loading state */
    isLoading,
    /** Error state */
    isError,
    /** Error object if any */
    error,
    /** Pre-computed dropdown options (value/label pairs) - use this for Select */
    dropdownOptions,
    /** Get full country details by code */
    getCountry,
  };
};

export default useCountryOptions;
