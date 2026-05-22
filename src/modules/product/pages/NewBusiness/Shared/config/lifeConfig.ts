/**
 * Life LOB Wizard Configuration
 * Defines step-to-section mappings, custom validations, and sub-LOB overrides
 * for LIFE products (ILAP, PAR, ULIP, TERM, ANNUITY, LIFE_OTHR, NONPAR)
 *
 * Follows the same pattern as engineeringConfig.ts / fireConfig.ts
 */

import type {
    StepConfig,
    StepValidationResult,
    WizardConfig,
} from '../types/validation'
import type { LifeFormData, Beneficiary } from '../types'
import { isFundLinkedSubLob } from '@/constants/lobConstants'

// ============================================================================
// Sub-LOB Types & Constants
// ============================================================================

/** All supported Life sub-LOB codes */
export type LifeSubLob =
    | 'ILAP'
    | 'PAR'
    | 'ULIP'
    | 'TERM'
    | 'ANNUITY'
    | 'LIFE_OTHR'
    | 'NONPAR'

/** Sub-step codes for Coverage step tabs */
export const SUB_STEP_COVERAGE = 'coverage'
export const SUB_STEP_FUND = 'fund'
export const SUB_STEP_RIDERS = 'riders'

// ============================================================================
// Coverage Step Sub-LOB Overrides
// ============================================================================

/** Per-sub-LOB coverage step section configuration */
export interface CoverageStepOverride {
    /** Tab identifiers for the coverage step */
    subSteps: string[]
    /** Section-to-tab mapping for per-tab validation */
    subStepSections: Record<string, string[]>
    /** All sections for this sub-LOB's coverage step */
    sections: string[]
}

/** ULIP/ILAP coverage config — linked products with fund allocation */
const LINKED_COVERAGE_CONFIG: CoverageStepOverride = {
    subSteps: [SUB_STEP_COVERAGE, SUB_STEP_FUND, SUB_STEP_RIDERS],
    subStepSections: {
        [SUB_STEP_COVERAGE]: [
            'COVERAGESECTION',
            'ADDITIONALSECTION',
            'PREMIUMSECTION',
        ],
        [SUB_STEP_FUND]: ['INVESTMENTSECTION', 'FUNDSTRATEGY'],
        [SUB_STEP_RIDERS]: ['RIDERS'],
    },
    sections: [
        'COVERAGESECTION',
        'ADDITIONALSECTION',
        'INVESTMENTSECTION',
        'FUNDSTRATEGY',
        'PREMIUMSECTION',
        'RIDERS',
    ],
}

/** Standard coverage config — no fund allocation, coverage + riders tabs */
const STANDARD_COVERAGE_CONFIG: CoverageStepOverride = {
    subSteps: [SUB_STEP_COVERAGE, SUB_STEP_RIDERS],
    subStepSections: {
        [SUB_STEP_COVERAGE]: [
            'COVERAGESECTION',
            'ADDITIONALSECTION',
            'PREMIUMSECTION',
        ],
        [SUB_STEP_RIDERS]: ['RIDERS'],
    },
    sections: [
        'COVERAGESECTION',
        'ADDITIONALSECTION',
        'PREMIUMSECTION',
        'RIDERS',
    ],
}

/**
 * Per-sub-LOB coverage step overrides
 * Controls tab structure and section mappings for the Coverage step
 * API controls which fields appear within each section
 */
const COVERAGE_OVERRIDES: Record<string, CoverageStepOverride> = {
    // Linked products — 3 tabs: Coverage | Fund | Riders
    ULIP: LINKED_COVERAGE_CONFIG,
    ILAP: LINKED_COVERAGE_CONFIG,

    // Participating — coverage + bonus/participation sections
    PAR: {
        subSteps: [SUB_STEP_COVERAGE, SUB_STEP_RIDERS],
        subStepSections: {
            [SUB_STEP_COVERAGE]: [
                'COVERAGESECTION',
                'ADDITIONALSECTION',
                'PARTICIPATIONSECTION',
                'BONUSSECTION',
                'PREMIUMSECTION',
            ],
            [SUB_STEP_RIDERS]: ['RIDERS'],
        },
        sections: [
            'COVERAGESECTION',
            'ADDITIONALSECTION',
            'PARTICIPATIONSECTION',
            'BONUSSECTION',
            'PREMIUMSECTION',
            'RIDERS',
        ],
    },

    // Non-Participating — standard coverage without participation or investment
    NONPAR: STANDARD_COVERAGE_CONFIG,

    // Term — minimal coverage, no investment
    TERM: {
        subSteps: [SUB_STEP_COVERAGE, SUB_STEP_RIDERS],
        subStepSections: {
            [SUB_STEP_COVERAGE]: ['COVERAGESECTION', 'PREMIUMSECTION'],
            [SUB_STEP_RIDERS]: ['RIDERS'],
        },
        sections: ['COVERAGESECTION', 'PREMIUMSECTION', 'RIDERS'],
    },

    // Annuity — coverage + annuity/payout options
    ANNUITY: {
        subSteps: [SUB_STEP_COVERAGE, SUB_STEP_RIDERS],
        subStepSections: {
            [SUB_STEP_COVERAGE]: [
                'COVERAGESECTION',
                'ANNUITYSECTION',
                'PAYOUTOPTIONS',
                'PREMIUMSECTION',
            ],
            [SUB_STEP_RIDERS]: ['RIDERS'],
        },
        sections: [
            'COVERAGESECTION',
            'ANNUITYSECTION',
            'PAYOUTOPTIONS',
            'PREMIUMSECTION',
            'RIDERS',
        ],
    },

    // Other — generic catch-all
    LIFE_OTHR: STANDARD_COVERAGE_CONFIG,
}

// ============================================================================
// Step Configurations (same shape as ENGINEERING_STEPS / FIRE_STEPS)
// ============================================================================

/**
 * Life wizard step configurations
 * Maps each step to its API sections for dynamic validation
 *
 * Section names MUST match the API's keywordsection values exactly
 */
export const LIFE_STEPS: StepConfig[] = [
    {
        id: 1,
        name: 'Proposer',
        sections: ['PROPOSERSECTION', 'LIFEASSURED'],
    },
    {
        id: 2,
        name: 'Coverage',
        // Default sections (all possible) — sub-LOB overrides narrow this via getCoverageOverride()
        sections: [
            'COVERAGESECTION',
            'ADDITIONALSECTION',
            'INVESTMENTSECTION',
            'FUNDSTRATEGY',
            'PREMIUMSECTION',
            'RIDERS',
        ],
    },
    {
        id: 3,
        name: 'Beneficiary',
        sections: ['BENEFICIARYSECTION', 'NOMINEESECTION'],
        customValidation: (formData): StepValidationResult | null => {
            const lifeData = formData as LifeFormData

            // At least one beneficiary required
            if (
                !lifeData.beneficiaries ||
                lifeData.beneficiaries.length === 0
            ) {
                return {
                    valid: false,
                    message: 'At least one beneficiary is required',
                    errors: new Set(['beneficiaries']),
                    fieldErrors: [
                        {
                            isValid: false,
                            keyword: 'beneficiaries',
                            message: 'At least one beneficiary is required',
                        },
                    ],
                }
            }

            // Total nominee share must equal 100%
            const totalShare = lifeData.beneficiaries.reduce(
                (sum: number, b: Beneficiary) => {
                    return sum + (parseFloat(b.nomineeShare) || 0)
                },
                0
            )
            if (Math.abs(totalShare - 100) > 0.01) {
                return {
                    valid: false,
                    message: 'Total nominee share must equal 100%',
                    errors: new Set(['nomineeShare']),
                    fieldErrors: [
                        {
                            isValid: false,
                            keyword: 'nomineeShare',
                            message: 'Total nominee share must equal 100%',
                        },
                    ],
                }
            }

            // Validate appointee for minor nominees
            for (const beneficiary of lifeData.beneficiaries) {
                if (beneficiary.isMinor) {
                    if (
                        !beneficiary.appointeeName ||
                        !beneficiary.appointeeRelationship ||
                        !beneficiary.appointeeDateOfBirth
                    ) {
                        return {
                            valid: false,
                            message:
                                'Appointee details are required for minor nominees',
                            errors: new Set(['appointeeName']),
                            fieldErrors: [
                                {
                                    isValid: false,
                                    keyword: 'appointeeName',
                                    message:
                                        'Appointee details are required for minor nominees',
                                },
                            ],
                        }
                    }
                }
            }

            return null
        },
    },
    {
        id: 4,
        name: 'History',
        sections: ['PREVIOUSPOLICYSECTION', 'MEDICALHISTORY'],
    },
    {
        id: 5,
        name: 'Terms',
        sections: [],
        skipApiValidation: true,
    },
    {
        id: 6,
        name: 'Documents',
        sections: [],
        skipApiValidation: true,
    },
    {
        id: 7,
        name: 'Review',
        sections: [],
        skipApiValidation: true,
    },
    {
        id: 8,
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
        id: 9,
        name: 'Policy Issued',
        sections: [],
        skipApiValidation: true,
    },
]

// ============================================================================
// Wizard Config Factory (same pattern as createEngineeringWizardConfig)
// ============================================================================

/**
 * Create Life wizard configuration
 */
export const createLifeWizardConfig = (
    productId: string,
    sublob: string = 'ULIP'
): WizardConfig => ({
    lob: 'LIFE',
    sublob,
    productId,
    steps: LIFE_STEPS,
    lastValidationStep: 9,
    lastProgressStep: 4,
})

/**
 * Get step configuration by step ID
 */
export const getLifeStepConfig = (stepId: number): StepConfig | undefined => {
    return LIFE_STEPS.find((s) => s.id === stepId)
}

/**
 * Get sections for a step
 */
export const getLifeStepSections = (stepId: number): string[] => {
    const step = LIFE_STEPS.find((s) => s.id === stepId)
    return step?.sections || []
}

// ============================================================================
// Sub-LOB Helpers
// ============================================================================

/**
 * Check if sub-LOB has fund allocation feature (linked products: ULIP, ILAP)
 * Used by CoverageStep to determine if fund allocation UI should be shown
 */
export const hasFundAllocation = (sublob: string | undefined): boolean => {
    return isFundLinkedSubLob(sublob)
}

/**
 * Get coverage step override for a specific sub-LOB
 * Returns section/tab configuration for the Coverage step
 * Returns undefined if no override exists (falls back to default sections)
 */
export const getCoverageOverride = (
    sublob: string | undefined
): CoverageStepOverride | undefined => {
    if (!sublob) return undefined
    return COVERAGE_OVERRIDES[sublob.toUpperCase()]
}
