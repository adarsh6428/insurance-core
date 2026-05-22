/**
 * GTL Frontend Premium Calculator
 * Rate per mille based premium calculation with occupation and age-band adjustments
 * Backend EVALUATE_BI is the fallback — this provides instant frontend calculation
 */
import { logger } from '@/utils/logger'

import type { IGTLDemographyRow, IGTLRiderConfig } from '../types/gtl.types'

export interface IGTLPremiumCalcInput {
    demography: IGTLDemographyRow[]
    baseRatePerMille: number
    riders: Record<string, IGTLRiderConfig>
    occupationLoadingPercent?: number
    groupSizeDiscountPercent?: number
    experienceLoadingPercent?: number
    gstRate?: number
}

export interface IGTLPremiumCalcResult {
    basePremium: number
    riderPremiums: Record<string, number>
    totalRiderPremium: number
    occupationLoading: number
    groupSizeDiscount: number
    experienceLoading: number
    netPremium: number
    gstAmount: number
    finalPremium: number
    totalSA: number
    totalLives: number
    effectiveRatePerMille: number
}

/** Default GST rate for life insurance */
const DEFAULT_GST_RATE = 0.18

/**
 * Calculate GTL premium using rate-per-mille method
 * Premium = (Total SA / 1000) x Rate per Mille x (1 + loadings) x (1 + GST)
 */
export function calculateGTLPremium(
    input: IGTLPremiumCalcInput
): IGTLPremiumCalcResult {
    try {
        const {
            demography,
            baseRatePerMille,
            riders,
            occupationLoadingPercent = 0,
            groupSizeDiscountPercent = 0,
            experienceLoadingPercent = 0,
            gstRate = DEFAULT_GST_RATE,
        } = input

        // Calculate total SA and lives from demography
        let totalSA = 0
        let totalLives = 0
        for (const row of demography) {
            totalSA += row.sumAssured * row.countOfMembers
            totalLives += row.countOfMembers
        }

        // Base premium: (Total SA / 1000) x Rate per Mille
        const basePremium = (totalSA / 1000) * baseRatePerMille

        // Calculate rider premiums
        const riderPremiums: Record<string, number> = {}
        let totalRiderPremium = 0

        for (const [code, config] of Object.entries(riders)) {
            if (!config.enabled || !config.ratePerMille) continue
            const riderSA = config.linkedToBase
                ? totalSA
                : (config.sumAssured || 0) * totalLives
            const riderPremium = (riderSA / 1000) * config.ratePerMille
            riderPremiums[code] = Math.round(riderPremium)
            totalRiderPremium += riderPremium
        }

        // Apply loadings and discounts
        const subtotal = basePremium + totalRiderPremium
        const occupationLoading = subtotal * (occupationLoadingPercent / 100)
        const groupSizeDiscount = subtotal * (groupSizeDiscountPercent / 100)
        const experienceLoading = subtotal * (experienceLoadingPercent / 100)

        const netPremium =
            subtotal + occupationLoading - groupSizeDiscount + experienceLoading
        const gstAmount = netPremium * gstRate
        const finalPremium = netPremium + gstAmount
        const effectiveRatePerMille =
            totalSA > 0 ? (netPremium / totalSA) * 1000 : 0

        return {
            basePremium: Math.round(basePremium),
            riderPremiums,
            totalRiderPremium: Math.round(totalRiderPremium),
            occupationLoading: Math.round(occupationLoading),
            groupSizeDiscount: Math.round(groupSizeDiscount),
            experienceLoading: Math.round(experienceLoading),
            netPremium: Math.round(netPremium),
            gstAmount: Math.round(gstAmount),
            finalPremium: Math.round(finalPremium),
            totalSA,
            totalLives,
            effectiveRatePerMille:
                Math.round(effectiveRatePerMille * 100) / 100,
        }
    } catch (error) {
        logger.error('GTL premium calculation failed', error)
        return {
            basePremium: 0,
            riderPremiums: {},
            totalRiderPremium: 0,
            occupationLoading: 0,
            groupSizeDiscount: 0,
            experienceLoading: 0,
            netPremium: 0,
            gstAmount: 0,
            finalPremium: 0,
            totalSA: 0,
            totalLives: 0,
            effectiveRatePerMille: 0,
        }
    }
}

// ============================================================================
// V2 Premium Calculator — Per-Member Delegation
// ============================================================================

import { calculatePerMemberPremium } from './gtlPerMemberCalculator'
import type { IPerMemberCalcInput } from './gtlPerMemberCalculator'

/**
 * V2 premium calculator — delegates to per-member calculator when member data + rate table available,
 * falls back to existing rate-per-mille calculator.
 */
export function calculateGTLPremiumV2(
    input: IGTLPremiumCalcInput,
    perMemberInput?: IPerMemberCalcInput
): IGTLPremiumCalcResult | ReturnType<typeof calculatePerMemberPremium> {
    if (
        perMemberInput &&
        perMemberInput.members.length > 0 &&
        perMemberInput.rateTable
    ) {
        return calculatePerMemberPremium(perMemberInput)
    }
    return calculateGTLPremium(input)
}
