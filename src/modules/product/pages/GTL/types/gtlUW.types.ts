// =============================================================================
// GTL Underwriter Review Panel — Type Definitions
// =============================================================================

/** Pricing method — values match backend DB calcmethod names */
export type GTLPricingMethod =
    | 'RATEPERMILLE'
    | 'AGEBANDRATING'
    | 'EXPERIENCERATING'
    | 'OCCUPATIONRATING'

export type GTLLoadingCategory =
    | 'cover'
    | 'risk'
    | 'commercial'
    | 'adjustment'
    | 'method'

export interface IGTLUWFormulaMetadata {
    uwCategory?: GTLLoadingCategory
    uwLabel: string
    uwRateKeywords: string[]
    isoverwrite?: string
    coveragecode?: string
    calcmethod?: string
    uwDimPremKeyword?: string
    uwIsFinalPremium?: boolean
    uwDiscountInput?: string
}

// =============================================================================
// UW Review Page — Navigation Types
// =============================================================================

export type GTLPlanSubTab =
    | 'policyConfig'
    | 'members'
    | 'covers'
    | 'pricing'
    | 'rates'
    | 'stpRules'
    | 'memberValidation'
    | 'timeline'
    | 'tnc'

export type GTLGroupSubTab =
    | 'groupInfo'
    | 'previousPolicy'
    | 'claims'
    | 'dataQuality'

export type GTLEditDrawerType =
    | 'policyConfig'
    | 'demography'
    | 'proposer'
    | 'rmImd'
    | 'coverage'

export interface IGTLEditDrawerConfig {
    type: GTLEditDrawerType
    title: string
    size: 'default' | 'lg' | 'xl' | '2xl'
}

export interface IGTLUWGroupData {
    // Client / Proposer
    proposerName: string
    proposerPan: string
    customerType: string
    clientCode: string
    industryType: string
    industryCategory: string
    legalEntityType: string
    // Contact
    contactPersonName: string
    proposerEmail: string
    proposerContact: string
    secondaryContactName: string
    secondaryEmail: string
    secondaryContact: string
    // Address
    buildingName: string
    addressLine1: string
    city: string
    state: string
    pincode: string
    // GST
    gstNumber: string
    // Banking
    bankName: string
    bankAccountNumber: string
    bankBranch: string
    ifscCode: string
    // RM
    rmName: string
    rmEmpId: string
    rmContact: string
    rmEmail: string
    channel: string
    // IMD
    imdName: string
    imdCode: string
    imdType: string
    imdContactPerson: string
    imdContactNumber: string
    imdContactEmail: string
}

// =============================================================================
// Quote Data
// =============================================================================

export interface IGTLUWQuoteData {
    quotationId: string
    quotationGroupId: string
    proposerName: string
    contactPersonName: string
    proposerEmail: string
    proposerContact: string
    status: string
    effectiveDate: string
    policyStartDate: string
    policyEndDate: string
    totalLives: number
    productId: number
    lob: string
    sublob: string
    saType: string
    saMultiplier: number
    fundingType: string
    businessType: string
    industryType: string
    industryCategory: string
    schemeType: string
    avgSalary: number
    avgAge: number
    totalSA: number
    freeCoverLimit: number
    occupationClassMix: Record<string, number>
    inputData: Record<string, unknown>
    outputData: Record<string, Record<string, unknown>>
    demography: IGTLUWDemographyRow[]
    coverageFlags: IGTLUWCoverageFlag[]
}

export interface IGTLUWDemographyRow {
    sumAssured: number
    fromAge: number
    toAge: number
    count: number
    occupationClass?: string
}

export interface IGTLUWCoverageFlag {
    code: string
    label: string
    isEnabled: boolean
}

// =============================================================================
// Loadings
// =============================================================================

export interface IGTLUWLoadingItem {
    keyword: string
    label: string
    category: GTLLoadingCategory
    originalRate: number
    modifiedRate: number
    rateKey: string
    rateRefKey: string
    premiumKeyword: string
    premiumRefKey: string
    originalPremium: number
    modifiedPremium: number
    isEditable: boolean
    calcmethod?: string
    lastEditedField?: 'rate' | 'premium'
    coverCode?: string
}

// =============================================================================
// Cover Rate Groups
// =============================================================================

export interface IGTLUWDimensionalRateEntry {
    compositeKey: string
    rateKeyword: string
    dimensions: Record<string, string>
    value: number
    modifiedValue: number
    isEditable: boolean
}

export type GTLCoverRateShape = 'scalar' | 'dimensional'

export interface IGTLUWCoverRateGroup {
    coverCode: string
    label: string
    isEnabled: boolean
    rateShape: GTLCoverRateShape
    rateEntries: IGTLUWDimensionalRateEntry[]
    rateKeywords: string[]
    originalPremium: number
    premium: number
    premiumKeyword: string
    isEditable: boolean
}

// =============================================================================
// Cover Premiums
// =============================================================================

export interface IGTLUWCoverPremiumItem {
    coverCode: string
    label: string
    originalPremium: number
    modifiedPremium: number
    premiumKey: string
    premiumRefKey: string
    isEnabled: boolean
    isEditable: boolean
}

// =============================================================================
// Premium Pipeline
// =============================================================================

export interface IGTLUWPremiumPipelineStep {
    keyword: string
    label: string
    amount: number
    isSubtotal: boolean
    indent: number
}

// =============================================================================
// Pricing Methods & Blending
// =============================================================================

export interface IGTLUWMethodPremium {
    method: GTLPricingMethod
    label: string
    premiumExclGST: number
    originalPremiumExclGST: number
    premiumKeyword: string
    perLifeCost: number
    isAvailable: boolean
    riskBase: number
    originalRiskBase: number
    riskBaseKeyword: string
    isEditable: boolean
    isRiskEditable: boolean
}

export interface IGTLUWBlendingConfig {
    isBlendingEnabled: boolean
    weights: Record<GTLPricingMethod, number>
    blendedPremiumExclGST: number
}

// =============================================================================
// Limit Overrides
// =============================================================================

export interface IGTLUWLimitItem {
    coverCode: string
    coverLabel: string
    limitType: string[]
    rules: IGTLUWLimitRule[]
}

export interface IGTLUWLimitRule {
    ruleIndex: number
    fields: IGTLUWLimitField[]
}

export interface IGTLUWLimitField {
    key: string
    label: string
    value: unknown
    originalValue: unknown
}

export interface IGTLUWLimitOverride {
    coverCode: string
    ruleIndex: number
    fieldKey: string
    originalValue: unknown
    modifiedValue: unknown
}

// =============================================================================
// Review State
// =============================================================================

export interface IGTLUWReviewState {
    quoteData: IGTLUWQuoteData | null
    loadings: IGTLUWLoadingItem[]
    coverPremiums: IGTLUWCoverPremiumItem[]
    coverRateGroups: IGTLUWCoverRateGroup[]
    premiumPipeline: IGTLUWPremiumPipelineStep[]
    methodPremiums: IGTLUWMethodPremium[]
    blending: IGTLUWBlendingConfig
    limitOverrides: IGTLUWLimitOverride[]
    limits: IGTLUWLimitItem[]
    isRecalculating: boolean
    isDirty: boolean
    remarks: string
}
