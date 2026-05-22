/**
 * Reinsurance Product Types
 * Types for product-level reinsurance mapping with cession rules and program variations
 */

// ============================================================================
// Base Interfaces
// ============================================================================

export interface IReinsuranceProduct {
    id: string
    productid: number
    productcode: string
    productname: string
    lobcode?: string
    lobname?: string
    fromeffectivedate?: string
    toeffectivedate?: string
    cessionCount: number
    programStatus: 'mapped' | 'partial' | 'unmapped'
    mappingType?: 'product' | 'coverage' | 'custom'
}

// ============================================================================
// Condition Types for Cession Eligibility
// ============================================================================

export type LogicOperator = 'WHERE' | 'AND'

export type ConditionOperator =
    | 'equals'
    | 'notEquals'
    | 'in'
    | 'notIn'
    | 'greaterThan'
    | 'lessThan'
    | 'between'
    | 'contains'

export interface ICessionCondition {
    id: string
    logic: LogicOperator
    field: string
    fieldLabel?: string
    operator: ConditionOperator
    value: string | string[]
    value2?: string // For BETWEEN operator
    sequence: number
}

export interface IConditionField {
    fieldcode: string
    fieldname: string
    datatype: 'string' | 'number' | 'date' | 'boolean'
    values?: { value: string; label: string }[]
    isMultiSelect?: boolean
}

// ============================================================================
// Cession Rule Types
// ============================================================================

export interface ICessionRule {
    id: string
    name: string
    conditions: ICessionCondition[]
    fromDate: string
    toDate: string
    isExpanded: boolean
    sequence: number
}

// ============================================================================
// Program Mapping Types (Step 2)
// ============================================================================

export interface IParameterVariation {
    id: string
    parameterValue: string
    parameterLabel?: string
    programId: string
    programCode: string
    programName?: string
    fromDate: string
    toDate: string
}

export interface ICessionProgramMapping {
    cessionId: string
    cessionName: string
    ruleCount: number
    hasVariation: boolean
    parameterType?: string
    parameterTypeLabel?: string
    // Single program (when hasVariation = false)
    programId?: string
    programCode?: string
    programName?: string
    fromDate?: string
    toDate?: string
    // Variations (when hasVariation = true)
    variations?: IParameterVariation[]
}

// ============================================================================
// Product Mapping Modal Types
// ============================================================================

export interface IProductDirectMapping {
    productId: number
    programId: string
    programCode: string
    programName?: string
    fromDate: string
    toDate: string
}

// ============================================================================
// Coverage Mapping Modal Types
// ============================================================================

export interface ICoverageGroupMapping {
    productId: number
    coverageGroupId: string
    coverageGroupCode: string
    coverageGroupName?: string
    programId: string
    programCode: string
    programName?: string
    fromDate: string
    toDate: string
}

// ============================================================================
// Wizard State Types
// ============================================================================

export interface IWizardStep {
    id: string
    title: string
    description: string
    isComplete: boolean
    hasErrors: boolean
}

export const CUSTOM_MAPPING_WIZARD_STEPS: IWizardStep[] = [
    {
        id: 'cession-setup',
        title: 'Cession Setup',
        description: 'Define cession eligibility rules',
        isComplete: false,
        hasErrors: false,
    },
    {
        id: 'program-mapping',
        title: 'Program Mapping',
        description: 'Map programs to cessions',
        isComplete: false,
        hasErrors: false,
    },
]

// ============================================================================
// Form Data Types
// ============================================================================

export interface ICustomMappingFormData {
    productId: number
    productCode: string
    productName: string
    cessionRules: ICessionRule[]
    programMappings: ICessionProgramMapping[]
}

// ============================================================================
// API Response Types
// ============================================================================

export interface IRIProductCessionRule {
    riproductcessionruleid: string
    productid: number
    cessionname: string
    conditions: string // JSON string
    fromeffectivedate: string
    toeffectivedate: string
    sequence: number
    companycode: string
    regcode: string
    isdeleted?: boolean
}

export interface IRIProductProgramMap {
    riproductprogrammapid: string
    riproductcessionruleid: string
    riprogramid: string
    riprogramcode: string
    riprogramname?: string
    hasvariation: boolean
    parametertype?: string
    fromeffectivedate: string
    toeffectivedate: string
    companycode: string
    regcode: string
    isdeleted?: boolean
}

export interface IRIProductProgramVariation {
    riproductprogramvariationid: string
    riproductprogrammapid: string
    parametervalue: string
    riprogramid: string
    riprogramcode: string
    riprogramname?: string
    fromeffectivedate: string
    toeffectivedate: string
    companycode: string
    regcode: string
    isdeleted?: boolean
}

// ============================================================================
// API Payloads
// ============================================================================

export interface ISaveCessionRulesPayload {
    productid: number
    cessionRules: Array<{
        id?: string
        cessionname: string
        conditions: ICessionCondition[]
        fromeffectivedate: string
        toeffectivedate: string
        sequence: number
    }>
    companycode: string
    regcode: string
}

export interface ISaveProgramMappingsPayload {
    productid: number
    programMappings: Array<{
        cessionRuleId: string
        hasVariation: boolean
        parameterType?: string
        programId?: string
        fromDate?: string
        toDate?: string
        variations?: Array<{
            parameterValue: string
            programId: string
            fromDate: string
            toDate: string
        }>
    }>
    companycode: string
    regcode: string
}

// ============================================================================
// Hook Return Types
// ============================================================================

export interface IUseReinsuranceProductReturn {
    // Data
    data: {
        data: IReinsuranceProduct[]
        total: number
        page: number
        pageSize: number
        totalPages: number
    }
    isLoading: boolean

    // Pagination & Search
    searchTerm: string
    setSearchTerm: (value: string) => void
    page: number
    setPage: (page: number) => void
    pageSize: number
    setPageSize: (size: number) => void
    lobFilter: string
    setLobFilter: (value: string) => void
    statusFilter: string
    setStatusFilter: (value: string) => void

    // Selected item
    selectedProduct: IReinsuranceProduct | null

    // Modal states
    isProductMappingOpen: boolean
    setIsProductMappingOpen: (open: boolean) => void
    isCoverageMappingOpen: boolean
    setIsCoverageMappingOpen: (open: boolean) => void
    isCustomWizardOpen: boolean
    setIsCustomWizardOpen: (open: boolean) => void

    // Actions
    handleProductMapping: (product: IReinsuranceProduct) => void
    handleCoverageMapping: (product: IReinsuranceProduct) => void
    handleCustomMapping: (product: IReinsuranceProduct) => void

    // Utils
    loadData: () => void
}
