/**
 * Motor Insurance — Constants
 * All wizard steps, attribute types, segment codes, workflow actions
 */

// ─── Wizard Step Keys ─────────────────────────────────────────────────────────

export const MOTOR_WIZARD_STEPS = {
    VEHICLE: 'vehicle',
    CUSTOMISE: 'customise',
    REVIEW: 'review',
    PREMIUM_RESULT: 'premiumResult', // kept for backward compatibility — use REVIEW in new flow
    PROPOSAL: 'proposal',
    PAYMENT: 'payment',
    POLICY_ISSUED: 'policyIssued',
} as const

export const MOTOR_CUSTOMER_STEPS = {
    VEHICLE: 'vehicle',
    CUSTOMISE: 'customise',
    YOUR_DETAILS: 'yourDetails',
    PAY_AND_GET: 'payAndGet',
} as const

export const MOTOR_RENEWAL_STEPS = {
    VEHICLE: 'vehicle',
    PREVIOUS_POLICY: 'previousPolicy',
    CUSTOMISE: 'customise',
    REVIEW: 'review',
    PROPOSAL: 'proposal',
    PAYMENT: 'payment',
    POLICY_ISSUED: 'policyIssued',
} as const

// ─── Segment Codes ─────────────────────────────────────────────────────────────

export const MOTOR_SEGMENT_CODES = {
    PRIVATE_CAR: 'PC',
    TWO_WHEELER: 'TW',
    GCV: 'GCV',
    PCV: 'PCV',
    MISC: 'MISC',
} as const

// ─── Coverage Type Codes ──────────────────────────────────────────────────────

export const MOTOR_COVERAGE_TYPES = {
    PACKAGE: 'PACKAGE',
    BUNDLED: 'BUNDLED',
    LIABILITY: 'LIABILITY',
    STANDALONE_OD: 'SAOD',
} as const

// ─── Attribute Types ──────────────────────────────────────────────────────────

export const MOTOR_ATTRIBUTE_TYPES = {
    VEHICLE_DATA: 'VEHICLEDATA',
    COVERAGE_CONFIG: 'COVERAGECONFIG',
    PROPOSER_DETAIL: 'RMDETAIL',
    NOMINEE: 'NOMINEEDETAIL',
    DOCUMENTS: 'DOCUMENTSECTION',
    PREMIUM_RESULT: 'PREMIUMRESULT',
    PAYMENT_INFO: 'PAYMENTINFO',
} as const

// ─── Workflow Actions ─────────────────────────────────────────────────────────

export const MOTOR_WORKFLOW_ACTIONS = {
    REFER_UW: 'REFUW',
    APPROVE: 'APPR',
    REJECT: 'REJT',
    PROCEED: 'PRCD',
    RETURN: 'RETN',
} as const

// ─── Status Codes ─────────────────────────────────────────────────────────────

export const MOTOR_STATUS_CODES = {
    DRAFT: 'DRFT',
    QUOTED: 'QUOT',
    REFERRED_UW: 'REFUW',
    APPROVED: 'APPR',
    REJECTED: 'REJT',
    ISSUED: 'ISSD',
    CANCELLED: 'CANC',
} as const

export const MOTOR_TERMINAL_STATUSES: readonly string[] = [
    'ISSD',
    'REJT',
    'CANC',
] as const

// ─── NCB Rates ────────────────────────────────────────────────────────────────

export const MOTOR_NCB_RATES = [0, 20, 25, 35, 45, 50] as const

// ─── Segment Display Config ───────────────────────────────────────────────────

export const MOTOR_SEGMENT_CONFIG = {
    [MOTOR_SEGMENT_CODES.PRIVATE_CAR]: {
        label: 'Private Car',
        icon: 'Car',
        color: 'blue',
    },
    [MOTOR_SEGMENT_CODES.TWO_WHEELER]: {
        label: 'Two Wheeler',
        icon: 'Bike',
        color: 'purple',
    },
    [MOTOR_SEGMENT_CODES.GCV]: {
        label: 'Goods Carrier',
        icon: 'Truck',
        color: 'orange',
    },
    [MOTOR_SEGMENT_CODES.PCV]: {
        label: 'Passenger Carrier',
        icon: 'Bus',
        color: 'green',
    },
    [MOTOR_SEGMENT_CODES.MISC]: {
        label: 'Miscellaneous',
        icon: 'Package',
        color: 'gray',
    },
} as const

// ─── Quote Share ──────────────────────────────────────────────────────────────

export const MOTOR_QUOTE_SHARE_EXPIRY_HOURS = 48

// ─── Debounce ─────────────────────────────────────────────────────────────────

export const MOTOR_PREMIUM_DEBOUNCE_MS = 500

// ─── Product Suggestion ────────────────────────────────────────────────────────

export const MOTOR_SUGGESTION_METHOD = 'PACKAGE'
export const MOTOR_CUSTOMER_TYPES = {
    INDIVIDUAL: 'INDI',
    CORPORATE: 'CORP',
} as const

// ─── Add-On Category Config ───────────────────────────────────────────────────

export const MOTOR_ADDON_CATEGORIES = {
    OD_COVERS: {
        label: 'Own Damage',
        color: 'blue',
        description: 'Protect your vehicle from damage',
    },
    TP_COVERS: {
        label: 'Third Party',
        color: 'orange',
        description: 'Third-party liability protection',
    },
    PA_COVERS: {
        label: 'Personal Accident',
        color: 'green',
        description: 'Occupant protection',
    },
    LEGAL_LIABILITY: {
        label: 'Legal Liability',
        color: 'purple',
        description: 'Legal obligations coverage',
    },
    ASSISTANCE: {
        label: 'Roadside & Assistance',
        color: 'amber',
        description: 'Emergency roadside services',
    },
    LIFESTYLE: {
        label: 'Lifestyle Covers',
        color: 'rose',
        description: 'Convenience add-ons',
    },
    EV_COVERS: {
        label: 'EV Covers',
        color: 'teal',
        description: 'Electric vehicle specific covers',
    },
    DISCOUNTS: {
        label: 'Discounts',
        color: 'gray',
        description: 'Save on your premium',
    },
} as const

// Premium keys that represent totals/metadata — not individual coverage premiums
export const MOTOR_MAIN_PR_KEYS = new Set([
    'NET_OD_PREM',
    'NET_TP_PREM',
    'TOTAL_PREM_BEFORE_TAX',
    'PREMIUM_WITH_TAX',
    'TAX_AMOUNT',
    'TOTAL_PAYABLE_PREM',
    'GST_AMOUNT',
    'APPLICABLENCB',
    'VEHICLE_IDV_Y1',
    'MIN_IDVVALUE',
    'MAX_IDVVALUE',
    'OD_TARIFF_PREM',
    'TP_BASIC_PREM',
    'BASE_OD_PREM',
    'BASE_TP_PREM',
    'TOTAL_ADDON_PREM',
    'TOTAL_TP_ADDONS',
    'ODPOSTDISCOUNT_TARRIF_PREM', // OD post tariff discount (intermediate)
    'COVER_OD_PREM', // Total of OD IMT loading section (intermediate total)
    'TOTAL_OD_PREM', // OD after NCB, before add-ons (intermediate)
])

// ─── Demo / Fallback Values ───────────────────────────────────────────────────

// Temporary fallback until backend returns a real policyid for Motor LOB
export const MOTOR_DUMMY_POLICY_NUMBER = 'POL000000001346'

// ─── Shared UI Classes ────────────────────────────────────────────────────────

// Responsive 2-col add-on card grid: 2 cols normally, collapses to 1 at lg (sidebar present), back to 2 at xl
export const ADDON_CARD_GRID_CLASS =
    'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3'

// Coverage group → category fallback mapping
export const COVERAGE_GROUP_TO_CATEGORY: Record<string, string> = {
    CVGRP_OD: 'OD_COVERS',
    CVGRP_TP: 'TP_COVERS',
    CVGRP_PA: 'PA_COVERS',
    CVGRP_ENHCPA: 'PA_COVERS',
    CVGRP_LL: 'LEGAL_LIABILITY',
    CVGRP_ADDON: 'LIFESTYLE',
}
