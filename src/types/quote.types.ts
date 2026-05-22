/**
 * Shared Quote Types
 * Types used across Quote wizards, validation, and editing components
 */

import type { UploadedDocument } from '@/components/ui/DocumentUpload'
import type { ProductKeyword } from '@/services/productConfig'
import type { ParsedPremiumData } from '@/services/quoteCalculationService'

// Re-export ParsedPremiumData for convenience
export type { ParsedPremiumData }

// ============================================================================
// Base Form Types
// ============================================================================

/** Sum Insured Item for engineering products (manual additions) */
export interface SumInsuredItem {
    id: string
    description: string
    amount: string
}

/** Claim record for history */
export interface ClaimRecord {
    id: string
    claimYear: string
    claimAmount: string
    claimType: string
    claimStatus: string
}

/** Generic repeater record - stores values by keyword */
export interface RepeaterRecord {
    id: string
    [keyword: string]: string
}

/**
 * Base form data that all LOBs share
 * All API keyword values are stored via the index signature
 */
export interface BaseFormData {
    /** Generic repeater data - keyed by repeater keyword */
    repeaters?: Record<string, RepeaterRecord[]>

    /** Documents and Payment (populated during wizard) */
    documents?: QuoteDocuments
    payment?: PaymentDetails
    premiumAmount?: number

    /** Parsed premium calculation data */
    premiumData?: ParsedPremiumData

    /** Quote/Proposal status flags */
    quotationid?: string
    proposalSubmitted?: boolean
    quoteSubmitted?: boolean

    /** Dynamic fields stored by API keyword (e.g., SUMINSURED, PROPOSERNAME) */
    [key: string]: unknown
}

/** Engineering (CAR/EAR) specific form data */
export interface EngineeringFormData extends BaseFormData {
    /** Manual sum insured items (user-added) */
    sumInsuredItems?: SumInsuredItem[]
    /** Claims history records */
    claims?: ClaimRecord[]
    /** Coverage UI state (for toggle tracking) */
    coverages?: Record<string, boolean>
    coverageData?: Record<string, Record<string, unknown>>
}

/** Fire (CPIP/SFSP) specific form data */
export interface FireFormData extends BaseFormData {
    /** Fire locations array (required, initialized as empty) */
    locations: FireLocation[]
    /** Claims history records (required, initialized as empty) */
    claims: ClaimRecord[]
}

/** Beneficiary record for Life insurance */
export interface Beneficiary {
    id: string
    /** Beneficiary name */
    name: string
    /** Relationship to proposer */
    relationship: string
    /** Date of birth */
    dateOfBirth: string
    /** Nominee share percentage */
    nomineeShare: string
    /** Contact number */
    contactNumber?: string
    /** Is minor flag (auto-calculated from DOB) */
    isMinor?: boolean
    /** Appointee name (mandatory if nominee is minor) */
    appointeeName?: string
    /** Appointee relationship to nominee */
    appointeeRelationship?: string
    /** Appointee date of birth (must be 18+ years old) */
    appointeeDateOfBirth?: string
    /** Appointee contact number */
    appointeeContactNumber?: string
}

/** Health (Health Edge, ProHealth Prime) specific form data */
export interface HealthFormData extends BaseFormData {
    // Health uses repeaters for insured members — no custom arrays needed
}

/** Life (ULIP, Term, Endowment) specific form data */
export interface LifeFormData extends BaseFormData {
    /** Beneficiaries/Nominees array */
    beneficiaries: Beneficiary[]
    /** Claims history records */
    claims: ClaimRecord[]
    /** Coverage selection state */
    coverages?: Record<string, boolean>
    /** Coverage field data */
    coverageData?: Record<string, string | Record<string, unknown>>
}

export interface FireLocation {
    id: string
    type: 'mandatory' | 'floater'
    address: string
    city: string
    state: string
    pincode: string
    coverages: Record<string, boolean>
    /** Stores all coverage field values, addon flags, and repeater arrays */
    coverageData: Record<
        string,
        string | Record<string, unknown> | Array<Record<string, string>>
    >
}

// ============================================================================
// Step Configuration Types
// ============================================================================

/** Step configuration for wizard UI */
export interface WizardStep {
    id: number
    name: string
    icon: React.ComponentType<{ className?: string }>
    section?: string // API section name for this step
}

/** Common props for all wizard step components */
export interface BaseStepProps<T extends BaseFormData = BaseFormData> {
    formData: T
    updateFormData: (updates: Partial<T>) => void
    /** Set of field keywords that have validation errors */
    errorFields?: Set<string>
    /** Read-only mode for review display */
    readOnly?: boolean
}

/** Props for Review step (extends base with edit callback) */
export interface ReviewStepProps<
    T extends BaseFormData = BaseFormData,
> extends BaseStepProps<T> {
    /** Callback to navigate to a specific step for editing */
    onEditStep: (stepIndex: number) => void
}

// ============================================================================
// Document Types
// ============================================================================

export type { UploadedDocument }

export interface QuoteDocuments {
    [key: string]: UploadedDocument[] | undefined
}

// ============================================================================
// Payment Types
// ============================================================================

export interface PaymentDetails {
    transactionId?: string
    paymentStatus?: 'pending' | 'success' | 'failed' | ''
    cardNumber?: string
    cardHolderName?: string
    expiryMonth?: string
    expiryYear?: string
    cvv?: string
    bankName?: string
    upiId?: string
    chequeNumber?: string
    chequeDate?: string
    bankAccountNumber?: string
    ifscCode?: string
}

// ============================================================================
// Validation Types
// ============================================================================

/** Validation result for a single field */
export interface FieldValidationResult {
    isValid: boolean
    message?: string
    keyword: string
}

/** Validation result for a step */
export interface StepValidationResult {
    valid: boolean
    message?: string
    errors: Set<string>
    fieldErrors: FieldValidationResult[]
}

/** Step configuration with section mappings */
export interface StepConfig {
    id: number
    name: string
    /** API section names for this step */
    sections: string[]
    /** Custom validation function (for non-API-driven validation like locations) */
    customValidation?: (
        formData: BaseFormData,
        config: WizardConfig
    ) => StepValidationResult | null
    /** Skip API validation for this step */
    skipApiValidation?: boolean
}

/** Wizard configuration */
export interface WizardConfig {
    lob: string
    sublob: string
    productId: string
    steps: StepConfig[]
    /** Last step that requires validation (e.g., before Review) */
    lastValidationStep: number
    /** Last step shown in progress bar */
    lastProgressStep: number
}

/** Field validation rule from API */
export interface FieldValidationRule {
    keyword: string
    caption: string
    ismandatory: boolean
    keywordtype: string
    keyworddatatype?: string
    minlength?: number
    maxlength?: number
    keyminvalue?: number
    keymaxvalue?: number
    regex?: string
    defaultuibehavior?: string
}

/** Validation context passed to validators */
export interface ValidationContext {
    formData: Record<string, unknown>
    field: ProductKeyword
    allFields: ProductKeyword[]
    checkFieldVisibility: (
        keyword: string,
        formData: Record<string, string>
    ) => boolean
}

/** Custom validator function type */
export type CustomValidator = (
    value: unknown,
    context: ValidationContext
) => FieldValidationResult

/** Step validation configuration */
export interface StepValidationConfig {
    stepId: number
    sections: string[]
    customValidators?: Record<string, CustomValidator>
    customValidation?: (formData: BaseFormData) => StepValidationResult | null
}
