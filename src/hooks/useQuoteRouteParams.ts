/**
 * Quote Route Parameters Hook
 * Centralized handling of encrypted URL parameters for quote routes
 *
 * Uses AES-GCM encryption for product ID in URL.
 * Note: New application detection is handled by BaseQuoteWizard via URL
 * (no ?step param = new application).
 *
 * Usage:
 *   const { productId, lob, sublob, productName, isLoading } = useQuoteRouteParams();
 */
import { useState, useEffect } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { decryptFromUrl } from './useSecureUrl';

/**
 * Location state passed from product page (for display purposes only)
 */
interface QuoteLocationState {
  productName?: string;
  lobName?: string;
}

/**
 * Decoded quote route parameters
 */
export interface QuoteRouteParams {
  /** Line of Business code (e.g., 'ENGR', 'FIRE') */
  lob: string;
  /** Sub-LOB code (e.g., 'CAR', 'CPIP') */
  sublob: string;
  /** Decoded product ID as string */
  productId: string | undefined;
  /** Numeric product ID (if parseable) */
  productIdNum: number | undefined;
  /** Product name from navigation state */
  productName: string | undefined;
  /** LOB name from navigation state */
  lobName: string | undefined;
  /** Raw encoded product ID parameter */
  encodedProductId: string | undefined;
  /** Loading state for async decryption */
  isLoading: boolean;
}

/**
 * Hook to extract and decode quote route parameters
 * Uses AES-GCM decryption for product ID
 *
 * @example
 * // In a quote wizard component:
 * const { productId, lob, sublob, productName, isLoading } = useQuoteRouteParams();
 *
 * // Pass to BaseQuoteWizard (isNew is determined by URL step param)
 * <BaseQuoteWizard config={{ lob, sublob, productId, productName }} ... />
 */
export function useQuoteRouteParams(): QuoteRouteParams {
  const { lob, sublob, productId: encodedProductId } = useParams<{
    lob?: string;
    sublob?: string;
    productId?: string;
  }>();

  const location = useLocation();
  const locationState = location.state as QuoteLocationState | null;

  const [isLoading, setIsLoading] = useState(true);
  const [decodedProductId, setDecodedProductId] = useState<string | undefined>(undefined);

  // Decrypt product ID from URL
  useEffect(() => {
    if (!encodedProductId) {
      setDecodedProductId(undefined);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    decryptFromUrl(encodedProductId)
      .then((decoded) => {
        if (decoded !== null) {
          setDecodedProductId(String(decoded));
        } else {
          setDecodedProductId(undefined);
        }
      })
      .catch(() => {
        setDecodedProductId(undefined);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [encodedProductId]);

  // Parse numeric product ID
  const productIdNum = decodedProductId
    ? parseInt(decodedProductId, 10)
    : undefined;

  return {
    lob: lob || '',
    sublob: sublob || '',
    productId: decodedProductId,
    productIdNum: isNaN(productIdNum || NaN) ? undefined : productIdNum,
    productName: locationState?.productName,
    lobName: locationState?.lobName,
    encodedProductId,
    isLoading,
  };
}

export default useQuoteRouteParams;
