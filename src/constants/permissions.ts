/**
 * Permissions Registry - Single Source of Truth
 *
 * All permission IDs that map to licencemoduleuimap.dataattribute in the database.
 * Use these constants instead of hardcoded strings for type safety and IDE autocomplete.
 *
 * Structure: MODULE -> FEATURE -> ACTION
 *
 * @example
 * import { PERMISSIONS } from '@/constants/permissions';
 *
 * // Type-safe usage with autocomplete
 * <TabButton accessId={PERMISSIONS.BANKING.RECEIPTS.LIMITS} />
 * <AccessControl accessId={PERMISSIONS.BANKING.RECEIPTS.EDIT}>
 *
 * // Hook usage
 * const canEdit = usePermission(PERMISSIONS.BANKING.RECEIPTS.EDIT);
 */

export const PERMISSIONS = {
    // ===== BANKING MODULE =====
    BANKING: {
        MODULE: 'banking',
        DASHBOARD: 'bankingDashboard',
        OVERVIEW: 'overview',

        // Collections
        COLLECTIONS: 'collections',
        RECEIPTS: {
            LIST: 'receipts',
            DETAILS: 'receipt-details',
            MAPPINGS: 'receipt-mappings',
            STATEMENT: 'receipt-statement',
            LIMITS: 'receipt-limits',
            BLOCKS: 'receipt-blocks',
            ACCOUNTING: 'receipt-accounting',
            STATUS: 'receipt-status',
            ADD: 'receipt-add',
            EDIT: 'receipt-edit',
        },
        RECEIPT_FILTERS: {
            SIDEBAR: 'RECEIPTFILTER',
            PAYER: 'RECEIPTFILTER-PAYER',
            PAYER_TYPE: 'RECEIPTFILTER-PAYERTYPE',
            PAYER_ID: 'RECEIPTFILTER-PAYERID',
            CUSTOMER: 'RECEIPTFILTER-CUSTOMER',
        },
        CASH_DEPOSITS: {
            LIST: 'cashDeposits',
            DETAILS: 'cashDeposit-details',
            LIMITS: 'cashDeposit-limits',
            BLOCKS: 'cashDeposit-blocks',
            ADD: 'cashDeposit-add',
            EDIT: 'cashDeposit-edit',
            VAN_DETAILS: 'VAN-DETAILS',
        },
        CASH_DEPOSIT_FILTERS: {
            VAN_IFSC: 'VAN-IFSC',
            VAN_NAME: 'VAN-NAME',
            VAN_BANK_NAME: 'VAN-BANKNAME',
            VAN_ACCOUNT_NUMBER: 'VAN-ACCOUNTNUMBER',
        },
        BANK_GUARANTEES: {
            LIST: 'bankGuarantees',
            DETAILS: 'bankGuarantee-details',
            ADD: 'bankGuarantee-add',
            EDIT: 'bankGuarantee-edit',
        },
        CREDIT_LINES: {
            LIST: 'creditLines',
            DETAILS: 'creditLine-details',
            ADD: 'creditLine-add',
            EDIT: 'creditLine-edit',
        },
        // Masters
        MASTERS: 'masters',
        BANK_MASTER: {
            LIST: 'bankMaster',
            ADD: 'bankMaster-add',
            EDIT: 'bankMaster-edit',
            DELETE: 'bankMaster-delete',
        },

        // Disbursements
        DISBURSEMENTS: 'disbursements',
        PAYOUTS: {
            LIST: 'payouts',
            DETAILS: 'payout-details',
            WORKSPACE: 'payoutWorkspace',
            ADD: 'payout-add',
            EDIT: 'payout-edit',
        },
        PAYMENT_BATCH: 'paymentBatch',
        REFUND: 'refund',
        STAMP_DUTY: 'stampDuty',

        // Accounting
        ACCOUNTING: 'accounting',
        GENERAL_LEDGER: 'generalLedger',
        ACCOUNTING_ENTRIES: 'accountingEntries',
        ACCOUNTING_SETUP: 'accountingSetup',
        ACCOUNTING_TEST_RUNNER: 'accountingTestRunner',

        // Settings
        SETTINGS: 'settings',

        // Shared limit permissions (apply across all banking instruments)
        LIMIT_EDIT: 'LIMIT-EDIT', // Direct module code — use with useCanEditLimit()
    },

    // ===== PRODUCT MODULE =====
    PRODUCT: {
        MODULE: 'product',
        DASHBOARD: 'dashboard',
        POLICIES: 'policies',
        APPLICATIONS: 'applications',
        CUSTOMERS: 'customers',
        NEW_BUSINESS: 'newBusiness',
        UNDERWRITING: 'underwriting',
        CATEGORIES: 'categories',
        COVERAGES: 'coverages',
        PRODUCT_LIST: 'productList',
        RATE_TABLES: 'rateTables',
        FORMULAS: 'formulas',
        KEYWORDS: 'keywords',
        VERSIONS: 'versions',
        VALIDATION_RULES: 'validationRules',
    },

    // ===== GHI MODULE =====
    GHI: {
        MODULE: 'ghi',
        WORKSPACE: 'ghiWorkspace',
        QUOTATION: 'ghiQuotation',
        UW_REVIEW: 'ghiUwReview',
        ENDORSEMENTS: {
            LIST: 'ghiEndorsements',
            CREATE: 'ghiEndorsement-create',
            APPROVE: 'ghiEndorsement-approve',
            PROCESS: 'ghiEndorsement-process',
        },
        RENEWALS: {
            DASHBOARD: 'ghiRenewals',
            COMPARE: 'ghiRenewal-compare',
            WHATIF: 'ghiRenewal-whatif',
        },
        EMPLOYEE_PORTAL: {
            DASHBOARD: 'ghiEmployeeDashboard',
            HEALTH_CARD: 'ghiHealthCard',
            COVERAGE: 'ghiCoverage',
            CLAIMS: 'ghiEmployeeClaims',
            DOCUMENTS: 'ghiDocuments',
        },
        HR_PORTAL: {
            DASHBOARD: 'ghiHrDashboard',
            ANALYTICS: 'ghiHrAnalytics',
            MEMBERS: 'ghiHrMembers',
            ENDORSEMENTS: 'ghiHrEndorsements',
        },
        BROKER_PORTAL: {
            DASHBOARD: 'ghiBrokerDashboard',
            PIPELINE: 'ghiBrokerPipeline',
            COMMISSIONS: 'ghiBrokerCommissions',
        },
        POLICY_ISSUANCE: 'ghiPolicyIssuance',
        PROPOSAL_PDF: 'ghiProposalPdf',
    },

    // ===== GTL (GROUP TERM LIFE) MODULE =====
    GTL: {
        MODULE: 'gtl',
        WORKSPACE: 'gtlWorkspace',
        QUOTATION: 'gtlQuotation',
        UW_REVIEW: 'gtlUwReview',
        ENDORSEMENTS: {
            LIST: 'gtlEndorsements',
            CREATE: 'gtlEndorsement-create',
            APPROVE: 'gtlEndorsement-approve',
            PROCESS: 'gtlEndorsement-process',
        },
        RENEWALS: {
            DASHBOARD: 'gtlRenewals',
            COMPARE: 'gtlRenewal-compare',
            WHATIF: 'gtlRenewal-whatif',
        },
        EMPLOYEE_PORTAL: {
            DASHBOARD: 'gtlEmployeeDashboard',
            COVERAGE: 'gtlCoverage',
            CLAIMS: 'gtlEmployeeClaims',
            NOMINATION: 'gtlNomination',
            COI: 'gtlCOI',
        },
        HR_PORTAL: {
            DASHBOARD: 'gtlHrDashboard',
            ANALYTICS: 'gtlHrAnalytics',
            MEMBERS: 'gtlHrMembers',
            ENDORSEMENTS: 'gtlHrEndorsements',
        },
        BROKER_PORTAL: {
            DASHBOARD: 'gtlBrokerDashboard',
            PIPELINE: 'gtlBrokerPipeline',
            COMMISSIONS: 'gtlBrokerCommissions',
        },
        POLICY_ISSUANCE: 'gtlPolicyIssuance',
        PROPOSAL_PDF: 'gtlProposalPdf',
    },

    // ===== MOTOR MODULE =====
    MOTOR: {
        MODULE: 'motor',
        WORKSPACE: 'motorWorkspace',
        QUOTATION: 'motorQuotation',
        UW_REVIEW: 'motorUwReview',
        CUSTOMER_PORTAL: 'motorCustomerPortal',
    },

    // ===== REINSURANCE MODULE =====
    REINSURANCE: {
        MODULE: 'reinsurance',
        DASHBOARD: 'dashboard',
        TREATY_CAPTURE: 'treatyCapture',
        PROGRAM_CAPTURE: 'programCapture',
        PROGRAM_APPROVAL: 'programApproval',
        FACULTATIVE_PLACEMENTS: 'facultativePlacements',
        REINSURERS: 'reinsurers',
        BROKERS: 'brokers',
        RI_GROUPS: 'riGroups',
        RI_COVERAGE_GROUP: 'riCoverageGroup',
        ARRANGEMENTS: 'arrangements',
        RETROCESSIONS: 'retrocessions',
        REPORTS: 'reports',
    },

    // ===== CONFIG MODULE =====
    CONFIG: {
        MODULE: 'config',
        CACHE: 'cache',
        MESSAGES: 'messages',
        MENU_MANAGEMENT: 'menuManagement',
        ROLE_MANAGEMENT: 'roleManagement',
        COUNTRIES: 'countries',
        CURRENCIES: 'currencies',
        UNITS: 'units',
    },

    // ===== KNOWLEDGE HUB MODULE =====
    KNOWLEDGE_HUB: {
        MODULE: 'knowledgehub',
        CHAT: 'chat',
        SEARCH: 'search',
        CONTENT: 'content',
        UPLOAD: 'upload',
    },

    // ===== OPERATIONS MODULE =====
    OPERATIONS: {
        MODULE: 'operations',
        OPERATIONS_END: 'operationsend',
        ENDORSEMENTS: {
            LIST: 'endorsement',
            ADD: 'endorsement-add',
            WORKSPACE: 'endorsementworkspace',
        },
        SERVICE_REQUESTS: {
            LIST: 'serviceRequests',
            DETAILS: 'serviceRequest-details',
            WORKSPACE: 'serviceRequestWorkspace',
            ADD: 'serviceRequest-add',
            EDIT: 'serviceRequest-edit',
        },
        CLAIMS: {
            WORKSPACE: 'claimsWorkspace',
            INTIMATE: 'claimsIntimate',
            ENQUIRY: 'claimsEnquiry',
        },
    },

    // ===== COMMON =====
    COMMON: {
        MAIN: 'main',
        HELP: 'help',
        ANALYTICS: 'analytics',
        REPORTS: 'reports',
    },
} as const

/**
 * Type helper to extract all permission values from the nested PERMISSIONS object
 */
type ExtractPermissionValues<T> = T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: ExtractPermissionValues<T[K]> }[keyof T]
      : never

/**
 * Union type of all valid permission IDs
 * Provides type safety and autocomplete for permission usage
 */
export type PermissionId = ExtractPermissionValues<typeof PERMISSIONS>

/**
 * Helper to check if a string is a valid permission ID (runtime check)
 */
const allPermissions = new Set<string>()
function collectPermissions(obj: unknown, set: Set<string>) {
    if (typeof obj === 'string') {
        set.add(obj)
    } else if (typeof obj === 'object' && obj !== null) {
        Object.values(obj).forEach((v) => collectPermissions(v, set))
    }
}
collectPermissions(PERMISSIONS, allPermissions)

export const isValidPermissionId = (id: string): id is PermissionId => {
    return allPermissions.has(id)
}

/**
 * Get all permission IDs as an array (useful for debugging/admin)
 */
export const getAllPermissionIds = (): PermissionId[] => {
    return Array.from(allPermissions) as PermissionId[]
}
