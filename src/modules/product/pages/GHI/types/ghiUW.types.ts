// =============================================================================
// GHI Underwriter Review Panel — Type Definitions
// =============================================================================

/** Pricing method — values match backend DB calcmethod names */
export type PricingMethod =
    | 'PORTFOLIOMETHOD'
    | 'BURN'
    | 'FREQUENCY'
    | 'PERLIFECOST'

export type LoadingCategory =
    | 'cover'
    | 'risk'
    | 'commercial'
    | 'adjustment'
    | 'method'
    | 'methodRisk'

export interface IUWFormulaMetadata {
    uwCategory?: LoadingCategory
    uwLabel: string
    uwRateKeywords: string[]
    isoverwrite?: string
    coveragecode?: string
    calcmethod?: string
    uwDimPremKeyword?: string
    uwIsFinalPremium?: boolean
    uwDiscountInput?: string
}

export type UWTab = 'summary' | 'limits' | 'loadings' | 'pricing' | 'covers'

// =============================================================================
// Redesigned UW Review Page — Navigation Types
// =============================================================================

export type PlanSubTab =
    | 'policyConfig'
    | 'demography'
    | 'covers'
    | 'pricing'
    | 'rates'
    | 'stpRules'
    | 'memberValidation'
    | 'timeline'
    | 'tnc'

export type GroupSubTab =
    | 'groupInfo'
    | 'previousPolicy'
    | 'claims'
    | 'dataQuality'

export type EditDrawerType =
    | 'policyConfig'
    | 'demography'
    | 'proposer'
    | 'rmImd'
    | 'coverage'

export interface IEditDrawerConfig {
    type: EditDrawerType
    title: string
    size: 'default' | 'lg' | 'xl' | '2xl'
}

export interface IUWGroupData {
    // Client / Proposer (from CLIENTDETAIL)
    proposerName: string
    proposerPan: string
    customerType: string
    clientCode: string
    industryType: string
    industryCategory: string
    legalEntityType: string
    // Contact (from CLIENTDETAIL)
    contactPersonName: string
    proposerEmail: string
    proposerContact: string
    secondaryContactName: string
    secondaryEmail: string
    secondaryContact: string
    // Address (from CLIENTDETAIL)
    buildingName: string
    addressLine1: string
    city: string
    state: string
    pincode: string
    // GST (from CLIENTDETAIL)
    gstNumber: string
    // Banking (from CLIENTDETAIL)
    bankName: string
    bankAccountNumber: string
    bankBranch: string
    ifscCode: string
    // RM (from RMDETAIL)
    rmName: string
    rmEmpId: string
    rmContact: string
    rmEmail: string
    channel: string
    // IMD (from IMDDETAIL)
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

export interface IUWQuoteData {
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
    noEmployees: number
    noSpouse: number
    noChildren: number
    noParents: number
    productId: number
    lob: string
    sublob: string
    calcMethod: string
    basisOfRating: string
    siType: string
    fundingType: string
    planType: string
    businessType: string
    industryType: string
    industryCategory: string
    location: string
    renewalCount: number
    familyDefinition: string
    avgSI: number
    prSI: number[]
    inputData: Record<string, unknown>
    outputData: Record<string, Record<string, unknown>>
    demography: IUWDemographyRow[]
    coverageFlags: IUWCoverageFlag[]
}

export interface IUWDemographyRow {
    si: number
    fromAge: number
    toAge: number
    count: number
}

export interface IUWCoverageFlag {
    code: string
    label: string
    isEnabled: boolean
}

// =============================================================================
// Loadings
// =============================================================================

export interface IUWLoadingItem {
    keyword: string
    label: string
    category: LoadingCategory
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
}

// =============================================================================
// Cover Rate Groups — Dynamic Multi-Dimensional
// =============================================================================

export interface IUWDimensionalRateEntry {
    compositeKey: string // "ROOMRENT_LOADING_RATE::PR_SI_300000,ROOMTYPE_ICU"
    rateKeyword: string // "ROOMRENT_LOADING_RATE"
    dimensions: Record<string, string> // { PR_SI: "300000", ROOMTYPE: "ICU" }
    value: number
    modifiedValue: number
    isEditable: boolean
}

export type CoverRateShape = 'scalar' | 'dimensional'

export interface IMatrixAxis {
    dimensionKey: string // e.g. "PR_SI"
    label: string // e.g. "Sum Insured"
    values: string[] // e.g. ["300000", "500000", "1000000"]
}

export interface IUWCoverRateGroup {
    coverCode: string
    label: string
    isEnabled: boolean
    rateShape: CoverRateShape
    rateEntries: IUWDimensionalRateEntry[]
    axes: IMatrixAxis[]
    rateKeywords: string[]
    originalPremium: number
    premium: number
    premiumKeyword: string
    isEditable: boolean
    dimensionalPremiums?: Record<string, number>
    originalDimensionalPremiums?: Record<string, number>
    dimPremKeyword?: string
}

// =============================================================================
// Cover Premiums
// =============================================================================

export interface IUWCoverPremiumItem {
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
// Relationship Premium Breakdown
// =============================================================================

export interface IUWRelationshipPremium {
    relationship: string
    premium: number
    percentage: number
}

export interface IUWRelationshipAgeBand {
    si: string
    relationship: string
    fromAge: number
    toAge: number
    count: number
    premium: number
}

// =============================================================================
// Premium Pipeline
// =============================================================================

export interface IUWPremiumPipelineStep {
    keyword: string
    label: string
    amount: number
    isSubtotal: boolean
    indent: number
}

// =============================================================================
// Pricing Methods & Blending
// =============================================================================

export interface IUWMethodPremium {
    method: PricingMethod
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

export interface IUWBlendingConfig {
    isBlendingEnabled: boolean
    weights: Record<PricingMethod, number>
    blendedPremiumExclGST: number
}

// =============================================================================
// Limit Overrides
// =============================================================================

export interface IUWLimitItem {
    coverCode: string
    coverLabel: string
    limitType: string[]
    variability?: string
    rules: IUWLimitRule[]
}

export interface IUWLimitRule {
    ruleIndex: number
    fields: IUWLimitField[]
    applicability: IUWLimitApplicability[]
}

export interface IUWLimitField {
    key: string
    label: string
    value: unknown
    originalValue: unknown
}

export interface IUWLimitApplicability {
    si: number
    revisedSI: number
    relationship: string
}

export interface IUWLimitOverride {
    coverCode: string
    ruleIndex: number
    fieldKey: string
    originalValue: unknown
    modifiedValue: unknown
}

// =============================================================================
// Review State
// =============================================================================

export interface IUWReviewState {
    quoteData: IUWQuoteData | null
    loadings: IUWLoadingItem[]
    coverPremiums: IUWCoverPremiumItem[]
    coverRateGroups: IUWCoverRateGroup[]
    relationshipPremiums: IUWRelationshipPremium[]
    relationshipAgeBands: IUWRelationshipAgeBand[]
    premiumPipeline: IUWPremiumPipelineStep[]
    methodPremiums: IUWMethodPremium[]
    blending: IUWBlendingConfig
    limitOverrides: IUWLimitOverride[]
    limits: IUWLimitItem[]
    isRecalculating: boolean
    isDirty: boolean
    remarks: string
}
