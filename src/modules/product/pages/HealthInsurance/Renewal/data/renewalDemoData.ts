/**
 * Health Insurance Renewal — Demo Data
 * Realistic renewal scenario for Rajesh Mehta's Family Floater Gold policy (POL000000002047)
 * Simulates data that would come from GetQuotationInfo + GetProductInitialData APIs
 */
import type { IRenewalChange, IRenewalPremiumComparison } from '../types'
import type { IHealthCoverItem, HealthPlanTier } from '../../types/health.types'

// ─── Auto-detected Changes (would come from backend rule engine) ─────────────

export const DEMO_RENEWAL_CHANGES: IRenewalChange[] = [
    {
        type: 'AGE_BRACKET',
        title: 'Age Bracket Change — Rajesh Mehta',
        description:
            'Primary insured turns 43 this term. Premium adjusted for 41-45 age band as per actuarial tables.',
        impact: 'negative',
        oldValue: '42 years (36-40 band)',
        newValue: '43 years (41-45 band)',
    },
    {
        type: 'AGE_BRACKET',
        title: 'Age Bracket Change — Aryan Mehta',
        description:
            'Dependent son turns 15. Moved to 11-17 age band from 6-10 band.',
        impact: 'negative',
        oldValue: '14 years (6-10 band)',
        newValue: '15 years (11-17 band)',
    },
    {
        type: 'CUMULATIVE_BONUS',
        title: 'No Claim Bonus — 20% Cumulative Bonus',
        description:
            'No claims filed during current policy year (Apr 2025 – Mar 2026). Cumulative bonus increased from 10% to 20%, adding ₹2,00,000 to effective sum insured at no additional cost.',
        impact: 'positive',
        oldValue: '10% (₹1,00,000 bonus SI)',
        newValue: '20% (₹2,00,000 bonus SI)',
    },
    {
        type: 'WAITING_PERIOD',
        title: 'Pre-existing Condition Now Covered',
        description:
            "Rajesh Mehta's Hypertension (declared at inception in Apr 2022) has completed the mandatory 4-year waiting period. Hospital claims related to hypertension and its complications are now fully covered.",
        impact: 'positive',
        oldValue: 'Hypertension — Waiting Period (Year 4 of 4)',
        newValue: 'Hypertension — Fully Covered',
    },
    {
        type: 'RATE_REVISION',
        title: 'IRDAI Approved Rate Revision — FY 2026-27',
        description:
            'Base rate revised by 5.0% effective 01-Apr-2026 as per IRDAI-approved actuarial filing (Ref: IRDAI/HLT/RA/2026/0342). Applied uniformly to all renewals.',
        impact: 'neutral',
        oldValue: '₹15,300 / year (base rate)',
        newValue: '₹16,065 / year (base rate)',
    },
    {
        type: 'WAITING_PERIOD',
        title: 'Specific Disease Waiting Period — Year 2 of 2',
        description:
            "Sunita Mehta's specific disease exclusion for cataract and joint replacement completes the 2-year waiting period. These procedures are now claimable.",
        impact: 'positive',
        oldValue: 'Cataract / Joint Replacement — Excluded',
        newValue: 'Cataract / Joint Replacement — Covered',
    },
]

// ─── Premium Comparison (simulates ValidateAndCalculate response diff) ───────

export const DEMO_PREMIUM_COMPARISON: IRenewalPremiumComparison = {
    currentBreakdown: [
        { label: 'Base Premium (4 members)', amount: 16830 },
        { label: 'Room Accommodation', amount: 169 },
        { label: 'Day Care Treatment', amount: 169 },
        { label: 'In-Patient Hospitalization', amount: 176 },
        { label: 'AYUSH Treatment', amount: 211 },
        { label: 'Pre-Hospitalization (60 days)', amount: 195 },
        { label: 'Post-Hospitalization (90 days)', amount: 303 },
        { label: 'Modern & Advanced Treatments', amount: 202 },
        { label: 'Road Ambulance', amount: 500 },
        { label: 'No Claim Bonus (10%)', amount: -1683, isDiscount: true },
        { label: 'Net Premium', amount: 17072, isSubtotal: true },
        { label: 'GST @ 18%', amount: 3073 },
        { label: 'Total Premium Payable', amount: 20145, isTotal: true },
    ],
    renewalBreakdown: [
        { label: 'Base Premium (4 members)', amount: 18480 },
        { label: 'Room Accommodation', amount: 185 },
        { label: 'Day Care Treatment', amount: 185 },
        { label: 'In-Patient Hospitalization', amount: 193 },
        { label: 'AYUSH Treatment', amount: 231 },
        { label: 'Pre-Hospitalization (60 days)', amount: 214 },
        { label: 'Post-Hospitalization (90 days)', amount: 332 },
        { label: 'Modern & Advanced Treatments', amount: 222 },
        { label: 'Road Ambulance', amount: 500 },
        { label: 'No Claim Bonus (20%)', amount: -3696, isDiscount: true },
        { label: 'Net Premium', amount: 16846, isSubtotal: true },
        { label: 'GST @ 18%', amount: 3032 },
        { label: 'Total Premium Payable', amount: 19878, isTotal: true },
    ],
    currentTotal: 20145,
    renewalTotal: 19878,
    difference: -267,
    differencePercent: -1.3,
    cumulativeBonusApplied: 3696,
}

// ─── Plan Upgrade Options (simulates GetProductSuggestion response) ──────────

export const DEMO_PLAN_OPTIONS: {
    tier: HealthPlanTier
    name: string
    sumInsured: number
    premium: number
    isRecommended?: boolean
    isCurrent?: boolean
    features: string[]
}[] = [
    {
        tier: 'SILVER',
        name: 'Health Shield Silver',
        sumInsured: 500000,
        premium: 12400,
        features: [
            'In-Patient Hospitalization',
            'Day Care Procedures',
            'Pre & Post Hospitalization',
            'Road Ambulance',
        ],
    },
    {
        tier: 'GOLD',
        name: 'Health Shield Gold',
        sumInsured: 1000000,
        premium: 19878,
        isCurrent: true,
        isRecommended: true,
        features: [
            'Everything in Silver',
            'Room Accommodation',
            'AYUSH Treatment',
            'Modern & Advanced Treatments',
            'No Claim Bonus (up to 50%)',
        ],
    },
    {
        tier: 'PLATINUM',
        name: 'Health Shield Platinum',
        sumInsured: 2500000,
        premium: 34200,
        features: [
            'Everything in Gold',
            'Air Ambulance',
            'Worldwide Emergency Cover',
            'Personal Accident Cover',
            'OPD Cover',
            'Annual Health Check-up',
            'Restoration of Sum Insured (100%)',
        ],
    },
]

// ─── Available Add-ons for Renewal ───────────────────────────────────────────

export const DEMO_AVAILABLE_ADDONS: (IHealthCoverItem & {
    isNew?: boolean
    description?: string
})[] = [
    {
        code: 'AIRAMB',
        name: 'Air Ambulance Cover',
        category: 'ADDON',
        coverageLimit: '₹5,00,000 per incident',
        waitingPeriod: 'No waiting period',
        premium: 275,
        status: 'EXCLUDED',
        isNew: true,
        description:
            'Covers air ambulance charges for emergency medical evacuation to the nearest hospital with appropriate treatment facilities.',
    },
    {
        code: 'TELECNSL',
        name: 'Tele-Consultation',
        category: 'ADDON',
        coverageLimit: 'Unlimited sessions / year',
        waitingPeriod: 'No waiting period',
        premium: 330,
        status: 'EXCLUDED',
        isNew: true,
        description:
            'Provides unlimited tele-consultation with qualified doctors for non-emergency medical advice and second opinions.',
    },
    {
        code: 'HLTHCHK',
        name: 'Annual Health Check-up',
        category: 'ADDON',
        coverageLimit: '₹5,000 per year',
        waitingPeriod: 'Available after 1 continuous year',
        premium: 440,
        status: 'EXCLUDED',
        isNew: true,
        description:
            'Covers annual preventive health check-up for adult insured members at network hospitals.',
    },
    {
        code: 'RESTSI',
        name: 'Restoration of Sum Insured',
        category: 'ADDON',
        coverageLimit: '100% of base SI',
        waitingPeriod: 'No waiting period',
        premium: 520,
        status: 'EXCLUDED',
        isNew: true,
        description:
            'Restores the sum insured to its original amount after it is exhausted due to claims, available for subsequent unrelated claims.',
    },
    {
        code: 'PA',
        name: 'Personal Accident Cover',
        category: 'RIDER',
        coverageLimit: '₹10,00,000',
        waitingPeriod: 'No waiting period',
        premium: 748,
        status: 'EXCLUDED',
        isNew: true,
        description:
            'Provides lump sum payout in case of accidental death or permanent disability of the insured person.',
    },
    {
        code: 'WWACEMG',
        name: 'Worldwide Emergency Hospitalization',
        category: 'RIDER',
        coverageLimit: 'USD 25,000',
        waitingPeriod: 'No waiting period',
        premium: 1100,
        status: 'EXCLUDED',
        isNew: true,
        description:
            'Covers emergency hospitalization expenses incurred anywhere in the world due to an accident, up to the specified cover amount.',
    },
    {
        code: 'OPD',
        name: 'Outpatient Expenses Cover',
        category: 'ADDON',
        coverageLimit: '₹15,000 per year',
        waitingPeriod: 'Available after 1 continuous year',
        premium: 890,
        status: 'EXCLUDED',
        isNew: true,
        description:
            'Covers outpatient consultation fees, prescribed medicines, diagnostic tests and pharmacy expenses without hospitalization.',
    },
]

// ─── Health Declaration Questions ────────────────────────────────────────────

export const HEALTH_DECLARATION_QUESTIONS = [
    'Has any insured member been diagnosed with or treated for any new illness/disease since the last policy renewal?',
    'Has any insured member been hospitalized or undergone surgery in the last 12 months (other than claims already filed)?',
    'Has any insured member started any new regular medication since the last renewal?',
    'Has any insured member had any change in smoking, tobacco or alcohol consumption habits?',
    'Is any insured member currently pregnant or planning pregnancy in the next policy term?',
    "Has any insured member's occupation or workplace hazard profile changed?",
]
