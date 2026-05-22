/**
 * GTL (Group Term Life) Module Types
 *
 * Comprehensive TypeScript types for the GTL module including:
 * - Form data and wizard step types
 * - Demography and member management
 * - Coverage sections and rider config
 * - Plan configuration and rate tables
 * - Calculation engine input/output
 * - Workflow and quotation group management
 * - Nomination types
 * - Validation types for member data
 */

import type { BaseFormData, BaseStepProps } from '@/types'

// ============================================================================
// Demography Types
// ============================================================================

/** A single age-band row in the GTL demography table */
export interface IGTLDemographyRow {
    fromAge: number
    toAge: number
    sumAssured: number
    countOfMembers: number
    occupationClass?: string
}

// ============================================================================
// Coverage Section Types
// ============================================================================

/** UI state for a single GTL coverage/rider section */
export interface IGTLCoverageSectionState {
    enabled: boolean
    values: Record<string, unknown>
}

// ============================================================================
// Rider Config Types
// ============================================================================

/** Configuration for a single GTL rider/addon */
export interface IGTLRiderConfig {
    code: string
    name: string
    enabled: boolean
    sumAssured?: number
    linkedToBase: boolean
    ratePerMille?: number
    premium?: number
    additionalConfig?: Record<string, unknown>
    /** Per-rider SA type configuration (per-member actuarial pricing) */
    saConfig?: IGTLRiderSAConfig
}

// ============================================================================
// Member Types
// ============================================================================

/** Gender options for GTL members */
export type GTLMemberGender = 'MALE' | 'FEMALE' | 'THIRD_GENDER'

/** Occupation class for GTL members */
export type GTLOccupationClass =
    | 'CLASS0'
    | 'CLASS1'
    | 'CLASS2'
    | 'CLASS3'
    | 'CLASS4'
    | 'CLASS5'

/** A single member record in the GTL member list */
export interface IGTLMemberRecord {
    employeeId: string
    insuredName: string
    insuredDOB: string
    age: number
    gender: GTLMemberGender
    designation?: string
    grade?: string
    salary: number
    occupationClass: GTLOccupationClass
    sumAssured: number
    department?: string
    location?: string
    aadhar?: string
    pan?: string
    contactNumber?: string
    memberId?: string
    /** Whether member SA exceeds FCL */
    isAboveFCL?: boolean
    /** Medical evidence status for above-FCL members */
    medicalEvidenceStatus?: 'PENDING' | 'SUBMITTED' | 'APPROVED' | 'REJECTED'
    nominees: IGTLNomineeDetails[]
}

/** Nominee details for a GTL member */
export interface IGTLNomineeDetails {
    name: string
    dob: string
    relationship: string
    sharePercent: number
    contactNumber?: string
    email?: string
    /** Whether the nominee is a minor (< 18) */
    isMinor?: boolean
    /** Appointee name — required when nominee is a minor */
    appointeeName?: string
    /** Appointee relationship — required when nominee is a minor */
    appointeeRelationship?: string
}

// ============================================================================
// Plan Configuration Types
// ============================================================================

/** Rate category for plan rate table entries */
export type GTLPlanRateCategory = 'coverspecific' | 'ageband' | 'occupation'

/** Basis of rating for premium calculation */
export type GTLPlanBasisOfRating = 'permille' | 'perlife' | 'flat'

/** Rate unit for rate values */
export type GTLPlanRateUnit = 'PERMILLE' | 'FLAT' | 'PERCENT'

/** A single entry in the plan rate table */
export interface IGTLPlanRateTableEntry {
    id?: number
    quotationid?: string
    quotationgroupid?: string
    policyid?: string
    ratecategory: string
    baseorincrement: string
    covercode: string
    basisofrating: string
    rateunit: string
    ratevalue: string
    fromeffectivedate?: string
    toeffectivedate?: string | null
    metadata?: string | null
    addedby?: string
    updatedby?: string
    userid?: string
}

// ============================================================================
// Form Data Types
// ============================================================================

/** GTL-specific form data extending the base form data */
export interface IGTLFormData extends BaseFormData {
    demography: IGTLDemographyRow[]
    coverageSections: Record<string, IGTLCoverageSectionState>
    riderConfigs: Record<string, IGTLRiderConfig>
    members?: IGTLMemberRecord[]
    quotationgroupid?: string
    saType?: string
    saMultiplier?: number
    freeCoverLimit?: number
    [key: string]: unknown
}

// ============================================================================
// Workflow Types
// ============================================================================

/** STP result codes */
export type GTLSTPResult = 'NEEW' | 'STPFAIL' | null

/** A single allowed workflow action */
export interface IGTLWorkflowAction {
    actioncode: string
    actionname: string
    rolecode: string
}

/** Current workflow state for a GTL quotation */
export interface IGTLWorkflowState {
    wfrequestid: number
    currentState: string
    lastActionCode: string
    allowedActions: IGTLWorkflowAction[]
    stpResult: GTLSTPResult
}

// ============================================================================
// Quotation Group Types
// ============================================================================

/** GTL quotation group */
export interface IGTLQuotationGroup {
    id?: number
    quotationgroupid: string
    quotetype?: string
    customerid?: string
    regcode?: string
    companycode?: string
    lob: string
    sublob: string
    transactioncode?: string
    calcstep?: string
    productid: number
    status: string
    userid?: string
    addeddate?: string
    addedby?: string
    updateddate?: string | null
    updatedby?: string | null
    metadata?: string | null
    effectivedate?: string | null
    groupname?: string
    companyname?: string
    leadid?: string | null
    quotationdata?: unknown[]
    quotationcount?: number
}

// ============================================================================
// Quotation Attribute Types
// ============================================================================

/** Attribute type codes for GTL quotation attributes */
export type GTLAttributeType =
    | 'DOCUMENTSECTION'
    | 'RMDETAIL'
    | 'IMDDETAIL'
    | 'CLIENTDETAIL'
    | 'PREVIOUSPOLICYSECTION'
    | 'RISKPAGE'
    | 'COVERSECTION'
    | 'MULTIPLEBROKERSECTION'
    | 'MASTERPOLICY'
    | 'MEMBERDATA'
    | 'CLAIMSDATA'
    | 'WIZARDMETA'

/** A single quotation attribute */
export interface IGTLQuotationAttribute {
    attributetype: GTLAttributeType
    attributedata: Record<string, unknown>
}

// ============================================================================
// Calculation Engine Types
// ============================================================================

/** Overwrite value for calculation engine */
export interface IGTLOverwriteValue {
    keyword: string
    refkey: string
    value: number
}

/** Input payload for the GTL calculation engine */
export interface IGTLCalculationInput {
    productid: number
    transactioncode: string
    calcstep: string
    inputparams: Record<string, unknown>
    overwriteValues?: IGTLOverwriteValue[]
}

/** Formula detail from the calculation engine output */
export interface IGTLFormulaDetail {
    keyword: string
    formulakeyword?: string
    algotype: string
    formulaexpression?: string
    metadata?: string
}

/** Validation result from the calculation engine */
export interface IGTLValidationResult {
    rulename: string
    result: 'PASS' | 'FAIL'
    message?: string
}

/** Output from the GTL calculation engine */
export interface IGTLCalculationOutput {
    PR: Record<string, Record<string, unknown>>
    FORMULA?: {
        FORMULADETAIL: IGTLFormulaDetail[]
    }
    validationResults?: IGTLValidationResult[]
}

// ============================================================================
// Wizard Step Props
// ============================================================================

/** Props for GTL wizard step components */
export interface IGTLStepProps extends BaseStepProps<IGTLFormData> {}

// ============================================================================
// Multi-Plan Types
// ============================================================================

/** Status of a plan variant */
export type GTLPlanStatus =
    | 'DRAFT'
    | 'CONFIGURED'
    | 'CALCULATED'
    | 'SUBMITTED'
    | 'APPROVED'
    | 'REJECTED'
    | 'PROCEEDED'
    | 'MEMBER_VALIDATED'
    | 'MEMBER_REVIEW'
    | 'MEMBER_APPROVED'
    | 'FINALIZED'

/** A single plan variant within a quotation group */
export interface IGTLPlanVariant {
    quotationid: string
    planName: string
    quotationtype: 'QUOTATION' | 'PLAN'
    referenceid?: string
    status: GTLPlanStatus
    coverageValues: Record<string, unknown>
    coverageSections: Record<string, IGTLCoverageSectionState>
    riderConfigs: Record<string, IGTLRiderConfig>
    premiumData?: IGTLPlanPremiumSummary
    enabledCoversCount: number
    isPrimary: boolean
    lastCalculatedAt?: string
    isDirty: boolean
    isCalculating?: boolean
    calculationError?: string | null
    riskPageValues: Record<string, unknown>
    planDemography?: IGTLDemographyRow[]
    saType?: string
    saMultiplier?: number
    freeCoverLimit?: number
    stpResult?: 'PASS' | 'FAIL' | null
    stpFailedRules?: IGTLSTPRule[]
    isSubmitting?: boolean
    wfrequestid?: number
    allowedActions?: Array<{ actioncode: string; actionname?: string }>
    wfstatus?: string
    proposalId?: string
    memberValidationResult?: IGTLMemberValidationResult
    workflowHistory?: IGTLWorkflowHistoryEntry[]
    isFinalized?: boolean
    /** Designation-based SA mappings */
    designationMappings?: IGTLDesignationMapping[]
    /** Per-rider SA type configurations */
    riderSAConfigs?: Record<string, IGTLRiderSAConfig>
    /** Actuarial pricing configuration */
    pricingConfig?: IGTLPricingConfig
    /** Rate table for per-member calculation */
    rateTableSet?: IGTLRateTableSet
    /** Claims experience data */
    claimsExperience?: IGTLClaimsExperienceData
    /** Buhlmann credibility result */
    buhlmannResult?: IGTLBuhlmannResult
    /** Enhanced premium summary (per-member, 7-component) */
    enhancedPremium?: IGTLEnhancedPremiumSummary
}

/** Premium summary for a single plan */
export interface IGTLPlanPremiumSummary {
    basePremium: number
    riderPremiums: Array<{
        riderCode: string
        riderName: string
        premium: number
    }>
    totalRiderPremium: number
    netPremium: number
    gstAmount: number
    finalPremium: number
    ratePerMille?: number
    totalSA?: number
    totalLives?: number
}

/** A single STP validation rule result */
export interface IGTLSTPRule {
    code: string
    message: string
    ruleGroup: string
    ruleSet: string
}

/** A single row in the plan comparison table */
export interface IGTLPlanComparisonRow {
    label: string
    category: 'coverage' | 'rider' | 'premium' | 'config'
    coverageCode?: string
    values: Record<
        string,
        {
            value: unknown
            displayValue: string
            isDifferent: boolean
        }
    >
}

// ============================================================================
// Workflow History Types
// ============================================================================

/** A single entry in the workflow action history timeline */
export interface IGTLWorkflowHistoryEntry {
    actioncode: string
    actionname: string
    rolecode: string
    remarks?: string
    timestamp: string
    username?: string
}

// ============================================================================
// Member Validation Types
// ============================================================================

/** A single member validation rule result */
export interface IGTLMemberValidationRule {
    serialNo: string
    validationCode: string
    message: string
    ruleGroup: 'SOFTMEMBERDATAVALIDATION' | 'HARDMEMBERDATAVALIDATION'
    result: boolean
}

/** Aggregated result from ValidateMemberData API */
export interface IGTLMemberValidationResult {
    overallResult: boolean
    validatedAt: string
    rules: IGTLMemberValidationRule[]
    failedMemberSerials: string[]
    softFailCount: number
    hardFailCount: number
}

// ============================================================================
// FCL (Free Cover Limit) Types
// ============================================================================

/** FCL calculation result */
export interface IGTLFCLResult {
    freeCoverLimit: number
    totalMembers: number
    membersAboveFCL: number
    membersBelowFCL: number
    aboveFCLDetails: Array<{
        employeeId: string
        insuredName: string
        sumAssured: number
        excessAmount: number
        medicalEvidenceStatus: string
    }>
}

// ============================================================================
// Endorsement Types
// ============================================================================

/** Endorsement type codes */
export type GTLEndorsementType =
    | 'MEMBER_ADDITION'
    | 'MEMBER_DELETION'
    | 'SALARY_REVISION'
    | 'NOMINATION_CHANGE'
    | 'SCHEME_CHANGE'
    | 'OCCUPATION_RECLASS'

/** Endorsement record */
export interface IGTLEndorsement {
    endorsementId: string
    quotationgroupid: string
    type: GTLEndorsementType
    status: string
    effectiveDate: string
    description: string
    premiumImpact: number
    membersAffected: number
    createdBy: string
    createdAt: string
    approvedBy?: string
    approvedAt?: string
}

// ============================================================================
// Claims Types
// ============================================================================

/** GTL claim record */
export interface IGTLClaim {
    claimId: string
    policyId: string
    memberEmployeeId: string
    memberName: string
    claimType: 'DEATH' | 'ADB' | 'CI' | 'ATPD' | 'TI'
    causeOfDeath?: 'NATURAL' | 'ACCIDENTAL' | 'SUICIDE' | 'OTHER'
    dateOfDeath?: string
    claimDate: string
    claimAmount: number
    settledAmount?: number
    status:
        | 'FILED'
        | 'UNDER_REVIEW'
        | 'APPROVED'
        | 'PAID'
        | 'DENIED'
        | 'INVESTIGATION'
    investigationFlag: boolean
    nomineeClaimant: string
    documents?: string[]
}

// ============================================================================
// Per-Member Actuarial Pricing Types
// ============================================================================

/** Designation to Sum Assured mapping */
export interface IGTLDesignationMapping {
    designation: string
    sumAssured: number
    riderSA?: Record<string, number>
}

/** Per-rider SA type configuration */
export interface IGTLRiderSAConfig {
    saType: 'MULTIPLE_OF_BASE' | 'FLAT' | 'DESIGNATION' | 'CUSTOM_UPLOAD'
    multiplier?: number
    flatAmount?: number
    /** If true, uses same designation mapping as base; otherwise custom */
    useBaseDesignation?: boolean
    designationMappings?: IGTLDesignationMapping[]
}

/** Multi-dimensional death rate table entry */
export interface IGTLRateTableEntry {
    age: number
    gender: 'M' | 'F'
    occupationClass: GTLOccupationClass
    saBand: 'LOW' | 'HIGH'
    benefitOption: 'I' | 'II'
    insurerRate: number
    reinsurerRate: number
}

/** Rider rate lookup types */
export type GTLRiderRateLookupType = 'OCC_ONLY' | 'AGE_GENDER'

/** Rider-specific rate table entry */
export interface IGTLRiderRateTableEntry {
    riderCode: string
    lookupType: GTLRiderRateLookupType
    occupationClass?: GTLOccupationClass
    age?: number
    gender?: 'M' | 'F'
    rate: number
}

/** Complete rate table set (death + rider rates) */
export interface IGTLRateTableSet {
    deathRates: IGTLRateTableEntry[]
    riderRates: IGTLRiderRateTableEntry[]
    uploadedAt: string
    source: 'UPLOAD' | 'DEMO' | 'API'
}

/** Per-member premium breakdown (7 components + rider premiums) */
export interface IGTLMemberPremiumDetail {
    employeeId: string
    name: string
    age: number
    gender: 'M' | 'F' | string
    occupationClass: GTLOccupationClass
    sumAssured: number
    retainedSA: number
    cededSA: number
    isAboveFCL: boolean
    insuranceCost: number
    reinsuranceCost: number
    fixedCost: number
    perMemberExpense: number
    stampDuty: number
    uwCost: number
    commissionLoading: number
    totalPremium: number
    riderPremiums: Record<string, number>
}

/** Actuarial pricing configuration (editable by UW) */
export interface IGTLPricingConfig {
    benefitOption: 'I' | 'II'
    emr: number
    retentionLimit: number
    commissionPercent: number
    profitMarginBase: number
    profitMarginRider: number
    premiumFrequency: 'ANNUAL' | 'SEMI_ANNUAL' | 'QUARTERLY' | 'MONTHLY'
    fixedCostPerPolicy: number
    perMemberExpense: number
    stampDutyRate: number
    uwCostPerFCLMember: number
    nra: number
    gstRate: number
    riLoading: number
}

/** Enhanced premium summary with 7-component breakdown */
export interface IGTLEnhancedPremiumSummary {
    totalLives: number
    totalSA: number
    totalRetainedSA: number
    totalCededSA: number
    avgSAPerMember: number
    /** 7 premium components */
    insuranceCost: number
    reinsuranceCost: number
    fixedCost: number
    perMemberExpense: number
    stampDuty: number
    uwCost: number
    commissionLoading: number
    /** Aggregated */
    netPremium: number
    gstAmount: number
    totalPremium: number
    ratePerMille: number
    ratePerMilleInclGST: number
    /** Rider totals */
    riderTotals: Array<{
        riderCode: string
        riderName: string
        premium: number
    }>
    /** Per-member detail (optional, can be large) */
    memberPremiums?: IGTLMemberPremiumDetail[]
    /** FCL summary */
    membersAboveFCL: number
    totalAboveFCLSA: number
}

// ============================================================================
// Claims Experience Types
// ============================================================================

/** Per-year claims experience summary */
export interface IGTLClaimsExperienceYear {
    policyYear: number
    totalLives: number
    totalSA: number
    premiumPaid: number
    claimsPaid: number
    outstandingClaims: number
    incurredClaims: number
    icr: number
}

/** Per-claim detail row */
export interface IGTLClaimsExperienceDetail {
    claimId: string
    policyYear: number
    memberAge: number
    gender: 'M' | 'F'
    occupationClass: GTLOccupationClass
    causeOfDeath: string
    dateOfDeath: string
    dateOfIntimation: string
    dateOfSettlement?: string
    claimAmount: number
    status: 'PAID' | 'OUTSTANDING' | 'REJECTED'
}

/** Aggregated claims experience data */
export interface IGTLClaimsExperienceData {
    summaryByYear: IGTLClaimsExperienceYear[]
    details: IGTLClaimsExperienceDetail[]
    uploadedAt: string
}

/** Claims experience analytics computed from data */
export interface IGTLClaimsExperienceAnalytics {
    totalClaims: number
    avgICR: number
    mortalityRate: number
    avgClaimSize: number
    frequencyRate: number
    settlementTAT: number
    claimsByYear: Array<{
        year: number
        count: number
        amount: number
        icr: number
    }>
    claimsByCause: Array<{ cause: string; count: number; amount: number }>
    claimsByAgeBand: Array<{ band: string; count: number; amount: number }>
    claimsByGender: Array<{ gender: string; count: number; amount: number }>
    claimsByOccClass: Array<{ occClass: string; count: number; amount: number }>
}

/** Buhlmann credibility result */
export interface IGTLBuhlmannResult {
    methodA: { z: number; label: string }
    methodB: { z: number; label: string }
    methodC: { z: number; label: string }
    finalZ: number
    experienceRate: number
    tabularRate: number
    blendedRate: number
    emr: number
}

// ============================================================================
// Dynamic Member Template Types
// ============================================================================

/** Configuration for dynamic member template generation */
export interface IGTLMemberTemplateConfig {
    stage: 'QUOTE' | 'FINALIZATION'
    baseSAType: string
    riderSAConfigs?: Record<string, IGTLRiderSAConfig>
    designationMappings?: IGTLDesignationMapping[]
    riders?: Record<string, IGTLRiderConfig>
}

// ============================================================================
// Endorsement Upload Types
// ============================================================================

/** Endorsement bulk upload result */
export interface IGTLEndorsementUploadResult {
    validMembers: IGTLEndorsementUploadMember[]
    invalidRows: Array<{
        rowIndex: number
        errors: string[]
        data: Record<string, unknown>
    }>
    totalRows: number
    duplicateEmployeeIds: string[]
}

/** A single member parsed from endorsement upload */
export interface IGTLEndorsementUploadMember {
    employeeId: string
    name: string
    dob?: string
    age?: number
    gender?: string
    occupationClass?: string
    designation?: string
    salary?: number
    sumAssured?: number
    newSumAssured?: number
    dateOfExit?: string
    reason?: string
    effectiveDate?: string
    nomineeName?: string
    nomineeRelationship?: string
    nomineeShare?: number
    riderSAs?: Record<string, number>
}
