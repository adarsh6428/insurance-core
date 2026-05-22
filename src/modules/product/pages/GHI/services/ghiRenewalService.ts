/**
 * GHI Renewal Service
 *
 * Renewal-specific API orchestration and mock data for the renewal workflow.
 * Provides renewal candidates, comparison data, and renewal quote creation.
 */
import i18next from 'i18next'
import { logger } from '@/utils/logger'
import { formatAmount } from '@/utils/formatters'
import type { IClaimRecord } from './ghiExperienceRatingService'

// ============================================================================
// Types
// ============================================================================

export interface IRenewalCandidate {
    policyId: string
    policyNumber: string
    companyName: string
    planName: string
    totalLives: number
    currentPremium: number
    sumInsured: number
    expiryDate: string
    inceptionDate: string
    daysToExpiry: number
    familyDefinition: string
    agentName: string
    icr: number
}

export interface IRenewalComparisonRow {
    label: string
    currentValue: string
    proposedValue: string
    delta: 'increase' | 'decrease' | 'same'
    deltaPercent?: number
}

export interface IRenewalComparison {
    policyId: string
    companyName: string
    policyNumber: string
    rows: IRenewalComparisonRow[]
    claimsData: IClaimRecord[]
    currentPremium: number
    memberCount: number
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

function getMockRenewalCandidates(): IRenewalCandidate[] {
    const today = new Date()
    return [
        {
            policyId: 'GHI-POL-001',
            policyNumber: 'GHI/GMC/2025/001245',
            companyName: 'TechVista Solutions Pvt Ltd',
            planName: 'GMC Gold',
            totalLives: 342,
            currentPremium: 4850000,
            sumInsured: 500000,
            expiryDate: addDays(today, 15),
            inceptionDate: subtractDays(today, 350),
            daysToExpiry: 15,
            familyDefinition: 'Employee + Spouse + 2 Children',
            agentName: 'Priya Sharma',
            icr: 78.5,
        },
        {
            policyId: 'GHI-POL-002',
            policyNumber: 'GHI/GMC/2025/001389',
            companyName: 'Meridian Manufacturing Ltd',
            planName: 'GMC Platinum',
            totalLives: 856,
            currentPremium: 12400000,
            sumInsured: 1000000,
            expiryDate: addDays(today, 32),
            inceptionDate: subtractDays(today, 333),
            daysToExpiry: 32,
            familyDefinition: 'Employee + Family',
            agentName: 'Rahul Verma',
            icr: 92.3,
        },
        {
            policyId: 'GHI-POL-003',
            policyNumber: 'GHI/GMC/2025/001502',
            companyName: 'GreenField Agro Industries',
            planName: 'GMC Silver',
            totalLives: 128,
            currentPremium: 1560000,
            sumInsured: 300000,
            expiryDate: addDays(today, 67),
            inceptionDate: subtractDays(today, 298),
            daysToExpiry: 67,
            familyDefinition: 'Employee + Spouse',
            agentName: 'Anita Gupta',
            icr: 45.2,
        },
        {
            policyId: 'GHI-POL-004',
            policyNumber: 'GHI/GMC/2025/001678',
            companyName: 'NovaPharma Healthcare',
            planName: 'GMC Gold Plus',
            totalLives: 512,
            currentPremium: 8900000,
            sumInsured: 750000,
            expiryDate: addDays(today, 88),
            inceptionDate: subtractDays(today, 277),
            daysToExpiry: 88,
            familyDefinition: 'Employee + Spouse + 2 Children + Parents',
            agentName: 'Priya Sharma',
            icr: 110.7,
        },
        {
            policyId: 'GHI-POL-005',
            policyNumber: 'GHI/GMC/2025/001834',
            companyName: 'Skyline Retail Group',
            planName: 'GMC Standard',
            totalLives: 215,
            currentPremium: 2780000,
            sumInsured: 400000,
            expiryDate: addDays(today, 120),
            inceptionDate: subtractDays(today, 245),
            daysToExpiry: 120,
            familyDefinition: 'Employee + Spouse + 2 Children',
            agentName: 'Rahul Verma',
            icr: 63.8,
        },
    ]
}

const MOCK_CLAIMS_DATA: IClaimRecord[] = [
    {
        claimId: 'CLM001',
        claimedAmount: 125000,
        settledAmount: 112000,
        claimDate: '2025-04-15',
        diagnosis: 'Cardiac',
        memberAge: 52,
        memberId: 'M001',
    },
    {
        claimId: 'CLM002',
        claimedAmount: 45000,
        settledAmount: 42000,
        claimDate: '2025-05-20',
        diagnosis: 'Orthopedic',
        memberAge: 38,
        memberId: 'M002',
    },
    {
        claimId: 'CLM003',
        claimedAmount: 78000,
        settledAmount: 75000,
        claimDate: '2025-06-10',
        diagnosis: 'General Surgery',
        memberAge: 44,
        memberId: 'M003',
    },
    {
        claimId: 'CLM004',
        claimedAmount: 200000,
        settledAmount: 185000,
        claimDate: '2025-07-03',
        diagnosis: 'Cardiac',
        memberAge: 58,
        memberId: 'M004',
    },
    {
        claimId: 'CLM005',
        claimedAmount: 32000,
        settledAmount: 30000,
        claimDate: '2025-08-12',
        diagnosis: 'ENT',
        memberAge: 28,
        memberId: 'M005',
    },
    {
        claimId: 'CLM006',
        claimedAmount: 95000,
        settledAmount: 88000,
        claimDate: '2025-09-05',
        diagnosis: 'Oncology',
        memberAge: 47,
        memberId: 'M006',
    },
    {
        claimId: 'CLM007',
        claimedAmount: 55000,
        settledAmount: 52000,
        claimDate: '2025-10-18',
        diagnosis: 'Maternity',
        memberAge: 31,
        memberId: 'M007',
    },
    {
        claimId: 'CLM008',
        claimedAmount: 168000,
        settledAmount: 155000,
        claimDate: '2025-11-22',
        diagnosis: 'Neuro',
        memberAge: 49,
        memberId: 'M008',
    },
    {
        claimId: 'CLM009',
        claimedAmount: 42000,
        settledAmount: 38000,
        claimDate: '2025-12-08',
        diagnosis: 'General Medicine',
        memberAge: 35,
        memberId: 'M009',
    },
    {
        claimId: 'CLM010',
        claimedAmount: 310000,
        settledAmount: 290000,
        claimDate: '2026-01-15',
        diagnosis: 'Cardiac',
        memberAge: 61,
        memberId: 'M010',
    },
]

// ============================================================================
// API Functions
// ============================================================================

/**
 * Get policies nearing expiry for renewal.
 * Returns mock data with 5 realistic GHI policies.
 */
export async function getRenewalCandidates(): Promise<IRenewalCandidate[]> {
    logger.info('GHIRenewalService', 'Fetching renewal candidates')

    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 600))

    return getMockRenewalCandidates()
}

/**
 * Create a renewal quotation group from an existing policy.
 * Returns a quotation group ID that can be used in the GHI wizard.
 */
export async function createRenewalQuote(
    policyId: string
): Promise<{ quotationgroupid: string }> {
    logger.info(
        'GHIRenewalService',
        `Creating renewal quote for policy: ${policyId}`
    )

    await new Promise((resolve) => setTimeout(resolve, 800))

    // Return mock quotation group ID
    return {
        quotationgroupid: `QG-REN-${policyId}-${Date.now()}`,
    }
}

/**
 * Build current vs proposed comparison data for a renewal policy.
 */
export async function getRenewalComparison(
    policyId: string
): Promise<IRenewalComparison> {
    logger.info(
        'GHIRenewalService',
        `Fetching renewal comparison for: ${policyId}`
    )

    await new Promise((resolve) => setTimeout(resolve, 700))

    const policy = getMockRenewalCandidates().find(
        (p) => p.policyId === policyId
    )
    if (!policy) {
        throw new Error(`Policy not found: ${policyId}`)
    }

    const proposedPremium = Math.round(policy.currentPremium * 1.12)
    const proposedSI = Math.round(policy.sumInsured * 1.1)
    const proposedLives =
        policy.totalLives + Math.floor(policy.totalLives * 0.05)

    const rows: IRenewalComparisonRow[] = [
        {
            label: i18next.t('ghi.renewal.label.annualPremium', {
                defaultValue: 'Annual Premium',
            }),
            currentValue: formatCurrencyLocal(policy.currentPremium),
            proposedValue: formatCurrencyLocal(proposedPremium),
            delta: 'increase',
            deltaPercent: 12,
        },
        {
            label: i18next.t('ghi.renewal.label.totalLives', {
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
            label: i18next.t('ghi.renewal.label.sumInsuredPerLife', {
                defaultValue: 'Sum Insured (per life)',
            }),
            currentValue: formatCurrencyLocal(policy.sumInsured),
            proposedValue: formatCurrencyLocal(proposedSI),
            delta: 'increase',
            deltaPercent: 10,
        },
        {
            label: i18next.t('ghi.renewal.label.familyDefinition', {
                defaultValue: 'Family Definition',
            }),
            currentValue: policy.familyDefinition,
            proposedValue: policy.familyDefinition,
            delta: 'same',
        },
        {
            label: i18next.t('ghi.renewal.label.hospitalizationCover', {
                defaultValue: 'Hospitalization Cover',
            }),
            currentValue: i18next.t('ghi.renewal.value.included', {
                defaultValue: 'Included',
            }),
            proposedValue: i18next.t('ghi.renewal.value.included', {
                defaultValue: 'Included',
            }),
            delta: 'same',
        },
        {
            label: i18next.t('ghi.renewal.label.maternityCover', {
                defaultValue: 'Maternity Cover',
            }),
            currentValue: i18next.t(
                'ghi.renewal.value.maternityCurrentLimits',
                { defaultValue: 'Normal: 50,000 | C-Section: 75,000' }
            ),
            proposedValue: i18next.t(
                'ghi.renewal.value.maternityProposedLimits',
                { defaultValue: 'Normal: 60,000 | C-Section: 85,000' }
            ),
            delta: 'increase',
        },
        {
            label: i18next.t('ghi.renewal.label.dayCareProcedures', {
                defaultValue: 'Day Care Procedures',
            }),
            currentValue: i18next.t('ghi.renewal.value.proceduresCount', {
                defaultValue: '{{count}} procedures',
                count: 142,
            }),
            proposedValue: i18next.t('ghi.renewal.value.proceduresCount', {
                defaultValue: '{{count}} procedures',
                count: 158,
            }),
            delta: 'increase',
        },
        {
            label: i18next.t('ghi.renewal.label.preHospitalization', {
                defaultValue: 'Pre-hospitalization',
            }),
            currentValue: i18next.t('ghi.renewal.value.days', {
                defaultValue: '{{count}} days',
                count: 30,
            }),
            proposedValue: i18next.t('ghi.renewal.value.days', {
                defaultValue: '{{count}} days',
                count: 30,
            }),
            delta: 'same',
        },
        {
            label: i18next.t('ghi.renewal.label.postHospitalization', {
                defaultValue: 'Post-hospitalization',
            }),
            currentValue: i18next.t('ghi.renewal.value.days', {
                defaultValue: '{{count}} days',
                count: 60,
            }),
            proposedValue: i18next.t('ghi.renewal.value.days', {
                defaultValue: '{{count}} days',
                count: 90,
            }),
            delta: 'increase',
        },
        {
            label: i18next.t('ghi.renewal.label.roomRent', {
                defaultValue: 'Room Rent',
            }),
            currentValue: i18next.t('ghi.renewal.value.singleAC', {
                defaultValue: 'Single AC',
            }),
            proposedValue: i18next.t('ghi.renewal.value.singleAC', {
                defaultValue: 'Single AC',
            }),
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
    }
}

// ============================================================================
// Helpers
// ============================================================================

function formatCurrencyLocal(amount: number): string {
    return formatAmount(amount)
}
