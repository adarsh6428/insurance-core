/**
 * usePennyDrop - Common hook for Penny Drop bank account verification
 * Verifies bank account details by making a small transaction
 */
import { useState, useCallback } from 'react';
import { getTodayApiFormat } from '@/constants/date';
// import { apiClient } from '@/utils/apiClient';
// import { API_ENDPOINTS } from '@/constants/api';

export interface PennyDropRequest {
  accountnumber: string;
  ifsccode: string;
  bankname?: string;
  branchname?: string;
}

export interface PennyDropResult {
  status: 'VRFD' | 'FAIL' | 'PEND';
  dateofexecution: string;
  message?: string;
  accountHolderName?: string;
}

interface UsePennyDropResult {
  /** Verification result */
  data: PennyDropResult | null;
  /** Loading state */
  isLoading: boolean;
  /** Error message if verification failed */
  error: string | null;
  /** Verify function - call with bank details */
  verify: (request: PennyDropRequest) => Promise<PennyDropResult | null>;
  /** Reset state */
  reset: () => void;
}

/**
 * Hook for penny drop bank account verification
 * @example
 * const { data, isLoading, verify } = usePennyDrop();
 *
 * const handleVerify = async () => {
 *   const result = await verify({
 *     accountnumber: '1234567890',
 *     ifsccode: 'HDFC0001234',
 *   });
 *   if (result?.status === 'VRFD') {
 *     // Account verified successfully
 *     setStatus(result.status);
 *     setDate(result.dateofexecution);
 *   }
 * };
 */
export const usePennyDrop = (): UsePennyDropResult => {
  const [data, setData] = useState<PennyDropResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const verify = useCallback(async (request: PennyDropRequest): Promise<PennyDropResult | null> => {
    // Validate required fields
    if (!request.accountnumber || !request.ifsccode) {
      setError('Account number and IFSC code are required');
      return null;
    }

    setIsLoading(true);
    setError(null);

    try {
      // TODO: Replace with actual penny drop API call when available
      // const response = await apiClient.post(
      //   API_ENDPOINTS.COMMON.PENNY_DROP,
      //   request,
      //   { suppressToast: true }
      // );
      // const result = response.data?.response || response.data;

      // Simulating API delay for now
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Mock successful verification
      const result: PennyDropResult = {
        status: 'VRFD',
        dateofexecution: getTodayApiFormat(),
        message: 'Account verified successfully',
      };

      setData(result);
      return result;
    } catch (err) {
      const errorMessage = 'Failed to verify bank account';
      setError(errorMessage);

      // Return failed result
      const failedResult: PennyDropResult = {
        status: 'FAIL',
        dateofexecution: getTodayApiFormat(),
        message: errorMessage,
      };
      setData(failedResult);
      return failedResult;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setData(null);
    setError(null);
    setIsLoading(false);
  }, []);

  return {
    data,
    isLoading,
    error,
    verify,
    reset,
  };
};

export default usePennyDrop;
