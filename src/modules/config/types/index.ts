/**
 * Config Module Types
 * Type definitions for the Product Configuration module
 */

// ============================================================================
// Engagement & Insurer Types
// ============================================================================

export interface Engagement {
    engagementcode: string
    engagementname: string
    type: 'Engagement' | 'Insurer Engagement'
    applications?: number
}

export interface Insurer {
    companyId: number
    companyCode: string
    insurerName: string
    insurerCode: string
}

// ============================================================================
// Product Types
// ============================================================================

export interface ProductMaster {
    productid: number
    producttype: 'PRODUCT' | 'RIDER' | 'COMBO'
    productname: string
    productcode: string
    lobcode: string
    lobname: string
    sublobcode: string
    sublobname: string
    uin: string | null
    version: number
    effectivedate: string
    expirydate: string | null
    islocked: boolean
    status: 'ACTV' | 'INACTV'
    description: string | null
    imageurl: string | null
    iskypapplicable: boolean
    iscisapplicable: boolean
    ispasaapplicable: boolean
    addedby: string
    addeddate: string
    updatedby: string | null
    updateddate: string | null
    lob?: string
    sublob?: string
}

export interface ProductVersion {
    versionid: number
    productid: number
    version: number
    effectivedate: string
    expirydate: string | null
    status: string
    addedby: string
    addeddate: string
}

export interface ProductListParams {
    page: number
    pageSize: number
    productType?: 'PRODUCT' | 'RIDER' | 'COMBO'
    lobCode?: string
    status?: string
    searchText?: string
    sortBy?: string
    sortDirection?: 'ASC' | 'DESC'
    insurerCode?: string
}

export interface SaveProductData {
    producttype: string
    productname: string
    productcode?: string
    lobcode: string
    sublobcode: string
    uin?: string
    version?: number
    effectivedate: string
    expirydate?: string
    islocked: boolean
    description?: string
    imageurl?: string
    iskypapplicable: boolean
    iscisapplicable: boolean
    ispasaapplicable: boolean
}

// ============================================================================
// Keyword Types (moved to inputKeywords/NewKeywordListV1Types.ts)
// ============================================================================

export * from './inputKeywords/NewKeywordListV1Types'

export interface SaveProductPayload {
    productid: string
    productname: string
    lob: string
    productuin: null
    sublob: string
    companycode: string
    regcode: null
    prodtype: string
    shortform: null
}

// ============================================================================
// Coverage & Risk Types
// ============================================================================

export interface CoverageMaster {
    coverageid: number
    coveragecode: string
    coveragename: string
    coveragegroup?: string
    description?: string
    isactive: boolean
}

export interface RiskItemMaster {
    riskitemid: number
    riskitemcode: string
    riskitemname: string
    description?: string
    isactive: boolean
}

export interface CoverageRiskMapping {
    mappingid: number
    coveragecode: string
    coveragename: string
    riskitemcode: string
    riskitemname: string
}

export interface ProductCoverageMap {
    productid: number
    coveragecode: string
    coveragename: string
    coveragegroup?: string
    ismandatory: boolean
    sequence: number
}

// ============================================================================
// Rate Table Types
// ============================================================================

export interface RateTableConfig {
    ratetableid: string | number
    ratetabledetailuid: string | number
    ratetabletypeuid: string | number
    ratetablename: string
    productid: number
    status: 'PENDING' | 'UPLOADED' | 'ACTIVE'
    fromeffectivedate: string
    toeffectivedate: string | null
    ismaxmatch: boolean
    istemplate: boolean
    addedby: string
    addeddate: string
    editableby?: string
}

export interface RateTableRawResponse {
    ratetabletypeuid?: string | number
    ratetabledetailuid?: string | number
    validationratetype?: string
    ratetabletypedescription?: string
    productid?: number
    status: 'PENDING' | 'UPLOADED' | 'ACTIVE' | string
    fromeffectivedate?: string
    toeffectivedate?: string | null
    template?: string
    editableby?: string
    filtercondition?: string | null
    ratefiltertype?: string | null
    templatecount?: number | null
    ratetabletypeuidlist?: string | null
    // Common fields
    ratetableid?: string | number
    ratetablename?: string
}

export interface RateTableDependency {
    dependencyid: number
    ratetableid: number
    keyword: string
    keywordtype: 'Input' | 'Custom' | 'Output'
    keyworddatatype: string
    conditiontype: 'EQ' | 'BETWEEN' | 'GT' | 'LT' | 'GTE' | 'LTE'
    ismandatory: boolean
    isnullable: boolean
    sequence: number
    priorityscore: number
}

export interface RateTableData {
    [key: string]: string | number | null
}

// ============================================================================
// Formula Types
// ============================================================================

export * from './formula'
export * from './functions'

// ============================================================================
// Validation Rule Types
// ============================================================================

export * from './Validations'

// ============================================================================
// STP Rule Detail Types
// ============================================================================

export * from './STPRules'

// ============================================================================
// Config Steps Types
// ============================================================================

export interface ConfigStep {
    stepid: number
    stepname: string
    stepcode: string
    modulename: string
    iscomplete: boolean
    isapplicable: boolean
    sequence: number
}

export interface ConfigStepStatus {
    productid: number
    version: number
    steps: ConfigStep[]
    overallProgress: number
}

// ============================================================================
// API Response Types
// ============================================================================

export interface ApiMessage {
    message: string
    messageCode: string
    messageType?: 'SUCCESS' | 'ERROR' | 'WARNING' | 'INFO'
}

export interface ApiResponse<T> {
    statusCode: number
    response: T
    messages: ApiMessage[]
}

export interface PaginatedResponse<T> {
    totalCount: number
    pageNumber: number
    pageSize: number
    data: T[]
}

// ============================================================================
// LOB Types (from common config)
// ============================================================================

export interface LOB {
    lobcode: string
    lobname: string
    isactive: boolean
}

export interface SubLOB {
    sublobcode: string
    sublobname: string
    lobcode: string
    isactive: boolean
}

// ============================================================================
// Dashboard Types
// ============================================================================

export interface DashboardStats {
    productCount: number
    keywordCount: number
    rateTableCount: number
    formulaCount: number
    recentProducts: ProductMaster[]
}

// ============================================================================
// Form State Types
// ============================================================================

export interface ProductFormData {
    producttype: string
    productname: string
    productcode: string
    lobcode: string
    sublobcode: string
    uin: string
    effectivedate: string
    expirydate: string
    description: string
    imageurl: string
    islocked: boolean
    iskypapplicable: boolean
    iscisapplicable: boolean
    ispasaapplicable: boolean
}

// ============================================================================
// Product Suggestion Types
// ============================================================================

// ============================================================================
// Status Mapping Types
// ============================================================================

export interface StatusMappingRow {
    _uid: string
    isSelected: boolean
    statusName: string
    description: string
    errorMessage: string
}
export interface StatusMappingItem {
    status: string
    activestatus1: string | null
    transactioncode: string | null
    productid: number | null
    regcode: string | null
    metadata1: string | null
    updatedby: string | null
    fromversionid: string | null
    toversionid: string | null
    fromeffectivedate: string | null
    toeffectivedate: string | null
    id: number | null
}

export * from './suggestion.types'
export * from './termsAndConditions.types'
