/**
 * Program Constants - Constants and initial values for Reinsurance Programs
 */
import type {
    BasicInfoFormData,
    CessionConfigFormData,
    ProgramFormData,
    TreatyMappingFormData,
    WizardStep,
} from './program.types'

// ============================================================================
// WIZARD STEPS
// ============================================================================

export const WIZARD_STEPS: WizardStep[] = [
    {
        id: 'basic-info',
        title: 'Basic Info',
        description: 'Program details & period',
        isComplete: false,
        hasErrors: false,
    },
    {
        id: 'cession-config',
        title: 'Cession Config',
        description: 'Configure treaty types & cession',
        isComplete: false,
        hasErrors: false,
    },
    {
        id: 'review',
        title: 'Review',
        description: 'Confirm & save',
        isComplete: false,
        hasErrors: false,
    },
]

// ============================================================================
// DROPDOWN OPTIONS
// ============================================================================

export const RETENTION_TYPE_OPTIONS = [
    { value: 'AMOUNT', label: 'Amount' },
    { value: 'PERCENTAGE', label: 'Percentage' },
]

export const PROGRAM_TYPE_OPTIONS = [
    { value: 'PROP', label: 'Proportional' },
    { value: 'NONPROP', label: 'Non Proportional' },
]

export const COMMISSION_TYPE_OPTIONS = [
    { value: 'FIXED', label: 'Fixed' },
    { value: 'SLIDINGSCALE', label: 'Sliding Scale' },
]

export const PREMIUM_TYPE_OPTIONS = [
    { value: 'flatpremium', label: 'Flat Premium' },
    { value: 'rateonline', label: 'Rate on Line' },
]

export const SLIDING_SCALE_BASIS_OPTIONS = [
    { value: 'LOSSRATIO', label: 'Loss Ratio' },
    { value: 'CLAIMSRATIO', label: 'Claims Ratio' },
]

// ============================================================================
// TREATY TYPE CODES
// ============================================================================

export const TREATY_TYPE_CODES = {
    QUOTA_SHARE: 'QUOTASHARE',
    OBLIGATORY: 'OBLIGATORY',
    NET_RETENTION: 'NETRETENTION',
    SURPLUS: 'SURPLUS',
    FAC_OBLIGATORY: 'FACOBLIGATORY',
} as const

// ============================================================================
// INITIAL VALUES
// ============================================================================

export const initialBasicInfo: BasicInfoFormData = {
    programCode: '',
    programName: '',
    programType: 'PROP',
    lob: '',
    riGroupCode: '',
    fromEffectiveDate: '',
    toEffectiveDate: '',
    fromUwDate: '',
    toUwDate: '',
    remarks: '',
    isActive: true,
}

export const initialTreatyMapping: TreatyMappingFormData = {
    selectedTreatyIds: [],
    treaties: [],
}

export const initialCessionConfig: CessionConfigFormData = {
    selectedTreatyTypes: [],
}

export const initialProgramFormData: ProgramFormData = {
    basicInfo: initialBasicInfo,
    treatyMapping: initialTreatyMapping,
    cessionConfig: initialCessionConfig,
    commissionOverrides: [],
    nonProportionalTreaties: [],
}
