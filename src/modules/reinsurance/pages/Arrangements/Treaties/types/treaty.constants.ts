/**
 * Treaty Constants - Initial values and option configurations
 */
import type {
    CommissionOverride,
    ReinsurerParticipation,
    TreatyTypeFormData,
    WizardStep,
} from './treaty.types'

// ============================================================================
// WIZARD STEPS CONFIGURATION
// ============================================================================

export const WIZARD_STEPS: WizardStep[] = [
    {
        id: 'setup',
        title: 'Treaty Setup',
        description: 'Basic info, classification, period & limits',
        isComplete: false,
        hasErrors: false,
    },
    {
        id: 'reinsurers',
        title: 'Reinsurer Participation',
        description: 'Add reinsurers and their participation details',
        isComplete: false,
        hasErrors: false,
    },
    {
        id: 'review',
        title: 'Review',
        description: 'Confirm & save',
        isComplete: false,
        hasErrors: false,
    },
]

// ============================================================================
// INITIAL VALUES
// ============================================================================

export const INITIAL_REINSURER: ReinsurerParticipation = {
    reinsurercode: '',
    reinsurername: '',
    reinsurerrole: 'FOLLOW',
    participationpercent: 0,
    commissiontype: 'FIXED',
    fixedcommissionrate: 0,
    isprofitcommission: false,
    slidingscalebasis: '',
    minpercentage: 0,
    maxpercentage: 0,
    brokeragepaidby: 'reinsurer',
    brokercode: '',
    brokername: '',
    brokerpercentage: 0,
    settlementwith: 'REINSURER',
    collateralflag: false,
    collateraltype: '',
    withheldpercentage: '',
    commissions: [],
    profitSharingBands: [],
}

export const INITIAL_COMMISSION_OVERRIDE: CommissionOverride = {
    reinsurercode: '',
    reinsurername: '',
    coveragegroupcode: '',
    coveragegroupname: '',
    commissiontype: 'FIXED',
    commissionrate: 0,
    isprofitcommission: false,
    slidingscalebasis: '',
    minpercentage: null,
    maxpercentage: null,
    fromeffectivedate: '',
    toeffectivedate: '',
    isactive: true,
}

export const INITIAL_TREATY_TYPE_FORM: TreatyTypeFormData = {
    // Basic Information
    treatycode: '',
    treatyuin: '',
    treatyname: '',
    treatytypecode: '',
    treatycategory: 'proportional',

    // Flags
    isreciprocal: false,
    isretrocession: false,

    // Period Dates
    fromeffectivedate: '',
    toeffectivedate: '',
    fromunderwritingdate: '',
    tounderwritingdate: '',
    renewaldate: '',

    // Classification
    businesstype: '',
    reinsurancetype: '',
    underwritingyear: '',
    accountingperiod: '',
    noticeperiodforcancellation: '',

    // Settlement & Method
    settlementfrequency: '',
    accountingbasis: '',
    currencycode: '',

    // Rate Configuration
    ratebasis: 'OGR',
    rate: '',
    basisforcalculation: '',

    // Financial Limits
    aggregateannualtreatylimit: '',
    cashcalllimit: '',
    premiumreserve: '',
    premiumreserveholdingperiod: '',
    lossreserve: '',
    lossreserveholdingperiod: '',

    // Status & Other
    description: '',
    remarks: '',
    sortorder: 1,
    isactive: true,
    approvalstatus: 'draft',

    // Child entities
    reinsurers: [],
    commissionOverrides: [],

    // Tracking
    deletedReinsurerIds: [],
    deletedCommissionIds: [],
}

// ============================================================================
// TREATY SUBTYPE OPTIONS
// ============================================================================

export const PROPORTIONAL_SUBTYPES = [
    { value: 'quota_share', label: 'Quota Share' },
    { value: 'surplus', label: 'Surplus' },
    { value: 'facultative_obligatory', label: 'Facultative Obligatory' },
] as const

export const NON_PROPORTIONAL_SUBTYPES = [
    { value: 'excess_of_loss', label: 'Excess of Loss' },
    { value: 'stop_loss', label: 'Stop Loss' },
    { value: 'catastrophe', label: 'Catastrophe XL' },
] as const

// ============================================================================
// DROPDOWN OPTIONS
// ============================================================================

export const SETTLEMENT_FREQUENCY_OPTIONS = [
    { value: 'Annual', label: 'Annual' },
    { value: 'Semi Annual', label: 'Semi Annual' },
    { value: 'Quarterly', label: 'Quarterly' },
    { value: 'Monthly', label: 'Monthly' },
] as const

export const RATE_BASIS_OPTIONS = [
    { value: 'OGR', label: 'Original Gross Rate (OGR)' },
    { value: 'ONR', label: 'Original Net Rate (ONR)' },
] as const

export const BASIS_FOR_CALCULATION_OPTIONS = [
    { value: 'SI', label: 'Sum Insured (SI)' },
    { value: 'GWP', label: 'Gross Written Premium (GWP)' },
] as const

export const ACCOUNTING_BASIS_OPTIONS = [
    { value: 'cleancut', label: 'Clean Cut' },
    { value: 'runoff', label: 'Run Off' },
] as const

export const PREMIUM_RATE_BASIS_OPTIONS = [
    { value: 'OGR', label: 'Original Gross Rate (OGR)' },
    { value: 'ONR', label: 'Original Net Rate (ONR)' },
] as const

export const REINSURER_ROLE_OPTIONS = [
    { value: 'LEAD', label: 'Lead Reinsurer' },
    { value: 'FOLLOW', label: 'Following Reinsurer' },
] as const

export const COMMISSION_TYPE_OPTIONS = [
    { value: 'FIXED', label: 'Fixed Commission' },
    { value: 'SLIDINGSCALE', label: 'Sliding Scale' },
] as const

export const SETTLEMENT_WITH_OPTIONS = [
    { value: 'REINSURER', label: 'Reinsurer' },
    { value: 'BROKER', label: 'Broker' },
] as const

export const SLIDING_SCALE_BASIS_OPTIONS = [
    { value: 'LOSS', label: 'Loss Ratio' },
] as const

export const COLLATERAL_TYPE_OPTIONS = [
    { value: 'letterofcredit', label: 'Letter of Credit' },
    { value: 'withheld', label: 'Withheld' },
] as const
