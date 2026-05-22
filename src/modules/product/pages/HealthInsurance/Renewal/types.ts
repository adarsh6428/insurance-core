/**
 * Health Insurance Renewal — Type Definitions
 */
import type {
    IHealthInsuredMember,
    IHealthCoverItem,
    IHealthPremiumBreakdownLine,
    IHealthPolicy,
    HealthPlanTier,
} from '../types/health.types'

// ─── Renewal Change Types ────────────────────────────────────────────────────

export type RenewalChangeType =
    | 'AGE_BRACKET'
    | 'CUMULATIVE_BONUS'
    | 'WAITING_PERIOD'
    | 'PLAN_UPGRADE'
    | 'MEMBER_CHANGE'
    | 'RATE_REVISION'
    | 'ZONE_CHANGE'

export type RenewalChangeImpact = 'positive' | 'neutral' | 'negative'

export interface IRenewalChange {
    type: RenewalChangeType
    title: string
    description: string
    impact: RenewalChangeImpact
    oldValue?: string
    newValue?: string
}

// ─── Renewal Premium ─────────────────────────────────────────────────────────

export interface IRenewalPremiumComparison {
    currentBreakdown: IHealthPremiumBreakdownLine[]
    renewalBreakdown: IHealthPremiumBreakdownLine[]
    currentTotal: number
    renewalTotal: number
    difference: number
    differencePercent: number
    cumulativeBonusApplied: number
}

// ─── Renewal Form Data ───────────────────────────────────────────────────────

export interface IRenewalFormData {
    // Source policy
    sourcePolicy: IHealthPolicy
    // Renewal options
    planTier: HealthPlanTier
    sumInsured: number
    zone: string
    roomCategory: string
    // Members (may be modified)
    members: IHealthInsuredMember[]
    // Coverages (may be toggled)
    covers: (IHealthCoverItem & { isNew?: boolean; isRemoved?: boolean })[]
    // Premium
    premiumComparison: IRenewalPremiumComparison | null
    // Payment
    paymentMode: 'ONLINE' | 'CHEQUE' | 'NEFT' | null
    paymentRef: string
    // State
    isSubmitted: boolean
    renewedPolicyNumber: string | null
}

// ─── Step Definition ─────────────────────────────────────────────────────────

export interface IRenewalStep {
    key: string
    label: string
    description: string
    icon: string
}

export type RenewalStepKey =
    | 'policy_summary'
    | 'members_review'
    | 'coverage'
    | 'premium_review'
    | 'payment'
