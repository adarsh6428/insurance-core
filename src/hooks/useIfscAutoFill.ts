/**
 * useIfscAutoFill - Shared hook for IFSC lookup with auto-fill and field locking
 *
 * Provides consistent behavior across Receipt and Payout bank detail forms:
 * - Debounced IFSC lookup (500ms after user stops typing)
 * - Auto-fills bank name, branch, MICR from lookup result
 * - Tracks which fields were auto-filled
 * - Single unlock mechanism for all auto-filled fields
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { useIfscLookup } from './queries';

export interface IfscAutoFillState {
  /** Set of field names that were auto-filled */
  autoFilledFields: Set<string>;
  /** Whether auto-filled fields are unlocked for editing */
  isUnlocked: boolean;
  /** Whether IFSC lookup is in progress */
  isLookingUp: boolean;
}

export interface IfscAutoFillActions {
  /** Unlock all auto-filled fields for editing */
  unlock: () => void;
  /** Reset auto-fill state (call when IFSC changes significantly) */
  reset: () => void;
  /** Check if a specific field is locked */
  isFieldLocked: (fieldName: string) => boolean;
}

export interface IfscAutoFillResult {
  bankname?: string;
  branchname?: string;
  micrcode?: string;
}

export interface UseIfscAutoFillOptions {
  /** Current IFSC code value */
  ifscCode: string;
  /** Callback when auto-fill data is available */
  onAutoFill: (result: IfscAutoFillResult) => void;
  /** Debounce delay in ms (default: 500) */
  debounceMs?: number;
}

export interface UseIfscAutoFillReturn extends IfscAutoFillState, IfscAutoFillActions {}

/**
 * Hook for IFSC auto-fill with field locking
 *
 * @example
 * ```tsx
 * const { isLookingUp, autoFilledFields, isUnlocked, unlock, isFieldLocked } = useIfscAutoFill({
 *   ifscCode: formData.ifsccode,
 *   onAutoFill: (result) => {
 *     if (result.bankname) setFormData(prev => ({ ...prev, bankname: result.bankname }));
 *     if (result.branchname) setFormData(prev => ({ ...prev, branchname: result.branchname }));
 *     if (result.micrcode) setFormData(prev => ({ ...prev, micrno: result.micrcode }));
 *   },
 * });
 * ```
 */
export const useIfscAutoFill = ({
  ifscCode,
  onAutoFill,
  debounceMs = 500,
}: UseIfscAutoFillOptions): UseIfscAutoFillReturn => {
  const { lookup, isLoading: isLookingUp } = useIfscLookup();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevIfscRef = useRef<string>('');

  // Track auto-filled fields and unlock state
  const [autoFilledFields, setAutoFilledFields] = useState<Set<string>>(new Set());
  const [isUnlocked, setIsUnlocked] = useState(false);

  // Debounced IFSC lookup
  useEffect(() => {
    // Clear any pending lookup
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    // Reset state when IFSC is cleared or changed significantly
    if (ifscCode.length < 11) {
      if (prevIfscRef.current.length >= 11) {
        // IFSC was valid but now isn't - reset
        setAutoFilledFields(new Set());
        setIsUnlocked(false);
      }
      prevIfscRef.current = ifscCode;
      return;
    }

    // Skip if same IFSC (avoid re-lookup)
    if (ifscCode === prevIfscRef.current) {
      return;
    }

    // Debounced lookup when IFSC is complete (11 chars)
    debounceRef.current = setTimeout(async () => {
      const result = await lookup(ifscCode);
      if (result) {
        const newAutoFilled = new Set<string>();

        const autoFillResult: IfscAutoFillResult = {};

        if (result.bankname) {
          autoFillResult.bankname = result.bankname;
          newAutoFilled.add('bankname');
        }
        if (result.branchname) {
          autoFillResult.branchname = result.branchname;
          newAutoFilled.add('branchname');
        }
        if (result.micrcode) {
          autoFillResult.micrcode = result.micrcode;
          newAutoFilled.add('micrno');
        }

        // Call the callback with auto-fill data
        onAutoFill(autoFillResult);

        // Update state
        setAutoFilledFields(newAutoFilled);
        setIsUnlocked(false); // Lock fields after auto-fill
        prevIfscRef.current = ifscCode;
      }
    }, debounceMs);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [ifscCode, lookup, onAutoFill, debounceMs]);

  // Unlock all auto-filled fields for editing
  const unlock = useCallback(() => {
    setIsUnlocked(true);
  }, []);

  // Reset auto-fill state
  const reset = useCallback(() => {
    setAutoFilledFields(new Set());
    setIsUnlocked(false);
    prevIfscRef.current = '';
  }, []);

  // Check if a specific field is locked
  const isFieldLocked = useCallback(
    (fieldName: string) => {
      return autoFilledFields.has(fieldName) && !isUnlocked;
    },
    [autoFilledFields, isUnlocked]
  );

  return {
    autoFilledFields,
    isUnlocked,
    isLookingUp,
    unlock,
    reset,
    isFieldLocked,
  };
};

export default useIfscAutoFill;
