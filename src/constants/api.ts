/**
 * API Constants
 * Centralized API configuration for endpoints, headers, status codes, and timeouts
 */

// Service API base paths (reduces string repetition across ~200 endpoint definitions)
const PRODUCTCONFIG = 'productconfig/api'
const BUYSELL = 'buyselltransaction/api'
const PAS = 'pastransaction/api'
const COMMON = 'common/api'
const COMMONTX = 'commontransaction/api'
const REINSURANCE = 'reinsurance/api'
const KNOWLEDGEBOT = 'knowledgebot/api'
const CLAIM = 'claimtransaction/api'
const DOCCONFIG = 'docconfig/api'
const USERMGMT = 'usermanagement/api'
const BUYSELLCONFIG = 'buysellconfig/api'
const UICONFIG = 'uiconfig/api'
const WORKFLOWCONFIG = 'workflowconfig/api'
const APICONFIG = 'apiconfig/api'
const CACHE = 'api/CacheStats/'

// API status codes
export const API_STATUS_CODES = {
    SUCCESS: 200,
    CREATED: 201,
    ACCEPTED: 202,
    NO_CONTENT: 204,
    BAD_REQUEST: 400,
    VALIDATION_ERROR: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    CONFLICT: 409,
    UNPROCESSABLE_ENTITY: 422,
    SERVER_ERROR: 500,
    SERVICE_UNAVAILABLE: 503,
} as const

// API endpoints - consolidate all hardcoded endpoints
const _PRODUCT_CONFIG = {
    GET_PRODUCT_INITIAL_DATA: `${PRODUCTCONFIG}/GetProductInitialData`,
    GET_TERMS_CONDITIONS_MASTER: `${PRODUCTCONFIG}/GetTermAndConditionMaster`,
    SAVE_TERMS_CONDITIONS_MASTER: `${PRODUCTCONFIG}/SaveUpdateTermAndConditionMaster`,
    GET_MAPPING_KEYWORD_GROUP_ID: `${PRODUCTCONFIG}/GetMappingKeywordGroupId`,
    INSURER: {
        GET_COMPANY_MASTER_WITH_CONDITION:
            'buysellconfig/api/GetCompanyMasterWithCondition',
        GET_COMPANY_MASTER: 'common/api/GetCompanyMaster',
    },
    // Product Setup
    PRODUCT: {
        GET_LIST: `${PRODUCTCONFIG}/GetProductMasterList`,
        GET_BY_ID: `${PRODUCTCONFIG}/GetProductMaster`,
        SAVE: `${PRODUCTCONFIG}/SaveProductMaster`,
        UPDATE: `${PRODUCTCONFIG}/UpdateProductMaster`,
        CLONE: `${PRODUCTCONFIG}/SaveCopyProduct`,
        GET_VERSIONS: `${PRODUCTCONFIG}/GetProductVersionList`,
        GET_VERSION: `${PRODUCTCONFIG}/GetProductVersion`,
        GET_CONFIG: `${PRODUCTCONFIG}/GetProductConfig`,
        GET_ALL_CONFIG: `${PRODUCTCONFIG}/GetAllProductConfig`,
        GET_DATABASE_MASTERS: `${PRODUCTCONFIG}/GetDataBaseMasters`,
        SAVE_PRODUCT_VERSION: `${PRODUCTCONFIG}/SaveProductVersion`,
    },

    // UIN
    UIN: {
        GET_LIST: `${PRODUCTCONFIG}/GetProductUIN`,
        SAVE: `${PRODUCTCONFIG}/SaveProductUIN`,
    },

    // Keywords
    KEYWORD: {
        GET_LIST: `${PRODUCTCONFIG}/getproductkeyword`,
        GET_VALUES: `${PRODUCTCONFIG}/getproductkeywordvalue`,
        UPSERT: `${PRODUCTCONFIG}/UpsertProductKeyword`,
        DELETE: `${PRODUCTCONFIG}/DeleteProductKeyword`,
        UPSERT_VALUE: `${PRODUCTCONFIG}/UpsertProductKeywordValue`,
        DELETE_VALUE: `${PRODUCTCONFIG}/DeleteProductKeywordValue`,
        REPLACE: `${PRODUCTCONFIG}/ReplaceProductKeyword`,
        REPLACE_VALUE: `${PRODUCTCONFIG}/ReplaceProductKeywordValue`,
        GET_GROUPS: `${PRODUCTCONFIG}/GetKeywordGroup`,
        SAVE_GROUP: `${PRODUCTCONFIG}/SaveKeywordGroup`,
        GET_MAPPING_KEYWORD_GROUP: `${PRODUCTCONFIG}/GetMappingKeywordGroup`,
        SAVE_KEYWORD_GROUP_PRODUCT_MAPPING: `${PRODUCTCONFIG}/SaveKeywordGroupProductMapping`,
        GET_DATASOURCE: `${PRODUCTCONFIG}/getproductkeyworddatasource`,
        SAVE_DATASOURCE: `${PRODUCTCONFIG}/saveproductkeyworddatasource`,
        GET_PROPERTY_OVERRIDE: `${PRODUCTCONFIG}/GetKeywordPropertyOverride`,
        SAVE_PROPERTY_OVERRIDE: `${PRODUCTCONFIG}/SaveKeywordPropertyOverride`,
    },
    // Keyword Sets
    KEYWORD_SET: {
        GET_LIST: `${PRODUCTCONFIG}/GetKeywordSet`,
        UPSERT: `${PRODUCTCONFIG}/UpsertKeywordSet`,
        DELETE: `${PRODUCTCONFIG}/DeleteKeywordSet`,
    },
    // Dependencies
    DEPENDENCY: {
        GET_LIST: `${PRODUCTCONFIG}/GetKeyDependencies`,
        GET_VALUES: `${PRODUCTCONFIG}/GetKeyDependencyValues`,
        UPSERT: `${PRODUCTCONFIG}/UpsertKeyDependency`,
        DELETE: `${PRODUCTCONFIG}/DeleteKeyDependency`,
        UPSERT_VALUE: `${PRODUCTCONFIG}/UpsertKeyDependencyValue`,
        DELETE_VALUE: `${PRODUCTCONFIG}/DeleteKeyDependencyValue`,
    },
    // Coverage & Risk
    COVERAGE: {
        GET_MASTER: `${PRODUCTCONFIG}/GetCoverageMaster`,
        SAVE_MASTER: `${PRODUCTCONFIG}/SaveCoverageMaster`,
        DELETE_MASTER: `${PRODUCTCONFIG}/DeleteCoverageMaster`,
        GET_GROUPS: `${PRODUCTCONFIG}/GetCoverageGroupMaster`,
        GET_PERIL_MAP: `${PRODUCTCONFIG}/GetCoveragePerilMap`,
        GET_RISK_MAP: `${PRODUCTCONFIG}/GetCoverageRiskItemMap`,
        SAVE_RISK_MAP: `${PRODUCTCONFIG}/SaveCoverageRiskItemMap`,
        DELETE_RISK_MAP: `${PRODUCTCONFIG}/DeleteCoverageRiskItemMap`,
        GET_PRODUCT_MAP: `${PRODUCTCONFIG}/GetProductCoverageMap`,
        SAVE_PRODUCT_MAP: `${PRODUCTCONFIG}/SaveProductCoverageMap`,
        DELETE_PRODUCT_MAP: `${PRODUCTCONFIG}/DeleteProductCoverageMap`,
        GET_PRODUCT_COVERAGE_RISK_MAP: `${PRODUCTCONFIG}/GetProductCoverageRiskMap`,
        SAVE_PRODUCT_COVERAGE_RISK_MAP: `${PRODUCTCONFIG}/SaveProductCoverageRiskMap`,
        DELETE_PRODUCT_COVERAGE_RISK_MAP: `${PRODUCTCONFIG}/DeleteProductCoverageRiskMap`,
    },
    RISK: {
        GET_MASTER: `${PRODUCTCONFIG}/GetRiskItemMaster`,
        SAVE_MASTER: `${PRODUCTCONFIG}/SaveRiskItemMaster`,
        DELETE_MASTER: `${PRODUCTCONFIG}/DeleteRiskItemMaster`,
        GET_PRODUCT_MAP: `${PRODUCTCONFIG}/GetProductRiskItemMap`,
        SAVE_PRODUCT_MAP: `${PRODUCTCONFIG}/SaveProductRiskItemMap`,
        DELETE_PRODUCT_MAP: `${PRODUCTCONFIG}/DeleteProductRiskItemMap`,
    },
    // Rate Tables
    RATE_TABLE: {
        GET_LIST: `${PRODUCTCONFIG}/GetRateTableConfigList`,
        GET_AVAILABLEDEPENDENCYFETCHDATA: `${PRODUCTCONFIG}/fetchDependencyDataFromTemplate`,
        GET_AVAILABLE_RATE_TABLES: `${PRODUCTCONFIG}/GetAvailableRateTables`,
        GET_TEMPLATES: `${PRODUCTCONFIG}/GetAvailableRateTableTemplates`,
        ADD_TYPE: `${PRODUCTCONFIG}/AddRateTableType`,
        ADD_DEPENDENCIES: `${PRODUCTCONFIG}/AddRateTableDependencyKeywords`,
        ADD_BULK: `${PRODUCTCONFIG}/SaveRateTableTypeAndDependencyKeywordsInBulk`,
        GET_DATA: `${PRODUCTCONFIG}/getratetabledata`,
        UPLOAD_DATA: `${PRODUCTCONFIG}/UploadRateTableData`,
        UPLOAD_DATA_BASE64: `${PRODUCTCONFIG}/UploadRateTableDataBase64`,
        EDIT_DATA: `${PRODUCTCONFIG}/EditRateTableRateData`,
        DOWNLOAD_EXCEL: `${PRODUCTCONFIG}/DownloadRateDataExcel`,
        DELETE: `${PRODUCTCONFIG}/DeleteRateTableTypeAndDependency`,
        UPDATE_SEQUENCE: `${PRODUCTCONFIG}/UpdateRateTableDependencySequence`,
        GET_FILTERED_RATE: `${PRODUCTCONFIG}/GetFilteredMaxMatchRateData`,
        SAVE_SPLIT_DATA: `${PRODUCTCONFIG}/SaveSplitData`,
        UPSERT_DATA: `${PRODUCTCONFIG}/UpsertRateTableData`,
        SAVE_DETAIL: `${PRODUCTCONFIG}/SaveRateTabledetail`,
    },
    // Formulas
    FORMULA: {
        GET_ALL: `${PRODUCTCONFIG}/getallformula`,
        GET_BY_ID: `${PRODUCTCONFIG}/GetFormula`,
        GET_TEMPLATE: `${PRODUCTCONFIG}/getformulatemplate`,
        SAVE: `${PRODUCTCONFIG}/saveformula`,
        SAVE_VALIDATE: `${PRODUCTCONFIG}/saveandvalidateformula`,
        SAVE_BY_TEMPLATE: `${PRODUCTCONFIG}/saveformulabytemplate`,
        GET_STANDARD: `${PRODUCTCONFIG}/getstandardformula`,
        GET_KEYWORDS: `${PRODUCTCONFIG}/getallkeyword`,
        SAVE_GROUP: `${PRODUCTCONFIG}/saveformulagroup`,
        CREATE_FORMULA_FILE: `${PRODUCTCONFIG}/createformulafile`,
        GET_BY_FILTER_CONDITION: `${PRODUCTCONFIG}/GetFormulaByFilterCondition`,
    },
    // Functions
    FUNCTIONS: {
        GET_ALL_FUNCTIONS: `${COMMON}/CommonCRUDOperation`,
        SAVE_FUNCTION: `${COMMON}/saveupdateconfigfunction`,
        DELETE_FUNCTION: `${PRODUCTCONFIG}/CommonCRUDOperation`,
        SAVE_SETTINGS: `${COMMON}/saveupdateconfigfunction`,
    },
    // Validation Rules
    VALIDATION: {
        GET_ALL_CONFIG: `${PRODUCTCONFIG}/GetAllValidationConfig`,
        SAVE_TEMPLATE_RULE: `${PRODUCTCONFIG}/SaveTemplateValidationRule`,
        SAVE_RULES: `${PRODUCTCONFIG}/SaveUpdateValidationRules`,
        SAVE_DEPENDENCIES: `${PRODUCTCONFIG}/SaveUpdateValidationDependencies`,
        SAVE_DATA: `${PRODUCTCONFIG}/SaveUpdateValidationData`,
        SAVE_RULES_WITH_DEPS: `${PRODUCTCONFIG}/SaveValidationRulesWithDependencies`,
        DELETE_RULE: `${PRODUCTCONFIG}/DeleteValidationRuleAndDependencies`,
        SAVE_GROUP_MAPPING: `${PRODUCTCONFIG}/SaveUpdateValidationRuleGroupMapping`,
        SAVE_SET_MAPPING: `${PRODUCTCONFIG}/SaveUpdateValidationGroupSetMapping`,
        GET_PRODUCT_RULES: `${PRODUCTCONFIG}/GetProductValidationRules`,
        UPLOAD_DATA: `${PRODUCTCONFIG}/UploadValidationDataBase64`,
        SAVE_CUSTOM_INTERIM_RULES: `${PRODUCTCONFIG}/SaveValidationRuleWithCustomInterimRules`,
        GET_DEPENDENCY_DATA: `${PRODUCTCONFIG}/GetValidationDependencyData`,
        GET_ALL_KEYWORD: `${PRODUCTCONFIG}/GetAllKeyWord`,
        // Medical Parameters & Grid
        GET_ALL_MEDICAL_DETAILS: `${PRODUCTCONFIG}/GetAllMedicalDetails`,
        SAVE_MEDICAL_PARAMETER_DATA: `${PRODUCTCONFIG}/SaveUpdateMedicalParameterData`,
        SAVE_MEDICAL_SET_AND_PARAMETERS: `${PRODUCTCONFIG}/SaveUpdateMedicalSetAndParameters`,
        GET_MEDICAL_DEPENDENCY_PARAMETER_DATA: `${PRODUCTCONFIG}/GetMedicalDepedencyParameterData`,
        DELETE_MEDICAL_PARAMETER: `${PRODUCTCONFIG}/DeleteMedicalParameterAndDependencies`,
        DELETE_MEDICAL_GRID: `${PRODUCTCONFIG}/DeleteMedicalGridAndDependencies`,
        SAVE_MEDICAL_GRID_AND_DEPENDENCIES: `${PRODUCTCONFIG}/SaveUpdateMedicalGridWithDependenciesAndData`,
        GET_MEDICAL_GRID_HEADERS: `${PRODUCTCONFIG}/GetMedicalGridHeaders`,
        GET_MEDICAL_GRID_MATRIX: `${PRODUCTCONFIG}/GetMedicalGridMatrix`,
        GET_MEDICAL_GRID_DATA: `${PRODUCTCONFIG}/GetMedicalGridData`,
    },
    // Suggestion/Suitability
    SUGGESTION: {
        GET_METHOD: `${PRODUCTCONFIG}/GetProdSuggestMethod`,
        SAVE_METHOD: `${PRODUCTCONFIG}/SaveProdSuggestMethod`,
        GET_GRID: `${PRODUCTCONFIG}/GetProdSuggestGrid`,
        SAVE_GRID: `${PRODUCTCONFIG}/SaveProdSuggestGrid`,
        GET_DEPENDENCY: `${PRODUCTCONFIG}/GetProdSuggestDependency`,
        SAVE_DEPENDENCY: `${PRODUCTCONFIG}/SaveProdSuggestDependency`,
        GET_DETAIL: `${PRODUCTCONFIG}/GetProdSuggestDetail`,
        SAVE_DETAIL: `${PRODUCTCONFIG}/SaveProdSuggestDetail`,
        GET_SET: `${PRODUCTCONFIG}/GetProdSuggestSet`,
        SAVE_SET: `${PRODUCTCONFIG}/SaveProdSuggestSet`,
        GET_PRODUCT_SUGGESTION: `${PRODUCTCONFIG}/getproductsuggestion`,
    },
    // Generic Product Setup
    GENERIC_SETUP: {
        GET_PRODUCT_DETAILS: `${PRODUCTCONFIG}/CommonCRUDOperation`,
        UPDATE_BASIC_INFORMATION: `${PRODUCTCONFIG}/UpdateProductMaster`,
        GET_FUND_RULE: `${PRODUCTCONFIG}/GetFundRule`,
        SAVE_FUND_RULE: `${PRODUCTCONFIG}/SaveFundRule`,
        SAVE_PRODUCT_FUND_MAP: `${PRODUCTCONFIG}/SaveProductFundMap`,
        SAVE_PRODUCT_RIDER_MAP: `${PRODUCTCONFIG}/SaveProductRiderMap`,
    },
    GEOGRAPHY: {
        GET_GEOGRAPHY: `${PRODUCTCONFIG}/CommonCRUDOperation`,
        SAVE_GEOGRAPHY: `${PRODUCTCONFIG}/SaveProductZone`,
    },
    INSURED_CATEGORY: {
        SAVE: `${PRODUCTCONFIG}/SaveInsuredCategory`,
    },
    // Rule Evaluation
    RULES: {
        EVALUATE: `${PRODUCTCONFIG}/EvaluateRules`,
        EVALUATE_BI: `${PRODUCTCONFIG}/ValidateAndCalculate`,
        VALIDATE_CLIENT: `${PRODUCTCONFIG}/ValidateClientRequest`,
        VALIDATE_KEYWORDS: `${PRODUCTCONFIG}/ValidateKeywords`,
        ADD_DEFAULTS: `${PRODUCTCONFIG}/AddDefaultValues`,
    },
    // Config Steps
    STEPS: {
        GET: `${PRODUCTCONFIG}/GetConfigSteps`,
        GET_LIST: `${PRODUCTCONFIG}/GetConfigStepsList`,
        SAVE_STATUS: `${PRODUCTCONFIG}/SaveConfigStepStatus`,
        SAVE_APPLICABILITY: `${PRODUCTCONFIG}/SaveConfigStepApplicability`,
    },
    // Transaction Config
    TRANSACTION: {
        GET_CONFIG: `${PRODUCTCONFIG}/GetProductTransactionConfig`,
        SAVE_MAP: `${PRODUCTCONFIG}/SaveProductTransactionMap`,
        GET_ALL_MAP: `${PRODUCTCONFIG}/GetAllProductTransactionMap`,
        SAVE_STATUS_MAP: `${PRODUCTCONFIG}/SaveProductTransactionStatusMap`,
    },
    // Cache Management
    CACHE: {
        GET_KEYS: `${PRODUCTCONFIG}/CacheManagement/keys`,
        SEARCH_KEYS: `${PRODUCTCONFIG}/CacheManagement/Searchkeys`,
        GET_VALUE: `${APICONFIG}/CacheManagement/value`,
        GET_VALUE_SIZE: `${APICONFIG}/CacheManagement/valuesize`,
        GET_DETAILS: `${APICONFIG}/CacheManagement/details`,
        GET_BY_PATTERN: `${PRODUCTCONFIG}/CacheManagement/pattern`,
        GET_ALL: `${PRODUCTCONFIG}/CacheManagement/all`,
        DELETE_KEY: `${PRODUCTCONFIG}/CacheManagement/key`,
        DELETE_PATTERN: `${PRODUCTCONFIG}/CacheManagement/pattern`,
    },
    // Cache Stats Dashboard
    CACHE_STATS: {
        ALL: `${CACHE}all`,
        SERVICES: `${CACHE}services`,
        ORPHANS: `${CACHE}orphans`,
        TOP_KEYS: `${CACHE}top-keys`,
        BROWSE: `${CACHE}browse`,
        TABLES: `${CACHE}tables`,
        TABLE: `${CACHE}table`,
        KEY: `${CACHE}key`,
        SERVICE: `${CACHE}service`,
        PATTERN: `${CACHE}pattern`,
    },
}

export const API_ENDPOINTS = {
    // Product Configuration Management (all productconfig/api endpoints)
    PRODUCT_CONFIG: _PRODUCT_CONFIG,
    UICONFIG: {
        GET_USER_TEMPLATE_DETAILS: `${UICONFIG}/GetUserTemplateDetails`,
        SAVE_DYNAMIC_MODULE_FORM: `${UICONFIG}/SaveDynamicModuleForm`,
        GET_UI_WORKFLOW_DATA: `${UICONFIG}/GetUIWorkflowData`,
        SAVE_WORKFLOW_STEP_MAP_COORDINATE: `${UICONFIG}/SaveWorkflowStepMapCoordinate`,
        SAVE_WORKFLOW_STEP_MAP: `${UICONFIG}/SaveWorkflowStepMap`,
        SAVE_WORKFLOW_TRANSITION: `${UICONFIG}/SaveWorkflowTransition`,
        SAVE_WORKFLOW_CONDITION: `${UICONFIG}/SaveWorkflowCondition`,
        GET_UI_SECTION_LIST: `${UICONFIG}/GetUISectionList`,
        GET_MODULE_FORM_MAPPING_FORM: `${UICONFIG}/GetModuleFormMappingForm`,
        GET_LOADER_FROM_LOADER_CODE: `${UICONFIG}/GetLoaderFromLoaderCode`,
        GET_MODULE_FORM_DETAILS: `${UICONFIG}/GetModuleFormDetails`,
        GET_BANNER_FROM_BANNER_CODE: `${UICONFIG}/GetBannerFromBannerCode`,
        GET_UI_SECTION_LOADER_LIST: `${UICONFIG}/GetUISectionLoaderList`,
        GET_UI_SECTION_BANNER_LIST: `${UICONFIG}/GetUISectionBannerList`,
        GET_ALL_THEME: `${UICONFIG}/GetAllTheme`,
        SAVE_ALL_THEME: `${UICONFIG}/SaveAllTheme`,
        UPDATE_THEME_MASTER: `${UICONFIG}/UpdateThemeMaster`,
        SAVE_THEME_MASTER: `${UICONFIG}/savethememaster`,
    },
    // Source Config Module
    SOURCECONFIG: {
        GETMASTERSOURCEDATA: `${BUYSELLCONFIG}/GetSourceSubSourceList`,
        GETSOURCESDYNAMICCOLUMN: `${BUYSELLCONFIG}/GetSourcesDynamicColumn`,
        SAVESOURCEMASTER: `${BUYSELLCONFIG}/SaveSourceMaster`,
        DELETESOURCEMASTER: `${BUYSELLCONFIG}/DeleteSourceMaster`,
        GETTEMPLATEMASTER: `${BUYSELLCONFIG}/GetTemplateMaster`,
        GETTEMPLATEASSIGNMENTS: `${BUYSELLCONFIG}/GetTemplateAssignments`,
        SAVEUPDATETEMPLATEASSIGNMENT: `${BUYSELLCONFIG}/SaveUpdateTemplateAssignment`,
        DELETETEMPLATEASSIGNMENT: `${BUYSELLCONFIG}/CommonCRUDOperation`,
        GETSOURCETEMP: `${BUYSELLCONFIG}/GetSourceTemp`,
        GETSUBSOURCEDEPENDENCY: `${BUYSELLCONFIG}/GetSubsourceDependency`,
        SAVESUBSOURCEDEPENDENCY: `${BUYSELLCONFIG}/SaveSubsourceDependency`,
        SAVESUBSOURCEMASTER: `${BUYSELLCONFIG}/SaveSubsourceMaster`,
        GETSUBSOURCELIST: `${BUYSELLCONFIG}/GetSubSourceList`,
        SAVETEMPLATEMASTER: `${BUYSELLCONFIG}/SaveTemplateMaster`,
        DELETETEMPLATEMASTER: `${BUYSELLCONFIG}/DeleteTemplateMaster`,
        GET_TEMPLATE_CUSTOM_CONFIG: `${BUYSELLCONFIG}/GetTemplateCustomConfig`,
        SAVE_TEMPLATE_CUSTOM_CONFIG: `${BUYSELLCONFIG}/SaveTemplateCustomConfig`,
        GET_TEMPLATE_PRODUCT_INPUT: `${BUYSELLCONFIG}/GetTemplateProductInput`,
        SAVE_TEMPLATE_PRODUCT_INPUT: `${BUYSELLCONFIG}/SaveTemplateProductInput`,
        SAVE_TEMPLATE_PRODUCT_INPUT_DEPENDENCY: `${BUYSELLCONFIG}/SaveTemplateProductInputDependency`,
        SAVE_TEMPLATE_PRODUCT_INPUT_DATA: `${BUYSELLCONFIG}/savetemplateproductinputdata`,
        SAVE_TEMPLATE_PRODUCT_INPUT_DIRECT_DEPENDENCY: `${BUYSELLCONFIG}/SaveTemplateProductInputDirectDependency`,
        GET_TEMPLATE_PRODUCT_DEPENDENCY_DATA: `${BUYSELLCONFIG}/GetTemplateProductDependencyData`,
        GET_DEPENDENCIES_DYNAMIC_COLUMN: `${BUYSELLCONFIG}/GetDependenciesDynamicColumn`,
        GET_TEMPLATE_LOGO: `${BUYSELLCONFIG}/GetTemplatelogo`,
        SAVE_TEMPLATE_LOGO: `${BUYSELLCONFIG}/SaveUpdateTemplatelogo`,
        DELETE_TEMPLATE_LOGO: `${BUYSELLCONFIG}/DeleteTemplatelogo`,
        GET_TEMPLATE_LOADER_LIST: `${BUYSELLCONFIG}/GettemplateLoaderList`,
        SAVE_UI_LOADER_CONTENT: `${BUYSELLCONFIG}/SaveUILoaderContent`,
        GET_TEMPLATE_PRODUCT_ACCESS_DATA: `${BUYSELLCONFIG}/GetTemplateProductAccessData`,
        UPDATE_DEFAULT_PRODUCT: `${BUYSELLCONFIG}/UpdateDefaultProduct`,
        SAVE_TEMPLATE_PRODUCTS: `${BUYSELLCONFIG}/SaveTemplateProducts`,
        UPDATE_TEMPLATE_PRODUCT_ACCESS_DATA: `${BUYSELLCONFIG}/UpdateTemplateProductAccessData`,
        GET_TEMPLATE_PRODUCT_META_DETAIL: `${BUYSELLCONFIG}/GetTemplateProductMetaDetail`,
        SAVE_TEMPLATE_PRODUCT_META_DETAIL: `${BUYSELLCONFIG}/SaveTemplateProductMetaDetail`,
        GET_ALL_PRODUCT_CONFIG: `${PRODUCTCONFIG}/GetAllProductConfig`,
        GET_RIDER_MASTER_LIST: `${PRODUCTCONFIG}/GetRiderMasterList`,
        SAVE_SECTION_LOADER_MAPPING: `${BUYSELLCONFIG}/SaveSectionLoaderMapping`,
        GET_TEMPLATE_LOADER_SECTIONS_LIST: `${BUYSELLCONFIG}/GettemplateLoaderSectionsList`,
        DELETE_LOADER: `${BUYSELLCONFIG}/DeleteLoader`,
        GET_TEMPLATE_LOADER: `${BUYSELLCONFIG}/Gettemplateloader`,
        SAVE_UI_BANNER_CONTENT: `${BUYSELLCONFIG}/SaveUIBannerContent`,
        GET_TEMPLATE_BANNER_LIST: `${BUYSELLCONFIG}/GettemplateBannerList`,
        GET_TEMPLATE_BANNER: `${BUYSELLCONFIG}/Gettemplatebanner`,
        SAVE_SECTION_BANNER_MAPPING: `${BUYSELLCONFIG}/SaveSectionBannerMapping`,
        GET_TEMPLATE_SECTIONS_LIST: `${BUYSELLCONFIG}/GettemplateSectionsList`,
        DELETE_BANNER: `${BUYSELLCONFIG}/DeleteBanner`,
        GET_API_ERROR_MESSAGES: `${BUYSELLCONFIG}/GetApiErrorMessages`,
        GET_SYSTEM_ERROR_MESSAGES: `${BUYSELLCONFIG}/GetSystemErrorMessages`,
        GET_PRODUCT_STANDARD_ERROR_MSGS: `${BUYSELLCONFIG}/GetProductStandardErrorMsgs`,
        GET_PRODUCT_CUSTOM_ERROR_MSGS: `${BUYSELLCONFIG}/GetProductCustomErrorMsgs`,
        SAVE_API_MSG_TEMPLATE: `${BUYSELLCONFIG}/SaveApiMsgTemplate`,
        SAVE_TEMPLATE_THEME_MAPPING: `${BUYSELLCONFIG}/SaveTemplateThemeMapping`,
        GET_FUNDS_MASTER_LIST: `${PRODUCTCONFIG}/GetFundsMasterList`,
        SAVE_TEMPLATE_FUND_ALLOCATION: `${BUYSELLCONFIG}/SaveTemplateFundAllocation`,
        GET_TEMPLATE_THEME: `${BUYSELLCONFIG}/GetTemplateTheme`,
        GET_KEYWORD_GROUP_TEMPLATE_PRODUCT_MAPPING: `${BUYSELLCONFIG}/GetKeywordgroupTemplateProductMapping`,
        SAVE_KEYWORD_GROUP_TEMPLATE_PRODUCT_MAPPING: `${BUYSELLCONFIG}/SaveKeywordgroupTemplateProductMappingAsync`,
    },
    APPLICATIONS: {
        GET_ALL_PROPOSALS: `${BUYSELL}/getallproposal`,
        GET_ALL_QUOTATIONS: `${BUYSELL}/getallquotation`,
        GET_QUOTATION_INFO: `${BUYSELL}/getquotationinfo`,
        GET_PROPOSAL_INFO: `${BUYSELL}/getproposalinfo`,
        SAVE_QUOTATION: `${BUYSELL}/savequotation`,
        SAVE_PROPOSAL: `${BUYSELL}/saveproposal`,
        SAVE_WF_ACTION: `${BUYSELL}/savewfaction`,
        SAVE_WF_ASSIGNMENT: `${BUYSELL}/savewfassignment`,
        SAVE_PAYMENT_INFO: `${BUYSELL}/SavePaymentInfo`,
        ISSUE_POLICY: `${BUYSELL}/issuepolicy`,
        GET_TERMS_CONDITIONS: `${BUYSELL}/GetQuotPolTermCondition`,
        SAVE_TERMS_CONDITIONS: `${BUYSELL}/SaveQuotPolTermCondition`,
    },
    // Unified Financial Account operations (for Limit/Block/Unblock/AddFunds across all account types)
    FINANCIAL_ACCOUNTS: {
        // Limit management
        GET_ALL_LIMITS: `${PAS}/GetAllFinancialAccountLimitsInfo`,
        SAVE_LIMIT: `${PAS}/SaveFinancialAccountLimit`,
        UPDATE_LIMIT: `${PAS}/UpdateFinancialAccountLimit`,
        DELETE_LIMIT: `${PAS}/DeleteFinancialAccountLimit`,
        GET_APPLICABLE_LIMITS: `${PAS}/GetApplicableLimits`,
        VALIDATE_TRANSACTION: `${PAS}/ValidateTransactionAgainstLimits`,
        // Block/Unblock operations
        BLOCK_AMOUNT: `${PAS}/BlockFinancialAccountAmount`,
        UNBLOCK_AMOUNT: `${PAS}/UnblockFinancialAccountAmount`,
        // Fund operations
        ADD_FUNDS: `${PAS}/AddFinancialAccountFunds`,
    },
    RECEIPTS: {
        GET_ALL: `${PAS}/GetAllReceiptInfo`,
        GET_BY_ID: `${PAS}/GetReceiptInfo`,
        SAVE: `${PAS}/SaveReceipt`,
        UPDATE: `${PAS}/UpdateReceipt`,
        UPDATE_STATUS: `${PAS}/UpdateReceiptStatus`,
        MAP_TO_REFERENCES: `${PAS}/MapReceiptToReferences`,
        UNMAP_FROM_REFERENCES: `${PAS}/UnmapReceiptFromReferences`,
        CANCEL_FROM_REFERENCES: `${PAS}/CancelReceiptFromReferences`,
        GET_DUE_REFERENCES: `${PAS}/GetDueReferencesForReceipt`,
        UTILISE_AMOUNT: `${PAS}/UtiliseReceiptMappingAmount`,
    },
    // Bulk Upload operations
    BULK_UPLOAD: {
        CREATE_TEMPLATE: `${COMMONTX}/CreateUploadDataTemplate`,
        VALIDATE_FILE: `${COMMONTX}/Validatefile`,
        UPLOAD_FILE: `${COMMONTX}/Uploadfile`,
        CHECK_STATUS: `${COMMONTX}/CheckUploadStatus`,
        GET_RECORDS_EXCEL: `${COMMONTX}/GetExcelStatusBased`,
    },
    CASH_DEPOSITS: {
        GET_ALL: `${PAS}/GetAllCashDepositInfo`,
        GET_BY_ID: `${PAS}/GetCashDepositInfo`,
        SAVE: `${PAS}/SaveCashDeposit`,
        UPDATE: `${PAS}/UpdateCashDeposit`,
        UPDATE_STATUS: `${PAS}/UpdateCashDepositStatus`,
        CLOSE: `${PAS}/CloseCashDeposit`,
    },
    BANK_GUARANTEES: {
        GET_ALL: `${PAS}/GetAllBankGuaranteeInfo`,
        GET_BY_ID: `${PAS}/GetBankGuaranteeInfo`,
        SAVE: `${PAS}/SaveBankGuarantee`,
        UPDATE: `${PAS}/UpdateBankGuarantee`,
        UPDATE_STATUS: `${PAS}/UpdateBankGuaranteeStatus`,
        CLOSE: `${PAS}/CloseBankGuarantee`,
    },
    CREDIT_LINES: {
        GET_ALL: `${PAS}/GetAllCreditLineInfo`,
        GET_BY_ID: `${PAS}/GetCreditLineInfo`,
        SAVE: `${PAS}/SaveCreditLine`,
        UPDATE: `${PAS}/UpdateCreditLine`,
        UPDATE_STATUS: `${PAS}/UpdateCreditLineStatus`,
        CLOSE: `${PAS}/CloseCreditLine`,
    },
    PAYOUTS: {
        GET_ALL: `${PAS}/GetAllPayoutInfo`,
        GET_BY_ID: `${PAS}/GetPayoutInfo`,
        SAVE: `${PAS}/SavePayout`,
        UPDATE: `${PAS}/UpdatePayout`,
        UPDATE_STATUS: `${PAS}/UpdatePayoutStatus`,
        SAVE_ASSIGNMENT: `${PAS}/SavePayoutRequestAssignment`,
        SAVE_ACTION: `${PAS}/SavePayoutRequestAction`,
        VERIFY_BANK_DETAILS: `${PAS}/VerifyPayoutBankDetails`,
    },
    REFUNDS: {
        SAVE: `${PAS}/SaveRefund`,
    },
    STAMP_DUTY: {
        GET_ALL: `${PAS}/GetAllStampDutyInfo`,
        GET_BY_ID: `${PAS}/GetStampDutyInfo`,
        SAVE: `${PAS}/SaveStampDuty`,
        UPDATE: `${PAS}/UpdateStampDuty`,
    },
    BANK_MASTER: {
        GET_ALL: `${COMMON}/GetBankMaster`,
        SAVE: `${COMMON}/SaveBankMaster`,
        UPDATE: `${COMMON}/UpdateBankMaster`,
        DELETE: `${COMMON}/DeleteBankMaster`,
    },
    SERVICE_REQUESTS: {
        GET_ALL: `${BUYSELL}/GetAllServiceRequestInfo`,
        GET_BY_ID: `${BUYSELL}/GetServiceRequestInfo`,
        SUBMIT: `${BUYSELL}/SubmitServiceRequest`,
        UPDATE: `${BUYSELL}/UpdateServiceRequest`,
        UPDATE_INPUT_STRING: `${BUYSELL}/UpdateServiceRequestInputString`,
        SAVE_ACTION: `${BUYSELL}/SaveServiceRequestAction`,
        SAVE_ASSIGNMENT: `${BUYSELL}/SaveServiceRequestAssignment`,
    },
    ENDORSEMENTS: {
        GET_ALL: `${BUYSELL}/GetAllEndorsementInfo`,
        GET_BY_ID: `${BUYSELL}/GetEndorsementInfo`,
        SUBMIT: `${BUYSELL}/SubmitEndorsement`,
        SAVE_ASSIGNMENT: `${BUYSELL}/SaveEndorsementAssignment`,
        SAVE_ACTION: `${BUYSELL}/SaveEndorsementAction`,
        EXECUTE: `${PAS}/ExecuteEndorsement`,
    },
    ACCOUNTS: {
        GET_ALL: `${PAS}/GetAllAccountingInfo`,
        GET_BY_ID: `${PAS}/GetAccountingInfo`,
    },
    TRANSACTIONMASTER: {
        GET_ALL: `${PRODUCTCONFIG}/GetAllTransactionInfo`,
        GET_BY_CODE: `${PRODUCTCONFIG}/GetTransactionMaster`,
    },
    ACCOUNTING_CONFIG: {
        HOUSEBANKS: {
            GET_ALL: `${PRODUCTCONFIG}/GetHouseBankMaster`,
            SAVE: `${PRODUCTCONFIG}/SaveHouseBankMaster`,
            DELETE: `${PRODUCTCONFIG}/DeleteHouseBankMaster`,
        },
        LEDGERS: {
            GET_ALL: `${PRODUCTCONFIG}/GetLedgerMaster`,
            SAVE: `${PRODUCTCONFIG}/SaveLedgerMaster`,
            DELETE: `${PRODUCTCONFIG}/DeleteLedgerMaster`,
        },
        GROUPS: {
            GET_ALL: `${PRODUCTCONFIG}/GetAccountingGroupMaster`,
            SAVE: `${PRODUCTCONFIG}/SaveAccountingGroupMaster`,
            DELETE: `${PRODUCTCONFIG}/DeleteAccountingGroupMaster`,
        },
        TRANSACTION_MAP: {
            GET_ALL: `${PRODUCTCONFIG}/GetAccountingGroupTransactionMap`,
            SAVE: `${PRODUCTCONFIG}/SaveAccountingGroupTransactionMap`,
            DELETE: `${PRODUCTCONFIG}/DeleteAccountingGroupTransactionMap`,
        },
        RULE_MASTER: {
            GET_ALL: `${PRODUCTCONFIG}/GetAccountingRuleMaster`,
            SAVE: `${PRODUCTCONFIG}/SaveAccountingRuleMaster`,
            DELETE: `${PRODUCTCONFIG}/DeleteAccountingRuleMaster`,
        },
        RULES: {
            GET_ALL: `${PRODUCTCONFIG}/GetAccountingRule`,
            SAVE: `${PRODUCTCONFIG}/SaveAccountingRule`,
            DELETE: `${PRODUCTCONFIG}/DeleteAccountingRule`,
        },
        DEPENDENCY: {
            GET_ALL: `${PRODUCTCONFIG}/GetAccountingScenarioDependency`,
            SAVE: `${PRODUCTCONFIG}/SaveAccountingScenarioDependency`,
            DELETE: `${PRODUCTCONFIG}/DeleteAccountingScenarioDependency`,
        },
        SCENARIO_DATA: {
            GET_ALL: `${PRODUCTCONFIG}/GetAccountingScenarioData`,
            SAVE: `${PRODUCTCONFIG}/SaveAccountingScenarioData`,
            DELETE: `${PRODUCTCONFIG}/DeleteAccountingScenarioData`,
        },
        SCENARIO_RULE_MAP: {
            GET_ALL: `${PRODUCTCONFIG}/GetAccountingScenarioRuleMap`,
            SAVE: `${PRODUCTCONFIG}/SaveAccountingScenarioRuleMap`,
            DELETE: `${PRODUCTCONFIG}/DeleteAccountingScenarioRuleMap`,
        },
    },
    POLICIES: {
        GET_ALL: `${PAS}/GetAllPolicyInfo`,
        GET_BY_ID: `${PAS}/GetPolicyInfo`,
        GET_DOCUMENTS: `${PAS}/GetPolicyDocuments`,
        GET_ENDORSEMENTS: `${PAS}/GetPolicyEndorsements`,
        GET_CLAIMS: `${PAS}/GetPolicyClaims`,
        GET_PREMIUM_SCHEDULE: `${PAS}/GetPremiumSchedule`,
        RENEW: `${PAS}/RenewPolicy`,
        CANCEL: `${PAS}/CancelPolicy`,
        ENDORSE: `${PAS}/EndorsePolicy`,
        DOWNLOAD: `${PAS}/DownloadPolicy`,
    },
    CLAIMS: {
        GET_ALL: `${CLAIM}/GetAllClaimInfo`,
        GET_BY_ID: `${CLAIM}/GetClaimInfo`,
        INTIMATE: `${CLAIM}/IntimateClaim`,
        SAVE: `${CLAIM}/SaveClaim`,
        UPDATE: `${CLAIM}/UpdateClaim`,
        SAVE_ACTION: `${CLAIM}/SaveClaimAction`,
        SAVE_ASSIGNMENT: `${CLAIM}/SaveClaimAssignment`,
        CLOSE: `${CLAIM}/CloseClaim`,
        REOPEN: `${CLAIM}/ReopenClaim`,
        // Surveys
        GET_SURVEYS: `${CLAIM}/GetClaimSurveys`,
        SAVE_SURVEY: `${CLAIM}/SaveClaimSurvey`,
        WAIVE_SURVEY: `${CLAIM}/WaiveClaimSurvey`,
        // Reserves
        GET_RESERVES: `${CLAIM}/GetClaimReserves`,
        SAVE_RESERVE: `${CLAIM}/SaveClaimReserve`,
        // Settlements
        GET_SETTLEMENTS: `${CLAIM}/GetClaimSettlements`,
        SAVE_SETTLEMENT: `${CLAIM}/SaveClaimSettlement`,
        // Notes
        GET_NOTES: `${CLAIM}/GetClaimNotes`,
        SAVE_NOTE: `${CLAIM}/SaveClaimNote`,
        // Approvals
        GET_APPROVALS: `${CLAIM}/GetClaimApprovals`,
        SAVE_APPROVAL: `${CLAIM}/SaveClaimApproval`,
        // Litigation
        SAVE_LITIGATION: `${CLAIM}/SaveClaimLitigation`,
        // Communications
        SAVE_COMMUNICATION: `${CLAIM}/SaveClaimCommunication`,
        // Reports
        GET_REPORT: `${CLAIM}/GetClaimReport`,
    },
    LOB: {
        GET_LOB_LIST: `${PRODUCTCONFIG}/GetLOBSublob`,
    },
    COMMON: {
        GET_LOB_SUBLOB_MASTER: `${COMMON}/GetLobSubLobMaster`,
        GET_MASTER_KEYWORD_VALUES: `${COMMON}/GetMasterKeywordValues`,
        UPSERT_MASTER_KEYWORD_VALUE: `${COMMON}/UpsertMasterKeywordValue`,
        DELETE_MASTER_KEYWORD_VALUES: `${COMMON}/DeleteMasterKeywordValues`,
        GET_MASTER_KEYWORDS: `${COMMON}/GetMasterKeywords`,
        UPSERT_MASTER_KEYWORD: `${COMMON}/UpsertMasterKeyword`,
        DELETE_MASTER_KEYWORD: `${COMMON}/DeleteMasterKeyword`,
        GET_ENGAGEMENT_DETAILS: `${COMMON}/GetEngagementDetails`,
        GET_DOC_MASTER: `${COMMON}/GetDocMaster`,
        GET_CONFIG_SETTINGS: `${COMMON}/GetConfigurationSettingsDetailsOnKeyCategory`,
        UPSERT_CONFIGURATION_SETTING: `${COMMON}/UpsertConfigurationSetting`,
        DELETE_CONFIGURATION_SETTING: `${COMMON}/DeleteConfigurationSetting`,
        // Country & Currency masters
        GET_COUNTRY_MASTER_LIST: `${COMMON}/GetCountryMasterList`,
        GET_CURRENCY_MASTER_LIST: `${COMMON}/GetCurrencyMasterList`,
        GET_CURRENCY_MASTER_BY_ID: `${COMMON}/GetCurrencyMasterById`,
        SAVE_CURRENCY_MASTER: `${COMMON}/SaveCurrencyMaster`,
        DELETE_CURRENCY_MASTER: `${COMMON}/DeleteCurrencyMaster`,
        // All Dynamic Dropdowns
        GET_FIELD_VALUE_CODE_MASTERS: `${COMMON}/GetFieldValueCodeMasters`,
        GET_COMPANY_MASTER: `${COMMON}/GetCompanyMaster`,
        COPY_PRODUCT: `${COMMON}/CopyProduct`,
        COMMON_CRUD_OPERATION: `${COMMON}/CommonCRUDOperation`,
        GET_DEPLOYMENT_LOG: `${COMMON}/GetDeploymentLog`,
        DOWNLOAD_DDL_SCRIPT: `${COMMON}/DownloadDDLScript`,
        DOWNLOAD_SCRIPT: `${COMMON}/DownloadScript`,
        GET_CONFIG_DATA_SOURCE: `${COMMON}/getConfigDataSource`,
        SAVE_UPDATE_CONFIG_DATA_SOURCE: `${COMMON}/saveupdateconfigdatasource`,
        GET_DB_MODIFIED_TABLE: `${COMMON}/GetDBModifiedTable`,
        DIRECT_DEPLOYMENT: `${COMMON}/DirectDeployment`,
    },
    REINSURANCE: {
        // Policy
        GET_RI_POLICY_MASTER: `${REINSURANCE}/GetRIPolicyMaster`,
        GET_RI_POLICY_DETAIL: `${REINSURANCE}/GetRIPolicyDetail`,
        // Enquiry
        GET_POLICY_CESSION_DETAILS: `${REINSURANCE}/GetPolicyCessionDetails`,
        GET_CLAIM_DETAILS: `${REINSURANCE}/GetClaimDetails`,
        // FAC Arrangements
        GET_FAC_ARRANGEMENT_LIST: `${REINSURANCE}/GetFacArrangementList`,
        PROCESS_FAC_PLACEMENT: `${REINSURANCE}/ProcessFacPlacement`,
        GET_FAC_ARRANGEMENT_DETAIL: `${REINSURANCE}/GetFacArrangementDetail`,
        // Coverage
        GET_GROUPS: `${REINSURANCE}/GetCoverageGroup`,
        // Accounting Year
        GET_PERIOD_MASTER: `${REINSURANCE}/GetPeriodMaster`,
        SAVE_PERIOD_MASTER: `${REINSURANCE}/SavePeriodMaster`,
        DELETE_PERIOD_MASTER: `${REINSURANCE}/DeletePeriodMaster`,
        DELETE_ACCOUNTING_YEAR_MASTER: `${REINSURANCE}/DeleteAccountingYearMaster`,
        // Rating Agency
        GET_RATING_AGENCY_MASTER: `${REINSURANCE}/GetRatingAgencyMaster`,
        SAVE_RATING_AGENCY_MASTER: `${REINSURANCE}/SaveRatingAgencyMaster`,
        DELETE_RATING_AGENCY_MASTER: `${REINSURANCE}/DeleteRatingAgencyMaster`,
        // Rating Master
        GET_RATING_MASTER: `${REINSURANCE}/GetRatingMaster`,
        SAVE_RATING_MASTER: `${REINSURANCE}/SaveRatingMaster`,
        DELETE_RATING_MASTER: `${REINSURANCE}/DeleteRatingMaster`,
        // Reinsurer Credit History
        GET_REINSURER_CREDIT_HISTORY: `${REINSURANCE}/GetReinsurerCreditHistory`,
        SAVE_REINSURER_CREDIT_HISTORY: `${REINSURANCE}/SaveReinsurerCreditHistory`,
        DELETE_REINSURER_CREDIT_HISTORY: `${REINSURANCE}/DeleteReinsurerCreditHistory`,
        // PI/GNPI Master
        GET_PI_GNPI_MASTER: `${REINSURANCE}/GetPIGNPIMaster`,
        SAVE_PI_GNPI_MASTER: `${REINSURANCE}/SavePIGNPIMaster`,
        DELETE_PI_GNPI_MASTER: `${REINSURANCE}/DeletePIGNPIMaster`,
        // Broker Master
        GET_BROKER_MASTER: `${REINSURANCE}/GetBrokerMaster`,
        SAVE_BROKER_MASTER: `${REINSURANCE}/SaveBrokerMaster`,
        DELETE_BROKER_MASTER: `${REINSURANCE}/DeleteBrokerMaster`,
        // Broker Contact
        GET_BROKER_CONTACT: `${REINSURANCE}/GetBrokerContact`,
        SAVE_BROKER_CONTACT: `${REINSURANCE}/SaveBrokerContact`,
        DELETE_BROKER_CONTACT: `${REINSURANCE}/DeleteBrokerContact`,
        // Broker Bank Account
        GET_BROKER_BANK_ACCOUNT: `${REINSURANCE}/GetBrokerBankAccount`,
        SAVE_BROKER_BANK_ACCOUNT: `${REINSURANCE}/SaveBrokerBankAccount`,
        DELETE_BROKER_BANK_ACCOUNT: `${REINSURANCE}/DeleteBrokerBankAccount`,
        // ReInsurer Master
        GET_REINSURER_MASTER: `${REINSURANCE}/GetReinsurerMaster`,
        SAVE_REINSURER_MASTER: `${REINSURANCE}/SaveReinsurerMaster`,
        DELETE_REINSURER_MASTER: `${REINSURANCE}/DeleteReinsurerMaster`,
        // RI Groups
        GET_RIGROUP: `${REINSURANCE}/GetRIProgramGroup`,
        SAVE_RIGROUP: `${REINSURANCE}/SaveRIProgramGroup`,
        DELETE_RIGROUP: `${REINSURANCE}/DeleteRIProgramGroup`,
        // Reinsurer Contact
        GET_REINSURER_CONTACT: `${REINSURANCE}/GetReinsurerContact`,
        SAVE_REINSURER_CONTACT: `${REINSURANCE}/SaveReinsurerContact`,
        DELETE_REINSURER_CONTACT: `${REINSURANCE}/DeleteReinsurerContact`,
        // Reinsurer Bank Account
        GET_REINSURER_BANK_ACCOUNT: `${REINSURANCE}/GetReinsurerBankAccount`,
        SAVE_REINSURER_BANK_ACCOUNT: `${REINSURANCE}/SaveReinsurerBankAccount`,
        DELETE_REINSURER_BANK_ACCOUNT: `${REINSURANCE}/DeleteReinsurerBankAccount`,
        // FRN Master
        GET_FRN_MASTER: `${REINSURANCE}/GetFRNMaster`,
        SAVE_FRN_MASTER: `${REINSURANCE}/SaveFRNMaster`,
        DELETE_FRN_MASTER: `${REINSURANCE}/DeleteFRNMaster`,
        // Treaty Setup
        GET_TREATY_SETUP: `${REINSURANCE}/GetTreatySetup`,
        SAVE_TREATY_SETUP: `${REINSURANCE}/SaveTreatySetup`,
        DELETE_TREATY_SETUP: `${REINSURANCE}/DeleteTreatySetup`,
        // Treaty Type Master
        GET_TREATY_TYPE_MASTER: `${REINSURANCE}/GetTreatyTypeMaster`,
        SAVE_TREATY_TYPE_MASTER: `${REINSURANCE}/SaveTreatyTypeMaster`,
        DELETE_TREATY_TYPE_MASTER: `${REINSURANCE}/DeleteTreatyTypeMaster`,
        // Treaty
        GET_TREATY: `${REINSURANCE}/GetTreaty`,
        SAVE_TREATY: `${REINSURANCE}/SaveTreaty`,
        DELETE_TREATY: `${REINSURANCE}/DeleteTreaty`,
        SAVE_TREATY_WITH_DETAILS: `${REINSURANCE}/SaveTreatyWithDetails`,
        DELETE_TREATY_WITH_DETAILS: `${REINSURANCE}/DeleteTreatyWithDetails`,
        // Treaty Reinsurer Distribution
        GET_TREATY_REINSURER: `${REINSURANCE}/GetTreatyReinsurer`,
        GET_REINSURER_DISTRIBUTION: `${REINSURANCE}/GetReinsurerDistribution`,
        DELETE_REINSURER_DISTRIBUTION: `${REINSURANCE}/DeleteReinsurerDistribution`,
        SAVE_TREATY_REINSURER: `${REINSURANCE}/SaveTreatyReinsurer`,
        DELETE_TREATY_REINSURER: `${REINSURANCE}/DeleteTreatyReinsurer`,
        GET_REINSURER_COMMISSION_SETUP: `${REINSURANCE}/GetReinsurerCommissionSetup`,
        DELETE_REINSURER_COMMISSION_SETUP: `${REINSURANCE}/DeleteReinsurerCommissionSetup`,
        // Program APIs
        GET_PROGRAM_WITH_DETAILS: `${REINSURANCE}/GetProgramWithDetails`,
        SAVE_PROGRAM_WITH_DETAILS: `${REINSURANCE}/SaveProgramWithDetails`,
        DELETE_PROGRAM_WITH_DETAILS: `${REINSURANCE}/DeleteProgramWithDetails`,
        DELETE_PROGRAM_CEDING_TYPE_MAP: `${REINSURANCE}/DeleteProgramCedingTypeMap`,
        DELETE_PROGRAM_TREATY_MAP: `${REINSURANCE}/DeleteProgramTreatyMap`,
        DELETE_PROGRAM_RI_COMMISSION_OVERRIDE: `${REINSURANCE}/DeleteProgramRICommissionOverride`,
        DELETE_PROGRAM_COMMISSION_SETUP_OVERRIDE: `${REINSURANCE}/DeleteProgramCommissionSetupOverride`,
        DELETE_RI_NON_PRO_PROGRAM_TREATY_MAP: `${REINSURANCE}/DeleteRINonProProgramTreatyMap`,
        // RI Product Group Master
        SAVE_RI_PRODUCT_GROUP_MASTER: `${REINSURANCE}/SaveRIProductGroupMaster`,
        GET_RI_PRODUCT_GROUP_MASTER: `${REINSURANCE}/GetRIProductGroupMaster`,
        DELETE_RI_PRODUCT_GROUP_MASTER: `${REINSURANCE}/DeleteRIProductGroupMaster`,
        // RI Product Group Map
        GET_RI_PRODUCT_GROUP_MAP: `${REINSURANCE}/GetRIProductGroupMap`,
        SAVE_RI_PRODUCT_GROUP_MAP: `${REINSURANCE}/SaveRIProductGroupMap`,
        SAVE_RI_PRODUCT_GROUP_MAP_BULK: `${REINSURANCE}/SaveRIProductGroupMapBulk`,
        DELETE_RI_PRODUCT_GROUP_MAP: `${REINSURANCE}/DeleteRIProductGroupMap`,
        // RI Product Coverage Group Mapping
        GET_PRODUCT_COVERAGE_GROUP_MAPPING: `${REINSURANCE}/GetRIProductCoverageGroupMapping`,

        SAVE_PRODUCT_COVERAGE_GROUP_MAPPING: `${REINSURANCE}/SaveRIProductCoverageGroupMapping`,
        DELETE_PRODUCT_COVERAGE_GROUP_MAPPING: `${REINSURANCE}/DeleteRIProductCoverageGroupMapping`,
        // RI Coverage Group Mapping
        GET_RI_COVERAGE_GROUP_MAPPING: `${REINSURANCE}/GetRICoverageGroupMapping`,
        SAVE_RI_COVERAGE_GROUP_MAPPING: `${REINSURANCE}/SaveRICoverageGroupMapping`,
        DELETE_RI_COVERAGE_GROUP_MAPPING: `${REINSURANCE}/DeleteRICoverageGroupMapping`,
        // RI Coverage Group Master
        GET_RI_COVERAGE_GROUP: `${REINSURANCE}/GetRICoverageGroup`,
        SAVE_RI_COVERAGE_GROUP: `${REINSURANCE}/SaveRICoverageGroup`,
        DELETE_RI_COVERAGE_GROUP: `${REINSURANCE}/DeleteRICoverageGroup`,
        // RI Cession Group
        GET_RI_CESSION_GROUP: `${REINSURANCE}/GetRICessionGroup`,
        SAVE_RI_CESSION_GROUP: `${REINSURANCE}/SaveRICessionGroup`,
        SAVE_RI_CESSION_GROUP_WITH_MAPS: `${REINSURANCE}/SaveRICessionGroupWithMaps`,
        DELETE_RI_CESSION_GROUP: `${REINSURANCE}/DeleteRICessionGroup`,
        // RI Cession Program Group Map
        GET_RI_CESSION_PROGRAM_GROUP_MAP: `${REINSURANCE}/GetRICessionProgramGroupMap`,
        SAVE_RI_CESSION_PROGRAM_GROUP_MAP: `${REINSURANCE}/SaveRICessionProgramGroupMap`,
        DELETE_RI_CESSION_PROGRAM_GROUP_MAP: `${REINSURANCE}/DeleteRICessionProgramGroupMap`,
        // RI Cession Group Attr Map
        GET_RI_CESSION_GROUP_ATTR_MAP: `${REINSURANCE}/GetRICessionGroupAttrMap`,
        SAVE_RI_CESSION_GROUP_ATTR_MAP: `${REINSURANCE}/SaveRICessionGroupAttrMap`,
        DELETE_RI_CESSION_GROUP_ATTR_MAP: `${REINSURANCE}/DeleteRICessionGroupAttrMap`,
    },
    // RI Product Cession Rules (Custom Mapping)
    GET_RI_PRODUCT_CESSION_RULES: `${REINSURANCE}/GetRIProductCessionRules`,
    SAVE_RI_PRODUCT_CESSION_RULES: `${REINSURANCE}/SaveRIProductCessionRules`,
    DELETE_RI_PRODUCT_CESSION_RULE: `${REINSURANCE}/DeleteRIProductCessionRule`,
    // RI Product Program Mapping
    GET_RI_PRODUCT_PROGRAM_MAPPING: `${REINSURANCE}/GetRIProductProgramMapping`,
    SAVE_RI_PRODUCT_PROGRAM_MAPPING: `${REINSURANCE}/SaveRIProductProgramMapping`,
    DELETE_RI_PRODUCT_PROGRAM_MAPPING: `${REINSURANCE}/DeleteRIProductProgramMapping`,
    // RI Product Direct Mapping
    GET_RI_PRODUCT_DIRECT_MAPPING: `${REINSURANCE}/GetRIProductDirectMapping`,
    SAVE_RI_PRODUCT_DIRECT_MAPPING: `${REINSURANCE}/SaveRIProductDirectMapping`,
    DELETE_RI_PRODUCT_DIRECT_MAPPING: `${REINSURANCE}/DeleteRIProductDirectMapping`,
    // Cession Condition Fields
    GET_CESSION_CONDITION_FIELDS: `${REINSURANCE}/GetCessionConditionFields`,
    COMMENTS: {
        PULL_BY_FILTER: `${COMMONTX}/PullCommentsByFilter`,
        PUSH_ACTIVITY: `${COMMONTX}/PushActivityComment`,
    },
    DOCUMENTS: {
        SAVE_DOCS: `${COMMONTX}/SaveDocs`,
        GET_DOCS_PATH: `${COMMONTX}/GetDocsPath`,
    },
    OTP: {
        SEND_MESSAGE: `${COMMONTX}/SendMessage`,
        VERIFY_OTP: `${COMMONTX}/verifyOtpGeneric`,
    },
    AUTH: {
        VALIDATE_USER: `${USERMGMT}/ValidateUser`,
        REFRESH_TOKEN: `${USERMGMT}/RefreshToken`, // Append /{refreshToken} when calling
    },
    // Keywords (for include conditions in coverage group mapping)
    KEYWORDS: {
        GET_MASTER: `/common/api/GetMasterKeywords`,
        GET_VALUES: `/common/api/GetMasterKeywordValues`,
    },
    // UserManagement - Partner Integration APIs
    USER_MANAGEMENT: {
        // Partner Management
        GET_PARTNERS: `${USERMGMT}/partnermanagement`,
        CREATE_PARTNER: `${USERMGMT}/partnermanagement/create`,
        UPDATE_PARTNER: `${USERMGMT}/partnermanagement/update`,
        DELETE_PARTNER: `${USERMGMT}/partnermanagement`,
        ACTIVATE_PARTNER: `${USERMGMT}/partnermanagement/activate-inactivate`,
        GET_PARTNER_ATTRIBUTES: `${USERMGMT}/partnermanagement`,
        ADD_UPDATE_PARTNER_ATTRIBUTE: `${USERMGMT}/partnermanagement`,
        // Role Master
        GET_ROLE_MASTER: `${USERMGMT}/GetRoleMaster`,
        GET_USER_ROLE: `${USERMGMT}/GetUserRole`,
        // User Address
        GET_USER_ADDRESS: `${USERMGMT}/GetUserAddress`,
        SAVE_USER_ADDRESS: `${USERMGMT}/SaveUserAddress`,
        DELETE_USER_ADDRESS: `${USERMGMT}/DeleteUserAddress`,
        // User Bank Detail
        GET_BANKS_BY_USER_ID: `${USERMGMT}/GetBanksByUserId`,
        ADD_BANK_DETAILS: `${USERMGMT}/Addbankdetails`,
        UPDATE_BANK_DETAIL: `${USERMGMT}/Updatebankdetail`,
        DELETE_BANK_DETAIL: `${USERMGMT}/Deletebankdetail`,
    },
    TEMPLATE: {
        GET_LICENCE_MODULE_UI_MAP: `${COMMON}/GetLicenceModuleUIMap`,
        SAVE_LICENCE_MODULE_UI_MAP: `${COMMON}/SaveLicenceModuleUIMap`,
        DELETE_LICENCE_MODULE_UI_MAP: `${COMMON}/DeleteLicenceModuleUIMap`,
        GET_LICENSE_MODULE_TEMPLATE: `${BUYSELLCONFIG}/GetLicenseModuleTemplate`,
        GET_LICENSE_MODULE_MASTER: `${COMMON}/GetLicenseModuleMaster`,
    },
    KNOWLEDGEBOT: {
        // Chat
        SEND_MESSAGE: `${KNOWLEDGEBOT}/Chat`,
        SEND_MESSAGE_STREAM: `${KNOWLEDGEBOT}/Chat/Stream`,
        GET_CHAT_HISTORY: `${KNOWLEDGEBOT}/Chat/History`,
        SUBMIT_FEEDBACK: `${KNOWLEDGEBOT}/Chat/Feedback`,
        GET_SUGGESTED_QUESTIONS: `${KNOWLEDGEBOT}/Chat/SuggestedQuestions`,
        GET_POPULAR_QUERIES: `${KNOWLEDGEBOT}/Chat/PopularQueries`,
        // Knowledge
        UPLOAD_CONTENT: `${KNOWLEDGEBOT}/Knowledge/Upload`,
        UPLOAD_FILE: `${KNOWLEDGEBOT}/Knowledge/Upload/file`,
        GET_UPLOAD_URL: `${KNOWLEDGEBOT}/Knowledge/Upload/GetUrl`,
        CONFIRM_UPLOAD: `${KNOWLEDGEBOT}/Knowledge/Upload/Confirm`,
        GET_UPLOAD_SESSION: `${KNOWLEDGEBOT}/Knowledge/Upload/Session`,
        GET_PROCESSING_STATUS: `${KNOWLEDGEBOT}/Knowledge/ProcessingStatus`,
        GET_KNOWLEDGE_UNITS: `${KNOWLEDGEBOT}/Knowledge/Units`,
        GET_KNOWLEDGE_UNIT: `${KNOWLEDGEBOT}/Knowledge/Unit`,
        SAVE_KNOWLEDGE_UNIT: `${KNOWLEDGEBOT}/Knowledge/Unit`,
        DELETE_KNOWLEDGE_UNIT: `${KNOWLEDGEBOT}/Knowledge/Unit/Delete`,
        GET_CHUNKS: `${KNOWLEDGEBOT}/Knowledge/Unit/Chunks`,
        SEARCH_KNOWLEDGE: `${KNOWLEDGEBOT}/Knowledge/Search`,
        GET_CATEGORIES: `${KNOWLEDGEBOT}/Knowledge/Categories`,
        SAVE_CATEGORY: `${KNOWLEDGEBOT}/Knowledge/Category`,
        DELETE_CATEGORY: `${KNOWLEDGEBOT}/Knowledge/Category/Delete`,
        GET_STATISTICS: `${KNOWLEDGEBOT}/Knowledge/Statistics`,
        REBUILD_EMBEDDINGS: `${KNOWLEDGEBOT}/Knowledge/RebuildEmbeddings`,
        REGENERATE_UNIT_EMBEDDING: `${KNOWLEDGEBOT}/Knowledge/Unit/RegenerateEmbedding`,
        GET_KNOWLEDGE_UNITS_CURSOR: `${KNOWLEDGEBOT}/Knowledge/Units/Cursor`,
        EXPORT_KNOWLEDGE_UNITS: `${KNOWLEDGEBOT}/Knowledge/Export`,
        // Health & Metrics
        HEALTH_CHECK: `${KNOWLEDGEBOT}/Health/Detailed`,
        METRICS: `${KNOWLEDGEBOT}/Health/Metrics`,
        // Transcription
        TRANSCRIBE_AUDIO: `${KNOWLEDGEBOT}/Transcription/Audio`,
        TRANSCRIBE_AUDIO_FILE: `${KNOWLEDGEBOT}/Transcription/Audio/file`,
        TRANSCRIBE_VIDEO: `${KNOWLEDGEBOT}/Transcription/Video`,
        GET_TRANSCRIPTION: `${KNOWLEDGEBOT}/Transcription/Result`,
        // Transcription List (F9)
        GET_TRANSCRIPTIONS: `${KNOWLEDGEBOT}/Transcription/List`,
        // Processing Queue (F2)
        GET_PROCESSING_QUEUE: `${KNOWLEDGEBOT}/Knowledge/Processing/Queue`,
        RETRY_PROCESSING_JOB: `${KNOWLEDGEBOT}/Knowledge/Processing/Retry`,
        // Suggested Questions Admin (F3)
        GET_SUGGESTED_QUESTIONS_ADMIN: `${KNOWLEDGEBOT}/Chat/SuggestedQuestions/Admin`,
        SAVE_SUGGESTED_QUESTION: `${KNOWLEDGEBOT}/Chat/SuggestedQuestion`,
        DELETE_SUGGESTED_QUESTION: `${KNOWLEDGEBOT}/Chat/SuggestedQuestion/Delete`,
        // Query Analytics (F6)
        GET_QUERY_TRENDS: `${KNOWLEDGEBOT}/Chat/Analytics/Trends`,
        GET_FAILED_QUERIES: `${KNOWLEDGEBOT}/Chat/Analytics/FailedQueries`,
        // Audit Log (F5)
        GET_AUDIT_LOG: `${KNOWLEDGEBOT}/Admin/AuditLog`,
        // Knowledge Unit Relationships (F11)
        GET_RELATIONSHIPS: `${KNOWLEDGEBOT}/Knowledge/Unit/Relationships`,
        SAVE_RELATIONSHIP: `${KNOWLEDGEBOT}/Knowledge/Unit/Relationship`,
        DELETE_RELATIONSHIP: `${KNOWLEDGEBOT}/Knowledge/Unit/Relationship/Delete`,
        // Edit Locks (F12)
        ACQUIRE_LOCK: `${KNOWLEDGEBOT}/Admin/Lock/Acquire`,
        RELEASE_LOCK: `${KNOWLEDGEBOT}/Admin/Lock/Release`,
        GET_LOCK: `${KNOWLEDGEBOT}/Admin/Lock`,
        // Subscriptions & Notifications (F14)
        GET_SUBSCRIPTIONS: `${KNOWLEDGEBOT}/Admin/Subscriptions`,
        SAVE_SUBSCRIPTION: `${KNOWLEDGEBOT}/Admin/Subscription`,
        DELETE_SUBSCRIPTION: `${KNOWLEDGEBOT}/Admin/Subscription/Delete`,
        DELETE_SUBSCRIPTION_BY_CATEGORY: `${KNOWLEDGEBOT}/Admin/Subscription/DeleteByCategory`,
        GET_NOTIFICATIONS: `${KNOWLEDGEBOT}/Admin/Notifications`,
        MARK_NOTIFICATION_READ: `${KNOWLEDGEBOT}/Admin/Notification/Read`,
        MARK_ALL_NOTIFICATIONS_READ: `${KNOWLEDGEBOT}/Admin/Notifications/ReadAll`,
        CLEANUP_NOTIFICATIONS: `${KNOWLEDGEBOT}/Admin/Notifications/Cleanup`,
        // Admin
        EXPORT_KNOWLEDGE_BASE: `${KNOWLEDGEBOT}/Admin/Export`,
        IMPORT_KNOWLEDGE_BASE: `${KNOWLEDGEBOT}/Admin/Import`,
        IMPORT_KNOWLEDGE_BASE_FILE: `${KNOWLEDGEBOT}/Admin/Import/file`,
        GET_IMPORT_STATUS: `${KNOWLEDGEBOT}/Admin/Import/status`,
        // Content Studio
        GENERATE_CONTENT: `${KNOWLEDGEBOT}/ContentStudio/Generate`,
        GET_CONTENT_OUTPUT: `${KNOWLEDGEBOT}/ContentStudio/Output`,
        GET_CONTENT_OUTPUT_BY_UID: `${KNOWLEDGEBOT}/ContentStudio/Output/Uid`,
        GET_CONTENT_OUTPUTS: `${KNOWLEDGEBOT}/ContentStudio/Outputs`,
        DELETE_CONTENT_OUTPUT: `${KNOWLEDGEBOT}/ContentStudio/Output/Delete`,
        RETRY_CONTENT_OUTPUT: `${KNOWLEDGEBOT}/ContentStudio/Output/Retry`,
        GET_CONTENT_DOWNLOAD_URL: `${KNOWLEDGEBOT}/ContentStudio/Download`,
        GET_CONTENT_STATUS_COUNTS: `${KNOWLEDGEBOT}/ContentStudio/StatusCounts`,
        GET_CONTENT_TYPES: `${KNOWLEDGEBOT}/ContentStudio/Types`,
        PREVIEW_VOICE: `${KNOWLEDGEBOT}/ContentStudio/Voice/Preview`,
        GET_AVAILABLE_VOICES: `${KNOWLEDGEBOT}/ContentStudio/Voices`,
        GET_CONTENT_SETTINGS: `${KNOWLEDGEBOT}/ContentStudio/Settings`,
        UPDATE_CONTENT_SETTINGS: `${KNOWLEDGEBOT}/ContentStudio/Settings/Update`,
        // Git Integration
        GIT_WEBHOOK: `${KNOWLEDGEBOT}/Git/Webhook`,
        GIT_PENDING_REVIEW: `${KNOWLEDGEBOT}/Git/PendingReview`,
        GIT_APPROVE: `${KNOWLEDGEBOT}/Git/Approve`,
        GIT_REJECT: `${KNOWLEDGEBOT}/Git/Reject`,
        GIT_BULK_APPROVE: `${KNOWLEDGEBOT}/Git/BulkApprove`,
        GIT_PROCESSING_STATUS: `${KNOWLEDGEBOT}/Git/Status`,
        GIT_REPROCESS: `${KNOWLEDGEBOT}/Git/Reprocess`,
        GIT_STALE_UNITS: `${KNOWLEDGEBOT}/Git/StaleUnits`,
        GIT_ANALYTICS: `${KNOWLEDGEBOT}/Git/Analytics`,
        GIT_RELEASE_NOTES: `${KNOWLEDGEBOT}/Git/ReleaseNotes`,
        GIT_KNOWLEDGE_GAPS: `${KNOWLEDGEBOT}/Git/KnowledgeGaps`,
        GIT_EXPERTISE_MAP: `${KNOWLEDGEBOT}/Git/ExpertiseMap`,
    },

    // GHI (Group Health Insurance)
    GHI: {
        // Customer
        SAVE_CUSTOMER_DATA: 'customer/api/SaveCustomerData',
        // Quotation Group CRUD
        SAVE_QUOTATION_GROUP: `${BUYSELL}/SaveQuotationGroup`,
        GET_QUOTATION_GROUP: `${BUYSELL}/getquotationgroup`,
        // Quotation Attributes (generic save/get by attributetype)
        SAVE_QUOTATION_ATTRIBUTE: `${BUYSELL}/SaveQuotationAttribute`,
        GET_QUOTATION_ATTRIBUTE: `${BUYSELL}/GetQuotationAttribute`,
        // Member Data
        VALIDATE_MEMBER_DATA: `${PRODUCTCONFIG}/ValidateMemberData`,
        GET_MEMBER_QUOTATION: `${BUYSELL}/GetMemberQuotation`,
        // Plans
        SAVE_QUOTATION_PLAN: `${BUYSELL}/SaveQuotationPlan`,
        GET_QUOTATION_PLAN_LIST: `${BUYSELL}/GetQuotationPlanList`,
        SAVE_PLAN_DEFAULT_INPUT: `${BUYSELL}/SaveQuotationPlanDefaultInput`,
        GET_PLAN_DEFAULT_INPUT: `${BUYSELL}/GetQuotationPlanDefaultInput`,
        SAVE_PLAN_RATE_TABLE: `${BUYSELL}/SaveQuotationPlanRateTable`,
        GET_PLAN_RATE_TABLE: `${BUYSELL}/GetQuotationPlanRateTable`,
        DELETE_PLAN_RATE_TABLE: `${BUYSELL}/DeleteQuotationPlanRateTable`,
        GET_ENDORSEMENT_RATE: `${BUYSELL}/GetEndorsementRate`,
        // Product Data
        GET_ALL_PRODUCT_DATA: `${PRODUCTCONFIG}/GetAllProductData`,
    },
    GTL: {
        // Customer
        SAVE_CUSTOMER_DATA: 'customer/api/SaveCustomerData',
        // Quotation Group CRUD
        SAVE_QUOTATION_GROUP: `${BUYSELL}/SaveQuotationGroup`,
        GET_QUOTATION_GROUP: `${BUYSELL}/getquotationgroup`,
        // Quotation Attributes (generic save/get by attributetype)
        SAVE_QUOTATION_ATTRIBUTE: `${BUYSELL}/SaveQuotationAttribute`,
        GET_QUOTATION_ATTRIBUTE: `${BUYSELL}/GetQuotationAttribute`,
        // Member Data
        VALIDATE_MEMBER_DATA: `${PRODUCTCONFIG}/ValidateMemberData`,
        GET_MEMBER_QUOTATION: `${BUYSELL}/GetMemberQuotation`,
        // Plans
        SAVE_QUOTATION_PLAN: `${BUYSELL}/SaveQuotationPlan`,
        GET_QUOTATION_PLAN_LIST: `${BUYSELL}/GetQuotationPlanList`,
        SAVE_PLAN_DEFAULT_INPUT: `${BUYSELL}/SaveQuotationPlanDefaultInput`,
        GET_PLAN_DEFAULT_INPUT: `${BUYSELL}/GetQuotationPlanDefaultInput`,
        SAVE_PLAN_RATE_TABLE: `${BUYSELL}/SaveQuotationPlanRateTable`,
        GET_PLAN_RATE_TABLE: `${BUYSELL}/GetQuotationPlanRateTable`,
        DELETE_PLAN_RATE_TABLE: `${BUYSELL}/DeleteQuotationPlanRateTable`,
        GET_ENDORSEMENT_RATE: `${BUYSELL}/GetEndorsementRate`,
        // Product Data
        GET_ALL_PRODUCT_DATA: `${PRODUCTCONFIG}/GetAllProductData`,
    },

    // ─── MOTOR (Individual Motor Insurance) ──────────────────────────────────
    MOTOR: {
        // Quotation Group CRUD (shared BUYSELL infrastructure)
        SAVE_QUOTATION_GROUP: `${BUYSELL}/SaveQuotationGroup`,
        GET_QUOTATION_GROUP: `${BUYSELL}/getquotationgroup`,
        // Quotation Attributes (generic save/get by attributetype)
        SAVE_QUOTATION_ATTRIBUTE: `${BUYSELL}/SaveQuotationAttribute`,
        GET_QUOTATION_ATTRIBUTE: `${BUYSELL}/GetQuotationAttribute`,
        // Calculate & Validate
        VALIDATE_AND_CALCULATE: `${PRODUCTCONFIG}/ValidateAndCalculate`,
        // Product Data (segments, coverage, add-ons)
        GET_ALL_PRODUCT_DATA: `${PRODUCTCONFIG}/GetAllProductData`,
        // Vehicle Lookup & Masters
        VEHICLE_LOOKUP: `${BUYSELL}/GetVehicleByRegistration`,
        GET_MAKE_MODELS: `${BUYSELL}/GetVehicleMakeModels`,
        GET_VARIANTS: `${BUYSELL}/GetVehicleVariants`,
        COMPUTE_IDV: `${BUYSELL}/ComputeVehicleIDV`,
        // Quote Share Token
        GENERATE_SHARE_TOKEN: `${BUYSELL}/GenerateQuoteShareToken`,
        // Policy Documents
        GET_POLICY_DOCUMENT: `${BUYSELL}/GetPolicyDocument`,
    },
    DOC_CONFIG: {
        GET_DOC_CONFIG_MAP: `${DOCCONFIG}/getdocconfigmap`,
        GET_DOC_CONFIG_MAP_DETAILS: `${DOCCONFIG}/getdocconfigmapdetails`,
        SAVE_UPDATE: `${DOCCONFIG}/saveupdateconfigdocmap`,
        GET_SECTIONS: `${DOCCONFIG}/getdocconfigsections`,
        GET_SECTION_DETAILS: `${DOCCONFIG}/getdocconfigsectiondetails`,
        GET_PROPERTIES: `${DOCCONFIG}/getdocconfigproperties`,
        GET_DOC_TYPES: `${DOCCONFIG}/getconfigdoctype`,
        SAVE_DOC_TYPE: `${DOCCONFIG}/saveconfigdoctype`,
        SAVE_VARIANT_DEPENDENCY: `${DOCCONFIG}/saveconfigdocvariantdependency`,
        GET_VARIANT_DEPENDENCY: `${DOCCONFIG}/getconfigdocvariantdependency`,
        SAVE_VARIANT_MAP: `${DOCCONFIG}/saveupdateconfigdocvariantmap`,
        GET_VARIANT_MAP: `${DOCCONFIG}/getconfigdocvariantmap`,
        GET_VARIANT_DYNAMIC_COL: `${DOCCONFIG}/getdocvariantdynamiccolumn`,
        GET_ALL_TEMPLATES: `${DOCCONFIG}/getalldocconfigtemplates`,
        GET_ALL_SECTION_TEMPLATES: `${DOCCONFIG}/getalldocconfigsectiontemplates`,
        GET_SECTION_MASTER: `${DOCCONFIG}/getalldocconfigsectionmaster`,
        SAVE_SECTION_MASTER: `${DOCCONFIG}/saveupdatedocconfigsectionmaster`,
        SAVE_SECTION_FORM: `${DOCCONFIG}/saveconfigdocmappingform`,
        UPDATE_SECTION_FORM: `${DOCCONFIG}/updateconfigdocmappingform`,
        GET_CSS_STYLES: `${DOCCONFIG}/getdocconfigcssstyles`,
        SAVE_CSS: `${DOCCONFIG}/saveupdatedocconfigcss`,
        GET_PREVIEW: `${DOCCONFIG}/getdocconfigtemplatespreview`,
        COMMON_CRUD_OPERATION: `${DOCCONFIG}/CommonCRUDOperation`,
    },
    API_CONFIG: {
        GET_API_LISTING_DETAILS: `${APICONFIG}/GetApiListingDetails`,
        GET_API_CONFIG_REQUEST_MAP: `${APICONFIG}/GetAPIConfigRequestMapNew`,
        GET_API_CONFIG_SUGGESTED_KEY: `${APICONFIG}/GetAPIConfigSuggestedKey`,
        SAVE_API_REQUEST_MAP: `${APICONFIG}/SaveAPIRequestMAPNew`,
        GET_PARTNER_VALUE_MAP: `${APICONFIG}/GetPartnervaluemapListNew`,
        SAVE_PARTNER_VALUE_MAP: `${APICONFIG}/SavePartnervaluemapNew`,
        COMMON_CRUD_OPERATION: `${APICONFIG}/CommonCRUDOperation`,
        SAVE_ENCRYPTION_MASTER: `${APICONFIG}/SaveEncryptionMaster`,
        SAVE_GROUP_DETAILS: `${APICONFIG}/SaveGroupDetails`,
        DOWNLOAD_PRODUCT_JSON: `${APICONFIG}/DownloadProductJsonNew`,
        DOWNLOAD_MAPPING_FILE: `${APICONFIG}/DownloadFileNew`,
        DELETE_API_DETAILS: `${APICONFIG}/DeleteApiDetails`,
        UPDATE_GROUP_DETAILS: `${APICONFIG}/UpdateGroupDetails`,
        SAVE_NEW_API: `${APICONFIG}/SaveNewApi`,
        UPDATE_API_MASTER: `${APICONFIG}/UpdateApiMasterNew`,
        GET_API_SERVICE_MASTER: `${APICONFIG}/GetApiServiceMasterNew`,
        SAVE_SERVICE_MASTER: `${APICONFIG}/SaveServiceMaster`,
        GET_API_MASTER: `${APICONFIG}/GetAPIMasterNew`,
        PROCESS_API_EXECUTION: `${APICONFIG}/ProcessApiExecution`,
    },
    WORKFLOW_CONFIG: {
        GET_PROCESS_TYPES: `${WORKFLOWCONFIG}/GetWFProcessTypeMaster`,
        GET_ACTIONS: `${WORKFLOWCONFIG}/GetWFActionMaster`,
        GET_ACTIVITIES: `${WORKFLOWCONFIG}/GetWFActivityMaster`,
        GET_STATES: `${WORKFLOWCONFIG}/GetWFStateMaster`,
        GET_TRANSITIONS: `${WORKFLOWCONFIG}/GetWFTransitionMaster`,
        GET_ALLOWED_ACTIONS: `${WORKFLOWCONFIG}/GetWFTransitionAllowedActions`,
        GET_ROLE_MAPPINGS: `${WORKFLOWCONFIG}/GetWFStateRoleMapping`,
        GET_STATE_ACTION_MAP: `${WORKFLOWCONFIG}/GetWFStateActionMap`,
        GET_TRANSITION_ACTIVITIES: `${WORKFLOWCONFIG}/GetWFTransitionActionActivity`,
        // Save (Create & Update) endpoints
        SAVE_PROCESS_TYPE: `${WORKFLOWCONFIG}/SaveWFProcessTypeMaster`,
        SAVE_ACTION: `${WORKFLOWCONFIG}/SaveWFActionMaster`,
        SAVE_ACTIVITY: `${WORKFLOWCONFIG}/SaveWFActivityMaster`,
        SAVE_STATE: `${WORKFLOWCONFIG}/SaveWFStateMaster`,
        SAVE_TRANSITION: `${WORKFLOWCONFIG}/SaveWFTransitionMaster`,
        SAVE_ALLOWED_ACTIONS: `${WORKFLOWCONFIG}/SaveWFTransitionAllowedActions`,
        SAVE_ROLE_MAPPING: `${WORKFLOWCONFIG}/SaveWFStateRoleMapping`,
        SAVE_STATE_ACTION_MAP: `${WORKFLOWCONFIG}/SaveWFStateActionMap`,
        SAVE_TRANSITION_ACTIVITY: `${WORKFLOWCONFIG}/SaveWFTransitionActionActivity`,
        // Delete endpoints
        DELETE_PROCESS_TYPE: `${WORKFLOWCONFIG}/DeleteWFProcessTypeMaster`,
        DELETE_ACTION: `${WORKFLOWCONFIG}/DeleteWFActionMaster`,
        DELETE_ACTIVITY: `${WORKFLOWCONFIG}/DeleteWFActivityMaster`,
        DELETE_STATE: `${WORKFLOWCONFIG}/DeleteWFStateMaster`,
        DELETE_TRANSITION: `${WORKFLOWCONFIG}/DeleteWFTransitionMaster`,
        DELETE_ALLOWED_ACTIONS: `${WORKFLOWCONFIG}/DeleteWFTransitionAllowedActions`,
        DELETE_ROLE_MAPPING: `${WORKFLOWCONFIG}/DeleteWFStateRoleMapping`,
        DELETE_STATE_ACTION_MAP: `${WORKFLOWCONFIG}/DeleteWFStateActionMap`,
        DELETE_TRANSITION_ACTIVITY: `${WORKFLOWCONFIG}/DeleteWFTransitionActionActivity`,
        CRUD: `${WORKFLOWCONFIG}/CommonCRUDOperation`,
        BULK_COPY: `${WORKFLOWCONFIG}/BulkCopyToPostgres`,
    },
} as const

// Standard API headers
export const API_HEADERS = {
    STANDARD: {
        accept: 'text/plain',
        'Content-Type': 'application/json-patch+json',
    },
    JSON: {
        'Content-Type': 'application/json',
    },
    FORM_DATA: {
        'Content-Type': 'multipart/form-data',
    },
} as const

// Timeouts (in milliseconds)
export const API_TIMEOUTS = {
    DEFAULT: 30000, // 30 seconds
    UPLOAD: 60000, // 60 seconds (1 minute)
    DOWNLOAD: 90000, // 90 seconds (1.5 minutes)
    SHORT: 10000, // 10 seconds
} as const

// Request types for inforequired parameter
export const INFO_REQUIRED = {
    PRODUCT_COVERAGE_MAP: 'PRODUCTCOVERAGEMAP',
    PRODUCT_COVERAGE_RISK_MAP: 'PRODUCTCOVERAGERISKMAP',
    PRODUCT_RISK_ITEM_MAP: 'PRODUCTRISKITEMMAP',
    PRODUCT_KEYWORD: 'PRODUCTKEYWORD',
    PRODUCT_KEYWORD_VALUE: 'PRODUCTKEYWORDVALUE',
    PRODUCT_KEYWORD_DEPENDENCY: 'PRODUCTKEYWORDDEPENDENCY',
    PRODUCT_KEYWORD_DEPENDENCY_VALUE: 'PRODUCTKEYWORDDEPENDENCYVALUE',
} as const

// Transaction codes
export const TRANSACTION_CODES = {
    ISSUE: 'ISSU',
    ENDORSEMENT: 'ENDO',
    RENEWAL: 'RENW',
    CANCELLATION: 'CANC',
} as const

// Role codes
export const ROLE_CODES = {
    AGENT: 'AGNT',
    UNDERWRITER: 'UNDW',
    HEAD_OFFICE: 'HOFC',
    ADMIN: 'ADMN',
} as const

// Calculation steps
export const CALC_STEPS = {
    NBQUOTE: 'NBQUOTE',
    TRANSACTION: 'TRANSACTION',
    POLICY: 'POLICY',
    PROPOSAL: 'PROP',
    STP: 'STP',
    OTHER: 'OTHER',
} as const

// Product types
export const PRODUCT_TYPES = {
    PRODUCT: 'PRODUCT',
    ADDON: 'ADDON',
    COVERAGE: 'COVERAGE',
} as const

// Financial Account Types (for unified Limit/Block/Unblock APIs)
export const FINANCIAL_ACCOUNT_TYPES = {
    RECEIPT: 'RECEIPT',
    CASH_DEPOSIT_CUSTOMER: 'CCD',
    CASH_DEPOSIT_AGENT: 'ACD',
    BANK_GUARANTEE: 'BG',
    CREDIT_LINE: 'CL',
} as const

// Common error messages
export const API_ERROR_MESSAGES = {
    NETWORK_ERROR: 'No response from server. Please check your connection.',
    TIMEOUT: 'Request timed out. Please try again.',
    UNAUTHORIZED: 'Session expired. Please login again.',
    FORBIDDEN: 'You do not have permission to perform this action.',
    NOT_FOUND: 'Requested resource not found.',
    VALIDATION_ERROR: 'Please check your input and try again.',
    SERVER_ERROR: 'An unexpected error occurred. Please try again later.',
    UNKNOWN_ERROR: 'An unexpected error occurred.',
    RATE_LIMITED: 'Too many requests. Please wait a moment and try again.',
} as const

// Type exports for strict typing
export type APIStatusCode =
    (typeof API_STATUS_CODES)[keyof typeof API_STATUS_CODES]
export type APIEndpoint =
    (typeof API_ENDPOINTS)[keyof typeof API_ENDPOINTS][keyof (typeof API_ENDPOINTS)[keyof typeof API_ENDPOINTS]]
export type TransactionCode =
    (typeof TRANSACTION_CODES)[keyof typeof TRANSACTION_CODES]
export type RoleCode = (typeof ROLE_CODES)[keyof typeof ROLE_CODES]
export type CalcStep = (typeof CALC_STEPS)[keyof typeof CALC_STEPS]
export type ProductType = (typeof PRODUCT_TYPES)[keyof typeof PRODUCT_TYPES]
