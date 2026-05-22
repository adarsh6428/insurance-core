/**
 * GTL Service Layer
 * Barrel export for all GTL services
 */

// Quotation services
export {
    saveQuotationGroup,
    saveCustomerData,
    getQuotationGroup,
    saveQuotationAttribute,
    getQuotationAttribute,
    saveGTLQuotation,
    getGTLQuotationInfo,
    getAllGTLQuotations,
    validateAndCalculate,
    cloneGTLQuotation,
    deactivateGTLQuotation,
    renameGTLQuotation,
    submitGTLPlan,
    parseGTLPremiumFromOutput,
    parseWorkflowFromQuotationInfo,
    parseSTPFromQuotationInfo,
    parseWorkflowHistory,
} from './gtlQuotationService'
export type {
    QuotationAttributeItem,
    ISubmitGTLPlanResponse,
    IGTLQuotationInfoResponse,
} from './gtlQuotationService'

// Demography services
export {
    generateDemographyTemplate,
    parseDemographyExcel,
} from './gtlDemographyService'
export type { GTLDemographyParseResult } from './gtlDemographyService'

// Proposal services
export {
    createProposal,
    finalizeQuote,
    saveProposal,
    submitQuoteForSTP,
} from './gtlProposalService'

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
} from './gtlWorkflowService'

// Member validation services
export {
    validateMemberData,
    getMemberQuotationData,
    parseMemberValidationResponse,
} from './gtlMemberValidationService'

// Premium calculator
export {
    calculateGTLPremium,
    calculateGTLPremiumV2,
} from './gtlPremiumCalculator'
export type {
    IGTLPremiumCalcInput,
    IGTLPremiumCalcResult,
} from './gtlPremiumCalculator'

// Rate table service
export {
    parseRateTableExcel,
    lookupDeathRate,
    lookupRiderRate,
    generateRateTableTemplate,
} from './gtlRateTableService'

// Per-member calculator
export {
    calculatePerMemberPremium,
    calculateSingleMemberPremium,
    calculateReinsuranceSplit,
    identifyFCLMembers,
    aggregateDemographyFromMembers,
} from './gtlPerMemberCalculator'
export type { IPerMemberCalcInput } from './gtlPerMemberCalculator'

// Experience rating
export { computeExperienceRating } from './gtlExperienceRatingService'
export type {
    IGTLExperienceRatingInput,
    IGTLExperienceRatingResult,
} from './gtlExperienceRatingService'

// Claims experience service (Buhlmann credibility)
export {
    generateClaimsExperienceTemplate,
    parseClaimsExperienceExcel,
    calculateBuhlmannCredibility,
    computeExperienceAnalytics,
} from './gtlClaimsExperienceService'
export type { IGTLClaimsExperienceParseResult } from './gtlClaimsExperienceService'

// Dynamic member template service
export {
    generateQuoteMemberTemplate,
    generateFinalizationTemplate,
    parseQuoteMemberTemplate,
    parseFinalizationTemplate,
    computeMemberSA,
    computeRiderSA,
} from './gtlDynamicMemberTemplateService'

// Endorsement upload service
export {
    generateEndorsementTemplate,
    parseEndorsementExcel,
    validateEndorsementUpload,
} from './gtlEndorsementUploadService'

// Policy document generation
export {
    generatePolicySchedulePdf,
    generateCOIPdf,
    buildPolicyScheduleFilename,
    buildCOIFilename,
} from './gtlPolicyDocService'
export type {
    IPolicySchedulePdfOptions,
    ICOIPdfOptions,
    IPolicyCoverageDetail,
    IPremiumBreakdownItem,
} from './gtlPolicyDocService'

// Excel utilities
export { createStyledWorksheet, workbookToBlob } from './gtlExcelUtils'

// Smart member upload
export {
    getMemberDataKeywords,
    parseMemberExcelRaw,
    generateDynamicMemberTemplate,
    fuzzyMatchColumns,
    fuzzyMatchValues,
    autoDetectValueMappings,
    parseDateToISOEnhanced,
    transformMemberData,
    validateTransformedMembers,
    generateDemographyFromMembers,
    getUniqueColumnValues,
    getSampleValues,
} from './gtlSmartMemberService'
export type { IDateParseResult } from './gtlSmartMemberService'

// Smart claims upload
export {
    getClaimsDataKeywords,
    parseClaimsExcelRaw,
    generateClaimsTemplate,
    fuzzyMatchClaimsColumns,
    autoDetectClaimsValueMappings,
    transformClaimsData,
    validateTransformedClaims,
    computeClaimsUploadSummary,
} from './gtlSmartClaimsService'

// Smart endorsement upload
export {
    getEndorsementAdditionKeywords,
    convertTransformedToEndorsementMembers,
    buildDemoTransformedEndorsementData,
    ENDORSEMENT_ADDITION_KEYWORDS,
} from './gtlSmartEndorsementService'

// Member count utils
export {
    computeMemberCounts,
    MEMBER_COUNT_KEYWORDS,
} from './gtlMemberCountUtils'

// Claims analytics
export {
    computeClaimsAnalytics,
    mapActuarialToFormFields,
    applyClaimsFilters,
    deriveFilterOptions,
} from './gtlClaimsAnalyticsService'

// Data quality
export {
    computeFieldStats,
    computeDataQualitySummary,
} from './gtlDataQualityService'
export type {
    IFieldStats,
    IDataQualitySummary,
    IDQKeywordInfo,
} from './gtlDataQualityService'

// Endorsement services
export {
    submitGTLEndorsement,
    getGTLEndorsements,
    calculateEndorsementPremium,
    validateEndorsementMembers,
    getMockEndorsements,
    getMockEndorsementById,
} from './gtlEndorsementService'
export type {
    IGTLEndorsementRequest,
    IGTLEndorsementMember,
    IGTLEndorsementPremiumImpact,
} from './gtlEndorsementService'

// Rate sheet Excel
export {
    generateRateSheetExcel,
    parseRateSheetExcel,
} from './gtlRateSheetExcelService'

// Proposal PDF
export {
    generateProposalPdf,
    buildProposalPdfFilename,
    getDefaultProposalSections,
} from './gtlProposalPdfService'
export type {
    IProposalPdfOptions,
    IProposalPdfSections,
    IProposalGroupData,
    IProposalBranding,
} from './gtlProposalPdfService'

// Renewal services
export {
    getRenewalCandidates,
    createRenewalQuote,
    getRenewalComparison,
} from './gtlRenewalService'
export type {
    IGTLRenewalCandidate,
    IGTLRenewalComparison,
    IGTLRenewalComparisonRow,
    IClaimRecord,
} from './gtlRenewalService'

// Quotation demo data
export {
    buildDemoCalcResponse,
    buildDemoQuotationGroups,
    buildDemoQuotationGroup,
    buildDemoQuotationInfo,
    buildDemoGroupQuotations,
    buildDemoPlanList,
    buildDemoQuotationAttribute,
    buildDemoMemberValidation,
    buildDemoWorkflowActions,
    buildDemoRateTable,
} from './demoData/quotationDemoData'

// Rate table demo data
export { buildDemoRateTableSet } from './demoData/rateTableDemoData'

// Claims experience demo data
export { buildDemoClaimsExperience } from './demoData/claimsExperienceDemoData'

// Member demo data
export {
    buildDemoMemberData,
    buildDemoDesignationMappings,
} from './demoData/memberDemoData'

// Pricing config demo data
export {
    buildDemoPricingConfig,
    buildDemoBuhlmannResult,
} from './demoData/pricingConfigDemoData'

// Endorsement demo data
export { buildDemoEndorsementMembers } from './demoData/endorsementDemoData'

// UW Demo data
export {
    GTL_DEMO_COMPANIES,
    getGTLDemoUWData,
    getGTLDemoClaimsHistory,
    getGTLDemoExperienceMetrics,
    getGTLDemoSTPRules,
    getGTLDemoFCLData,
    getUWDemoQuoteData,
    getUWDemoLoadings,
    getUWDemoCoverPremiums,
    getUWDemoMethodPremiums,
    getUWDemoBlending,
    getUWDemoLimits,
    getUWDemoGSTRate,
    getCompanyProfiles,
    getCompanyProfile,
} from './demoData/uwDemoData'
export type {
    GTLDemoCompanyKey,
    IGTLDemoCompanyProfile,
    IClaimsHistoryEntry,
    IExperienceRatingMetrics,
    ISTPRuleResult,
} from './demoData/uwDemoData'

// Service utilities
export { getGTLProductParams, getGTLBaseParams } from './gtlServiceUtils'
