/**
 * GHI Claims Tooltips & Risk Summary
 *
 * Plain-English metric explanations for the Claims Analytics dashboard.
 * Also exports IRiskSummary type and computeRiskSummary() pure function
 * for the visual risk assessment banner.
 */
import type { IClaimsAnalyticsResult } from '../services/ghiClaimsAnalyticsService'

// ============================================================================
// Metric Tooltips
// ============================================================================

export const METRIC_TOOLTIPS: Record<string, string> = {
    // Hero KPIs
    totalLives:
        'Total number of insured members (lives) covered under this group policy.',
    totalClaims:
        'Total claims filed during the policy period — includes paid, outstanding, and denied.',
    pmpm: 'Per Member Per Month — average claims cost per insured member per month. Key indicator for premium pricing. Formula: Total Paid / Unique Members / Months Covered.',
    cci: 'Cost Control Index — ratio of approved amount to claimed amount. >90% = efficient, 70-90% = moderate, <70% = low control.',

    // Quick Stats
    icr: 'Incurred Claims Ratio — percentage of total Sum Insured consumed by claims. >80% = high utilization and increased risk.',
    avgClaimSize:
        'Average claimed amount per claim. Formula: Total Claimed / Number of Claims.',
    cashlessPercent:
        'Percentage of claims processed as cashless (hospital direct settlement). Higher cashless % = better network utilization.',
    avgLOS: 'Average Length of Stay — mean hospitalization days per claim. Higher LOS indicates more severe conditions.',
    siUtilization:
        'Sum Insured Utilization — percentage of total SI used by settled claims. >70% signals potential SI exhaustion.',
    claimFrequency:
        'Claims per 100 lives. Formula: (Total Claims / Total Lives) x 100. Industry norm for GMC: 15-25%.',
    denialRate:
        'Percentage of claims denied or rejected. Industry norm: 2-5%. Above 8% may indicate documentation or exclusion issues.',
    repeatClaimantPercent:
        'Percentage of claimants who filed more than one claim. >15% may indicate chronic conditions in the group.',

    // Actuarial — Loss Ratio
    lrRatio:
        'Loss Ratio — ratio of incurred claims (paid + outstanding) to premium earned. <60% = profitable, 60-80% = moderate, >80% = unprofitable.',
    lrRatioLag:
        'Loss Ratio adjusted for reporting lag. Accounts for claims incurred but not yet reported. Typically 5% higher than base LR.',
    paidToClaimRatio:
        'Ratio of total paid to total claimed. Shows how much of claimed amounts are actually paid out.',

    // Actuarial — IBNR
    ibnr: 'Incurred But Not Reported — estimated claims that occurred but have not been filed yet. Typically 8-12% of incurred claims.',
    claimsWithIBNRAmount:
        'Total incurred claims plus IBNR provision. Full picture of expected liabilities.',
    annualizedClaimsAmount:
        'Claims amount extrapolated to 12 months. Used when data covers less than a full year.',
    annualizedClaimsCount: 'Claims count extrapolated to 12 months.',

    // Actuarial — Splits
    cashlessPaid:
        'Number and amount of cashless claims that have been paid/settled.',
    cashlessOS:
        'Number and amount of cashless claims still outstanding (pending settlement).',
    reimbursementPaid:
        'Number and amount of reimbursement claims that have been paid.',
    reimbursementOS:
        'Number and amount of reimbursement claims still outstanding.',
    reimbursementClosed:
        'Number and amount of reimbursement claims fully closed.',

    // Actuarial — Special Claims
    deathClaimCount:
        'Claims where the insured member died. Even 1 death claim is significant for UW assessment.',
    chronicClaimCount:
        'Claims flagged as chronic conditions (diabetes, hypertension, etc.). Indicates ongoing liability.',
    rtaClaimCount:
        'Road Traffic Accident claims. Typically high-severity; may indicate occupational risk.',
    percentOfSurgicalClaims:
        'Percentage of claims involving surgical procedures. Higher surgical % = more severe case mix.',
    preAuthClaimCount:
        'Claims with pre-authorization. Pre-auth indicates planned hospitalizations.',
    avgInflationThreeYears:
        'Average medical inflation over 3 years. Typically 10-15% for Indian healthcare. Requires manual input.',
    rrAvailabilityThreeYears:
        'Reserve Release availability over 3 years. Requires external reserve data — cannot auto-compute.',

    // Risk Indicators
    preExisting:
        'Claims related to pre-existing conditions (diabetes, hypertension, chronic illness). >5% is a concern, >10% is high risk.',
    maternity:
        'Maternity-related claims (pregnancy, delivery, C-section). Assess based on group demographics.',
    highSeverity:
        'Claims exceeding 5 Lakhs in claimed amount. Large claims disproportionately impact loss ratio.',
    denials:
        'Claims denied or rejected by the insurer. Analyze denial reasons for systemic issues.',

    // Financial
    claimedVsPaid:
        'Four financial stages: Claimed > Approved > Paid > Outstanding. Gap between claimed and paid = claim reductions.',
    severityDistribution:
        'Distribution of claims across size brackets (<25K to >5L). Healthy groups have most claims in lower brackets.',

    // Cost Control
    admissionRate:
        'Claims per 1,000 lives. Formula: (Total Claims / Total Lives) x 1000. Benchmark for GMC: 150-250.',
    repeatClaimants:
        'Members with multiple claims. High repeat rates suggest chronic conditions requiring ongoing treatment.',
    avgClaimsPerRepeater:
        'Average claims per repeat claimant. Values >3 suggest chronic/ongoing conditions.',

    // Section headers
    riskSummary:
        'Risk is scored across 7 factors:\n• Loss Ratio: >80% = +3 (danger), >60% = +1 (warning)\n• ICR: >80% = +3, >60% = +1\n• Claim Frequency: >25% = +2, >15% = +1\n• Pre-Existing %: >10% = +2, >5% = +1\n• Large Claims (>5L): >10% of total = +2, any = +1\n• Death Claims: any = +1\n• Denial Rate: >8% = +1\n\nScore ranges: LOW (0-2) | MODERATE (3-5) | HIGH (6+)',
    actuarialSummary:
        'Comprehensive actuarial analysis derived from claims data — loss ratio, IBNR, cashless/reimbursement splits, and special claims.',
    riskIndicators:
        'Key risk flags: pre-existing conditions, maternity, high-severity claims, and denial patterns.',
    financialOverview:
        'Financial flow analysis: claimed vs approved vs paid vs outstanding amounts, SI utilization, and length of stay.',
    demographics:
        'Claims distribution by relationship, type, gender, and status — reveals group composition risk.',
    medicalInsights:
        'Top diagnoses, hospitals, and room type patterns — identifies concentration risks and network utilization.',
    largeClaims:
        'Top 10 highest-value claims. Large claims can distort loss ratios and indicate catastrophic risk exposure.',
    costControl:
        'Cost efficiency metrics: CCI (approved vs claimed), PMPM, admission rate, and average length of stay by type.',
}

// ============================================================================
// Risk Summary Types
// ============================================================================

export interface IRiskSummary {
    level: 'LOW' | 'MODERATE' | 'HIGH'
    color: 'emerald' | 'amber' | 'rose'
    score: number
    keyMetrics: {
        label: string
        value: string
        status: 'good' | 'warning' | 'danger'
    }[]
    concerns: string[]
}

// ============================================================================
// Risk Summary Computation
// ============================================================================

export function computeRiskSummary(
    result: IClaimsAnalyticsResult
): IRiskSummary {
    const { base, actuarial, riskIndicators, costControl } = result

    const concerns: string[] = []
    let riskScore = 0

    // --- Loss Ratio ---
    const lr = actuarial.lrRatio
    let lrStatus: 'good' | 'warning' | 'danger' = 'good'
    if (lr !== null) {
        if (lr > 80) {
            riskScore += 3
            lrStatus = 'danger'
            concerns.push(
                `Loss Ratio at ${lr.toFixed(1)}% — unprofitable territory`
            )
        } else if (lr > 60) {
            riskScore += 1
            lrStatus = 'warning'
        }
    }

    // --- ICR ---
    const icr = base.icr
    let icrStatus: 'good' | 'warning' | 'danger' = 'good'
    if (icr > 80) {
        riskScore += 3
        icrStatus = 'danger'
        concerns.push(`ICR at ${icr.toFixed(1)}% — high SI utilization`)
    } else if (icr > 60) {
        riskScore += 1
        icrStatus = 'warning'
    }

    // --- Claim Frequency ---
    const freq = base.claimFrequency
    let freqStatus: 'good' | 'warning' | 'danger' = 'good'
    if (freq > 25) {
        riskScore += 2
        freqStatus = 'danger'
        concerns.push(
            `Claim frequency ${freq.toFixed(1)}% exceeds industry norm (15-25%)`
        )
    } else if (freq > 15) {
        riskScore += 1
        freqStatus = 'warning'
    }

    // --- Pre-existing ---
    const preExPct = riskIndicators.preExisting.percentage
    if (preExPct > 10) {
        riskScore += 2
        concerns.push(
            `Pre-existing conditions: ${preExPct.toFixed(1)}% of claims`
        )
    } else if (preExPct > 5) {
        riskScore += 1
        concerns.push(`Pre-existing: ${preExPct.toFixed(1)}% of claims`)
    }

    // --- High Severity (large claims) ---
    const highSev = riskIndicators.highSeverity
    if (highSev.count > 0) {
        const amtLakhs = (highSev.amount / 100000).toFixed(1)
        if (highSev.percentage > 10) {
            riskScore += 2
        } else {
            riskScore += 1
        }
        concerns.push(
            `${highSev.count} large claim${highSev.count > 1 ? 's' : ''} >5L (total: ${amtLakhs}L)`
        )
    }

    // --- Death claims ---
    if (actuarial.deathClaimCount > 0) {
        riskScore += 1
        concerns.push(
            `${actuarial.deathClaimCount} death claim${actuarial.deathClaimCount > 1 ? 's' : ''} recorded`
        )
    }

    // --- Denial Rate ---
    const denialPct = riskIndicators.denials.percentage
    if (denialPct > 8) {
        riskScore += 1
        concerns.push(
            `Denial rate ${denialPct.toFixed(1)}% — above industry norm`
        )
    }

    // --- Determine level ---
    let level: IRiskSummary['level']
    let color: IRiskSummary['color']
    if (riskScore >= 6) {
        level = 'HIGH'
        color = 'rose'
    } else if (riskScore >= 3) {
        level = 'MODERATE'
        color = 'amber'
    } else {
        level = 'LOW'
        color = 'emerald'
    }

    // --- PMPM status ---
    const pmpm = costControl.pmpm
    let pmpmStatus: 'good' | 'warning' | 'danger' = 'good'
    if (pmpm > 3000) {
        pmpmStatus = 'danger'
    } else if (pmpm > 1500) {
        pmpmStatus = 'warning'
    }

    // Cap concerns at 5
    const cappedConcerns = concerns.slice(0, 5)

    return {
        level,
        color,
        score: Math.min(riskScore, 15),
        keyMetrics: [
            {
                label: 'LR',
                value: lr !== null ? `${lr.toFixed(1)}%` : 'N/A',
                status: lrStatus,
            },
            { label: 'ICR', value: `${icr.toFixed(1)}%`, status: icrStatus },
            {
                label: 'Frequency',
                value: `${freq.toFixed(1)}%`,
                status: freqStatus,
            },
            {
                label: 'PMPM',
                value: `${Math.round(pmpm).toLocaleString('en-IN')}`,
                status: pmpmStatus,
            },
        ],
        concerns: cappedConcerns,
    }
}
