/**
 * Cession Config Types
 * Types for RI Cession Group and RI Cession Program Group Map
 */

// ============================================================================
// API Response Types (raw from backend)
// ============================================================================

export interface IRICessionGroupRaw {
    ricessiongroupid: number
    cessiongroupcode: string
    cessionname: string | null
    cessionbasis: string | null
    riproductgroupcode: string
    riprogramgroupcode: string
    ricessiongrouprule: string | null
    cessionvariation: string | null
    fromeffectivedate: string | null
    toeffectivedate: string | null
    fromuwdate: string | null
    touwdate: string | null
    hasadditionalprogramvariation: boolean
    sitype: string | null
    siattribute: string | null
    premiumtype: string | null
    premiumattribute: string | null
    metadata: string | null
    regcode: string
    companycode: string
}

export interface IRICessionProgramGroupMapRaw {
    ricessionprogramgroupmapid: number
    ricessiongroupid: number
    riprogramgroup: string
    ricessionprogramrule: string | null
    fromeffectivedate: string | null
    toeffectivedate: string | null
    fromuwdate: string | null
    touwdate: string | null
    metadata: string | null
    regcode: string
    companycode: string
}

// ============================================================================
// UI Types (used in components)
// ============================================================================

export interface IRICessionGroup {
    id: string // ricessiongroupid as string
    ricessiongroupid: number
    cessiongroupcode: string
    cessionname: string | null
    cessionbasis: string | null
    riproductgroupcode: string
    riprogramgroupcode: string
    ricessiongrouprule: string | null
    cessionvariation: string | null
    fromeffectivedate: string | null
    toeffectivedate: string | null
    fromuwdate: string | null
    touwdate: string | null
    hasadditionalprogramvariation: boolean
    sitype: string | null
    siattribute: string | null
    premiumtype: string | null
    premiumattribute: string | null
    metadata: string | null
    regcode: string
    companycode: string
}

// ============================================================================
// Request Types
// ============================================================================

export interface IGetRICessionGroupRequest {
    ricessiongroupid?: number | null
    cessiongroupcode?: string | null
    riproductgroupcode?: string | null
    riprogramgroupcode?: string | null
    companycode?: string
    regcode?: string
}

export interface IDeleteRICessionGroupRequest {
    ricessiongroupid: number
    companycode?: string
}

// ============================================================================
// UI Form Types (Add/Edit form)
// ============================================================================

export interface CessionConfigItem {
    id: string
    cessionId: string
    cessionName: string
    cessionGroupCode: string
    basisOfCession: 'Product' | 'Coverage' | 'Custom'
    cessionRule: string
    hasAdditionalProgramCondition: boolean
    cessionVariation: string | null
    fromEffectiveDate: string
    toEffectiveDate: string | null
    fromUwDate: string | null
    toUwDate: string | null
    isActive: boolean
}

export interface CessionProductMapping {
    productCode: string
    productName: string
    effectiveFromDate: string
    effectiveToDate: string | null
    uwFromDate: string | null
    uwToDate: string | null
}

export interface CessionWhereCondition {
    id: string
    field: string
    operator:
        | 'EQ'
        | 'NOTEQ'
        | 'GT'
        | 'LT'
        | 'GTEQ'
        | 'LTEQ'
        | 'IN'
        | 'NOTIN'
        | ''
    value: string
}

// Program Condition Rule - individual rule row (When/And row)
export interface IProgramConditionRule {
    id: string
    conjunction: 'When' | 'And'
    field: string
    operator: string
    value: string
}

// Program Condition Group - collection of rules with a program group selection
export interface IProgramConditionGroup {
    id: string
    rules: IProgramConditionRule[]
    programGroup: string
}

// Split Parameter Configuration
export interface ISplitParameterConfig {
    id: string
    parameter: string
    values: string[]
}

export interface CessionFormData {
    cessionName: string
    defaultCover: string
    programVariation: boolean
    programMap: string
    cessionSplit: boolean
    splitBy: string
    splitCriteria: string
    coverageGroups: string[]
    // New structured fields
    effectiveFromDate: string
    effectiveToDate: string | null
    hasProgramVariation: boolean
    programConditionGroups: IProgramConditionGroup[]
    hasCessionSplit: boolean
    splitParameters: ISplitParameterConfig[]
    // Legacy fields (kept for compatibility)
    canBeSplitted: boolean
    splitByReference: string
    programGroup: string
    products: CessionProductMapping[]
    coverageGroup: string
    hasAdditionalVariation: boolean
    whereConditions: CessionWhereCondition[]
    uwFromDate: string | null
    uwToDate: string | null
}

export type CessionBasis = 'Product' | 'Coverage' | 'Custom'

// Dropdown options for condition fields
export type ConditionField =
    | 'SA'
    | 'Age'
    | 'Premium'
    | 'Term'
    | 'Location'
    | 'Coverage'
export type ConditionOperator =
    | 'Greater than'
    | 'Less than'
    | 'Less than or eq'
    | 'Greater than or eq'
    | 'Equal to'
    | 'Not equal to'
export type SplitParameter =
    | 'Location'
    | 'Age Band'
    | 'Coverage Type'
    | 'Sum Assured Band'
    | 'Premium Band'

// ============================================================================
// RI Cession Group Attr Map — API Types
// ============================================================================

export interface IRICessionGroupAttrMapRaw {
    ricessiongroupattrmapid: number
    ricessiongroupid: number
    productid: number | null
    attributetype: string // 'SI' | 'PREMIUM'
    sourcetype: string // 'COVERLEVEL' | 'POLICYLEVEL' | 'CONSTANT'
    logicalcondition: string | null // JSON filter conditions (POLICYLEVEL)
    attributekey: string | null // poldata key name (required for POLICYLEVEL)
    aggregationoperation: string | null // 'SUM' | 'FIRSTNONZERO' | 'MAX' (COVERLEVEL only, null otherwise)
    transactioncode: string | null
    frompolicyyear: number | null
    topolicyyear: number | null
    constantvalue: number | null
    isrequired: boolean
    fromeffectivedate: string | null
    toeffectivedate: string | null
    remarks: string | null
    companycode: string
    regcode: string
    addedby: string | null
    addeddate: string | null
}

export interface IRICessionGroupAttrMap {
    id: string // ricessiongroupattrmapid as string (required by RiDataTable)
    ricessiongroupattrmapid: number
    ricessiongroupid: number
    productid: number | null
    attributetype: string
    sourcetype: string
    logicalcondition: string | null
    attributekey: string | null
    aggregationoperation: string | null
    transactioncode: string | null
    frompolicyyear: number | null
    topolicyyear: number | null
    constantvalue: number | null
    isrequired: boolean
    fromeffectivedate: string | null
    toeffectivedate: string | null
    remarks: string | null
    companycode: string
    regcode: string
    addedby: string | null
    addeddate: string | null
}

export interface IGetRICessionGroupAttrMapRequest {
    ricessiongroupattrmapid?: number | null
    ricessiongroupid?: number | null
    attributetype?: string | null
    companycode?: string
}

export interface ISaveRICessionGroupAttrMapRequest {
    id: number // 0 = insert, > 0 = update
    ricessiongroupid: number
    productid: number | null
    attributetype: string
    sourcetype: string
    logicalcondition: string | null
    attributekey: string | null
    aggregationoperation: string | null
    transactioncode: string | null
    frompolicyyear: number | null
    topolicyyear: number | null
    constantvalue: number | null
    isrequired: boolean
    fromeffectivedate: string | null
    toeffectivedate: string | null
    remarks: string | null
    companycode?: string
    regcode?: string
}

export interface IDeleteRICessionGroupAttrMapRequest {
    ricessiongroupattrmapid: number
    companycode?: string
}

// Dropdown option constants for AttrMap form
export const ATTRIBUTE_TYPE_OPTIONS = [
    { value: 'SI', label: 'Sum Insured (SI)' },
    { value: 'PREMIUM', label: 'Premium' },
] as const

export const SOURCE_TYPE_OPTIONS = [
    { value: 'POLICYLEVEL', label: 'Policy Level' },
    { value: 'COVERLEVEL', label: 'Cover Level' },
    { value: 'CONSTANT', label: 'Constant' },
] as const

export const AGGREGATION_OPTIONS = [
    { value: 'SUM', label: 'Sum of All Cover Values' },
    { value: 'FIRSTNONZERO', label: 'First Non-Zero Value' },
    { value: 'MAX', label: 'Max from All Covers' },
] as const
