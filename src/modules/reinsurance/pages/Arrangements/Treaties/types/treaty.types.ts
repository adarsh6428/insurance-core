/**
 * Treaty Types - Type and Interface definitions
 */
import type {
    BusinessType,
    ReinsuranceMethod,
    ReinsuranceType,
    TreatyCategory,
} from '@/types/reinsurance/masters.types'

// ============================================================================
// WIZARD STEP TYPES
// ============================================================================

export interface WizardStep {
    id: string
    title: string
    description: string
    isComplete: boolean
    hasErrors: boolean
}

// ============================================================================
// REINSURER PARTICIPATION TYPES
// ============================================================================

export type CommissionType = 'FIXED' | 'SLIDINGSCALE'
export type ReinsurerRole = 'LEAD' | 'FOLLOW'
export type SettlementWith = 'REINSURER' | 'BROKER'
export type SlidingScaleBasis = 'LOSS' | 'PREMIUM' | 'lossratio' | 'profit'

export type CollateralType = 'letterofcredit' | 'withheld'

// Sliding scale commission band for reinsurer participation
export interface SlidingScaleCommission {
    rireinsurercommissionsetupid?: string
    commissionrate: number
    setuptype: string
    minpercentage: number
    maxpercentage: number
    slidingscalebasis: string
    fromeffectivedate: string
    toeffectivedate: string
    isactive: boolean
}

// Profit sharing band for reinsurer participation
export interface ProfitSharingBand {
    id?: string
    fromlossratio: number
    tolossratio: number
    profitsharingpercentage: number
    isactive: boolean
}

export interface ReinsurerParticipation {
    participationid?: string
    reinsurercode: string
    reinsurername: string
    reinsurerrole: ReinsurerRole
    participationpercent: number
    commissiontype: CommissionType
    fixedcommissionrate: number
    isprofitcommission: boolean
    slidingscalebasis: SlidingScaleBasis | ''
    minpercentage: number
    maxpercentage: number
    brokeragepaidby: string
    brokercode: string
    brokername: string
    brokerpercentage: number
    settlementwith: SettlementWith
    collateralflag: boolean
    collateraltype: CollateralType | ''
    withheldpercentage: number | ''
    commissions: SlidingScaleCommission[]
    profitSharingBands: ProfitSharingBand[]
}

// ============================================================================
// COMMISSION OVERRIDE TYPES
// ============================================================================

export interface CommissionOverride {
    commissionid?: string
    reinsurercode: string
    reinsurername: string
    coveragegroupcode: string
    coveragegroupname: string
    commissiontype: CommissionType
    commissionrate: number
    isprofitcommission: boolean
    slidingscalebasis: SlidingScaleBasis | ''
    minpercentage: number | null
    maxpercentage: number | null
    fromeffectivedate: string
    toeffectivedate: string
    isactive: boolean
}

// ============================================================================
// MAIN FORM DATA TYPE
// ============================================================================

export interface TreatyTypeFormData {
    // IDs
    treatytypeid?: number
    treatyid?: string

    // Basic Information
    treatycode: string // User input - Treaty Code
    treatyuin: string // User input - Treaty UIN (NM)
    treatyname: string // User input - Treaty Name
    treatytypecode: string // From treaty type master dropdown
    treatycategory: TreatyCategory // Auto-filled based on treaty type (PROP/NONPROP)

    // Flags
    isreciprocal: boolean // default unchecked
    isretrocession: boolean // default unchecked

    // Period Dates
    fromeffectivedate: string // M
    toeffectivedate: string // NM
    fromunderwritingdate: string // NM
    tounderwritingdate: string // NM
    renewaldate: string // NM

    // Classification
    businesstype: BusinessType | '' // domestic/foreign, M
    reinsurancetype: ReinsuranceType | '' // inward/outward, M
    underwritingyear: string // legacy - kept for API compat
    accountingperiod: string // legacy - kept for API compat
    noticeperiodforcancellation: number | '' // NM

    // Settlement & Method
    settlementfrequency: string // Annual/Semi Annual/Quarterly/Monthly, M
    accountingbasis: ReinsuranceMethod | '' // cleancut/runoff, M
    currencycode: string // From currency master, M

    // Rate Configuration
    ratebasis: string // OGR/ONR, M (Default OGR)
    rate: number | '' // NM (M in case of ONR) - Available only with ONR
    basisforcalculation: string // SI/GWP, NM (M in case of ONR) - Available only with ONR

    // Financial Limits
    aggregateannualtreatylimit: number | '' // NM
    cashcalllimit: number | '' // NM
    premiumreserve: number | '' // NM (percentage)
    premiumreserveholdingperiod: number | '' // NM (days)
    lossreserve: number | '' // NM (percentage)
    lossreserveholdingperiod: number | '' // NM (days)

    // Status & Other
    description: string
    remarks: string
    sortorder: number
    isactive: boolean
    approvalstatus: 'draft' | 'pending' | 'approved' | 'rejected'

    // Child entities (managed separately but tracked here for form state)
    reinsurers: ReinsurerParticipation[]
    commissionOverrides: CommissionOverride[]

    // Tracking deleted IDs for API cleanup
    deletedReinsurerIds: string[]
    deletedCommissionIds: string[]
}
