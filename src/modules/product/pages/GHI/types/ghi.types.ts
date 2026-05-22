/**
 * GHI (Group Health Insurance) Module Types
 *
 * Comprehensive TypeScript types for the GHI module including:
 * - Form data and wizard step types
 * - Demography and member management
 * - Coverage sections and limit lists
 * - Plan configuration and rate tables
 * - Calculation engine input/output
 * - Workflow and quotation group management
 * - Validation types for member data
 */

import type { BaseFormData, BaseStepProps } from '@/types'

// ============================================================================
// Demography Types
// ============================================================================

/** A single age-band row in the demography table */
export interface IDemographyRow {
    /** Lower bound of the age band (inclusive) */
    fromAge: number
    /** Upper bound of the age band (inclusive) */
    toAge: number
    /** Sum insured amount for this age band */
    sumInsured: number
    /** Number of members in this age band */
    countOfMembers: number
}

// ============================================================================
// Coverage Section Types
// ============================================================================

/** UI state for a single GHI coverage section (toggle + field values + limits) */
export interface IGHICoverageSectionState {
    /** Whether the coverage is enabled/selected */
    enabled: boolean
    /** Field values keyed by API keyword */
    values: Record<string, unknown>
    /** Limit list entries for this coverage (room rent limits, sub-limits, etc.) */
    limitList?: ILimitListEntry[]
}

/** A single limit list entry containing application rules and limit rules */
export interface ILimitListEntry {
    /** Limit type identifiers (e.g., ['ROOMRENT', 'SUBLIMIT']) */
    limitType: string[]
    /** Application rules that define which members/SI bands the limit applies to */
    ruleApplicationList: ILimitRuleApplication[]
    /** Limit rules with the actual limit values */
    ruleList: ILimitRule[]
}

/**
 * Application rule that determines the scope of a limit
 * Defines criteria such as sum insured range, relationship, or number of lives
 */
export interface ILimitRuleApplication {
    /** Sum insured amount for this rule application */
    PR_SI?: number
    /** Insured relationship code (e.g., 'SELF', 'SPOUSE', 'CHILD') */
    INSUREDRELATIONSHIP?: string
    /** Number of lives this rule applies to */
    NOLIVES?: number
    /** Dynamic fields for additional rule criteria */
    [key: string]: unknown
}

/**
 * Limit rule with dynamic limit values
 * Keys are API keywords (e.g., ROOMTYPE, LIM_ROOMRENT_FLATAMT, LIM_ROOMRENT_PCT)
 */
export interface ILimitRule {
    /** Dynamic limit values keyed by API keyword */
    [key: string]: unknown
}

// ============================================================================
// Member Types
// ============================================================================

/** Gender options for GHI members */
export type MemberGender = 'MALE' | 'FEMALE' | 'THIRD_GENDER'

/** A single member record in the GHI member list */
export interface IMemberRecord {
    /** Employee ID (unique identifier from the employer) */
    employeeId: string
    /** Full name of the insured member */
    insuredName: string
    /** Date of birth in API date format (yyyy-MM-dd) */
    insuredDOB: string
    /** Calculated age based on DOB */
    age: number
    /** Gender of the member */
    gender: MemberGender
    /** Relationship to the primary insured (e.g., 'SELF', 'SPOUSE', 'CHILD') */
    insuredRelationship: string
    /** Sum insured amount for this member */
    sumInsured: number
    /** Family group identifier (groups related members together) */
    familyId?: string
    /** Unique member identifier (assigned by the system) */
    memberId?: string
    /** Title/salutation (e.g., 'Mr', 'Mrs', 'Ms') */
    title?: string
    /** Designation in the organization */
    designation?: string
    /** Aadhar number (12-digit Indian national ID) */
    aadharNumber?: string
    /** Contact phone number */
    contactNumber?: string
    /** Email address */
    email?: string
    /** Ayushman Bharat Health Account ID */
    abhaId?: string
    /** Nominee details for this member */
    nomineeDetails?: INomineeDetails
}

/** Nominee details for a GHI member */
export interface INomineeDetails {
    /** Full name of the nominee */
    name: string
    /** Date of birth in API date format (yyyy-MM-dd) */
    dob: string
    /** Relationship to the insured member */
    relationship: string
    /** Email address */
    email?: string
    /** Phone number */
    phone?: string
}

// ============================================================================
// Plan Configuration Types
// ============================================================================

/** Quotation type for GHI plans */
export type GHIQuotationType = 'PLAN'

/** Rate category for plan rate table entries */
export type PlanRateCategory = 'coverspecific' | 'ageband' | 'si'

/** Base or increment indicator for rate entries */
export type PlanRateBaseOrIncrement = 'base' | 'increment'

/** Basis of rating for premium calculation */
export type PlanBasisOfRating =
    | 'perlife'
    | 'perfamily'
    | 'perlakh'
    | 'permillie'

/** Rate unit for rate values */
export type PlanRateUnit = 'LAKH' | 'FLAT' | 'PERCENT'

/** Plan assignment rule - determines when a plan applies based on property matching */
export interface IPlanAssignment {
    /** Property name to match (e.g., 'SUBLOB', 'PRODUCTCODE') */
    propertyname: string
    /** Expected property value */
    propertyvalue: string
    /** Comparison operator (e.g., 'EQ', 'IN') */
    comparer: string
}

/** Default input value configured for a plan */
export interface IPlanDefaultInput {
    /** API keyword for the field */
    keyword: string
    /** Default value to use */
    keywordvalue: string
    /** Whether to use only the plan config value ('Y') or allow user override ('N') */
    useplanconfigonly: 'Y' | 'N'
    /** Addon type if this input relates to an addon coverage */
    addontype?: string
}

/** A single entry in the plan rate table (matches QuotationPlanRateTable API shape) */
export interface IPlanRateTableEntry {
    id?: number
    quotationid?: string
    quotationgroupid?: string
    policyid?: string
    ratecategory: string
    baseorincrement: string
    covercode: string
    basisofrating: string
    rateunit: string
    /** Scalar string OR JSON array string — shape depends on basisofrating */
    ratevalue: string
    fromeffectivedate?: string
    toeffectivedate?: string | null
    metadata?: string | null
    addedby?: string
    updatedby?: string
    userid?: string
}

/** @deprecated Use IPlanRateTableEntry instead */
export interface IPlanRateEntry {
    ratecategory: PlanRateCategory
    baseorincrement: PlanRateBaseOrIncrement
    covercode: string
    basisofrating: PlanBasisOfRating
    rateunit: PlanRateUnit
    ratevalue: number
}

// ============================================================================
// Form Data Types
// ============================================================================

/**
 * GHI-specific form data extending the base form data
 * Used across all GHI wizard steps for state management
 */
export interface IGHIFormData extends BaseFormData {
    /** Demography age-band rows defining the group structure */
    demography: IDemographyRow[]
    /** Coverage section states keyed by coverage code */
    coverageSections: Record<string, IGHICoverageSectionState>
    /** Member records (employees and their dependents) */
    members?: IMemberRecord[]
    /** Quotation group identifier (assigned after save) */
    quotationgroupid?: string
    /** Dynamic fields stored by API keyword */
    [key: string]: unknown
}

// ============================================================================
// Workflow Types
// ============================================================================

/** STP (Straight-Through Processing) result codes */
export type GHISTPResult = 'NEEW' | 'STPFAIL' | null

/** A single allowed workflow action for the current state */
export interface IGHIWorkflowAction {
    /** Machine-readable action code (e.g., 'APPR', 'REJT', 'REFUW') */
    actioncode: string
    /** Human-readable action name */
    actionname: string
    /** Role code authorized to perform this action */
    rolecode: string
}

/** Current workflow state for a GHI quotation */
export interface IGHIWorkflowState {
    /** Workflow request identifier */
    wfrequestid: number
    /** Current state code in the workflow (e.g., 'NEEW', 'UWPNDG') */
    currentState: string
    /** Last action code performed on this workflow */
    lastActionCode: string
    /** List of actions available in the current state */
    allowedActions: IGHIWorkflowAction[]
    /** STP processing result */
    stpResult: GHISTPResult
}

// ============================================================================
// Quotation Group Types
// ============================================================================

/** GHI quotation group - groups multiple quotations for a single group policy */
export interface IGHIQuotationGroup {
    /** DB row id */
    id?: number
    /** Unique quotation group identifier */
    quotationgroupid: string
    /** Quote type (e.g., 'NEW') */
    quotetype?: string
    /** Customer identifier */
    customerid?: string
    /** Registration code */
    regcode?: string
    /** Company code */
    companycode?: string
    /** Line of business code (e.g., 'GHI') */
    lob: string
    /** Sub line of business code (e.g., 'GMC') */
    sublob: string
    /** Transaction code */
    transactioncode?: string
    /** Calculation step */
    calcstep?: string
    /** Product identifier */
    productid: number
    /** Current status of the quotation group (e.g., 'ACTV') */
    status: string
    /** User who owns the group */
    userid?: string
    /** Date the group was created (ISO format from API) */
    addeddate?: string
    /** User who created the group */
    addedby?: string
    /** Date the group was last updated */
    updateddate?: string | null
    /** User who last updated the group */
    updatedby?: string | null
    /** JSON metadata string (contains lastSavedAt, lastSavedStep) */
    metadata?: string | null
    /** Effective date */
    effectivedate?: string | null
    /** Lead identifier */
    leadid?: string | null
    /** Quotation data array */
    quotationdata?: unknown[]
    /** Number of quotations/plans in this group (may be populated in listing response) */
    quotationcount?: number
}

// ============================================================================
// Quotation Attribute Types
// ============================================================================

/** Attribute type codes for GHI quotation attributes (original API keywordsection values) */
export type GHIAttributeType =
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

/** A single quotation attribute with typed attribute data */
export interface IGHIQuotationAttribute {
    /** Type of the attribute section */
    attributetype: GHIAttributeType
    /** Attribute data payload (structure varies by attribute type) */
    attributedata: Record<string, unknown>
}

// ============================================================================
// Calculation Engine Types
// ============================================================================

/** Overwrite value for calculation engine - allows manual override of computed values */
export interface IGHIOverwriteValue {
    /** API keyword to overwrite */
    keyword: string
    /** Reference key identifying the context (e.g., coverage code, member ID) */
    refkey: string
    /** Override value */
    value: number
}

/** Input payload for the GHI calculation engine */
export interface IGHICalculationInput {
    /** Product identifier */
    productid: number
    /** Transaction code (e.g., 'NEW', 'RENEWAL', 'ENDORSEMENT') */
    transactioncode: string
    /** Calculation step (e.g., 'QUOTATION', 'PROPOSAL') */
    calcstep: string
    /** Input parameters keyed by API keyword */
    inputparams: Record<string, unknown>
    /** Optional overwrite values for manual adjustments */
    overwriteValues?: IGHIOverwriteValue[]
}

/** Formula detail from the calculation engine output */
export interface IGHIFormulaDetail {
    /** API keyword the formula computes */
    keyword: string
    /** Alias for keyword in some API responses */
    formulakeyword?: string
    /** Algorithm type used (e.g., 'FORMULA', 'LOOKUP', 'CONDITIONAL') */
    algotype: string
    /** Human-readable formula expression (for debugging/audit) */
    formulaexpression?: string
    /** JSON metadata from calculationformula table — includes UW config */
    metadata?: string
}

/** Validation result from the calculation engine */
export interface IGHIValidationResult {
    /** Name of the validation rule */
    rulename: string
    /** Result of the validation check */
    result: 'PASS' | 'FAIL'
    /** Descriptive message (typically present when result is 'FAIL') */
    message?: string
}

/** Output from the GHI calculation engine */
export interface IGHICalculationOutput {
    /** Premium results keyed by coverage code, then by keyword */
    PR: Record<string, Record<string, unknown>>
    /** Formula details (present when formula tracing is enabled) */
    FORMULA?: {
        FORMULADETAIL: IGHIFormulaDetail[]
    }
    /** Validation results from calculation-time rule checks */
    validationResults?: IGHIValidationResult[]
}

// ============================================================================
// Wizard Step Props
// ============================================================================

/** Props for GHI wizard step components (extends BaseStepProps with IGHIFormData) */
export interface IGHIStepProps extends BaseStepProps<IGHIFormData> {}

// ============================================================================
// Multi-Plan Types
// ============================================================================

/** Status of a plan variant within a quotation group */
export type GHIPlanStatus =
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
export interface IGHIPlanVariant {
    /** Quotation ID for this plan (each plan has its own quotationid) */
    quotationid: string
    /** User-facing plan name (e.g., "Base Plan", "Option 1") */
    planName: string
    /** Quotation type sent to API */
    quotationtype: 'QUOTATION' | 'PLAN'
    /** Reference ID linking to product config */
    referenceid?: string
    /** Current status of this plan */
    status: GHIPlanStatus
    /** Coverage keyword values specific to this plan */
    coverageValues: Record<string, unknown>
    /** Coverage section toggle states for this plan */
    coverageSections: Record<string, IGHICoverageSectionState>
    /** Limit list data keyed by LIM_*_LIST */
    limitListData: Record<string, unknown>
    /** Premium summary after calculation */
    premiumData?: IGHIPlanPremiumSummary
    /** Number of enabled coverages */
    enabledCoversCount: number
    /** Whether this is the primary (first-created) plan */
    isPrimary: boolean
    /** ISO timestamp of last successful calculation */
    lastCalculatedAt?: string
    /** Whether coverage data has changed since last calculation */
    isDirty: boolean
    /** True when premium calculation is in progress */
    isCalculating?: boolean
    /** Error message from last calculation attempt */
    calculationError?: string | null
    /** Risk page keyword values specific to this plan (POLICYCONFIG + FAMILYCONFIG fields) */
    riskPageValues: Record<string, unknown>
    /** Demography rows specific to this plan */
    planDemography?: IDemographyRow[]
    /** STP evaluation result: PASS if no UW referral rules failed, FAIL if any failed */
    stpResult?: 'PASS' | 'FAIL' | null
    /** Failed STP/UW referral validation rules for "View Rules" display */
    stpFailedRules?: IGHISTPRule[]
    /** Whether a submit operation is in progress */
    isSubmitting?: boolean
    /** Workflow request ID — populated from server on refresh or after submission */
    wfrequestid?: number
    /** Allowed workflow actions from server (populated after submission or on refresh) */
    allowedActions?: Array<{ actioncode: string; actionname?: string }>
    /** Workflow status from server (e.g., INPR, CMPL, REJT) */
    wfstatus?: string
    /** Proposal ID after finalization */
    proposalId?: string
    /** Member validation result from ValidateMemberData API */
    memberValidationResult?: IMemberValidationResult
    /** Workflow action history for inline timeline */
    workflowHistory?: IWorkflowHistoryEntry[]
    /** Lock flag — set after finalization */
    isFinalized?: boolean
}

/** Premium summary for a single plan */
export interface IGHIPlanPremiumSummary {
    basePremium: number
    netPremium: number
    gstAmount: number
    finalPremium: number
    coveragePremiums: Array<{
        coverageCode: string
        coverageName: string
        premium: number
    }>
}

/** A single STP validation rule result shown in the "View Rules" UI */
export interface IGHISTPRule {
    /** Rule code (e.g., 'STP_FAMILYDEF', 'STP_SUMINSURED_LIMIT') */
    code: string
    /** Human-readable error message */
    message: string
    /** Rule group name */
    ruleGroup: string
    /** Rule set name */
    ruleSet: string
}

/** A single row in the plan comparison table */
export interface IGHIPlanComparisonRow {
    label: string
    category: 'coverage' | 'limit' | 'premium' | 'coverageDetail'
    coverageCode?: string
    /** Values per plan, keyed by quotationid */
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
export interface IWorkflowHistoryEntry {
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
export interface IMemberValidationRule {
    serialNo: string
    validationCode: string
    message: string
    ruleGroup: 'SOFTMEMBERDATAVALIDATION' | 'HARDMEMBERDATAVALIDATION'
    result: boolean
}

/** Aggregated result from ValidateMemberData API */
export interface IMemberValidationResult {
    overallResult: boolean
    validatedAt: string
    rules: IMemberValidationRule[]
    failedMemberSerials: string[]
    softFailCount: number
    hardFailCount: number
}
