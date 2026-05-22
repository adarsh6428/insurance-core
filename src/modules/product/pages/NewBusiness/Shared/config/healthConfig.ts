/**
 * Health LOB Wizard Configuration
 * Defines step-to-section mappings for HLTH products (Health Edge, ProHealth Prime)
 */

import type { StepConfig, WizardConfig } from '../types/validation'

/**
 * Health wizard step configurations
 * Maps each step to its API sections for dynamic validation
 *
 * IMPORTANT: Section names MUST match the API's keywordsection values exactly:
 * - COVERAGETYPESECTION (Coverage type selection)
 * - PRODUCTINPUTSECTION (Sum assured, tenure)
 * - INSUREDSECTION (Insured repeater with category, relationship, SA, income)
 * - PROPOSERSECTION (Proposer details)
 */
export const HEALTH_STEPS: StepConfig[] = [
    {
        id: 1,
        name: 'Coverage Type',
        sections: ['COVERAGETYPESECTION'],
    },
    {
        id: 2,
        name: 'Policy & Insured Details',
        sections: ['PRODUCTINPUTSECTION', 'INSUREDSECTION'],
    },
    {
        id: 3,
        name: 'Proposer',
        sections: ['PROPOSERSECTION'],
    },
]

/**
 * Create Health wizard configuration
 */
export const createHealthWizardConfig = (productId: string): WizardConfig => ({
    lob: 'HLTH',
    sublob: 'HLTH',
    productId,
    steps: HEALTH_STEPS,
    lastValidationStep: 3,
    lastProgressStep: 3,
})

/**
 * Get step configuration by step ID
 */
export const getHealthStepConfig = (stepId: number): StepConfig | undefined => {
    return HEALTH_STEPS.find((s) => s.id === stepId)
}

/**
 * Get sections for a step
 */
export const getHealthStepSections = (stepId: number): string[] => {
    const step = HEALTH_STEPS.find((s) => s.id === stepId)
    return step?.sections || []
}
