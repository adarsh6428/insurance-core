/**
 * GHI Service Layer
 * Barrel export for all GHI services
 */

// Quotation services
export {
    saveQuotationGroup,
    saveCustomerData,
    getQuotationGroup,
    saveQuotationAttribute,
    getQuotationAttribute,
    saveGHIQuotation,
    getGHIQuotationInfo,
    getAllGHIQuotations,
    validateAndCalculate,
    cloneGHIQuotation,
    deactivateGHIQuotation,
    renameGHIQuotation,
    submitGHIPlan,
    parseGHIPremiumFromOutput,
    parseWorkflowFromQuotationInfo,
    parseSTPFromQuotationInfo,
    parseWorkflowHistory,
} from './ghiQuotationService'
export type {
    QuotationAttributeItem,
    ISubmitGHIPlanResponse,
    IGHIQuotationInfoResponse,
} from './ghiQuotationService'

// Demography services
export {
    generateDemographyTemplate,
    parseDemographyExcel,
} from './ghiDemographyService'
export type { DemographyParseResult } from './ghiDemographyService'

// Proposal services
export {
    createProposal,
    finalizeQuote,
    saveProposal,
    submitQuoteForSTP,
} from './ghiProposalService'

// Workflow services
export {
    saveWorkflowAction,
    getAvailableActions,
    createPlanQuotation,
    savePlanAssignment,
    savePlanDefaultInputs,
    savePlanRateTable,
    getPlanRateTable,
    getPlanDefaultInputs,
    getPlanList,
    getPlanRateTableV2,
    savePlanRateTableV2,
    deletePlanRateTable,
    getEndorsementRate,
} from './ghiWorkflowService'

// Rate sheet Excel services
export {
    generateRateSheetExcel,
    parseRateSheetExcel,
} from './ghiRateSheetExcelService'
export type { IRateSheetChanges } from './ghiRateSheetExcelService'

// Smart member upload services
export {
    getMemberDataKeywords,
    parseMemberExcelRaw,
    generateDynamicMemberTemplate,
    fuzzyMatchColumns,
    fuzzyMatchValues,
    autoDetectValueMappings,
    transformMemberData,
    validateTransformedMembers,
    generateDemographyFromMembers,
    getUniqueColumnValues,
    getSampleValues,
    parseDateToISOEnhanced,
} from './ghiSmartMemberService'
export type { IDateParseResult } from './ghiSmartMemberService'

// Smart claims upload services
export {
    getClaimsDataKeywords,
    parseClaimsExcelRaw,
    generateClaimsTemplate,
    fuzzyMatchClaimsColumns,
    autoDetectClaimsValueMappings,
    transformClaimsData,
    validateTransformedClaims,
    computeClaimsUploadSummary,
} from './ghiSmartClaimsService'

// Data quality services
export {
    computeFieldStats,
    computeDataQualitySummary,
} from './ghiDataQualityService'
export type {
    IFieldStats,
    IDataQualitySummary,
    IDQKeywordInfo,
    ITopValue,
    IUnfitValue,
} from './ghiDataQualityService'

// Member validation services
export {
    validateMemberData,
    getMemberQuotationData,
    parseMemberValidationResponse,
} from './ghiMemberValidationService'

// Claims analytics services
export {
    computeClaimsAnalytics,
    applyClaimsFilters,
    deriveFilterOptions,
    mapActuarialToFormFields,
} from './ghiClaimsAnalyticsService'
export type {
    ITransformedClaimsRecord,
    IClaimsAnalytics,
    IChartDataItem,
    IClaimsFilterState,
    IClaimsFilterOptions,
    IClaimsAnalyticsInput,
    IClaimsAnalyticsResult,
    IActuarialMetrics,
    ISeverityBracket,
    IRepeatClaimantSummary,
    IMonthlyTrendItem,
    ICostControlMetrics,
} from './ghiClaimsAnalyticsService'

// Endorsement services
export {
    submitGHIEndorsement,
    getGHIEndorsements,
    calculateEndorsementPremium,
    validateEndorsementMembers,
    getMockEndorsements,
    getMockEndorsementById,
} from './ghiEndorsementService'

// Policy document services
export {
    generatePolicySchedulePdf,
    generateCOIPdf,
    buildPolicyScheduleFilename,
    buildCOIFilename,
} from './ghiPolicyDocService'
export type {
    IPolicySchedulePdfOptions,
    ICOIPdfOptions,
    IPolicyCoverageDetail,
    IPremiumBreakdownItem,
} from './ghiPolicyDocService'

// Service utilities
export { getGHIProductParams, getGHIBaseParams } from './ghiServiceUtils'
