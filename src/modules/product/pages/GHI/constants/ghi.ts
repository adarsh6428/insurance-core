/**
 * GHI (Group Health Insurance) Constants
 * Constants for GMC (Group Medical Cover) product configuration
 */

import type { PricingMethod } from '../types/ghiUW.types'

/** GHI Product Configuration */
export const GHI_PRODUCT = {
    LOB: 'GHI',
    SUBLOB: 'GMC',
    TRANSACTION_CODE: 'ISSU',
    CALC_STEP: 'NBQUOTE',
    PROCESS_TYPE_CODE: 'NWBS',
} as const

/** Coverage group categories for tabbed UI — groupKey matches uisubsection in DB metadata */
export const GHI_COVERAGE_GROUPS = {
    ADJUSTMENTS: {
        key: 'adjustments',
        groupKey: 'ADJUSTMENTS',
        label: 'Standard Benefits',
    },
    MATERNITY: {
        key: 'maternity',
        groupKey: 'MATERNITY',
        label: 'Maternity',
    },
    ADDONS: {
        key: 'addons',
        groupKey: 'ADDONS',
        label: 'Add-ons',
    },
} as const

/** Default age bands for demography grid */
export const GHI_AGE_BANDS = [
    { fromAge: 0, toAge: 18 },
    { fromAge: 19, toAge: 35 },
    { fromAge: 36, toAge: 45 },
    { fromAge: 46, toAge: 55 },
    { fromAge: 56, toAge: 65 },
    { fromAge: 66, toAge: 70 },
    { fromAge: 71, toAge: 75 },
    { fromAge: 76, toAge: 80 },
    { fromAge: 80, toAge: 120 },
] as const

/** GHI Attribute types for SaveQuotationAttribute API (original API keywordsection values) */
export const GHI_ATTRIBUTE_TYPES = {
    DOCUMENTS: 'DOCUMENTSECTION',
    RM_DETAIL: 'RMDETAIL',
    IMD_DETAIL: 'IMDDETAIL',
    CLIENT_DETAIL: 'CLIENTDETAIL',
    PREVIOUS_POLICY: 'PREVIOUSPOLICYSECTION',
    RISK_PAGE: 'RISKPAGE',
    COVERAGE: 'COVERSECTION',
    MULTI_BROKER: 'MULTIPLEBROKERSECTION',
    MASTER_POLICY: 'MASTERPOLICY',
    MEMBER_DATA: 'MEMBERDATA',
    CLAIMS_DATA: 'CLAIMSDATA',
    WIZARD_META: 'WIZARDMETA',
} as const

/** Workflow action codes */
export const GHI_WORKFLOW_ACTIONS = {
    REFER_TO_UW: 'REFUW',
    APPROVE: 'APPR',
    REJECT: 'REJT',
    REFER_TO_SALES: 'REFSALE',
    PROCEED: 'PRCD',
} as const

/** Workflow role codes */
export const GHI_WORKFLOW_ROLES = {
    AGENT: 'AGENT',
    UNDERWRITER: 'UW',
    BROKER: 'BROKER',
} as const

/** Quote stage codes for SaveQuotation API */
export const GHI_STAGE_CODES = {
    SUBMIT_QUOTE: 'SUBMITQUOTE',
    FINALIZE_QUOTE: 'FINALIZEQUOTE',
} as const

/** STP result codes */
export const GHI_STP_RESULTS = {
    NEW: 'NEEW',
    STP_FAIL: 'STPFAIL',
} as const

/** SI Type options */
export const GHI_SI_TYPES = {
    FLOATER: 'FLOATER',
    INDIVIDUAL: 'INDIVIDUAL',
} as const

/** Plan types */
export const GHI_PLAN_TYPES = {
    BASE: 'BASE',
    TOP_UP: 'TOPUP',
    PARENTS_ONLY: 'PARENTSONLY',
    FLEXI: 'FLEXI',
} as const

/** Funding types */
export const GHI_FUNDING_TYPES = {
    CONTRIBUTORY: 'CONTRIBUTORY',
    NON_CONTRIBUTORY: 'NONCONTRIBUTORY',
} as const

/** Basis of SI options */
export const GHI_BASIS_OF_SI = {
    FLAT: 'FLAT',
    GRADED: 'GRADED',
} as const

/** Family definition options (NSTP triggers marked) */
export const GHI_FAMILY_DEFINITIONS = {
    STUDENT: 'STUDENT',
    EMPLOYEE_ONLY: 'EMPONLY',
    EMP_SPOUSE: 'EMPSPOUSE',
    EMP_SPOUSE_CHILDREN: 'EMPSPOUSECHILDREN',
    EMP_SPOUSE_CHILDREN_PARENTS: 'EMPSPOUSECHILDRENPARENTS',
    EMP_SPOUSE_CHILDREN_PARENTS_PIL: 'EMPSPOUSECHILDRENPARENTSPIL',
    PARENTS_ONLY: 'PARENTSONLY', // NSTP trigger
    RETIRED_EMPLOYEE: 'RETIRED', // NSTP trigger
    CONTRACTUAL_EMPLOYEE: 'CONTRACTUAL', // NSTP trigger
    CUSTOM: 'CUSTOM', // NSTP trigger
} as const

/** NSTP-triggering family definitions */
export const GHI_NSTP_FAMILY_DEFINITIONS = new Set([
    'PARENTSONLY',
    'RETIRED',
    'CONTRACTUAL',
    'CUSTOM',
])

/** Location categories (F and G are restricted - NSTP trigger) */
export const GHI_RESTRICTED_LOCATION_CATEGORIES = new Set(['F', 'G'])

/** Quotation types for SaveQuotation */
export const GHI_QUOTATION_TYPES = {
    QUOTATION: 'QUOTATION',
    PLAN: 'PLAN',
    PROPOSAL: 'PROPOSAL',
} as const

/** Business type values for TYPEOFBUSINESS keyword */
export const GHI_BUSINESS_TYPES = {
    NEW_BUSINESS: 'NEWBUSINESS',
    ROLLOVER: 'ROLLOVER',
    RENEWAL: 'RENEWAL',
} as const

/** Business types that require the History step */
export const GHI_HISTORY_BUSINESS_TYPES = new Set([
    GHI_BUSINESS_TYPES.ROLLOVER,
    GHI_BUSINESS_TYPES.RENEWAL,
])

/** Wizard step keys */
export const GHI_WIZARD_STEPS = {
    PROPOSER: 'proposer',
    HISTORY: 'history',
    PLANS_MANAGER: 'plansManager',
    REVIEW: 'review',
    PAYMENT: 'payment',
    POLICY_ISSUED: 'policyIssued',
} as const

/** Multi-plan limits and defaults */
export const GHI_PLAN_LIMITS = {
    MAX_PLANS: 10,
    MIN_PLANS: 1,
    MAX_COMPARE: 4,
} as const

/** Plan status values */
export const GHI_PLAN_STATUS = {
    DRAFT: 'DRAFT',
    CONFIGURED: 'CONFIGURED',
    CALCULATED: 'CALCULATED',
    SUBMITTED: 'SUBMITTED',
    APPROVED: 'APPROVED',
    REJECTED: 'REJECTED',
    PROCEEDED: 'PROCEEDED',
    MEMBER_VALIDATED: 'MEMBER_VALIDATED',
    MEMBER_REVIEW: 'MEMBER_REVIEW',
    MEMBER_APPROVED: 'MEMBER_APPROVED',
    FINALIZED: 'FINALIZED',
} as const

/** Human-readable labels for plan statuses */
export const GHI_PLAN_STATUS_LABELS: Record<string, string> = {
    DRAFT: 'Draft',
    CONFIGURED: 'Configured',
    CALCULATED: 'Calculated',
    SUBMITTED: 'Submitted',
    APPROVED: 'Approved',
    REJECTED: 'Rejected',
    PROCEEDED: 'Proceeded',
    MEMBER_VALIDATED: 'Members OK',
    MEMBER_REVIEW: 'Member Review',
    MEMBER_APPROVED: 'Members Approved',
    FINALIZED: 'Finalized',
}

/** Tailwind CSS classes for plan status badges */
export const GHI_PLAN_STATUS_COLORS: Record<string, string> = {
    DRAFT: 'bg-gray-100 text-gray-600 dark:bg-slate-700 dark:text-gray-400',
    CONFIGURED:
        'bg-blue-100 text-blue-700 dark:bg-slate-700 dark:text-blue-400',
    CALCULATED:
        'bg-green-100 text-green-700 dark:bg-slate-700 dark:text-green-400',
    SUBMITTED:
        'bg-purple-100 text-purple-700 dark:bg-slate-700 dark:text-purple-400',
    APPROVED:
        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    REJECTED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    PROCEEDED:
        'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400',
    MEMBER_VALIDATED:
        'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400',
    MEMBER_REVIEW:
        'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    MEMBER_APPROVED:
        'bg-lime-100 text-lime-700 dark:bg-lime-900/30 dark:text-lime-400',
    FINALIZED:
        'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400',
}

/** Set of statuses that occur after submission (post-submit workflow) */
export const GHI_POST_SUBMIT_STATUSES = new Set([
    GHI_PLAN_STATUS.SUBMITTED,
    GHI_PLAN_STATUS.APPROVED,
    GHI_PLAN_STATUS.REJECTED,
    GHI_PLAN_STATUS.PROCEEDED,
    GHI_PLAN_STATUS.MEMBER_VALIDATED,
    GHI_PLAN_STATUS.MEMBER_REVIEW,
    GHI_PLAN_STATUS.MEMBER_APPROVED,
    GHI_PLAN_STATUS.FINALIZED,
])

/** Default plan names */
export const GHI_DEFAULT_PLAN_NAMES = {
    PRIMARY: 'Base Plan',
    EXPIRING: 'Expiring Policy',
    OPTION_PREFIX: 'Option',
} as const

/** Rate table categories */
export const GHI_RATE_CATEGORIES = {
    COVER_SPECIFIC: 'coverspecific',
    AGE_BAND: 'ageband',
    SI: 'si',
} as const

/** Basis of rating */
export const GHI_BASIS_OF_RATING = {
    PER_LIFE: 'perlife',
    PER_FAMILY: 'perfamily',
    PER_LAKH: 'perlakh',
    PER_MILLIE: 'permillie',
} as const

/** Rate units */
export const GHI_RATE_UNITS = {
    LAKH: 'LAKH',
    FLAT: 'FLAT',
    PERCENT: 'PERCENT',
} as const

/** Record-level status codes (shared across quotation, plan, proposal) */
export const GHI_RECORD_STATUS = {
    ACTIVE: 'ACTV',
    INACTIVE: 'INACTV',
} as const

/** Product type constant for API requests */
export const GHI_PROD_TYPE = 'PRODUCT' as const

/** File upload limits */
export const GHI_FILE_LIMITS = {
    MAX_UPLOAD_SIZE_BYTES: 5 * 1024 * 1024, // 5 MB
} as const

/** Regex for parsing age band strings like "0 - 18", "19–35" */
export const GHI_AGE_BAND_REGEX = /(\d+)\s*[-\u2013\u2014]\s*(\d+)/

// =============================================================================
// Pricing Methods — single source of truth
// Values match backend DB calcmethod names (PORTFOLIOMETHOD, BURN, FREQUENCY, PERLIFECOST)
// =============================================================================

/** Stable display order for pricing methods */
export const PRICING_METHOD_ORDER: PricingMethod[] = [
    'PORTFOLIOMETHOD',
    'BURN',
    'FREQUENCY',
    'PERLIFECOST',
]

/** Display labels for pricing methods */
export const PRICING_METHOD_LABELS: Record<PricingMethod, string> = {
    PORTFOLIOMETHOD: 'Rack Rate / Portfolio',
    BURN: 'Burn Method',
    FREQUENCY: 'Frequency & Severity',
    PERLIFECOST: 'Per Life Cost',
}
