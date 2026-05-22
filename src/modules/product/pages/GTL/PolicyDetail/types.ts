/**
 * GTL Policy Detail Types
 *
 * All display interfaces for the policy detail page.
 */
import type {
    IGTLRiderConfig,
    IGTLMemberRecord,
    IGTLNomineeDetails,
    IGTLEndorsement,
    IGTLClaim,
} from '../types/gtl.types'

// ============================================================================
// Tab Type
// ============================================================================

export type PolicyDetailTab =
    | 'overview'
    | 'members'
    | 'coverage'
    | 'claims'
    | 'premium'
    | 'endorsements'
    | 'documents'
    | 'timeline'

// ============================================================================
// Policy Status
// ============================================================================

export type PolicyStatus =
    | 'INFORCE'
    | 'LAPSED'
    | 'CANCELLED'
    | 'EXPIRED'
    | 'PENDING'

export const POLICY_STATUS_CONFIG: Record<
    PolicyStatus,
    { label: string; color: string }
> = {
    INFORCE: {
        label: 'In Force',
        color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    },
    LAPSED: {
        label: 'Lapsed',
        color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    },
    CANCELLED: {
        label: 'Cancelled',
        color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    },
    EXPIRED: {
        label: 'Expired',
        color: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400',
    },
    PENDING: {
        label: 'Pending',
        color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    },
}

// ============================================================================
// Overview
// ============================================================================

export interface IPolicyOverview {
    policyNumber: string
    status: PolicyStatus
    policyholderName: string
    insurerName: string
    policyStartDate: string
    policyEndDate: string
    planName: string
    businessType: string
    fundingType: string
    schemeType: string
    rmName: string
    rmCode: string
    imdName: string
    imdCode: string
}

export interface IGroupProfile {
    totalLives: number
    avgSalary: number
    avgAge: number
    industry: string
    occupationDistribution: {
        class: string
        count: number
        percentage: number
    }[]
}

export interface ISAConfig {
    saType: string
    totalSA: number
    freeCoverLimit: number
    aboveFCLCount: number
    salaryMultiplier?: number
}

// ============================================================================
// Members
// ============================================================================

export interface IPolicyMember extends IGTLMemberRecord {
    riders: { code: string; name: string; sumAssured: number }[]
    claimHistory: { claimId: string; status: string; amount: number }[]
}

// ============================================================================
// Coverage
// ============================================================================

export interface ICoverageItem {
    code: string
    name: string
    type: 'BASE' | 'RIDER'
    status: 'ACTIVE' | 'INACTIVE'
    sumAssured: number
    premium: number
    ratePerMille: number
}

export interface IOccupationCoverage {
    class: string
    lives: number
    totalSA: number
    avgSA: number
    loading: number
}

// ============================================================================
// Claims
// ============================================================================

export interface IClaimsKPI {
    totalClaims: number
    settledClaims: number
    pendingClaims: number
    avgClaimAmount: number
    totalClaimedAmount: number
    totalSettledAmount: number
}

export interface IPolicyClaim extends IGTLClaim {
    memberAge?: number
    memberDepartment?: string
}

// ============================================================================
// Premium
// ============================================================================

export type PremiumAccountEventType =
    | 'INCEPTION'
    | 'MEMBER_ADDITION'
    | 'MEMBER_DELETION'
    | 'SALARY_REVISION'
    | 'OCCUPATION_RECLASS'
    | 'NOMINATION_CHANGE'
    | 'RIDER_CHANGE'

export interface IPremiumAccountEntry {
    id: string
    date: string
    eventType: PremiumAccountEventType
    description: string
    membersAffected?: number
    livesAfter: number
    premiumChange: number
    runningBalance: number
    endorsementId?: string
    isProRated?: boolean
}

export interface IPremiumBreakdown {
    label: string
    amount: number
    isSubtotal?: boolean
}

export interface IPremiumScheduleItem {
    installment: number
    dueDate: string
    amount: number
    status: 'PAID' | 'DUE' | 'OVERDUE' | 'UPCOMING'
    paidDate?: string
    transactionRef?: string
}

export interface IPaymentInfo {
    frequency: string
    mode: string
    bankName: string
    accountNumber: string
}

// ============================================================================
// Timeline
// ============================================================================

export interface ITimelineEvent {
    id: string
    type:
        | 'ISSUANCE'
        | 'ENDORSEMENT'
        | 'CLAIM'
        | 'RENEWAL'
        | 'PREMIUM'
        | 'SERVICE'
    title: string
    description: string
    date: string
    status: 'COMPLETED' | 'PENDING' | 'IN_PROGRESS'
}

// ============================================================================
// Composite Data
// ============================================================================

export interface IGTLPolicyDetailData {
    overview: IPolicyOverview
    groupProfile: IGroupProfile
    saConfig: ISAConfig
    members: IPolicyMember[]
    coverage: ICoverageItem[]
    occupationCoverage: IOccupationCoverage[]
    riders: IGTLRiderConfig[]
    claimsKPI: IClaimsKPI
    claims: IPolicyClaim[]
    premiumBreakdown: IPremiumBreakdown[]
    premiumSchedule: IPremiumScheduleItem[]
    paymentInfo: IPaymentInfo
    endorsements: IGTLEndorsement[]
    premiumAccount: IPremiumAccountEntry[]
    timeline: ITimelineEvent[]
    totalPremium: number
    totalSA: number
    totalLives: number
    nextDueDate: string
}
