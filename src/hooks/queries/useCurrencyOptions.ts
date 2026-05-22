/**
 * useCurrencyOptions - Hook to fetch currency options from API
 * Fetches from GetCurrencyMasterList API and formats for dropdown use
 *
 * Features:
 * - Cached for entire session (currencies rarely change)
 * - Fallback to INR if API fails
 * - Memoized dropdown options to prevent re-renders
 */
import { useMemo, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import apiClient from '@/utils/apiClient';
import { API_ENDPOINTS } from '@/constants/api';

// Currency master DTO from API
interface CurrencyMasterDTO {
  currencyid: number;
  currencycode: string;
  currencyname: string;
  symbol: string;
  decimalplaces: number;
  isbasecurrency: boolean;
  isactive: boolean;
  sortorder: number | null;
}

// Currency option for dropdowns
export interface CurrencyOption {
  value: string;
  label: string;
  symbol: string;
  decimalPlaces: number;
  isBase: boolean;
}

// Dropdown option format
export interface DropdownOption {
  value: string;
  label: string;
}

// Stable query key
const CURRENCY_QUERY_KEY = ['currencies', 'list'] as const;

// Fallback currency when API fails
const FALLBACK_CURRENCIES: CurrencyOption[] = [
  { value: 'INR', label: 'INR - Indian Rupee', symbol: '₹', decimalPlaces: 2, isBase: true },
];

/**
 * Fetch currency list from API
 */
const fetchCurrencies = async (): Promise<CurrencyOption[]> => {
  try {
    // API returns: { data: { statusCode, response: CurrencyMasterDTO[] } }
    const response = await apiClient.post(
      API_ENDPOINTS.COMMON.GET_CURRENCY_MASTER_LIST,
      {}
    );

    // Extract data from response wrapper (API returns { data: { response: [...] } })
    const data = (response as { data?: { response?: CurrencyMasterDTO[] } })?.data?.response;

    if (!data || !Array.isArray(data) || data.length === 0) {
      console.warn('[useCurrencyOptions] Empty response, using fallback');
      return FALLBACK_CURRENCIES;
    }

    // Filter active currencies, sort by sortorder (nulls last), then map to options
    const currencies = data
      .filter((c) => c.isactive)
      .sort((a, b) => (a.sortorder ?? 999) - (b.sortorder ?? 999))
      .map((currency) => ({
        value: currency.currencycode,
        label: `${currency.currencycode} - ${currency.currencyname}`,
        symbol: currency.symbol,
        decimalPlaces: currency.decimalplaces,
        isBase: currency.isbasecurrency,
      }));

    return currencies.length > 0 ? currencies : FALLBACK_CURRENCIES;
  } catch (error) {
    console.error('[useCurrencyOptions] API error, using fallback:', error);
    return FALLBACK_CURRENCIES;
  }
};

/**
 * Hook to get currency options for dropdowns
 * Returns formatted options ready for Select
 * Caches data for the session - currencies rarely change
 */
export const useCurrencyOptions = () => {
  const { data, isLoading, error, isError } = useQuery({
    queryKey: CURRENCY_QUERY_KEY,
    queryFn: fetchCurrencies,
    staleTime: Infinity, // Never refetch automatically - currencies don't change during session
    gcTime: Infinity, // Keep in cache forever
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchOnReconnect: false,
    retry: 2, // Retry twice on failure
    retryDelay: 1000, // Wait 1 second between retries
  });

  // Use data or fallback
  const currencies = data || FALLBACK_CURRENCIES;

  // Memoize dropdown options to prevent new array on each render
  const dropdownOptions = useMemo<DropdownOption[]>(
    () => currencies.map((c) => ({ value: c.value, label: c.label })),
    [currencies]
  );

  // Memoize helper functions
  const getCurrency = useCallback(
    (code: string) => currencies.find((c) => c.value === code),
    [currencies]
  );

  const getSymbol = useCallback(
    (code: string) => currencies.find((c) => c.value === code)?.symbol || code,
    [currencies]
  );

  return {
    /** Full currency data with symbols and decimal places */
    currencies,
    /** Loading state */
    isLoading,
    /** Error state */
    isError,
    /** Error object if any */
    error,
    /** Pre-computed dropdown options (value/label pairs) - use this for Select */
    dropdownOptions,
    /** Get full currency details by code */
    getCurrency,
    /** Get currency symbol by code */
    getSymbol,
  };
};

export default useCurrencyOptions;
