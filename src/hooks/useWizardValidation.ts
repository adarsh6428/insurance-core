/**
 * useWizardValidation Hook
 *
 * Provides centralized validation logic for Quote wizards.
 * Uses the ValidationService with ProductConfig context.
 *
 * Usage:
 * const { validateStep, validateAllSteps, getStepErrors } = useWizardValidation(wizardConfig);
 */

import { useMemo, useCallback } from 'react';
import { useProductConfig } from '@/context/ProductConfigContext';
import { ValidationService, createValidationService } from '../services/validationService';
import type {
  WizardConfig,
  StepConfig,
  StepValidationResult,
  BaseFormData,
} from '@/types';

interface UseWizardValidationReturn {
  /** Validation service instance */
  validationService: ValidationService | null;
  /** Validate a single step */
  validateStep: (stepId: number, formData: BaseFormData) => StepValidationResult;
  /** Validate all steps up to a given step */
  validateAllSteps: (formData: BaseFormData, upToStep?: number) => StepValidationResult;
  /** Get step configuration by ID */
  getStepConfig: (stepId: number) => StepConfig | undefined;
  /** Check if validation service is ready */
  isReady: boolean;
  /** Get mandatory fields for a step */
  getMandatoryFields: (stepId: number) => string[];
}

/**
 * Hook for wizard validation
 */
export const useWizardValidation = (wizardConfig: WizardConfig): UseWizardValidationReturn => {
  const { config, checkFieldVisibility } = useProductConfig();

  // Create validation service when config is available
  const validationService = useMemo(() => {
    if (!config) return null;
    return createValidationService(config, checkFieldVisibility);
  }, [config, checkFieldVisibility]);

  // Get step configuration by ID
  const getStepConfig = useCallback(
    (stepId: number): StepConfig | undefined => {
      return wizardConfig.steps.find((s) => s.id === stepId);
    },
    [wizardConfig.steps]
  );

  // Validate a single step
  const validateStep = useCallback(
    (stepId: number, formData: BaseFormData): StepValidationResult => {
      if (!validationService) {
        return { valid: true, errors: new Set(), fieldErrors: [] };
      }

      const stepConfig = getStepConfig(stepId);
      if (!stepConfig) {
        return { valid: true, errors: new Set(), fieldErrors: [] };
      }

      return validationService.validateStep(stepConfig, formData as Record<string, unknown>);
    },
    [validationService, getStepConfig]
  );

  // Validate all steps up to a given step
  const validateAllSteps = useCallback(
    (formData: BaseFormData, upToStep?: number): StepValidationResult => {
      if (!validationService) {
        return { valid: true, errors: new Set(), fieldErrors: [] };
      }

      return validationService.validateAllSteps(
        wizardConfig.steps,
        formData as Record<string, unknown>,
        upToStep
      );
    },
    [validationService, wizardConfig.steps]
  );

  // Get mandatory fields for a step
  const getMandatoryFields = useCallback(
    (stepId: number): string[] => {
      if (!validationService) return [];

      const stepConfig = getStepConfig(stepId);
      if (!stepConfig) return [];

      const fields = validationService.getMandatoryFields(stepConfig);
      return fields.map((f) => f.keyword).filter((k): k is string => k != null);
    },
    [validationService, getStepConfig]
  );

  return {
    validationService,
    validateStep,
    validateAllSteps,
    getStepConfig,
    isReady: !!validationService,
    getMandatoryFields,
  };
};

export default useWizardValidation;
