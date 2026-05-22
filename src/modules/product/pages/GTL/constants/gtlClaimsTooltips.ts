/**
 * GTL Claims Tooltips & Risk Summary
 *
 * Plain-English metric explanations for the GTL Claims Analytics dashboard.
 * Also exports IRiskSummary computation for the visual risk assessment banner.
 */
import type { IGTLClaimsAnalyticsResult } from '../services/gtlClaimsAnalyticsService'

// ============================================================================
// Metric Tooltips
// ============================================================================

export const GTL_METRIC_TOOLTIPS: Record<string, string> = {
    // Hero KPIs
    totalLives:
        'Total number of insured employees covered under this group term life policy.',
    totalClaims:
        'Total death claims filed during the policy period — includes paid, outstanding, and denied.',
    mortalityRate:
        'Deaths per 1,000 lives per year. Industry benchmark for group life: 1.5-3.0 per mille.',
    avgClaimSize:
        'Average claim amount per death claim. Formula: Total Claimed / Number of Claims.',

    // Quick Stats
    icr: 'Incurred Claims Ratio — percentage of premium consumed by claims. >80% = high risk.',
    claimFrequency:
        'Claims per 1,000 lives per year. Industry norm for GTL: 1.5-3.0.',
    accidentalPercent:
        'Percentage of death claims due to accidental causes. Higher % may indicate occupational risk.',
    avgAge: 'Average age at death for all claims. Younger average indicates higher risk exposure.',
    investigationPercent:
        'Percentage of claims flagged for investigation. >10% warrants closer review.',

    // Actuarial
    lrRatio:
        'Loss Ratio — ratio of incurred claims to premium earned. <60% = profitable, >80% = unprofitable.',
    expectedMortality:
        'Expected deaths based on standard mortality tables for the group demographics.',
    actualVsExpected:
        'Ratio of actual deaths to expected deaths. >120% = adverse experience.',

    // Cause of Death
    naturalCauses:
        'Deaths from illness or natural causes. Typically 60-70% for office workers.',
    accidentalCauses:
        'Deaths from accidents (road, workplace, etc.). Higher in manufacturing/construction.',
    suicideCases:
        'Deaths by suicide. Early claims (<2 years) with suicide are typically excluded.',

    // Occupation Analysis
    occupationRisk:
        'Claims distribution by occupation class. Class III/IV have higher mortality risk.',

    // Risk Summary
    riskSummary:
        'Risk is scored across multiple factors:\n• Loss Ratio: >80% = +3, >60% = +1\n• Mortality Rate: >3.0 = +2, >2.0 = +1\n• Accidental %: >40% = +2, >25% = +1\n• Investigation %: >10% = +1\n• Early Claims: any = +1\n• Above FCL: any = +1\n\nScore ranges: LOW (0-2) | MODERATE (3-5) | HIGH (6+)',
    largeClaims:
        'Claims where Sum Assured exceeds Free Cover Limit. These required medical underwriting.',
}

// ============================================================================
// Risk Summary Types (reuse from GHI)
// ============================================================================

export interface IGTLRiskSummary {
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

export function computeGTLRiskSummary(
    result: IGTLClaimsAnalyticsResult
): IGTLRiskSummary {
    const { base, actuarial, riskIndicators } = result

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

    // --- Mortality Rate (claims per 1000 lives) ---
    const freq = base.claimFrequency
    let freqStatus: 'good' | 'warning' | 'danger' = 'good'
    if (freq > 3.0) {
        riskScore += 2
        freqStatus = 'danger'
        concerns.push(
            `Mortality rate ${freq.toFixed(2)} per mille exceeds industry norm (1.5-3.0)`
        )
    } else if (freq > 2.0) {
        riskScore += 1
        freqStatus = 'warning'
    }

    // --- ICR ---
    const icr = base.icr
    let icrStatus: 'good' | 'warning' | 'danger' = 'good'
    if (icr > 80) {
        riskScore += 3
        icrStatus = 'danger'
        concerns.push(`ICR at ${icr.toFixed(1)}% — high utilization`)
    } else if (icr > 60) {
        riskScore += 1
        icrStatus = 'warning'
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

    // --- Death claims (always present in GTL) ---
    if (actuarial.deathClaimCount > 0) {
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
    let level: IGTLRiskSummary['level']
    let color: IGTLRiskSummary['color']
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
                label: 'Mortality',
                value: `${freq.toFixed(2)}‰`,
                status: freqStatus,
            },
            {
                label: 'Claims',
                value: `${base.totalClaims}`,
                status: base.totalClaims > 10 ? 'warning' : 'good',
            },
        ],
        concerns: cappedConcerns,
    }
}
