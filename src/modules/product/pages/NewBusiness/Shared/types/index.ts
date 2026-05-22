/**
 * Shared types for Quote wizards across all LOBs
 *
 * NOTE: These types are now exported from @/types/quote.types.ts
 * This file re-exports them for backward compatibility within the Quote pages.
 *
 * For imports outside the Quote pages (hooks, services, components),
 * use: import { ... } from '@/types';
 */

// Re-export all quote types from the central location
export type {
    // Form data types
    SumInsuredItem,
    ClaimRecord,
    RepeaterRecord,
    ParsedPremiumData,
    BaseFormData,
    EngineeringFormData,
    FireFormData,
    FireLocation,
    HealthFormData,
    LifeFormData,
    Beneficiary,

    // Step types
    WizardStep,
    BaseStepProps,
    ReviewStepProps,

    // Document types
    UploadedDocument,
    QuoteDocuments,

    // Payment types
    PaymentDetails,

    // Validation types
    FieldValidationResult,
    StepValidationResult,
    StepConfig,
    WizardConfig,
    FieldValidationRule,
    ValidationContext,
    CustomValidator,
    StepValidationConfig,
} from '@/types'
