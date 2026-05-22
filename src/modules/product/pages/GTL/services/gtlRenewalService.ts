/**
 * GTL Renewal Service
 *
 * Renewal-specific API orchestration and mock data for the GTL renewal workflow.
 * Provides renewal candidates, comparison data, and renewal quote creation.
 */
import i18next from 'i18next'

import { formatAmount } from '@/utils/formatters'
import { logger } from '@/utils/logger'

import type { IGTLExperienceRatingInput } from './gtlExperienceRatingService'

// ============================================================================
// Types
// ============================================================================

export interface IGTLRenewalCandidate {
    policyId: string
    policyNumber: string
    companyName: string
    planName: string
    totalLives: number
    currentPremium: number
    totalSA: number
    averageSA: number
    expiryDate: string
    inceptionDate: string
    daysToExpiry: number
    saType: string
    agentName: string
    icr: number
    claimCount: number
    occupationMix: string
}

export interface IGTLRenewalComparisonRow {
    label: string
    currentValue: string
    proposedValue: string
    delta: 'increase' | 'decrease' | 'same'
    deltaPercent?: number
}

export interface IGTLRenewalComparison {
    policyId: string
    companyName: string
    policyNumber: string
    rows: IGTLRenewalComparisonRow[]
    claimsData: IClaimRecord[]
    currentPremium: number
    memberCount: number
    totalSA: number
}

export interface IClaimRecord {
    claimId: string
    claimedAmount: number
    settledAmount: number
    claimDate: string
    causeOfDeath: string
    memberAge: number
    memberId: string
    occupationClass?: string
}

// ============================================================================
// Mock Data
// ============================================================================

function addDays(date: Date, days: number): string {
    const result = new Date(date)
    result.setDate(result.getDate() + days)
    return result.toISOString().split('T')[0]
}

function subtractDays(date: Date, days: number): string {
    const result = new Date(date)
    result.setDate(result.getDate() - days)
    return result.toISOString().split('T')[0]
}

function getMockRenewalCandidates(): IGTLRenewalCandidate[] {
    const today = new Date()
    return [
        {
            policyId: 'GTL-POL-001',
            policyNumber: 'GTL/2025/001245',
            companyName: 'Nexus Technologies Pvt Ltd',
            planName: 'GTL Gold (3x CTC)',
            totalLives: 487,
            currentPremium: 1850000,
            totalSA: 2165000000,
            averageSA: 4444000,
            expiryDate: addDays(today, 15),
            inceptionDate: subtractDays(today, 350),
            daysToExpiry: 15,
            saType: 'Multiple of Salary',
            agentName: 'Priya Sharma',
            icr: 22.5,
            claimCount: 2,
            occupationMix: '92% Class I, 8% Class II',
        },
        {
            policyId: 'GTL-POL-002',
            policyNumber: 'GTL/2025/001389',
            companyName: 'Bharat Heavy Industries Ltd',
            planName: 'GTL Standard (Graded)',
            totalLives: 1247,
            currentPremium: 4200000,
            totalSA: 3120000000,
            averageSA: 2501000,
            expiryDate: addDays(today, 32),
            inceptionDate: subtractDays(today, 333),
            daysToExpiry: 32,
            saType: 'Graded',
            agentName: 'Rahul Verma',
            icr: 68.3,
            claimCount: 8,
            occupationMix: '35% I, 40% II, 20% III, 5% IV',
        },
        {
            policyId: 'GTL-POL-003',
            policyNumber: 'GTL/2025/001502',
            companyName: 'Samridhi Financial Services Ltd',
            planName: 'GTL Premium (2x CTC)',
            totalLives: 823,
            currentPremium: 2560000,
            totalSA: 2996000000,
            averageSA: 3641000,
            expiryDate: addDays(today, 67),
            inceptionDate: subtractDays(today, 298),
            daysToExpiry: 67,
            saType: 'Multiple of Salary',
            agentName: 'Anita Gupta',
            icr: 35.2,
            claimCount: 3,
            occupationMix: '95% Class I, 5% Class II',
        },
        {
            policyId: 'GTL-POL-004',
            policyNumber: 'GTL/2025/001678',
            companyName: 'Pinnacle Infrastructure Ltd',
            planName: 'GTL Basic (Flat 10L)',
            totalLives: 2156,
            currentPremium: 7800000,
            totalSA: 5890000000,
            averageSA: 2732000,
            expiryDate: addDays(today, 88),
            inceptionDate: subtractDays(today, 277),
            daysToExpiry: 88,
            saType: 'Flat + Graded',
            agentName: 'Vikram Reddy',
            icr: 92.3,
            claimCount: 18,
            occupationMix: '15% I, 25% II, 45% III, 15% IV',
        },
    ]
}

const MOCK_CLAIMS_DATA: IClaimRecord[] = [
    {
        claimId: 'CLM001',
        claimedAmount: 2500000,
        settledAmount: 2500000,
        claimDate: '2025-04-15',
        causeOfDeath: 'NATURAL',
        memberAge: 52,
        memberId: 'M001',
        occupationClass: 'CLASS1',
    },
    {
        claimId: 'CLM002',
        claimedAmount: 1000000,
        settledAmount: 1000000,
        claimDate: '2025-06-20',
        causeOfDeath: 'ACCIDENTAL',
        memberAge: 38,
        memberId: 'M002',
        occupationClass: 'CLASS3',
    },
    {
        claimId: 'CLM003',
        claimedAmount: 5000000,
        settledAmount: 5000000,
        claimDate: '2025-07-10',
        causeOfDeath: 'NATURAL',
        memberAge: 58,
        memberId: 'M003',
        occupationClass: 'CLASS1',
    },
    {
        claimId: 'CLM004',
        claimedAmount: 2500000,
        settledAmount: 2500000,
        claimDate: '2025-08-03',
        causeOfDeath: 'ACCIDENTAL',
        memberAge: 44,
        memberId: 'M004',
        occupationClass: 'CLASS4',
    },
    {
        claimId: 'CLM005',
        claimedAmount: 1500000,
        settledAmount: 0,
        claimDate: '2025-09-12',
        causeOfDeath: 'SUICIDE',
        memberAge: 28,
        memberId: 'M005',
        occupationClass: 'CLASS1',
    },
    {
        claimId: 'CLM006',
        claimedAmount: 3000000,
        settledAmount: 3000000,
        claimDate: '2025-10-05',
        causeOfDeath: 'NATURAL',
        memberAge: 61,
        memberId: 'M006',
        occupationClass: 'CLASS2',
    },
    {
        claimId: 'CLM007',
        claimedAmount: 4500000,
        settledAmount: 4500000,
        claimDate: '2025-11-18',
        causeOfDeath: 'ACCIDENTAL',
        memberAge: 35,
        memberId: 'M007',
        occupationClass: 'CLASS3',
    },
    {
        claimId: 'CLM008',
        claimedAmount: 1000000,
        settledAmount: 1000000,
        claimDate: '2025-12-22',
        causeOfDeath: 'NATURAL',
        memberAge: 49,
        memberId: 'M008',
        occupationClass: 'CLASS2',
    },
]

// ============================================================================
// API Functions
// ============================================================================

/**
 * Get GTL policies nearing expiry for renewal.
 */
export async function getRenewalCandidates(): Promise<IGTLRenewalCandidate[]> {
    logger.info('GTLRenewalService', 'Fetching renewal candidates')
    await new Promise((resolve) => setTimeout(resolve, 600))
    return getMockRenewalCandidates()
}

/**
 * Create a renewal quotation group from an existing GTL policy.
 */
export async function createRenewalQuote(
    policyId: string
): Promise<{ quotationgroupid: string }> {
    logger.info(
        'GTLRenewalService',
        `Creating renewal quote for policy: ${policyId}`
    )
    await new Promise((resolve) => setTimeout(resolve, 800))
    return {
        quotationgroupid: `QG-REN-${policyId}-${Date.now()}`,
    }
}

/**
 * Build current vs proposed comparison data for a GTL renewal policy.
 */
export async function getRenewalComparison(
    policyId: string
): Promise<IGTLRenewalComparison> {
    logger.info(
        'GTLRenewalService',
        `Fetching renewal comparison for: ${policyId}`
    )
    await new Promise((resolve) => setTimeout(resolve, 700))

    const policy = getMockRenewalCandidates().find(
        (p) => p.policyId === policyId
    )
    if (!policy) {
        throw new Error(`Policy not found: ${policyId}`)
    }

    const proposedPremium = Math.round(policy.currentPremium * 1.08)
    const proposedSA = Math.round(policy.totalSA * 1.05)
    const proposedLives =
        policy.totalLives + Math.floor(policy.totalLives * 0.03)

    const rows: IGTLRenewalComparisonRow[] = [
        {
            label: i18next.t('gtl.renewal.label.annualPremium', {
                defaultValue: 'Annual Premium',
            }),
            currentValue: formatCurrencyLocal(policy.currentPremium),
            proposedValue: formatCurrencyLocal(proposedPremium),
            delta: 'increase',
            deltaPercent: 8,
        },
        {
            label: i18next.t('gtl.renewal.label.totalLives', {
                defaultValue: 'Total Lives',
            }),
            currentValue: String(policy.totalLives),
            proposedValue: String(proposedLives),
            delta: proposedLives > policy.totalLives ? 'increase' : 'same',
            deltaPercent: Math.round(
                ((proposedLives - policy.totalLives) / policy.totalLives) * 100
            ),
        },
        {
            label: i18next.t('gtl.renewal.label.totalSA', {
                defaultValue: 'Total Sum Assured',
            }),
            currentValue: formatCurrencyLocal(policy.totalSA),
            proposedValue: formatCurrencyLocal(proposedSA),
            delta: 'increase',
            deltaPercent: 5,
        },
        {
            label: i18next.t('gtl.renewal.label.averageSA', {
                defaultValue: 'Average SA per Life',
            }),
            currentValue: formatCurrencyLocal(policy.averageSA),
            proposedValue: formatCurrencyLocal(
                Math.round(proposedSA / proposedLives)
            ),
            delta: 'increase',
        },
        {
            label: i18next.t('gtl.renewal.label.saType', {
                defaultValue: 'SA Structure',
            }),
            currentValue: policy.saType,
            proposedValue: policy.saType,
            delta: 'same',
        },
        {
            label: i18next.t('gtl.renewal.label.baseCover', {
                defaultValue: 'Base GTL Cover',
            }),
            currentValue: i18next.t('gtl.renewal.value.included', {
                defaultValue: 'Included',
            }),
            proposedValue: i18next.t('gtl.renewal.value.included', {
                defaultValue: 'Included',
            }),
            delta: 'same',
        },
        {
            label: i18next.t('gtl.renewal.label.adbRider', {
                defaultValue: 'ADB Rider',
            }),
            currentValue: i18next.t('gtl.renewal.value.included', {
                defaultValue: 'Included',
            }),
            proposedValue: i18next.t('gtl.renewal.value.included', {
                defaultValue: 'Included',
            }),
            delta: 'same',
        },
        {
            label: i18next.t('gtl.renewal.label.icr', {
                defaultValue: 'Incurred Claim Ratio',
            }),
            currentValue: `${policy.icr}%`,
            proposedValue: `${policy.icr}%`,
            delta: 'same',
        },
        {
            label: i18next.t('gtl.renewal.label.occupationMix', {
                defaultValue: 'Occupation Mix',
            }),
            currentValue: policy.occupationMix,
            proposedValue: policy.occupationMix,
            delta: 'same',
        },
        {
            label: i18next.t('gtl.renewal.label.freeCoverLimit', {
                defaultValue: 'Free Cover Limit',
            }),
            currentValue: formatCurrencyLocal(2500000),
            proposedValue: formatCurrencyLocal(2500000),
            delta: 'same',
        },
    ]

    return {
        policyId,
        companyName: policy.companyName,
        policyNumber: policy.policyNumber,
        rows,
        claimsData: MOCK_CLAIMS_DATA,
        currentPremium: policy.currentPremium,
        memberCount: policy.totalLives,
        totalSA: policy.totalSA,
    }
}

// ============================================================================
// Helpers
// ============================================================================

function formatCurrencyLocal(amount: number): string {
    return formatAmount(amount)
}
