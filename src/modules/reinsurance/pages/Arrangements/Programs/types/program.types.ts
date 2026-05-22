/**
 * Program Types - Type definitions for Reinsurance Programs
 */

// ============================================================================
// WIZARD STEP TYPES
// ============================================================================

export interface WizardStep {
    id: string
    title: string
    description: string
    isComplete: boolean
    hasErrors: boolean
}

// ============================================================================
// FORM DATA TYPES
// ============================================================================

export interface BasicInfoFormData {
    programCode: string
    programName: string
    programType: string
    lob: string
    lobName?: string
    riGroupCode: string
    fromEffectiveDate: string
    toEffectiveDate: string
    fromUwDate: string
    toUwDate: string
    remarks: string
    isActive: boolean
}

export interface TreatyMappingItem {
    id: string
    treatyId: string
    treatyCode: string
    treatyName: string
    treatyType: string
    treatyTypeCode: string
    treatyTypeName?: string
    sequence: number
    // Cession configuration fields
    cessionpercentage: number | null
    mincessionlimit: number | null
    maxcessionlimit: number | null
    retentionamount: number | null
    surpluslinesize: number | null
    nooflines: number | null
    retentiontype: string | null
    surplustotalcapacity: number | null
}

export interface TreatyMappingFormData {
    selectedTreatyIds: string[]
    treaties: TreatyMappingItem[]
}

// ============================================================================
// CESSION CONFIG TYPES (New Step)
// ============================================================================

export interface CessionConfigTreatyType {
    treatytypeid: string
    treatytypecode: string
    treatytypename: string
    treatycategory: string
    businesstype: string
    selectedTreaties: CessionConfigTreaty[]
    isExpanded: boolean
    /** Unique instance identifier to allow multiple instances of the same treaty type */
    instanceId?: string
}

export interface CessionConfigTreaty {
    id: string
    treatyMapId?: string // riprogramtreatymapid for updates
    treatyId: string
    treatyCode: string
    treatyName: string
    treatyTypeCode: string
    treatyTypeName: string
    sequence: number
    // Cession configuration fields
    cessionpercentage: number | null
    maxcessionlimit: number | null
    retentionamount: number | null
    surpluslinesize: number | null
    nooflines: number | null
    surplustotalcapacity: number | null
    businesstype: string
    treatytypecode: string
    // Commission overrides (multiple per treaty, one per reinsurer)
    commissionOverrides?: TreatyCommissionOverride[]
}

export interface TreatyCommissionOverride {
    id: string
    reinsurerCode: string
    reinsurerName?: string
    commissionType: 'FIXED' | 'SLIDINGSCALE'
    fixedCommissionRate: number | null
    isProfitCommission: boolean
    commissionSetups: CommissionSetup[]
}

export interface CessionConfigFormData {
    selectedTreatyTypes: CessionConfigTreatyType[]
}

export interface CessionConfigStepProps {
    formData: CessionConfigFormData
    onUpdateField: (
        field: 'selectedTreatyTypes',
        value: CessionConfigTreatyType[]
    ) => void
    errors: Record<string, string>
}

export interface CommissionOverride {
    id: string
    treatyCode: string
    reinsurerCode: string
    commissionType: 'FIXED' | 'SLIDINGSCALE'
    fixedCommissionRate: number | null
    isProfitCommission: boolean
    isActive: boolean
    commissionSetups: CommissionSetup[]
}

export interface CommissionSetup {
    id: string
    setupType: 'slidingscale' | 'profitcommission'
    commissionRate: number
    minPercentage: number
    maxPercentage: number
    slidingScaleBasis: string
    isActive: boolean
}

export interface NonProportionalTreaty {
    id: string
    treatyCode: string
    layerNumber: number | null
    aggregateDeductible: number | null
    aggregateLimit: number | null
    premiumType: string
    annualPremium: number | null
    minimumDepositPremium: number | null
    layerPremium: number | null
    rateOnLine: number | null
    noOfReinstatement: number | null
    freeReinstatement: number | null
    reinstatementPremiumPercent: number | null
}

export interface ProgramFormData {
    basicInfo: BasicInfoFormData
    treatyMapping: TreatyMappingFormData
    cessionConfig: CessionConfigFormData
    commissionOverrides: CommissionOverride[]
    nonProportionalTreaties: NonProportionalTreaty[]
}

// ============================================================================
// TREATY TYPE CODES
// ============================================================================

export type TreatyTypeCode =
    | 'QUOTASHARE'
    | 'OBLIGATORY'
    | 'NETRETENTION'
    | 'SURPLUS'
    | string

// ============================================================================
// FIELD VISIBILITY CONFIG
// ============================================================================

export interface TreatyFieldVisibility {
    showCessionPercentage: boolean
    showMaxCessionLimit: boolean
    showRetentionAmount: boolean
    showRetentionType: boolean
    showSurplusLineSize: boolean
    showNoOfLines: boolean
    showSurplusTotalCapacity: boolean
}

// ============================================================================
// HOOK RETURN TYPES
// ============================================================================

export interface UseTreatySequenceReturn {
    dragIndex: number | null
    isLoading: boolean
    handleDragStart: (index: number) => void
    handleDragEnter: (index: number) => void
    handleDragEnd: () => void
    handleUpdateTreaty: (
        index: number,
        field: keyof TreatyMappingItem,
        value: TreatyMappingItem[keyof TreatyMappingItem]
    ) => void
    getFieldVisibility: (treatyTypeCode: string) => TreatyFieldVisibility
    calculateSurplusTotalCapacity: (
        lineSize: number | null,
        lines: number | null
    ) => number | null
}

// ============================================================================
// COMPONENT PROPS
// ============================================================================

export interface BasicInfoStepProps {
    formData: BasicInfoFormData
    onUpdateField: <K extends keyof BasicInfoFormData>(
        field: K,
        value: BasicInfoFormData[K]
    ) => void
    errors: Record<string, string>
}

export interface TreatySelectionStepProps {
    formData: TreatyMappingFormData
    onUpdateField: <K extends keyof TreatyMappingFormData>(
        field: K,
        value: TreatyMappingFormData[K]
    ) => void
    errors: Record<string, string>
}

export interface TreatyValidationError {
    treatyId: string
    treatyCode: string
    fields: Record<string, string>
}

export interface TreatySequenceStepProps {
    formData: TreatyMappingFormData
    onUpdateField: <K extends keyof TreatyMappingFormData>(
        field: K,
        value: TreatyMappingFormData[K]
    ) => void
    errors: Record<string, string>
    treatyErrors?: TreatyValidationError[]
}

export interface TreatyCardProps {
    treaty: TreatyMappingItem
    index: number
    isDragging: boolean
    onDragStart: (index: number) => void
    onDragEnter: (index: number) => void
    onDragEnd: () => void
    onUpdateTreaty: (
        index: number,
        field: keyof TreatyMappingItem,
        value: TreatyMappingItem[keyof TreatyMappingItem]
    ) => void
    fieldErrors?: Record<string, string>
}

export interface ReviewStepProps {
    formData: ProgramFormData
}

export interface StepIndicatorProps {
    steps: WizardStep[]
    currentStep: number
    onStepClick?: (stepIndex: number) => void
    compact?: boolean
}

// ============================================================================
// REINSURER DETAIL TYPES
// ============================================================================

export interface SlidingScaleCommissionBand {
    fromLossRatio: number
    toLossRatio: number
    commissionRate: number
    isActive: boolean
}

export interface ProfitCommissionBand {
    fromLossRatio: number
    toLossRatio: number
    profitSharePercentage: number
    isActive: boolean
}

export interface TreatyReinsurerDetail {
    participationId?: string
    participationid?: string
    reinsurerCode: string
    reinsurerName: string
    reinsurerRole: 'LEAD' | 'FOLLOW'
    participationPercent: number
    commissionType: 'FIXED' | 'SLIDINGSCALE'
    fixedCommissionRate: number
    isProfitCommission: boolean
    brokerCode?: string
    brokerName?: string
    brokerPercentage?: number
    slidingScaleCommissions: SlidingScaleCommissionBand[]
    profitCommissionBands: ProfitCommissionBand[]
}
