export const PATHS = {
    ROOT: '/',
    LOGIN: '/login',
    MODULES: '/modules',

    PRODUCT: {
        ROOT: '/product',
        DASHBOARD: '/product/dashboard',
        PRODUCTS: '/product/products',
        QUOTE: '/product/quote/:lob/:sublob/:productId',
        APPLICATIONS: '/product/applications',
        APPLICATION_DETAIL: '/product/application/:id',
        WORKSPACE: '/product/workspace',
        POLICIES: '/product/policies',
        POLICY_DETAIL: '/product/policies/:id',
        // Operations - Endorsements
        ENDORSEMENTS: '/product/operations/endorsements',
        ENDORSEMENT_INITIATE: '/product/operations/endorsements/initiate',
        ENDORSEMENT_DETAIL: '/product/operations/endorsements/:id',
        ENDORSEMENT_PAYMENT: '/product/operations/endorsements/:id/payment',
        ENDORSEMENT_WORKSPACE: '/product/operations/endorsement-workspace',
        ENDORSEMENT_ACTION:
            '/product/operations/endorsement-workspace/action/:id',
        CUSTOMERS: '/product/customers',
        MESSAGES: '/product/messages',
        // GHI (Group Health Insurance)
        GHI_WORKSPACE: '/product/ghi/workspace',
        GHI_QUOTATION_DETAIL: '/product/ghi/quotation/:id',
        GHI_UW_REVIEW: '/product/ghi/uw/:id',
        GHI_GROUP_DETAIL: '/product/ghi/group/:id',
        GHI_MEMBER_UPLOAD: '/product/ghi/member-upload/:id',
        // GHI - Endorsements
        GHI_ENDORSEMENTS: '/product/ghi/endorsements',
        GHI_ENDORSEMENTS_GROUP: '/product/ghi/endorsements/:groupId',
        GHI_ENDORSEMENT_NEW: '/product/ghi/endorsement/new/:policyId',
        GHI_ENDORSEMENT_DETAIL: '/product/ghi/endorsement/:endorsementId',
        // GHI - Renewals
        GHI_RENEWALS: '/product/ghi/renewals',
        GHI_RENEWAL_COMPARE: '/product/ghi/renewal/:policyId/compare',
        GHI_RENEWAL_WHATIF: '/product/ghi/renewal/:policyId/what-if',
        // GHI - Employee Portal
        GHI_EMPLOYEE_DASHBOARD: '/product/ghi/employee/dashboard',
        GHI_EMPLOYEE_HEALTH_CARD: '/product/ghi/employee/health-card',
        GHI_EMPLOYEE_COVERAGE: '/product/ghi/employee/coverage',
        GHI_EMPLOYEE_HOSPITALS: '/product/ghi/employee/hospitals',
        GHI_EMPLOYEE_DOCUMENTS: '/product/ghi/employee/documents',
        GHI_EMPLOYEE_CLAIMS_NEW: '/product/ghi/employee/claims/new',
        GHI_EMPLOYEE_CLAIM_STATUS: '/product/ghi/employee/claims/:claimId',
        GHI_EMPLOYEE_CLAIMS: '/product/ghi/employee/claims',
        GHI_EMPLOYEE_DEPENDENTS: '/product/ghi/employee/dependents',
        GHI_EMPLOYEE_UTILIZATION: '/product/ghi/employee/utilization',
        GHI_EMPLOYEE_PROFILE: '/product/ghi/employee/profile',
        // GHI - HR Portal
        GHI_HR_DASHBOARD: '/product/ghi/hr/dashboard',
        GHI_HR_MEMBERS: '/product/ghi/hr/members',
        GHI_HR_ANALYTICS: '/product/ghi/hr/analytics/:groupId',
        // GHI - Broker Portal
        GHI_BROKER_DASHBOARD: '/product/ghi/broker/dashboard',
        GHI_BROKER_PIPELINE: '/product/ghi/broker/pipeline',
        GHI_BROKER_COMMISSIONS: '/product/ghi/broker/commissions',
        // GHI - Policy Issuance
        GHI_POLICY_ISSUED: '/product/ghi/policy-issued/:policyId',
        // Claims Adjudication
        GHI_CLAIMS_WORKSPACE: '/product/claims/workspace',
        GHI_CLAIMS_NEW: '/product/claims/new',
        GHI_CLAIM_DETAIL: '/product/claims/:claimId',
        // GTL (Group Term Life)
        GTL_WORKSPACE: '/product/gtl/workspace',
        GTL_QUOTATION_DETAIL: '/product/gtl/quotation/:id',
        GTL_UW_REVIEW: '/product/gtl/uw/:id',
        GTL_GROUP_DETAIL: '/product/gtl/group/:id',
        GTL_MEMBER_UPLOAD: '/product/gtl/member-upload/:id',
        GTL_POLICY_DETAIL: '/product/gtl/policy/:policyId/detail',
        GTL_POLICY_ISSUED: '/product/gtl/policy-issued/:policyId',
        // GTL - Claims
        GTL_CLAIMS_WORKSPACE: '/product/gtl/claims/workspace',
        GTL_CLAIMS_NEW: '/product/gtl/claims/new',
        GTL_CLAIM_DETAIL: '/product/gtl/claims/:claimId',
        // GTL - Endorsements
        GTL_ENDORSEMENTS: '/product/gtl/endorsements',
        GTL_ENDORSEMENTS_GROUP: '/product/gtl/endorsements/:groupId',
        GTL_ENDORSEMENT_NEW: '/product/gtl/endorsement/new/:policyId',
        GTL_ENDORSEMENT_DETAIL: '/product/gtl/endorsement/:endorsementId',
        // GTL - Renewals
        GTL_RENEWALS: '/product/gtl/renewals',
        GTL_RENEWAL_COMPARE: '/product/gtl/renewal/:policyId/compare',
        GTL_RENEWAL_WHATIF: '/product/gtl/renewal/:policyId/what-if',
        // GTL - Employee Portal
        GTL_EMPLOYEE_DASHBOARD: '/product/gtl/employee/dashboard',
        GTL_EMPLOYEE_COVERAGE: '/product/gtl/employee/coverage',
        GTL_EMPLOYEE_CLAIMS_NEW: '/product/gtl/employee/claims/new',
        GTL_EMPLOYEE_CLAIM_STATUS: '/product/gtl/employee/claims/:claimId',
        GTL_EMPLOYEE_CLAIMS: '/product/gtl/employee/claims',
        GTL_EMPLOYEE_CLAIM_HISTORY: '/product/gtl/employee/claims/history',
        GTL_EMPLOYEE_NOMINATION: '/product/gtl/employee/nomination',
        GTL_EMPLOYEE_COI: '/product/gtl/employee/coi',
        GTL_EMPLOYEE_PROFILE: '/product/gtl/employee/profile',
        // GTL - HR Portal
        GTL_HR_DASHBOARD: '/product/gtl/hr/dashboard',
        GTL_HR_MEMBERS: '/product/gtl/hr/members',
        GTL_HR_ANALYTICS: '/product/gtl/hr/analytics',
        // GTL - Broker Portal
        GTL_BROKER_DASHBOARD: '/product/gtl/broker/dashboard',
        GTL_BROKER_PIPELINE: '/product/gtl/broker/pipeline',
        GTL_BROKER_COMMISSIONS: '/product/gtl/broker/commissions',
        // Motor Insurance
        MOTOR_WORKSPACE: '/product/motor/workspace',
        MOTOR_QUOTATION_DETAIL: '/product/motor/quotation/:id',
        MOTOR_UW_REVIEW: '/product/motor/uw/:id',
        MOTOR_QUOTE_WIZARD: '/product/motor/quote',
        // Motor - Policy Detail
        MOTOR_POLICY_DETAIL: '/product/motor/policy/:policyId',
        // Motor - Claims
        MOTOR_CLAIMS_WORKSPACE: '/product/motor/claims',
        MOTOR_CLAIM_INTIMATE: '/product/motor/claims/intimate',
        MOTOR_CLAIM_DETAIL: '/product/motor/claims/:claimId',
        // Motor - Proposal Wizard
        MOTOR_PROPOSAL_WIZARD: '/product/motor/proposal',
        // Motor - Renewal Wizard
        MOTOR_RENEWAL_WIZARD: '/product/motor/renew',
        // Motor - Endorsements
        MOTOR_ENDORSEMENT_WORKSPACE: '/product/motor/endorsements',
        MOTOR_ENDORSEMENT_DETAIL: '/product/motor/endorsement/:endorsementId',
        MOTOR_ENDORSEMENT_CREATE: '/product/motor/endorsement/new/:policyId',
        // Motor - Customer Portal
        MOTOR_CUSTOMER_DASHBOARD: '/product/motor/customer/dashboard',
        MOTOR_CUSTOMER_QUOTE: '/product/motor/customer/quote',
        MOTOR_CUSTOMER_POLICY: '/product/motor/customer/policy/:id',
        MOTOR_CUSTOMER_CLAIMS: '/product/motor/customer/claims',
        MOTOR_CUSTOMER_DOCUMENTS: '/product/motor/customer/documents',
        MOTOR_CUSTOMER_ENDORSE: '/product/motor/customer/endorse',
        // Health Insurance (Demo)
        HEALTH_INS_WORKSPACE: '/product/health-ins/workspace',
        HEALTH_INS_POLICY_DETAIL: '/product/health-ins/policy/:policyId',
        HEALTH_INS_ENDORSEMENT_WORKSPACE: '/product/health-ins/endorsements',
        HEALTH_INS_ENDORSEMENT_DETAIL:
            '/product/health-ins/endorsement/:endorsementId',
        HEALTH_INS_ENDORSEMENT_CREATE:
            '/product/health-ins/endorsement/new/:policyId',
        HEALTH_INS_RENEWAL: '/product/health-ins/renewal/:policyId',
        // Settings
        SETTINGS: '/product/settings',
    },

    BANKING: {
        ROOT: '/banking',
        DASHBOARD: '/banking/dashboard',
        RECEIPTS: '/banking/receipts',
        RECEIPTS_NEW: '/banking/receipts/new',
        RECEIPTS_EDIT: '/banking/receipts/edit/:id',
        RECEIPT_DETAIL: '/banking/receipts/:id',
        CASH_DEPOSITS: '/banking/cash-deposits',
        CASH_DEPOSITS_NEW: '/banking/cash-deposits/new',
        CASH_DEPOSIT_DETAIL: '/banking/cash-deposits/:id',
        BANK_GUARANTEES: '/banking/bank-guarantees',
        BANK_GUARANTEES_NEW: '/banking/bank-guarantees/new',
        BANK_GUARANTEE_DETAIL: '/banking/bank-guarantees/:id',
        CREDIT_LINES: '/banking/credit-lines',
        CREDIT_LINES_NEW: '/banking/credit-lines/new',
        CREDIT_LINE_DETAIL: '/banking/credit-lines/:id',
        PAYOUTS: '/banking/payouts',
        PAYOUT_WORKSPACE: '/banking/payout-workspace',
        PAYOUT_DETAIL: '/banking/payouts/:id',
        PAYMENT_BATCH: '/banking/payment-batch',
        PAYMENT_BATCH_DETAIL: '/banking/payment-batch/:id',
        REFUNDS_NEW: '/banking/refunds/new/:id?',
        STAMP_DUTY: '/banking/stamp-duty',
        STAMP_DUTY_NEW: '/banking/stamp-duty/new',
        STAMP_DUTY_DETAIL: '/banking/stamp-duty/:id',
        LEDGER: '/banking/ledger',
        TRANSACTIONS: '/banking/transactions/:accountCode',
        ACCOUNTING: '/banking/accounting',
        ACCOUNTING_DETAIL: '/banking/accounting/:id',
        ACCOUNTING_SETUP: '/config/accounting-setup',
        // Service Requests (Operations)
        SERVICE_REQUESTS: '/banking/service-requests',
        SERVICE_REQUEST_DETAIL: '/banking/service-requests/:id',
        SERVICE_REQUEST_ACTION: '/banking/service-requests/action/:id',
        // Claims
        CLAIMS_WORKSPACE: '/banking/claims-workspace',
        CLAIMS_INTIMATE: '/banking/claims/intimate',
        CLAIMS_ENQUIRY: '/banking/claims/enquiry',
        CLAIMS_REPORTS: '/banking/claims/reports',
        CLAIM_DETAIL: '/banking/claims/:claimId',
        // Settings
        SETTINGS: '/banking/settings',
    },

    KNOWLEDGEHUB: {
        ROOT: '/knowledgehub',
        DASHBOARD: '/knowledgehub/dashboard',
        UNITS: '/knowledgehub/units',
        UNIT_DETAIL: '/knowledgehub/units/:id',
        CATEGORIES: '/knowledgehub/categories',
        UPLOAD: '/knowledgehub/upload',
        SEARCH: '/knowledgehub/search',
        ADMIN: '/knowledgehub/admin',
        ANALYTICS: '/knowledgehub/analytics',
        CHAT: '/knowledgehub/chat',
        SETTINGS: '/knowledgehub/settings',
        METRICS: '/knowledgehub/metrics',
        PROCESSING: '/knowledgehub/processing',
        TRANSCRIPTIONS: '/knowledgehub/transcriptions',
        CONTENT_STUDIO: '/knowledgehub/content-studio',
        WORKSPACE: '/knowledgehub/workspace',
        DOCUMENTATION: '/knowledgehub/documentation',
        GIT_CHECKER: '/knowledgehub/git-checker',
    },

    REINSURANCE: {
        ROOT: '/reinsurance',
        DASHBOARD: '/reinsurance/dashboard',
        // Masters - Business Environment
        MASTERS_COUNTRIES: '/reinsurance/masters/countries',
        MASTERS_CURRENCIES: '/reinsurance/masters/currencies',
        MASTERS_RATING_AGENCIES: '/reinsurance/masters/rating-agencies',
        MASTERS_REINSURER_RATINGS: '/reinsurance/masters/reinsurer-ratings',
        MASTERS_BROKERS: '/reinsurance/masters/brokers',
        MASTERS_REINSURERS: '/reinsurance/masters/reinsurers',
        MASTERS_FRN: '/reinsurance/masters/frn',
        MASTERS_PERIODS: '/reinsurance/masters/periods',
        MASTERS_PI_GNPI: '/reinsurance/masters/pi-gnpi',
        // Masters - Product Configuration
        MASTERS_PRODUCTS: '/reinsurance/masters/products',
        MASTERS_PROPORTIONAL_GROUPS: '/reinsurance/masters/proportional-groups',
        MASTERS_NON_PROPORTIONAL_GROUPS:
            '/reinsurance/masters/non-proportional-groups',
        MASTERS_RI_GROUPS: '/reinsurance/masters/ri-groups',
        MASTERS_SI_INCLUSION: '/reinsurance/masters/si-inclusion',
        MASTERS_PRODUCT_RI_GROUP_MAPPING:
            '/reinsurance/masters/product-ri-group-mapping',
        MASTERS_PML_CONFIG: '/reinsurance/masters/pml-config',
        MASTERS_RI_LIMIT: '/reinsurance/masters/ri-limit',
        MASTERS_RI_GROUP_HISTORY: '/reinsurance/masters/ri-group-history',
        MASTERS_GRADING: '/reinsurance/masters/grading',
        MASTERS_RI_COVERAGE_GROUP: '/reinsurance/masters/ri-coverage-group',
        MASTERS_RI_PRODUCT_CESSIONS:
            '/reinsurance/masters/ri-product-config/:code/cessions',
        MASTERS_CESSION_CONFIG_ADD: '/reinsurance/cessionconfig/addcession',
        MASTERS_CESSION_CONFIG_VIEW: '/reinsurance/cessionconfig/:id/view',
        MASTERS_CESSION_CONFIG_EDIT: '/reinsurance/cessionconfig/:id/edit',
        MASTERS_CESSION_CONFIG_ATTRMAP:
            '/reinsurance/cessionconfig/:id/attrmap',
        // Help & Documentation
        HELP_GUIDE: '/reinsurance/help/guide',
        HELP_FUNCTIONAL: '/reinsurance/help/functional',
        HELP_DOCS: '/reinsurance/help/docs',
        HELP_API: '/reinsurance/help/api',
        HELP_SCHEMA: '/reinsurance/help/schema',
        // Arrangements - Treaties
        TREATIES: '/reinsurance/treaties',
        TREATIES_CAPTURE: '/reinsurance/treaties/capture',
        TREATIES_APPROVAL: '/reinsurance/treaties/approval',
        TREATY_DETAIL: '/reinsurance/treaties/:id',
        TREATY_EDIT: '/reinsurance/treaties/:id/edit',
        TREATIES_OPENING_BALANCE: '/reinsurance/treaties/opening-balance',
        TREATIES_OPENING_BALANCE_NEW:
            '/reinsurance/treaties/opening-balance/new',
        TREATIES_OPENING_BALANCE_DETAIL:
            '/reinsurance/treaties/opening-balance/:id',
        TREATIES_OPENING_BALANCE_EDIT:
            '/reinsurance/treaties/opening-balance/:id/edit',
        // Arrangements - Programs
        PROGRAMS: '/reinsurance/programs',
        PROGRAMS_CAPTURE: '/reinsurance/programs/capture',
        PROGRAMS_APPROVAL: '/reinsurance/programs/approval',
        PROGRAM_DETAIL: '/reinsurance/programs/:id',
        PROGRAM_EDIT: '/reinsurance/programs/:id/edit',
        // Arrangements - Facultative
        FACULTATIVE: '/reinsurance/facultative',
        FACULTATIVE_NEW: '/reinsurance/facultative/new',
        FACULTATIVE_DETAIL: '/reinsurance/facultative/:id',
        FACULTATIVE_EDIT: '/reinsurance/facultative/:id/edit',
        // Arrangements - Retrocessions
        RETROCESSIONS: '/reinsurance/retrocessions',
        RETROCESSIONS_NEW: '/reinsurance/retrocessions/new',
        RETROCESSION_DETAIL: '/reinsurance/retrocessions/:id',
        RETROCESSION_EDIT: '/reinsurance/retrocessions/:id/edit',
        // Underwriting
        UW_PROPOSAL_OVERRIDE: '/reinsurance/underwriting/proposal-override',
        UW_PROPOSAL_OVERRIDE_NEW:
            '/reinsurance/underwriting/proposal-override/new',
        UW_PROPOSAL_OVERRIDE_DETAIL:
            '/reinsurance/underwriting/proposal-override/:id',
        UW_PROPOSAL_OVERRIDE_EDIT:
            '/reinsurance/underwriting/proposal-override/:id/edit',
        UW_ACCUMULATED_PROPOSAL_OVERRIDE:
            '/reinsurance/underwriting/accumulated-proposal-override',
        UW_ALTER_CESSION: '/reinsurance/underwriting/alter-cession',
        UW_ALTER_CESSION_NEW: '/reinsurance/underwriting/alter-cession/new',
        UW_ALTER_CESSION_DETAIL: '/reinsurance/underwriting/alter-cession/:id',
        UW_ALTER_CESSION_EDIT:
            '/reinsurance/underwriting/alter-cession/:id/edit',
        UW_ACCUMULATED_ALTER_CESSION:
            '/reinsurance/underwriting/accumulated-alter-cession',
        // Claims
        CLAIMS_CATASTROPHIC: '/reinsurance/claims/catastrophic',
        CLAIMS_CATASTROPHIC_NEW: '/reinsurance/claims/catastrophic/new',
        CLAIMS_CATASTROPHIC_DETAIL: '/reinsurance/claims/catastrophic/:id',
        CLAIMS_CATASTROPHIC_EDIT: '/reinsurance/claims/catastrophic/:id/edit',
        CLAIMS_DETAILS: '/reinsurance/claims/details',
        CLAIM_DETAIL: '/reinsurance/claims/:id',
        CLAIM_EDIT: '/reinsurance/claims/:id/edit',
        CLAIMS_RISK_XL_RECOVERY: '/reinsurance/claims/risk-xl-recovery',
        CLAIMS_RISK_XL_RECOVERY_NEW: '/reinsurance/claims/risk-xl-recovery/new',
        CLAIMS_RISK_XL_RECOVERY_DETAIL:
            '/reinsurance/claims/risk-xl-recovery/:id',
        CLAIMS_RISK_XL_RECOVERY_EDIT:
            '/reinsurance/claims/risk-xl-recovery/:id/edit',
        CLAIMS_STOP_LOSS_XL: '/reinsurance/claims/stop-loss-xl',
        CLAIMS_STOP_LOSS_XL_DETAIL: '/reinsurance/claims/stop-loss-xl/:id',
        CLAIMS_STOP_LOSS_XL_EDIT: '/reinsurance/claims/stop-loss-xl/:id/edit',
        CLAIMS_PLA: '/reinsurance/claims/pla',
        CLAIMS_PLA_NEW: '/reinsurance/claims/pla/new',
        CLAIMS_PLA_DETAIL: '/reinsurance/claims/pla/:id',
        CLAIMS_PLA_EDIT: '/reinsurance/claims/pla/:id/edit',
        CLAIMS_CLA: '/reinsurance/claims/cla',
        CLAIMS_CLA_NEW: '/reinsurance/claims/cla/new',
        CLAIMS_CLA_DETAIL: '/reinsurance/claims/cla/:id',
        CLAIMS_CLA_EDIT: '/reinsurance/claims/cla/:id/edit',
        // Accounting
        ACCOUNTING_TREATY: '/reinsurance/accounting/treaty',
        ACCOUNTING_TREATY_NEW: '/reinsurance/accounting/treaty/new',
        ACCOUNTING_TREATY_DETAIL: '/reinsurance/accounting/treaty/:id',
        ACCOUNTING_SETTLEMENTS: '/reinsurance/accounting/settlements',
        ACCOUNTING_SETTLEMENTS_NEW: '/reinsurance/accounting/settlements/new',
        ACCOUNTING_SETTLEMENTS_DETAIL:
            '/reinsurance/accounting/settlements/:id',
        ACCOUNTING_SETTLEMENTS_EDIT:
            '/reinsurance/accounting/settlements/:id/edit',
        ACCOUNTING_GL_ENTRIES: '/reinsurance/accounting/gl-entries',
        ACCOUNTING_GL_ENTRIES_NEW: '/reinsurance/accounting/gl-entries/new',
        ACCOUNTING_GL_ENTRIES_DETAIL: '/reinsurance/accounting/gl-entries/:id',
        ACCOUNTING_PORTFOLIO_TRANSFERS:
            '/reinsurance/accounting/portfolio-transfers',
        ACCOUNTING_PORTFOLIO_TRANSFERS_NEW:
            '/reinsurance/accounting/portfolio-transfers/new',
        ACCOUNTING_PORTFOLIO_TRANSFERS_DETAIL:
            '/reinsurance/accounting/portfolio-transfers/:id',
        ACCOUNTING_PORTFOLIO_TRANSFERS_EDIT:
            '/reinsurance/accounting/portfolio-transfers/:id/edit',
        ACCOUNTING_SOA: '/reinsurance/accounting/soa',
        ACCOUNTING_SOA_NEW: '/reinsurance/accounting/soa/new',
        ACCOUNTING_SOA_DETAIL: '/reinsurance/accounting/soa/:id',
        ACCOUNTING_SOA_EDIT: '/reinsurance/accounting/soa/:id/edit',
        ACCOUNTING_CASH_CALLS: '/reinsurance/accounting/cash-calls',
        ACCOUNTING_CASH_CALLS_NEW: '/reinsurance/accounting/cash-calls/new',
        ACCOUNTING_CASH_CALLS_DETAIL: '/reinsurance/accounting/cash-calls/:id',
        ACCOUNTING_CASH_CALLS_EDIT:
            '/reinsurance/accounting/cash-calls/:id/edit',
        ACCOUNTING_RECEIPTS: '/reinsurance/accounting/receipts',
        ACCOUNTING_RECEIPTS_NEW: '/reinsurance/accounting/receipts/new',
        ACCOUNTING_RECEIPTS_DETAIL: '/reinsurance/accounting/receipts/:id',
        ACCOUNTING_RECEIPTS_EDIT: '/reinsurance/accounting/receipts/:id/edit',
        ACCOUNTING_MDP_BOOKING: '/reinsurance/accounting/mdp-booking',
        ACCOUNTING_PROFIT_COMMISSION:
            '/reinsurance/accounting/profit-commission',
        ACCOUNTING_SLIDING_SCALE: '/reinsurance/accounting/sliding-scale',
        ACCOUNTING_BORDEREAUX: '/reinsurance/accounting/bordereaux',
        // Performance
        PERFORMANCE_EXPOSURE: '/reinsurance/performance/exposure',
        PERFORMANCE_TREATY: '/reinsurance/performance/treaty',
        PERFORMANCE_NON_PROPORTIONAL:
            '/reinsurance/performance/non-proportional',
        // Reports
        REPORTS_ENTITY: '/reinsurance/reports/entity',
        REPORTS_ALLOCATION_RECOVERY: '/reinsurance/reports/allocation-recovery',
        REPORTS_ACCOUNTING: '/reinsurance/reports/accounting',
        REPORTS_BORDEREAUX: '/reinsurance/reports/bordereaux',
        REPORTS_GL: '/reinsurance/reports/gl',
        REPORTS_IRDA: '/reinsurance/reports/irda',
        // Settings
        SETTINGS_ROLES: '/reinsurance/settings/roles',
        SETTINGS_MENUS: '/reinsurance/settings/menus',
        SETTINGS: '/reinsurance/settings',
        // Cession Config
        CESSION_CONFIG: '/reinsurance/cession-config',
        // Enquiry
        ENQUIRY_POLICY: '/reinsurance/enquiry/policy',
        ENQUIRY_CLAIMS: '/reinsurance/enquiry/claims',
        ENQUIRY_CLAIM_DETAIL: '/reinsurance/enquiry/claims/:claimintimationid',
    },

    CONFIG: {
        ROOT: '/config',
        PRODUCTS: '/config/products',
        PRODUCT_DETAIL: '/config/products/:id',
        ENGAGEMENTS: '/config/engagements',
        KEYWORDS: '/config/keywords',
        KEYWORD_SETS: '/config/keyword-sets',
        COVERAGES: '/config/coverages',
        RATE_TABLES: '/config/rate-tables',
        FORMULAS: '/config/formulas',
        VALIDATION_RULES: '/config/validation-rules',
        STATUS_MAPPING: '/config/status-mapping',
        SUITABILITY: '/config/suitability',
        SUITABILITY_GRIDS: '/config/suitability/:methodId/grids',
        SUITABILITY_SETS: '/config/suitability/:methodId/grids/:gridId/sets',
        SUITABILITY_KEYWORDS:
            '/config/suitability/:methodId/grids/:gridId/sets/:setId/keywords',
        SOURCE: '/config/source',
        TEMPLATE: '/config/template',
        TEMPLATE_PRODUCT_DETAIL:
            '/config/template/product/:groupCode/:templateId',
        TEMPLATE_PRODUCT_CONFIG_DETAIL:
            '/config/template/productconfig/:groupCode/:templateId',
        TEMPLATE_RIDER_LISTING:
            '/config/template/riders/:templateId/:productId',
        TEMPLATE_FUND_LISTING:
            '/config/template/fund-listing/:templateId/:productId',
        TEMPLATE_FUND_DETAILS:
            '/config/template/fund-details/:templateId/:productId/:fundStrategyCode',
        TEMPLATE_RIDER_DETAILS:
            '/config/template/rider-details/:templateId/:riderId',
        TEMPLATE_DETAIL: '/config/template/:groupCode/:templateId',
        TESTING: '/config/testing',
        VERSIONS: '/config/versions',
        CACHE: '/config/cache',
        SETTINGS: '/config/settings',
        UW_RATES: '/config/uw/rates',
        UW_RATE_TABLE: '/config/uw/rate-table',
        UW_VALIDATIONS: '/config/uw/validations',
        UW_RATES_ACCOUNT_VERIFICATION: '/config/uw/rates-account-verification',
        // Admin
        DB_EXPORT: '/config/admin/db-export',
        // STP Rules
        STP_RULES: '/config/stp-rules/rules',
        STP_RULE_DETAIL: '/config/stp-rules/rules/:lobCode',
        STP_MAPPING: '/config/stp-rules/mapping',
        STP_MAPPING_DETAIL: '/config/stp-rules/mapping/:lobCode',
        STP_MEDICAL_GRID: '/config/stp-rules/medical-grid',
        STP_MEDICAL_GRID_DETAIL: '/config/stp-rules/medical-grid/:lobCode',
        STP_SOURCES: '/config/stp-rules/sources',
        STP_SOURCES_SUB_SOURCES:
            '/config/stp-rules/sources/sub-sources/:sourceId',
        STP_TEMPLATES: '/config/stp-rules/templates',
        STP_TEMPLATES_DETAIL: '/config/stp-rules/templates/:lobCode',
        // Workflow Setup
        WORKFLOW_SETUP: '/config/workflow-setup',
        WORKFLOW_SETUP_LOB: '/config/workflow-setup/:processtypecode',
        WORKFLOW_SETUP_DETAIL:
            '/config/workflow-setup/:processtypecode/:lob/:sublob/:productid',
        WORKFLOW_TRANSITIONS:
            '/config/workflow-setup/:processtypecode/:lob/:sublob/:productid/transitions/:statecode',
    },

    CATCH_ALL: '*',
} as const
