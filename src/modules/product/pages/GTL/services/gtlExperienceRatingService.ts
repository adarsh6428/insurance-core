/**
 * GTL Experience Rating Service
 * Renewal experience rating computation (ICR, mortality, credibility)
 */
import { logger } from '@/utils/logger'

export interface IGTLExperienceRatingInput {
    /** Previous year(s) premium paid */
    premiumPaid: number
    /** Previous year(s) claims paid */
    claimsPaid: number
    /** Outstanding claims */
    outstandingClaims: number
    /** Number of lives */
    lives: number
    /** Number of years of experience data */
    yearsOfData: number
    /** Total sum assured */
    totalSA: number
    /** Medical inflation rate (default 14%) */
    medicalInflation?: number
    /** Expense loading rate (default 18%) */
    expenseLoading?: number
}

export interface IGTLExperienceRatingResult {
    icr: number
    mortalityRate: number
    pureRiskPremium: number
    suggestedPremium: number
    credibilityFactor: number
    trendFactor: number
    claimFrequency: number
    avgClaimSize: number
    expectedLR: number
}

/** Default constants for GTL experience rating */
const DEFAULT_MORTALITY_INFLATION = 0.03
const DEFAULT_EXPENSE_LOADING = 0.18
const TREND_FACTOR = 0.03

/** Credibility factor based on group size */
function getCredibilityFactor(lives: number, years: number): number {
    const effectiveLives = lives * Math.min(years, 3)
    if (effectiveLives >= 5000) return 0.8
    if (effectiveLives >= 2000) return 0.6
    if (effectiveLives >= 500) return 0.4
    if (effectiveLives >= 100) return 0.25
    return 0.15
}

/** Compute experience rating for GTL renewal */
export function computeExperienceRating(
    input: IGTLExperienceRatingInput
): IGTLExperienceRatingResult {
    try {
        const {
            premiumPaid,
            claimsPaid,
            outstandingClaims,
            lives,
            yearsOfData,
            totalSA,
            medicalInflation = DEFAULT_MORTALITY_INFLATION,
            expenseLoading = DEFAULT_EXPENSE_LOADING,
        } = input

        const incurredClaims = claimsPaid + outstandingClaims
        const icr = premiumPaid > 0 ? (incurredClaims / premiumPaid) * 100 : 0
        const mortalityRate = lives > 0 ? (incurredClaims / totalSA) * 1000 : 0
        const claimFrequency = lives > 0 ? (incurredClaims / lives) * 1000 : 0
        const totalClaimEvents =
            claimsPaid > 0
                ? Math.max(1, Math.round((claimFrequency * lives) / 1000))
                : 0
        const avgClaimSize =
            totalClaimEvents > 0 ? incurredClaims / totalClaimEvents : 0

        const credibilityFactor = getCredibilityFactor(lives, yearsOfData)
        const ownExperience = lives > 0 ? incurredClaims / lives : 0
        const standardRate = totalSA > 0 ? (totalSA / lives / 1000) * 2.0 : 0 // Industry benchmark ~2.0 per mille

        const blendedCost =
            credibilityFactor * ownExperience +
            (1 - credibilityFactor) * standardRate
        const trendedCost = blendedCost * (1 + medicalInflation + TREND_FACTOR)
        const pureRiskPremium = trendedCost * lives
        const suggestedPremium = pureRiskPremium * (1 + expenseLoading)
        const expectedLR =
            suggestedPremium > 0
                ? (pureRiskPremium / suggestedPremium) * 100
                : 0

        return {
            icr: Math.round(icr * 100) / 100,
            mortalityRate: Math.round(mortalityRate * 100) / 100,
            pureRiskPremium: Math.round(pureRiskPremium),
            suggestedPremium: Math.round(suggestedPremium),
            credibilityFactor: Math.round(credibilityFactor * 100) / 100,
            trendFactor: TREND_FACTOR,
            claimFrequency: Math.round(claimFrequency * 100) / 100,
            avgClaimSize: Math.round(avgClaimSize),
            expectedLR: Math.round(expectedLR * 100) / 100,
        }
    } catch (error) {
        logger.error('GTL experience rating computation failed', error)
        return {
            icr: 0,
            mortalityRate: 0,
            pureRiskPremium: 0,
            suggestedPremium: 0,
            credibilityFactor: 0,
            trendFactor: TREND_FACTOR,
            claimFrequency: 0,
            avgClaimSize: 0,
            expectedLR: 0,
        }
    }
}
