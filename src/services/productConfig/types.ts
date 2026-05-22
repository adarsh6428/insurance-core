/**
 * Product Configuration Types
 * Type definitions for product configuration data from API
 */

/**
 * Metadata for field value datasource lookup
 * Defines how to extract dropdown options from datasource
 */
export interface FieldValueMetadata {
    /** Lookup condition: "col_pr_pt=@PR_PT" - @KEYWORD references another field's value */
    lookup?: string
    /** Column name for dropdown value */
    keywordvalue: string
    /** Column name for dropdown display (or "null" to use keywordvalue) */
    keyworddisplay: string
}

/**
 * Field value data configuration
 * Defines how dropdown options are sourced from datasource
 */
export interface FieldValueData {
    /** Reference to datasource key (e.g., "PTPPTMASTER") */
    fieldvaluecode: string
    /** Source type: MAPPING (from datasource) or FILTERMAPPING (filter existing keywordvalues) */
    fieldvaluesourcetype: 'MAPPING' | 'FILTERMAPPING'
    /** Metadata defining lookup, value and display columns */
    fieldvaluemetadata: FieldValueMetadata
}

export interface ProductKeyword {
    keyword: string
    keywordcaption: string
    keywordtype: string
    keyworddatatype?: string
    parentkeyword?: string
    keysequence: number
    defaultvalue?: string
    ismandatory: boolean
    inputoroutput?: string
    keywordsection: string
    apiKeywordsection?: string
    coveragecode?: string
    addonstype?: string
    maxrepeatercount?: number
    keyminvalue?: number
    keymaxvalue?: number
    minlength?: number
    maxlength?: number
    metadata?: string
    riskitemcode?: string
    regex?: string
    coverageriskcategory?: string
    /** UI behavior: SHOW, HIDE, DISABLE */
    defaultuibehavior?: 'SHOW' | 'HIDE' | 'DISABLE' | string
    /** Flag indicating field uses datasource for dropdown options */
    chkfieldsource?: boolean
    /** Datasource configuration for dropdown binding */
    fieldvaluedata?: FieldValueData[]
}

export interface ProductKeywordValue {
    keyword: string
    keyworddisplay: string
    keywordvalue: string
    defaultselected: boolean
    keyvalsequence: number
    /** Display sequence for dropdown ordering - null values shown at end */
    displaysequence?: number | null
    /** JSON metadata for additional configuration */
    metadata?: string | null
    /** Description/caption for the keyword value */
    keywordvaluecaption?: string | null
}

/**
 * Field visibility dependency (productkeyworddependency)
 * Controls whether a field is shown/hidden based on another field's value
 */
export interface FieldDependency {
    changedkeyword: string // The field that triggers the dependency
    changedkeywordvalue: string // Comma-separated values that trigger the action
    actionedkeyword: string // The field to show/hide
    actiontotake: string // "SHOW" or "HIDE"
    operatortype?: string // "AND", "OR", "SET" - for combining with expression
    expression?: string // Additional JS expression to evaluate
}

/**
 * Dropdown value dependency (productkeyworddependencyvalue)
 * Controls which dropdown options are visible based on another field's value
 */
export interface ValueDependency {
    changedkeyword: string // The field that triggers the dependency
    changedkeywordvalue: string // Comma-separated values that trigger the action
    actionedkeyword: string // The dropdown field to filter
    actionedkeywordvalue: string // The specific dropdown value to show/hide
    actiontotake: string // "SHOW" or "HIDE"
    operatortype?: string // "AND", "OR", "SET"
    expression?: string // Additional JS expression to evaluate
}

/** @deprecated Use FieldDependency or ValueDependency instead */
export interface ProductDependency {
    changedkeyword: string
    changedkeywordvalue: string
    actionedkeyword: string
    actiontotake: string
    actionedkeywordvalue?: string
    operatortype?: string
    expression?: string
}

export interface CoverageSectionConfig {
    keyword: string
    code: string
    name: string
    shortName: string
    icon: string
    color: string
    order: number
    group?: string
    bothLocations: boolean
    isMandatory: boolean
    defaultSelected: boolean
}

/**
 * Product coverage map from API (productcoveragemap table)
 * Contains coverage codes and names for premium breakdown
 */
export interface ProductCoverageMap {
    coveragecode: string
    coveragename: string
    coverageflag?: string
    addontype?: string
    coveragegroup?: string
    metadata?: string
}

/**
 * Coverage group master record from GetCoverageGroupMaster API
 * Contains group codes and display names for coverage sections
 */
export interface CoverageGroupMasterDTO {
    coveragegroupmasteruid: string
    lob: string
    sublob?: string
    coveragegroupcode: string
    coveragegroupname: string
    parentcoveragegroupcode?: string
    regcode: string
    companycode?: string
    metadata?: string
}

/**
 * Coverage master record from GetCoverageMaster API (coveragemaster table)
 * Contains coverage metadata including descriptions for UI display
 */
export interface CoverageMasterDTO {
    coveragemasteruid: string
    lob?: string
    sublob?: string
    coveragecode: string
    coveragename: string
    dependentcoveragecode?: string
    addontype?: string
    coveragegroup: string
    coveragegroupname?: string
    coverageflag?: string
    coveragetype?: string
    coverageamount?: string
    fromeffectivedate?: string
    toeffectivedate?: string
    regcode: string
    companycode?: string
    metadata?: string
    coveragedescription?: string
}

/**
 * Product coverage risk map from API (productcoverageriskmap table)
 * Contains risk item grouping for coverage sections
 */
export interface ProductCoverageRiskMap {
    coveragecode: string
    coveragename: string
    riskitemcode: string
    riskitemname: string
    coverageflag?: string
    addontype?: string
    coveragecategory?: string
    parentcoveragecode?: string
    metadata?: string
}

/**
 * Product risk item map from API (productriskitemmap table)
 * Contains section headers (risk item names)
 */
export interface ProductRiskItemMap {
    riskitemcode: string
    riskitemname: string
    metadata?: string
}

/**
 * Product Rider configuration from API
 * Riders are products that can be added to the base policy
 */
export interface ProductRider {
    productid: number
    productname: string
    productuin?: string
    shortform?: string
    lob: string
    sublob: string
    status?: string
    prodtype?: string
}

/**
 * Product Fund configuration from API (ULIP)
 * Funds available for allocation in ULIP products
 */
export interface ProductFund {
    fundname: string
    fundcode: string
    funduin?: string
    risklevel?: string | null
    fmcbasecharge?: number
    guaranteecharge?: number
    effectivedatefrom?: string
    effectivedateto?: string
    fundtype?: string
}

/** Datasource row - dynamic columns */
export type DatasourceRow = Record<string, string>

/** Datasource map - keyed by datasource name (e.g., PTPPTMASTER) */
export type DatasourceMap = Record<string, DatasourceRow[]>

/** Pre-indexed datasource structure for O(1) lookups */
export interface IndexedDatasource {
    rows: DatasourceRow[]
    /** Index: column -> value -> Set of row indices */
    indexes: Map<string, Map<string, Set<number>>>
}

/** Map of datasource name to indexed structure */
export type IndexedDatasourceMap = Map<string, IndexedDatasource>

export interface ProductConfig {
    productId: number
    productName: string
    keywords: ProductKeyword[]
    keywordValues: Record<string, ProductKeywordValue[]>
    /** @deprecated Use fieldDependencies and valueDependencies instead */
    dependencies: ProductDependency[]
    /** Field visibility dependencies (productkeyworddependency) */
    fieldDependencies: FieldDependency[]
    /** Dropdown value dependencies (productkeyworddependencyvalue) */
    valueDependencies: ValueDependency[]
    coverageSections: Record<string, CoverageSectionConfig>
    /** Product coverage map - coverage codes with display names (for premium breakdown) */
    coverageMap: ProductCoverageMap[]
    /** Product coverage risk map - coverage to risk item mapping */
    coverageRiskMap: ProductCoverageRiskMap[]
    /** Product risk item map - section headers (risk item codes and names) */
    riskItemMap: ProductRiskItemMap[]
    /** Product riders - optional riders/add-ons available for this product */
    riders: ProductRider[]
    /** Product funds - available funds for ULIP products */
    funds: ProductFund[]
    /** Dynamic datasource for keyword dropdown binding (e.g., PTPPTMASTER lookup tables) */
    datasource: DatasourceMap
    /** Pre-indexed datasource for O(1) lookups (built on config load) */
    indexedDatasource?: IndexedDatasourceMap
    /** Insured category config — min/max per category per coverage type (HLTH LOB) */
    insuredCategories: InsuredCategoryConfig[]
}

/** Insured category config from productconfig.insuredcategory */
export interface InsuredCategoryConfig {
    id: number
    category: string
    mincount: number | null
    maxcount: number | null
    parentcategory: string | null
    familycombo: number
    coveragetype: string
    issubset: boolean
    subset: string | null
    /** Display flag: 1 = show in UI counters, null/0 = hidden (e.g., Total_Primary) */
    display?: number | null
    /** Section grouping: 'Primary' or 'Secondary' — used for section-based total limits */
    section?: string | null
}

/** API Response wrapper */
export interface APIResponse<T> {
    statusCode: number
    statusMsg?: string
    response: T
}

/** API response structure from GetProductInitialData */
export interface ProductConfigAPIResponse {
    productid: number
    productname: string
    productkeyword: ProductKeyword[]
    productkeywordvalue: ProductKeywordValue[]
    productkeyworddependency: FieldDependency[]
    productkeyworddependencyvalue: ValueDependency[]
    productcoveragemap?: ProductCoverageMap[]
    productcoverageriskmap?: ProductCoverageRiskMap[]
    productriskitemmap?: ProductRiskItemMap[]
    riders?: ProductRider[]
    funds?: ProductFund[]
    /** Dynamic datasource for dropdown binding (keyed by datasource name) */
    productkeyworddatasource?: DatasourceMap
    /** Insured category config (HLTH LOB) */
    insuredcategory?: InsuredCategoryConfig[]
}

/** Wizard step configuration */
export interface WizardStepConfig {
    id: number
    key: string
    name: string
    sections: string[]
    icon?: string
    description?: string
}

// ============================================
// QUOTATION PARSE RESULT TYPES
// Separation of concerns: formData vs metadata
// ============================================

/** Workflow role with assigned user IDs */
export interface WorkflowRole {
    rolecode: string
    userid: string[]
}

/** Workflow info entry from API */
export interface WorkflowInfoEntry {
    wfrequestmaster?: {
        lastactioncategory?: string | null
        currentstatecode?: string
        status?: string
        currentroles?: WorkflowRole[]
    }
    allowedactions?: Array<{ actioncode: string; actionname?: string } | string>
}

/**
 * Metadata from GetQuotationString that should NOT be saved back to inputjson
 * These are either:
 * - Calculated/output values from backend (premiumData)
 * - Workflow state that changes independently
 * - IDs that are passed via separate params
 */
export interface QuotationMetadata {
    /** Parsed premium breakdown from output values */
    premiumData?: Record<string, unknown>
    /** Total premium amount (rounded) */
    premiumAmount?: number
    /** Workflow info array from WORKFLOWDETAILS */
    workflowInfos?: WorkflowInfoEntry[]
    /** Current roles for bucket detection */
    workflowCurrentRoles?: WorkflowRole[]
    /** Allowed workflow actions */
    workflowAllowedActions?: string[]
    /** Workflow status */
    wfstatus?: string
    /** Last action category - determines if quote is editable */
    lastactioncategory?: string | null
    /** Journey status (QUOTE, PROPOSAL, PAYMENT, POLICY) */
    journeystatus?: string
    /** Whether quote has been submitted */
    quoteSubmitted?: boolean
    /** Prospect ID for payment */
    prospectid?: string
    /** Customer ID from SaveCustomerData */
    customerid?: string
    /** Whether proposal has been submitted (ispfsubmitted=CMPL) */
    proposalSubmitted?: boolean
}

/**
 * Result of parsing GetQuotationString response
 * Separates user-editable form data from system metadata
 */
export interface ParsedQuotationResult {
    /** User-editable form fields - only this gets saved back to inputjson */
    formData: Record<string, unknown>
    /** System metadata - NOT saved back, used for UI state */
    metadata: QuotationMetadata
}
