/**
 * Product Configuration Service
 * Re-exports all modules for backward compatibility
 */

// Types
export type {
    ProductKeyword,
    ProductKeywordValue,
    FieldDependency,
    ValueDependency,
    ProductDependency,
    CoverageSectionConfig,
    CoverageGroupMasterDTO,
    CoverageMasterDTO,
    ProductCoverageMap,
    ProductCoverageRiskMap,
    ProductRiskItemMap,
    ProductRider,
    ProductFund,
    ProductConfig,
    APIResponse,
    ProductConfigAPIResponse,
    WizardStepConfig,
    // Datasource types
    FieldValueMetadata,
    FieldValueData,
    DatasourceRow,
    DatasourceMap,
    IndexedDatasource,
    IndexedDatasourceMap,
    // Insured category config (HLTH LOB)
    InsuredCategoryConfig,
    // Quotation parse result types (separation of concerns)
    WorkflowRole,
    WorkflowInfoEntry,
    QuotationMetadata,
    ParsedQuotationResult,
} from './types'

export type { DefaultValueOption } from './fieldUtils'

// API
export {
    fetchProductConfig,
    fetchMappingKeywordGroupId,
    fetchDefaultValues,
    saveQuotation,
    getSavedQuotation,
    parseQuotationData,
    parseOutputDataToPremium,
    getAllQuotations,
    getAllProposals,
} from './api'
export type {
    QuotationIds,
    QuotationStatus,
    SaveQuotationResponse,
    SaveQuotationOptions,
    GetQuotationResponse,
    QuotationListItem,
    GetAllQuotationsResponse,
} from './api'

// Helpers
export {
    getKeywordsBySection,
    getAddonFlags,
    getAddonRelatedFields,
    getRepeaters,
    getRepeaterChildFields,
    getKeywordOptions,
    getCoverageFields,
    getLocationFields,
    getPolicyFields,
    getHistoryFields,
    getClaimsRepeater,
    getProposerFields,
    getPageFields,
    getFieldsGroupedByParent,
    filterProposerData,
    PROPOSER_SECTIONS,
} from './helpers'

// Dependencies
export {
    evaluateExpression,
    checkFieldVisibility,
    filterKeywordValues,
    getFilteredKeywordOptions,
    getFieldDependencies,
    getDependentFields,
    getVisibleDependentFields,
} from './dependencies'

// Field Utilities
export {
    getAllSections,
    getSectionFields,
    getRootFields,
    getChildFields,
    isYesNoField,
    isCurrencyField,
    isDateField,
    isTextareaField,
    isDateRangeField,
    isGenderField,
    isCalculatedAgeField,
    getFieldUIType,
    parseKeywordMetadata,
    getCalculatedFields,
    evaluateFormula,
    evaluateDateFormula,
    evaluateDefaultValue,
    DEFAULT_CAR_STEPS,
    getWizardSteps,
    getStepFields,
} from './fieldUtils'

// Datasource Helpers
export {
    buildDatasourceIndex,
    parseLookupKeywords,
    evaluateLookup,
    getMappingOptionsIndexed,
    getFilterMappingOptionsIndexed,
    getDynamicKeywordOptions,
    getDatasourceDependencies,
    usesDatasource,
} from './datasourceHelpers'
