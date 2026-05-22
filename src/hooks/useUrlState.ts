/**
 * useUrlState - Custom hook for URL state persistence
 *
 * Uses base64 encoding (not encryption) for non-sensitive UI state.
 * Synchronous operations ensure browser back/forward works correctly.
 */

import { useCallback, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { encodeJsonToBase64Url, decodeBase64UrlToJson } from '@/utils/encryption';

interface UseUrlStateOptions<T> {
  /** Default state when URL has no param */
  defaultState: T;
  /** URL search param name (default: 's') */
  paramName?: string;
  /** Validate and transform decoded state */
  validate?: (state: unknown) => T | null;
}

interface UseUrlStateReturn<T> {
  /** Current state (derived from URL) */
  state: T;
  /** Update state and URL atomically. Use replace=true to avoid adding history entry */
  setState: (newState: T, options?: { replace?: boolean }) => void;
}

/**
 * Hook for managing URL state (synchronous, works with browser back/forward)
 *
 * @example
 * const { state, setState } = useUrlState({
 *   defaultState: { view: 'overview', group: null },
 *   validate: (s) => isValidState(s) ? s : null,
 * });
 */
export function useUrlState<T>(options: UseUrlStateOptions<T>): UseUrlStateReturn<T> {
  const { defaultState, paramName = 's', validate } = options;
  const navigate = useNavigate();
  const location = useLocation();

  // Derive state from URL (recalculated when URL changes)
  const state = useMemo(() => {
    const searchParams = new URLSearchParams(location.search);
    const encodedState = searchParams.get(paramName);

    if (!encodedState) {
      return defaultState;
    }

    const decoded = decodeBase64UrlToJson<T>(encodedState);
    if (!decoded) {
      return defaultState;
    }

    // Validate if validator provided
    const validState = validate ? validate(decoded) : decoded;
    return validState ?? defaultState;
  }, [location.search, paramName, defaultState, validate]);

  // Update URL (which will cause state to recalculate)
  const setState = useCallback((newState: T, options?: { replace?: boolean }) => {
    const shouldReplace = options?.replace ?? false;

    // Check if returning to default state
    const isDefault = JSON.stringify(newState) === JSON.stringify(defaultState);

    if (isDefault) {
      navigate(location.pathname, { replace: shouldReplace });
    } else {
      const encoded = encodeJsonToBase64Url(newState);
      if (encoded) {
        navigate(`${location.pathname}?${paramName}=${encoded}`, { replace: shouldReplace });
      }
    }
  }, [navigate, location.pathname, paramName, defaultState]);

  return { state, setState };
}

export default useUrlState;
