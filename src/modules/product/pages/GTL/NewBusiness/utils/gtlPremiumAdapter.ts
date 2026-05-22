/**
 * GTL Premium Adapter
 * Bridges GTL's EVALUATE_BI API response to frontend display formats.
 *
 * GTL backend returns premium data keyed by coverage code (BASEGTL, ADB, etc.)
 * within calcoutput.PR. This adapter parses that structure into GTLPremiumData
 * for the quote wizard UI and plan comparison.
 */
import { formatAmount } from '@/utils/formatters'
import { logger } from '@/utils/logger'

import { GTL_RIDER_CODES, GTL_RIDER_LABELS } from '../../constants/gtl'
import type {
    IGTLCalculationOutput,
    IGTLPlanVariant,
    IGTLSTPRule,
} from '../../types/gtl.types'

// ============================================================================
// Types
// ============================================================================

/** Parsed premium data from EVALUATE_BI response */
export interface IGTLPremiumData {
    basePremium: number
    riderPremiums: Array<{
        riderCode: string
        riderName: string
        premium: number
    }>
    totalRiderPremium: number
    loadings: {
        occupationLoading: number
        experienceLoading: number
        mortalityLoading: number
    }
    discounts: {
        groupSizeDiscount: number
        earlyBirdDiscount: number
    }
    netPremium: number
    gstAmount: number
    finalPremium: number
    ratePerMille: number
    mortalityRate: number
    occupationLoading: number
    totalSA: number
    totalLives: number
    rawResponse: Record<string, unknown>
}

/** A single row in a premium breakdown table */
export interface IPremiumBreakdownRow {
    label: string
    amount: number
    formattedAmount: string
    category: 'base' | 'rider' | 'loading' | 'discount' | 'tax' | 'total'
    isSubtotal?: boolean
}

/** Aggregated premium summary across multiple plans */
export interface IPremiumSummary {
    totalBasePremium: number
    totalRiderPremium: number
    totalLoadings: number
    totalDiscounts: number
    totalNetPremium: number
    totalGST: number
    totalFinalPremium: number
    planCount: number
    avgRatePerMille: number
    totalSA: number
    totalLives: number
}

/** Full calculation result including premium data and STP evaluation */
export interface IGTLPremiumCalculationResult {
    premiumData: IGTLPremiumData
    stpResult: 'PASS' | 'FAIL'
    stpFailedRules: IGTLSTPRule[]
}

// ============================================================================
// Response Parsing
// ============================================================================

/** Safely extract a numeric value from the nested PR output */
function getNumericValue(
    pr: Record<string, Record<string, unknown>>,
    section: string,
    field: string
): number {
    const raw = pr?.[section]?.[field]
    const parsed = parseFloat(String(raw ?? '0'))
    return isNaN(parsed) ? 0 : parsed
}

/**
 * Parse EVALUATE_BI response output into GTLPremiumData.
 * Extracts base premium, rider premiums, loadings, discounts, tax, and GTL-specific fields.
 */
export function parseGTLPremiumResponse(response: unknown): IGTLPremiumData {
    try {
        const calcOutput = response as IGTLCalculationOutput
        const pr = calcOutput?.PR

        if (!pr) {
            logger.error(
                'GTLPremiumAdapter',
                'GTL premium response missing PR data'
            )
            return createEmptyPremiumData()
        }

        // Base premium
        const basePremium = getNumericValue(
            pr,
            GTL_RIDER_CODES.BASE,
            'BASEGTL_PREMIUM'
        )
        const ratePerMille = getNumericValue(
            pr,
            GTL_RIDER_CODES.BASE,
            'BASEGTL_RATEPERMILLE'
        )
        const mortalityRate = getNumericValue(
            pr,
            GTL_RIDER_CODES.BASE,
            'BASEGTL_MORTALITYRATE'
        )

        // Rider premiums
        const riderCodes = [
            GTL_RIDER_CODES.ADB,
            GTL_RIDER_CODES.ATPD,
            GTL_RIDER_CODES.CI,
            GTL_RIDER_CODES.TI,
            GTL_RIDER_CODES.WOP,
            GTL_RIDER_CODES.SPOUSE_COVER,
            GTL_RIDER_CODES.CHILD_EDU,
        ]
        const riderPremiums: IGTLPremiumData['riderPremiums'] = []
        for (const code of riderCodes) {
            const premium = getNumericValue(pr, code, `${code}_PREMIUM`)
            if (premium > 0) {
                riderPremiums.push({
                    riderCode: code,
                    riderName: GTL_RIDER_LABELS[code] || code,
                    premium,
                })
            }
        }
        const totalRiderPremium = riderPremiums.reduce(
            (sum, r) => sum + r.premium,
            0
        )

        // Loadings
        const occupationLoading = getNumericValue(
            pr,
            'LOADING',
            'OCCUPATION_LOADING'
        )
        const experienceLoading = getNumericValue(
            pr,
            'LOADING',
            'EXPERIENCE_LOADING'
        )
        const mortalityLoading = getNumericValue(
            pr,
            'LOADING',
            'MORTALITY_LOADING'
        )

        // Discounts
        const groupSizeDiscount = getNumericValue(
            pr,
            'DISCOUNT',
            'GROUP_SIZE_DISCOUNT'
        )
        const earlyBirdDiscount = getNumericValue(
            pr,
            'DISCOUNT',
            'EARLY_BIRD_DISCOUNT'
        )

        // Tax
        const gstAmount =
            getNumericValue(pr, 'TAX', 'TAX_AMOUNT') ||
            Math.round((basePremium + totalRiderPremium) * 0.18)

        // Summary totals
        const totalSA = getNumericValue(pr, 'SUMMARY', 'TOTAL_SA')
        const totalLives = getNumericValue(pr, 'SUMMARY', 'TOTAL_LIVES')

        // Net and final
        const totalLoadings =
            occupationLoading + experienceLoading + mortalityLoading
        const totalDiscounts = groupSizeDiscount + earlyBirdDiscount
        const netPremium =
            basePremium + totalRiderPremium + totalLoadings - totalDiscounts
        const finalPremium =
            getNumericValue(pr, 'SUMMARY', 'FINAL_PREMIUM') ||
            netPremium + gstAmount

        return {
            basePremium,
            riderPremiums,
            totalRiderPremium,
            loadings: {
                occupationLoading,
                experienceLoading,
                mortalityLoading,
            },
            discounts: { groupSizeDiscount, earlyBirdDiscount },
            netPremium: Math.round(netPremium),
            gstAmount: Math.round(gstAmount),
            finalPremium: Math.round(finalPremium),
            ratePerMille,
            mortalityRate,
            occupationLoading,
            totalSA,
            totalLives,
            rawResponse: pr as Record<string, unknown>,
        }
    } catch (error) {
        logger.error(
            'GTLPremiumAdapter',
            'Failed to parse GTL premium response',
            error
        )
        return createEmptyPremiumData()
    }
}

// ============================================================================
// Formatting
// ============================================================================

/**
 * Format premium data into a breakdown table for display.
 * Returns rows grouped by category: base, riders, loadings, discounts, tax, totals.
 */
export function formatPremiumBreakdown(
    premium: IGTLPremiumData
): IPremiumBreakdownRow[] {
    const rows: IPremiumBreakdownRow[] = []

    // Base premium
    rows.push(createRow('Base GTL Premium', premium.basePremium, 'base'))

    // Rider premiums
    for (const rider of premium.riderPremiums) {
        rows.push(createRow(rider.riderName, rider.premium, 'rider'))
    }

    // Loadings (positive values)
    const { occupationLoading, experienceLoading, mortalityLoading } =
        premium.loadings
    if (occupationLoading > 0) {
        rows.push(createRow('Occupation Loading', occupationLoading, 'loading'))
    }
    if (experienceLoading > 0) {
        rows.push(createRow('Experience Loading', experienceLoading, 'loading'))
    }
    if (mortalityLoading > 0) {
        rows.push(createRow('Mortality Loading', mortalityLoading, 'loading'))
    }

    // Discounts (negative values for display)
    const { groupSizeDiscount, earlyBirdDiscount } = premium.discounts
    if (groupSizeDiscount > 0) {
        rows.push(
            createRow('Group Size Discount', -groupSizeDiscount, 'discount')
        )
    }
    if (earlyBirdDiscount > 0) {
        rows.push(
            createRow('Early Bird Discount', -earlyBirdDiscount, 'discount')
        )
    }

    // Net premium subtotal
    rows.push(createRow('Net Premium', premium.netPremium, 'total', true))

    // Tax
    rows.push(createRow('GST (18%)', premium.gstAmount, 'tax'))

    // Final premium
    rows.push(createRow('Total Premium', premium.finalPremium, 'total', true))

    return rows
}

// ============================================================================
// Summary Computation
// ============================================================================

/**
 * Compute aggregated premium summary across multiple plan variants.
 * Used for comparison views and group-level totals.
 */
export function computePremiumSummary(
    plans: IGTLPlanVariant[]
): IPremiumSummary {
    const summary: IPremiumSummary = {
        totalBasePremium: 0,
        totalRiderPremium: 0,
        totalLoadings: 0,
        totalDiscounts: 0,
        totalNetPremium: 0,
        totalGST: 0,
        totalFinalPremium: 0,
        planCount: 0,
        avgRatePerMille: 0,
        totalSA: 0,
        totalLives: 0,
    }

    let ratePerMilleSum = 0

    for (const plan of plans) {
        const pd = plan.premiumData
        if (!pd) continue

        summary.planCount += 1
        summary.totalBasePremium += pd.basePremium
        summary.totalRiderPremium += pd.totalRiderPremium
        summary.totalNetPremium += pd.netPremium
        summary.totalGST += pd.gstAmount
        summary.totalFinalPremium += pd.finalPremium
        summary.totalSA += pd.totalSA || 0
        summary.totalLives += pd.totalLives || 0
        ratePerMilleSum += pd.ratePerMille || 0
    }

    if (summary.planCount > 0) {
        summary.avgRatePerMille =
            Math.round((ratePerMilleSum / summary.planCount) * 100) / 100
    }

    return summary
}

// ============================================================================
// Helpers
// ============================================================================

function createRow(
    label: string,
    amount: number,
    category: IPremiumBreakdownRow['category'],
    isSubtotal?: boolean
): IPremiumBreakdownRow {
    return {
        label,
        amount,
        formattedAmount: formatAmount(amount),
        category,
        isSubtotal,
    }
}

function createEmptyPremiumData(): IGTLPremiumData {
    return {
        basePremium: 0,
        riderPremiums: [],
        totalRiderPremium: 0,
        loadings: {
            occupationLoading: 0,
            experienceLoading: 0,
            mortalityLoading: 0,
        },
        discounts: { groupSizeDiscount: 0, earlyBirdDiscount: 0 },
        netPremium: 0,
        gstAmount: 0,
        finalPremium: 0,
        ratePerMille: 0,
        mortalityRate: 0,
        occupationLoading: 0,
        totalSA: 0,
        totalLives: 0,
        rawResponse: {},
    }
}
