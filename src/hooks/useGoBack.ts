/**
 * useGoBack - Hook for context-aware navigation back with fallback
 * - In edit mode (/edit/{id}): navigates to details page
 * - Otherwise: uses browser history or falls back to specified path
 */
import { useCallback } from 'react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';

/**
 * Returns a goBack function that navigates intelligently based on context
 *
 * @param fallbackPath - Path to navigate to if no history (defaults to '/')
 * @param options - Additional options for context-aware navigation
 * @param options.detailsPathPattern - Pattern for details page (e.g., '/banking/receipts/:id')
 *                                      Use :id placeholder for the ID parameter
 * @returns goBack function
 *
 * @example
 * // Simple usage - goes back or to fallback
 * const goBack = useGoBack('/banking/receipts');
 *
 * @example
 * // Context-aware - in edit mode, goes to details page
 * const goBack = useGoBack('/banking/receipts', {
 *   detailsPathPattern: '/banking/receipts/:id'
 * });
 * // On /banking/receipts/edit/ABC123 → goes to /banking/receipts/ABC123
 * // On /banking/receipts/new → goes back or to /banking/receipts
 */
export function useGoBack(
  fallbackPath: string = '/',
  options?: {
    detailsPathPattern?: string;
  }
) {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();

  const goBack = useCallback(() => {
    // Check if we're in edit mode and detailsPathPattern is provided
    if (options?.detailsPathPattern && location.pathname.includes('/edit/')) {
      // Extract ID from params (works with any param name: id, receiptId, cashDepositId, etc.)
      const id = Object.values(params).find(value => value); // Get first non-empty param value

      if (id) {
        // Build details path by replacing :id placeholder
        const detailsPath = options.detailsPathPattern.replace(':id', id);
        navigate(detailsPath, { replace: true });
        return;
      }
    }

    // React Router v6 tracks navigation index in history.state.idx
    // If idx > 0, there are entries to go back to within this session
    const historyState = window.history.state;
    const canGoBack = historyState && typeof historyState.idx === 'number' && historyState.idx > 0;

    if (canGoBack) {
      navigate(-1);
    } else {
      navigate(fallbackPath, { replace: true });
    }
  }, [navigate, fallbackPath, location.pathname, params, options?.detailsPathPattern]);

  return goBack;
}

export default useGoBack;
