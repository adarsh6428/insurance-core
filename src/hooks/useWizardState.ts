/**
 * useWizardState - Production-grade wizard state management
 *
 * Industry-standard pattern used by Shopify, Stripe, banking apps:
 * - Step is stored in URL (?step=3) - survives refresh, works with back button
 * - Form data is stored in sessionStorage - too large for URL
 * - No location.state hacks needed
 *
 * Benefits:
 * - Refresh works automatically (step is in URL)
 * - Browser back/forward works perfectly
 * - Debuggable (just look at URL)
 * - Shareable/bookmarkable
 * - Clean, no workarounds
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { logger } from '@/utils/logger';

export interface WizardStateConfig {
  /** Unique key for sessionStorage (e.g., 'wizard_ENGR_CAR_40002') */
  storageKey: string;
  /** Total number of steps for validation */
  totalSteps: number;
  /** Initial form data when starting fresh */
  initialFormData: Record<string, unknown>;
}

export interface WizardState<T> {
  /** Current step number (from URL) */
  currentStep: number;
  /** Form data (from sessionStorage) */
  formData: T;
  /** Whether this is a new application (no step in URL) */
  isNew: boolean;
  /** Navigate to a specific step */
  goToStep: (step: number) => void;
  /** Go to next step */
  nextStep: () => void;
  /** Go to previous step */
  prevStep: () => void;
  /** Update form data (auto-persists to sessionStorage) */
  updateFormData: (updates: Partial<T>) => void;
  /** Reset wizard to step 1 with fresh data */
  reset: () => void;
}

/**
 * Hook for managing wizard state with URL-based step tracking
 *
 * @example
 * const { currentStep, formData, goToStep, updateFormData } = useWizardState({
 *   storageKey: 'wizard_ENGR_CAR_40002',
 *   totalSteps: 12,
 *   initialFormData: { name: '', email: '' }
 * });
 */
export function useWizardState<T extends Record<string, unknown>>(
  config: WizardStateConfig
): WizardState<T> {
  const { storageKey, totalSteps, initialFormData } = config;
  const [searchParams, setSearchParams] = useSearchParams();

  // Track if we've initialized (to avoid double processing in StrictMode)
  const initializedRef = useRef(false);

  // Get step from URL - no step param means new application
  const stepParam = searchParams.get('step');
  const isNew = !stepParam;

  // Parse and validate step from URL
  const getValidStep = useCallback((param: string | null): number => {
    if (!param) return 1;
    const step = parseInt(param, 10);
    if (isNaN(step) || step < 1 || step > totalSteps) return 1;
    return step;
  }, [totalSteps]);

  const currentStep = getValidStep(stepParam);

  // Initialize form data from sessionStorage or use initial
  const [formData, setFormData] = useState<T>(() => {
    // New application - clear storage and use initial data
    if (isNew) {
      sessionStorage.removeItem(storageKey);
      return initialFormData as T;
    }

    // Existing session - try to load from storage
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.formData) {
          return parsed.formData as T;
        }
      }
    } catch (e) {
      logger.warn('useWizardState', 'Failed to load form data', e);
    }
    return initialFormData as T;
  });

  // Set initial step in URL for new applications (after first render)
  useEffect(() => {
    if (isNew && !initializedRef.current) {
      initializedRef.current = true;
      // Set step=1 in URL to mark as "in progress"
      setSearchParams({ step: '1' }, { replace: true });
    }
  }, [isNew, setSearchParams]);

  // Persist form data to sessionStorage whenever it changes
  useEffect(() => {
    if (!isNew || initializedRef.current) {
      try {
        sessionStorage.setItem(storageKey, JSON.stringify({
          formData: formData,
          lastUpdated: Date.now()
        }));
      } catch (e) {
        logger.warn('useWizardState', 'Failed to persist form data', e);
      }
    }
  }, [storageKey, formData, isNew]);

  // Navigation functions
  const goToStep = useCallback((step: number) => {
    if (step >= 1 && step <= totalSteps) {
      setSearchParams({ step: String(step) }, { replace: true });
    }
  }, [totalSteps, setSearchParams]);

  const nextStep = useCallback(() => {
    if (currentStep < totalSteps) {
      goToStep(currentStep + 1);
    }
  }, [currentStep, totalSteps, goToStep]);

  const prevStep = useCallback(() => {
    if (currentStep > 1) {
      goToStep(currentStep - 1);
    }
  }, [currentStep, goToStep]);

  // Update form data
  const updateFormData = useCallback((updates: Partial<T>) => {
    setFormData(prev => ({ ...prev, ...updates }));
  }, []);

  // Reset wizard
  const reset = useCallback(() => {
    sessionStorage.removeItem(storageKey);
    setFormData(initialFormData as T);
    setSearchParams({}, { replace: true }); // Remove step param
  }, [storageKey, initialFormData, setSearchParams]);

  return {
    currentStep,
    formData,
    isNew,
    goToStep,
    nextStep,
    prevStep,
    updateFormData,
    reset
  };
}

export default useWizardState;
