/**
 * useDocumentValidation Hook
 * React hook for document validation with state management and progress tracking
 */
import { useState, useCallback, useRef, useEffect } from 'react';
import {
  validateDocument,
  quickBlurCheck,
} from '@/services/documentValidation';
import type {
  DocumentValidationResult,
  ValidationStatus,
  DocumentTypeCode,
  ValidationConfig,
} from '@/components/ui/document-validation/types';
import { DEFAULT_VALIDATION_CONFIG } from '@/components/ui/document-validation/types';

export interface UseDocumentValidationOptions {
  /** Expected document type for validation */
  expectedType?: DocumentTypeCode;
  /** Auto-validate on file selection */
  autoValidate?: boolean;
  /** Run quick blur check before full validation */
  quickCheck?: boolean;
  /** Validation configuration */
  config?: ValidationConfig;
  /** Callback when validation completes */
  onValidationComplete?: (result: DocumentValidationResult) => void;
  /** Callback when validation fails */
  onValidationError?: (error: Error) => void;
  /** Callback for progress updates */
  onProgress?: (progress: number, stage: string) => void;
}

export interface UseDocumentValidationReturn {
  /** Current validation result */
  validationResult: DocumentValidationResult | null;
  /** Current validation status */
  status: ValidationStatus;
  /** Is validation in progress */
  isValidating: boolean;
  /** Current progress (0-100) */
  progress: number;
  /** Current progress stage description */
  progressStage: string;
  /** Validate a file */
  validate: (file: File) => Promise<DocumentValidationResult>;
  /** Quick blur check */
  checkBlur: (file: File) => Promise<{ isBlurry: boolean; score: number }>;
  /** Reset validation state */
  reset: () => void;
  /** Update extracted field value */
  updateField: (fieldKey: string, newValue: string) => void;
  /** Accept current validation */
  accept: () => void;
  /** Reject current validation */
  reject: () => void;
}

export const useDocumentValidation = (
  options: UseDocumentValidationOptions = {}
): UseDocumentValidationReturn => {
  const {
    expectedType,
    quickCheck = true,
    config = DEFAULT_VALIDATION_CONFIG,
    onValidationComplete,
    onValidationError,
    onProgress: externalOnProgress,
  } = options;

  const [validationResult, setValidationResult] = useState<DocumentValidationResult | null>(null);
  const [status, setStatus] = useState<ValidationStatus>('idle');
  const [isValidating, setIsValidating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressStage, setProgressStage] = useState('');

  // Track current validation to cancel if new one starts
  const validationRef = useRef<number>(0);
  // Track if component is mounted to prevent state updates on unmounted component
  const isMountedRef = useRef(true);

  // Cleanup on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const validate = useCallback(
    async (file: File): Promise<DocumentValidationResult> => {
      const validationId = ++validationRef.current;
      setIsValidating(true);
      setStatus('validating');
      setProgress(0);
      setProgressStage('Starting validation...');

      // Progress handler
      const handleProgress = (prog: number, stage: string) => {
        if (validationId === validationRef.current && isMountedRef.current) {
          setProgress(prog);
          setProgressStage(stage);
          externalOnProgress?.(prog, stage);
        }
      };

      try {
        // Optional quick blur check first
        if (quickCheck) {
          handleProgress(3, 'Quick quality check...');
          const blurResult = await quickBlurCheck(file);
          if (blurResult.isBlurry && blurResult.score < 25) {
            // Early rejection for very blurry images
            const result: DocumentValidationResult = {
              status: 'invalid',
              isValid: false,
              errors: [
                {
                  code: 'BLUR_DETECTED',
                  message: 'Image is too blurry. Please retake the photo.',
                  severity: 'critical',
                  suggestion: 'Ensure good lighting and hold the camera steady.',
                },
              ],
              warnings: [],
              imageQuality: {
                overallScore: blurResult.score,
                sharpness: blurResult.score,
                brightness: 50,
                contrast: 50,
                isBlurry: true,
                hasGlare: false,
                hasNoise: false,
                resolution: { width: 0, height: 0, isAdequate: true },
              },
              verificationStatus: 'rejected',
              validatedAt: new Date(),
            };

            // Only update if this is still the current validation and component is mounted
            if (validationId === validationRef.current && isMountedRef.current) {
              setValidationResult(result);
              setStatus('invalid');
              setIsValidating(false);
              setProgress(100);
              setProgressStage('Document too blurry');
              onValidationComplete?.(result);
            }
            return result;
          }
        }

        // Full validation with progress tracking
        const result = await validateDocument(file, {
          expectedType,
          config,
          onProgress: handleProgress,
        });

        // Only update if this is still the current validation and component is mounted
        if (validationId === validationRef.current && isMountedRef.current) {
          setValidationResult(result);
          setStatus(result.status);
          setIsValidating(false);
          setProgress(100);
          setProgressStage('Validation complete');
          onValidationComplete?.(result);
        }

        return result;
      } catch (error) {
        const err = error instanceof Error ? error : new Error('Validation failed');

        if (validationId === validationRef.current && isMountedRef.current) {
          setStatus('invalid');
          setIsValidating(false);
          setProgress(100);
          setProgressStage('Validation failed');
          onValidationError?.(err);
        }

        throw err;
      }
    },
    [expectedType, quickCheck, config, onValidationComplete, onValidationError, externalOnProgress]
  );

  const checkBlur = useCallback(async (file: File) => {
    return quickBlurCheck(file);
  }, []);

  const reset = useCallback(() => {
    validationRef.current++;
    setValidationResult(null);
    setStatus('idle');
    setIsValidating(false);
    setProgress(0);
    setProgressStage('');
  }, []);

  const updateField = useCallback((fieldKey: string, newValue: string) => {
    setValidationResult((prev) => {
      if (!prev || !prev.extraction) return prev;

      return {
        ...prev,
        extraction: {
          ...prev.extraction,
          fields: prev.extraction.fields.map((field) =>
            field.key === fieldKey
              ? {
                  ...field,
                  value: newValue,
                  isEdited: true,
                  originalValue: field.originalValue || field.value,
                }
              : field
          ),
        },
      };
    });
  }, []);

  const accept = useCallback(() => {
    setValidationResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        verificationStatus: 'verified',
        status: 'valid',
        isValid: true,
      };
    });
    setStatus('valid');
  }, []);

  const reject = useCallback(() => {
    setValidationResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        verificationStatus: 'rejected',
        status: 'invalid',
        isValid: false,
      };
    });
    setStatus('invalid');
  }, []);

  return {
    validationResult,
    status,
    isValidating,
    progress,
    progressStage,
    validate,
    checkBlur,
    reset,
    updateField,
    accept,
    reject,
  };
};

export default useDocumentValidation;
