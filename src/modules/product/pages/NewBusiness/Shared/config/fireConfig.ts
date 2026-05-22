/**
 * Fire LOB Wizard Configuration
 * Defines step-to-section mappings and custom validations for FIRE products (CPIP, SFSP)
 */

import type {
    StepConfig,
    StepValidationResult,
    WizardConfig,
} from '../types/validation'
import type { FireFormData } from '../types'

/**
 * Fire wizard step configurations
 * Maps each step to its API sections for dynamic validation
 *
 * IMPORTANT: Section names MUST match the API's keywordsection values exactly:
 * - POLICYBASICINFO (Policy step)
 * - RISKLOCATIONADDRESS (Mandatory location fields)
 * - FLOATERADDRESS (Floater location fields)
 * - COVERSECTION / COVERAGESECTION (Coverage flags and details)
 * - PREVIOUSPOLICYSECTION (History step)
 * - PROPOSERSECTION (Proposer details)
 */
export const FIRE_STEPS: StepConfig[] = [
    {
        id: 1,
        name: 'Policy Info',
        // API section: POLICYBASICINFO
        sections: ['POLICYBASICINFO'],
    },
    {
        id: 2,
        name: 'Locations',
        // API sections: RISKLOCATIONADDRESS, FLOATERADDRESS, COVERSECTION, COVERAGESECTION
        sections: [
            'RISKLOCATIONADDRESS',
            'FLOATERADDRESS',
            'COVERSECTION',
            'COVERAGESECTION',
        ],
        skipApiValidation: true, // Locations have custom validation (handled in LocationsStep)
        customValidation: (formData): StepValidationResult | null => {
            const fireData = formData as FireFormData
            const values = formData as unknown as Record<string, string>
            const policyType = values['POLICYTYPE'] || 'MANDATORY'

            // Check mandatory locations for MANDATORY and MANDATORY_WITH_FLOATER
            if (policyType !== 'FLOATER') {
                const mandatoryLocs =
                    fireData.locations?.filter((l) => l.type === 'mandatory') ||
                    []
                if (mandatoryLocs.length === 0) {
                    return {
                        valid: false,
                        message: 'Please add at least one mandatory location',
                        errors: new Set(['locations']),
                        fieldErrors: [
                            {
                                isValid: false,
                                keyword: 'locations',
                                message:
                                    'At least one mandatory location is required',
                            },
                        ],
                    }
                }
            }

            // Check floater locations for FLOATER and MANDATORY_WITH_FLOATER
            if (
                policyType === 'FLOATER' ||
                policyType === 'MANDATORY_WITH_FLOATER'
            ) {
                const floaterLocs =
                    fireData.locations?.filter((l) => l.type === 'floater') ||
                    []
                if (floaterLocs.length === 0) {
                    return {
                        valid: false,
                        message: 'Please add at least one floater location',
                        errors: new Set(['locations']),
                        fieldErrors: [
                            {
                                isValid: false,
                                keyword: 'locations',
                                message:
                                    'At least one floater location is required',
                            },
                        ],
                    }
                }
            }

            return null // Passed custom validation
        },
    },
    {
        id: 3,
        name: 'History',
        // API section: PREVIOUSPOLICYSECTION
        sections: ['PREVIOUSPOLICYSECTION'],
    },
    {
        id: 4,
        name: 'Proposer',
        // API section: PROPOSERSECTION
        sections: ['PROPOSERSECTION'],
    },
    {
        id: 5,
        name: 'Review',
        sections: [],
        skipApiValidation: true,
    },
    {
        id: 6,
        name: 'Payment',
        sections: [],
        skipApiValidation: true,
        customValidation: (formData): StepValidationResult | null => {
            const payment = (formData as Record<string, unknown>).payment as
                | Record<string, unknown>
                | undefined
            if (payment?.paymentStatus !== 'success') {
                return {
                    valid: false,
                    message: 'Please complete the payment before proceeding',
                    errors: new Set(['payment']),
                    fieldErrors: [
                        {
                            isValid: false,
                            keyword: 'payment',
                            message: 'Payment is required',
                        },
                    ],
                }
            }
            return null
        },
    },
    {
        id: 7,
        name: 'Documents',
        sections: [],
        skipApiValidation: true,
        customValidation: (formData): StepValidationResult | null => {
            const docs = (formData as Record<string, unknown>).documents as
                | Record<string, unknown>
                | undefined
            if (!docs?.idProof) {
                return {
                    valid: false,
                    message: 'ID Proof is required',
                    errors: new Set(['idProof']),
                    fieldErrors: [
                        {
                            isValid: false,
                            keyword: 'idProof',
                            message: 'ID Proof is required',
                        },
                    ],
                }
            }
            if (!docs?.addressProof) {
                return {
                    valid: false,
                    message: 'Address Proof is required',
                    errors: new Set(['addressProof']),
                    fieldErrors: [
                        {
                            isValid: false,
                            keyword: 'addressProof',
                            message: 'Address Proof is required',
                        },
                    ],
                }
            }
            return null
        },
    },
]

/**
 * Create Fire wizard configuration
 */
export const createFireWizardConfig = (productId: string): WizardConfig => ({
    lob: 'FIRE',
    sublob: 'CPIP',
    productId,
    steps: FIRE_STEPS,
    lastValidationStep: 7,
    lastProgressStep: 4,
})

/**
 * Get step configuration by step ID
 */
export const getFireStepConfig = (stepId: number): StepConfig | undefined => {
    return FIRE_STEPS.find((s) => s.id === stepId)
}

/**
 * Get sections for a step
 */
export const getFireStepSections = (stepId: number): string[] => {
    const step = FIRE_STEPS.find((s) => s.id === stepId)
    return step?.sections || []
}
