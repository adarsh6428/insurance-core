/**
 * GTL (Group Term Life) Constants
 * Constants for GTL (Group Term Life Insurance) product configuration
 */

import type { GTLPricingMethod } from '../types/gtlUW.types'

/** GTL Product Configuration */
export const GTL_PRODUCT = {
    LOB: 'LIFE',
    SUBLOB: 'GTL',
    PRODUCT_ID: 27019,
    TRANSACTION_CODE: 'ISSU',
    CALC_STEP: 'NBQUOTE',
    PROCESS_TYPE_CODE: 'NWBS',
} as const

/** Coverage group categories for tabbed UI */
export const GTL_COVERAGE_GROUPS = {
    BASE: {
        key: 'base',
        groupKey: 'CVGRP_BASE',
        label: 'Base Cover',
    },
    ADDON: {
        key: 'addon',
        groupKey: 'CVGRP_ADDON',
        label: 'Add-ons',
    },
} as const

/** Default age bands for GTL demography grid */
export const GTL_AGE_BANDS = [
    { fromAge: 18, toAge: 25 },
    { fromAge: 26, toAge: 35 },
    { fromAge: 36, toAge: 45 },
    { fromAge: 46, toAge: 55 },
    { fromAge: 56, toAge: 60 },
    { fromAge: 61, toAge: 65 },
] as const

/** GTL Attribute types for SaveQuotationAttribute API */
export const GTL_ATTRIBUTE_TYPES = {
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
export const GTL_WORKFLOW_ACTIONS = {
    REFER_TO_UW: 'REFUW',
    APPROVE: 'APPR',
    REJECT: 'REJT',
    REFER_TO_SALES: 'REFSALE',
    PROCEED: 'PRCD',
} as const

/** Workflow role codes */
export const GTL_WORKFLOW_ROLES = {
    AGENT: 'AGENT',
    UNDERWRITER: 'UW',
    BROKER: 'BROKER',
} as const

/** Quote stage codes for SaveQuotation API */
export const GTL_STAGE_CODES = {
    SUBMIT_QUOTE: 'SUBMITQUOTE',
    FINALIZE_QUOTE: 'FINALIZEQUOTE',
} as const

/** STP result codes */
export const GTL_STP_RESULTS = {
    NEW: 'NEEW',
    STP_FAIL: 'STPFAIL',
} as const

/** Sum Assured type options */
export const GTL_SA_TYPES = {
    FLAT: 'FLAT',
    GRADED: 'GRADED',
    MULTIPLE_OF_SALARY: 'MULTIPLESAL',
    DESIGNATION: 'DESIGNATION',
    CUSTOM_UPLOAD: 'CUSTOM_UPLOAD',
} as const

/** Human-readable labels for SA types */
export const GTL_SA_TYPE_LABELS: Record<string, string> = {
    FLAT: 'Flat SA',
    GRADED: 'Graded SA',
    MULTIPLESAL: 'Multiple of Salary',
    DESIGNATION: 'Designation-based SA',
    CUSTOM_UPLOAD: 'Custom Upload SA',
}

/** Occupation class definitions */
export const GTL_OCCUPATION_CLASSES = {
    CLASS_0: 'CLASS0',
    CLASS_1: 'CLASS1',
    CLASS_2: 'CLASS2',
    CLASS_3: 'CLASS3',
    CLASS_4: 'CLASS4',
    CLASS_5: 'CLASS5',
} as const

/** Occupation class labels */
export const GTL_OCCUPATION_CLASS_LABELS: Record<string, string> = {
    CLASS0: 'Class 0 (Preferred / Ultra Low Risk)',
    CLASS1: 'Class I (White Collar / Low Risk)',
    CLASS2: 'Class II (Moderate Risk)',
    CLASS3: 'Class III (High Risk)',
    CLASS4: 'Class IV (Hazardous)',
    CLASS5: 'Class V (Social / Microinsurance)',
}

/** Funding types */
export const GTL_FUNDING_TYPES = {
    CONTRIBUTORY: 'CONTRIBUTORY',
    NON_CONTRIBUTORY: 'NONCONTRIBUTORY',
} as const

/** Business type values for TYPEOFBUSINESS keyword */
export const GTL_BUSINESS_TYPES = {
    NEW_BUSINESS: 'NEWBUSINESS',
    ROLLOVER: 'ROLLOVER',
    RENEWAL: 'RENEWAL',
} as const

/** Business types that require the History step */
export const GTL_HISTORY_BUSINESS_TYPES = new Set([
    GTL_BUSINESS_TYPES.ROLLOVER,
    GTL_BUSINESS_TYPES.RENEWAL,
])

/** Wizard step keys */
export const GTL_WIZARD_STEPS = {
    PROPOSER: 'proposer',
    HISTORY: 'history',
    PLANS_MANAGER: 'plansManager',
    REVIEW: 'review',
    RESULTS: 'results',
    PAYMENT: 'payment',
    POLICY_ISSUED: 'policyIssued',
} as const

/** Multi-plan limits and defaults */
export const GTL_PLAN_LIMITS = {
    MAX_PLANS: 10,
    MIN_PLANS: 1,
    MAX_COMPARE: 4,
} as const

/** Plan status values */
export const GTL_PLAN_STATUS = {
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
export const GTL_PLAN_STATUS_LABELS: Record<string, string> = {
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
export const GTL_PLAN_STATUS_COLORS: Record<string, string> = {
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
export const GTL_POST_SUBMIT_STATUSES = new Set([
    GTL_PLAN_STATUS.SUBMITTED,
    GTL_PLAN_STATUS.APPROVED,
    GTL_PLAN_STATUS.REJECTED,
    GTL_PLAN_STATUS.PROCEEDED,
    GTL_PLAN_STATUS.MEMBER_VALIDATED,
    GTL_PLAN_STATUS.MEMBER_REVIEW,
    GTL_PLAN_STATUS.MEMBER_APPROVED,
    GTL_PLAN_STATUS.FINALIZED,
])

/** Default plan names */
export const GTL_DEFAULT_PLAN_NAMES = {
    PRIMARY: 'Base Plan',
    EXPIRING: 'Expiring Policy',
    OPTION_PREFIX: 'Option',
} as const

/** Rate table categories */
export const GTL_RATE_CATEGORIES = {
    COVER_SPECIFIC: 'coverspecific',
    AGE_BAND: 'ageband',
    OCCUPATION: 'occupation',
} as const

/** Basis of rating */
export const GTL_BASIS_OF_RATING = {
    PER_MILLE: 'permille',
    PER_LIFE: 'perlife',
    FLAT: 'flat',
} as const

/** Rate units */
export const GTL_RATE_UNITS = {
    PER_MILLE: 'PERMILLE',
    FLAT: 'FLAT',
    PERCENT: 'PERCENT',
} as const

/** Record-level status codes (shared across quotation, plan, proposal) */
export const GTL_RECORD_STATUS = {
    ACTIVE: 'ACTV',
    INACTIVE: 'INACTV',
} as const

/** Quotation types for SaveQuotation */
export const GTL_QUOTATION_TYPES = {
    QUOTATION: 'QUOTATION',
    PLAN: 'PLAN',
    PROPOSAL: 'PROPOSAL',
} as const

/** Product type constant for API requests */
export const GTL_PROD_TYPE = 'PRODUCT' as const

/** GTL rider/addon coverage codes */
export const GTL_RIDER_CODES = {
    BASE: 'BASEGTL',
    ADB: 'ADB',
    ATPD: 'ATPD',
    CI: 'CI',
    CI_EXTENDED: 'CI_EXT',
    TI: 'TI',
    WOP: 'WOP',
    ADD: 'ADD',
    TPD: 'TPD',
    HCB: 'HCB',
    SPOUSE_COVER: 'SPOUSECOVER',
    CHILD_EDU: 'CHILDEDU',
} as const

/** Rider display labels */
export const GTL_RIDER_LABELS: Record<string, string> = {
    BASEGTL: 'Base GTL Cover',
    ADB: 'Accidental Death Benefit',
    ATPD: 'Accidental Total & Permanent Disability',
    CI: 'Critical Illness',
    CI_EXT: 'Critical Illness (Extended)',
    TI: 'Terminal Illness',
    WOP: 'Waiver of Premium',
    ADD: 'Accidental Death & Dismemberment',
    TPD: 'Total Permanent Disability',
    HCB: 'Hospital Cash Benefit',
    SPOUSECOVER: 'Spouse Cover',
    CHILDEDU: 'Children Education Benefit',
}

/** NSTP triggers for GTL */
export const GTL_NSTP_TRIGGERS = {
    HIGH_SA: 'Above Free Cover Limit',
    HAZARDOUS_OCCUPATION: 'Occupation Class III/IV',
    ADVERSE_CLAIMS: 'ICR >= 80%',
    SMALL_GROUP: 'Less than 50 lives',
    OLD_MEMBER: 'Member age > 55',
} as const

/** Group size categories */
export const GTL_GROUP_SIZE_CATEGORIES = {
    SMALL: 'SMALL',
    MEDIUM: 'MEDIUM',
    LARGE: 'LARGE',
    ENTERPRISE: 'ENTERPRISE',
} as const

/** Group size labels */
export const GTL_GROUP_SIZE_LABELS: Record<string, string> = {
    SMALL: 'Small (< 100 lives)',
    MEDIUM: 'Medium (100-500 lives)',
    LARGE: 'Large (500-2000 lives)',
    ENTERPRISE: 'Enterprise (2000+ lives)',
}

/** File upload limits */
export const GTL_FILE_LIMITS = {
    MAX_UPLOAD_SIZE_BYTES: 5 * 1024 * 1024, // 5 MB
} as const

/** Regex for parsing age band strings like "18 - 25", "26–35" */
export const GTL_AGE_BAND_REGEX = /(\d+)\s*[-\u2013\u2014]\s*(\d+)/

// =============================================================================
// Pricing Methods — single source of truth
// Values match backend DB calcmethod names
// =============================================================================

/** Stable display order for pricing methods */
export const GTL_PRICING_METHOD_ORDER: GTLPricingMethod[] = [
    'RATEPERMILLE',
    'AGEBANDRATING',
    'EXPERIENCERATING',
    'OCCUPATIONRATING',
]

/** Display labels for pricing methods */
export const GTL_PRICING_METHOD_LABELS: Record<GTLPricingMethod, string> = {
    RATEPERMILLE: 'Rate per Mille',
    AGEBANDRATING: 'Age Band Rating',
    EXPERIENCERATING: 'Experience Rating',
    OCCUPATIONRATING: 'Occupation Rating',
}

/** FCL (Free Cover Limit) defaults */
export const GTL_FCL_DEFAULTS = {
    /** Default FCL based on group size (in lakhs) */
    SMALL_GROUP: 1500000, // 15 Lakhs for < 100 lives
    MEDIUM_GROUP: 2500000, // 25 Lakhs for 100-500 lives
    LARGE_GROUP: 5000000, // 50 Lakhs for 500-2000 lives
    ENTERPRISE_GROUP: 10000000, // 1 Crore for 2000+ lives
} as const

/** Scheme types */
export const GTL_SCHEME_TYPES = {
    EMPLOYER_EMPLOYEE: 'EMPLOYEREMPLOYEE',
    NON_EMPLOYER_EMPLOYEE: 'NONEMPLOYEREMPLOYEE',
} as const

// =============================================================================
// Per-Member Actuarial Pricing Constants
// =============================================================================

/** Rider SA type options (how rider SA is determined per member) */
export const GTL_RIDER_SA_TYPES = {
    MULTIPLE_OF_BASE: 'MULTIPLE_OF_BASE',
    FLAT: 'FLAT',
    DESIGNATION: 'DESIGNATION',
    CUSTOM_UPLOAD: 'CUSTOM_UPLOAD',
} as const

/** Benefit option variants for rate lookup */
export const GTL_BENEFIT_OPTIONS = {
    OPTION_I: 'I',
    OPTION_II: 'II',
} as const

/** 7 premium components matching real actuarial calculator */
export const GTL_PREMIUM_COMPONENTS = {
    INSURANCE_COST: 'INSURANCE_COST',
    REINSURANCE_COST: 'REINSURANCE_COST',
    FIXED_COST: 'FIXED_COST',
    PER_MEMBER_EXPENSE: 'PER_MEMBER_EXPENSE',
    STAMP_DUTY: 'STAMP_DUTY',
    UW_COST: 'UW_COST',
    COMMISSION_LOADING: 'COMMISSION_LOADING',
} as const

/** Labels for premium components */
export const GTL_PREMIUM_COMPONENT_LABELS: Record<string, string> = {
    INSURANCE_COST: 'Insurance Cost (Retained)',
    REINSURANCE_COST: 'Reinsurance Cost (Ceded)',
    FIXED_COST: 'Fixed Cost',
    PER_MEMBER_EXPENSE: 'Per-Member Expense',
    STAMP_DUTY: 'Stamp Duty',
    UW_COST: 'UW Cost (Above FCL)',
    COMMISSION_LOADING: 'Commission Loading',
}

/** Reinsurance defaults */
export const GTL_REINSURANCE_DEFAULTS = {
    RETENTION_LIMIT: 1000000,
    TREATY_TYPE: 'SURPLUS',
    RI_LOADING: 1.0,
} as const

/** Buhlmann credibility methods */
export const GTL_CREDIBILITY_METHODS = {
    A: 'A',
    B: 'B',
    C: 'C',
} as const

/** Claims experience year limits */
export const GTL_EXPERIENCE_LIMITS = {
    MAX_YEARS: 10,
    MIN_YEARS: 1,
    DEFAULT_YEARS: 3,
} as const

/** Member template stages */
export const GTL_MEMBER_TEMPLATE_STAGE = {
    QUOTE: 'QUOTE',
    FINALIZATION: 'FINALIZATION',
} as const

/** Default pricing configuration for per-member actuarial calculation */
export const GTL_PRICING_CONFIG_DEFAULTS = {
    EMR: 1.0,
    RETENTION_LIMIT: 1000000,
    COMMISSION_PERCENT: 5,
    PROFIT_MARGIN_BASE: 10,
    PROFIT_MARGIN_RIDER: 10,
    PREMIUM_FREQUENCY: 'ANNUAL' as const,
    FIXED_COST_PER_POLICY: 25000,
    PER_MEMBER_EXPENSE: 50,
    STAMP_DUTY_RATE: 0.001,
    UW_COST_PER_FCL_MEMBER: 2000,
    NRA: 65,
    GST_RATE: 0.18,
    BENEFIT_OPTION: 'I' as const,
    RI_LOADING: 1.0,
} as const
