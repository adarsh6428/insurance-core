/**
 * Engineering LOB Wizard Configuration
 * Defines step-to-section mappings and custom validations for ENGR products (CAR, EAR)
 */

import type {
    StepConfig,
    StepValidationResult,
    WizardConfig,
} from '../types/validation'

/**
 * Engineering wizard step configurations
 * Maps each step to its API sections for dynamic validation
 */
export const ENGINEERING_STEPS: StepConfig[] = [
    {
        id: 1,
        name: 'Project Info',
        sections: ['PROJECTSECTION', 'PROJECT_INFO', 'PROJECTINFO'],
    },
    {
        id: 2,
        name: 'Site Details',
        sections: ['SITE_DETAILS', 'SITEDETAILS', 'SITE'],
    },
    {
        id: 3,
        name: 'Period',
        sections: ['PERIOD', 'POLICY_PERIOD', 'POLICYPERIOD'],
    },
    {
        id: 4,
        name: 'Coverages',
        sections: ['COVERSECTION', 'COVERAGE', 'COVERAGES'],
    },
    {
        id: 5,
        name: 'Parties',
        sections: ['PARTIES', 'PARTYSECTION', 'PRINCIPAL', 'CONTRACTOR'],
    },
    {
        id: 6,
        name: 'Risk Assessment',
        sections: ['RISK', 'RISKASSESSMENT', 'RISK_ASSESSMENT'],
    },
    {
        id: 7,
        name: 'History',
        sections: ['PREV_POLICY', 'PREVIOUSPOLICY', 'CLAIMS', 'CLAIMSHISTORY'],
    },
    {
        id: 8,
        name: 'Proposer',
        sections: ['PROPOSERSECTION', 'PROPOSER', 'INSURED'],
    },
    {
        id: 9,
        name: 'Review',
        sections: [],
        skipApiValidation: true,
    },
    {
        id: 10,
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
        id: 11,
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
            return null
        },
    },
]

/**
 * Create Engineering wizard configuration
 */
export const createEngineeringWizardConfig = (
    productId: string,
    sublob: string = 'CAR'
): WizardConfig => ({
    lob: 'ENGR',
    sublob,
    productId,
    steps: ENGINEERING_STEPS,
    lastValidationStep: 11,
    lastProgressStep: 8,
})

/**
 * Get step configuration by step ID
 */
export const getEngineeringStepConfig = (
    stepId: number
): StepConfig | undefined => {
    return ENGINEERING_STEPS.find((s) => s.id === stepId)
}

/**
 * Get sections for a step
 */
export const getEngineeringStepSections = (stepId: number): string[] => {
    const step = ENGINEERING_STEPS.find((s) => s.id === stepId)
    return step?.sections || []
}
