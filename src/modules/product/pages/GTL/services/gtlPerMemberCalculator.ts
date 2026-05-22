/**
 * GTL Per-Member Premium Calculator
 * Actuarial per-member calculation with 7-component premium breakdown:
 *   1. Insurance cost (retained)
 *   2. Reinsurance cost (ceded)
 *   3. Fixed cost (proportional allocation)
 *   4. Per-member expense
 *   5. Stamp duty
 *   6. UW cost (above-FCL only)
 *   7. Commission loading
 */
import { logger } from '@/utils/logger'

import type {
    IGTLEnhancedPremiumSummary,
    IGTLMemberPremiumDetail,
    IGTLPricingConfig,
    IGTLRateTableSet,
    IGTLRiderConfig,
    IGTLMemberRecord,
    IGTLDemographyRow,
} from '../types/gtl.types'

import { lookupDeathRate, lookupRiderRate } from './gtlRateTableService'

// ============================================================================
// Input Interface
// ============================================================================

/** Input for per-member premium calculation */
export interface IPerMemberCalcInput {
    members: IGTLMemberRecord[]
    rateTable: IGTLRateTableSet
    pricingConfig: IGTLPricingConfig
    riders: Record<string, IGTLRiderConfig>
    freeCoverLimit?: number
}

// ============================================================================
// Constants
// ============================================================================

/** Standard age bands for demography aggregation */
const STANDARD_AGE_BANDS: Array<{ fromAge: number; toAge: number }> = [
    { fromAge: 18, toAge: 25 },
    { fromAge: 26, toAge: 35 },
    { fromAge: 36, toAge: 45 },
    { fromAge: 46, toAge: 55 },
    { fromAge: 56, toAge: 60 },
    { fromAge: 61, toAge: 65 },
]

// ============================================================================
// Helper: Reinsurance Split
// ============================================================================

/**
 * Calculate simple surplus reinsurance split.
 * Retain up to the retention limit, cede the rest.
 */
export function calculateReinsuranceSplit(
    memberSA: number,
    retentionLimit: number
): { retainedSA: number; cededSA: number } {
    const retainedSA = Math.min(memberSA, retentionLimit)
    const cededSA = Math.max(0, memberSA - retentionLimit)
    return { retainedSA, cededSA }
}

// ============================================================================
// Helper: FCL Member Identification
// ============================================================================

/**
 * Split members into above-FCL and below-FCL groups.
 */
export function identifyFCLMembers(
    members: IGTLMemberRecord[],
    fcl: number
): { above: IGTLMemberRecord[]; below: IGTLMemberRecord[] } {
    const above: IGTLMemberRecord[] = []
    const below: IGTLMemberRecord[] = []
    for (const member of members) {
        if (member.sumAssured > fcl) {
            above.push(member)
        } else {
            below.push(member)
        }
    }
    return { above, below }
}

// ============================================================================
// Helper: Demography Aggregation
// ============================================================================

/**
 * Auto-generate age-band summary from member list using standard age bands.
 */
export function aggregateDemographyFromMembers(
    members: IGTLMemberRecord[]
): IGTLDemographyRow[] {
    const bandMap = new Map<
        string,
        { fromAge: number; toAge: number; totalSA: number; count: number }
    >()

    // Initialize all standard bands
    for (const band of STANDARD_AGE_BANDS) {
        const key = `${band.fromAge}-${band.toAge}`
        bandMap.set(key, {
            fromAge: band.fromAge,
            toAge: band.toAge,
            totalSA: 0,
            count: 0,
        })
    }

    for (const member of members) {
        const age = member.age
        let matched = false
        for (const band of STANDARD_AGE_BANDS) {
            if (age >= band.fromAge && age <= band.toAge) {
                const key = `${band.fromAge}-${band.toAge}`
                const entry = bandMap.get(key)
                if (entry) {
                    entry.totalSA += member.sumAssured
                    entry.count += 1
                }
                matched = true
                break
            }
        }
        if (!matched) {
            // Members outside standard bands — add to last band if older, first if younger
            if (age > 65) {
                const key = '61-65'
                const entry = bandMap.get(key)
                if (entry) {
                    entry.totalSA += member.sumAssured
                    entry.count += 1
                }
            } else if (age < 18) {
                const key = '18-25'
                const entry = bandMap.get(key)
                if (entry) {
                    entry.totalSA += member.sumAssured
                    entry.count += 1
                }
            }
        }
    }

    // Convert to demography rows, only include bands with members
    const rows: IGTLDemographyRow[] = []
    for (const [, entry] of bandMap) {
        if (entry.count > 0) {
            rows.push({
                fromAge: entry.fromAge,
                toAge: entry.toAge,
                sumAssured:
                    entry.count > 0
                        ? Math.round(entry.totalSA / entry.count)
                        : 0,
                countOfMembers: entry.count,
            })
        }
    }

    return rows
}

// ============================================================================
// Helper: Normalize Gender
// ============================================================================

/**
 * Normalize member gender to rate table gender format.
 * Maps MALE -> M, FEMALE -> F. Defaults to M for unknown values.
 */
function normalizeGender(gender: string): 'M' | 'F' {
    const upper = gender.toUpperCase()
    if (upper === 'F' || upper === 'FEMALE') return 'F'
    return 'M'
}

// ============================================================================
// Single Member Premium Calculation
// ============================================================================

/**
 * Calculate premium for a single member using the 7-component formula.
 *
 * Components:
 *   1. insuranceCost = insurerRate * retainedSA / 1000 * EMR
 *   2. reinsuranceCost = reinsurerRate * cededSA / 1000 * riLoading
 *   3. fixedCost = fixedCostPerPolicy * (memberSA / totalSA)
 *   4. perMemberExpense = perMemberExpenseAmount (waived for CLASS5)
 *   5. stampDuty = stampDutyRate * memberSA / 1000
 *   6. uwCost = isAboveFCL ? uwCostPerFCLMember : 0
 *   7. commissionLoading = subtotal / (1 - commissionPercent/100) - subtotal
 *
 * totalPremium = subtotal + commissionLoading
 */
export function calculateSingleMemberPremium(
    member: IGTLMemberRecord,
    rateTable: IGTLRateTableSet,
    config: IGTLPricingConfig,
    riders: Record<string, IGTLRiderConfig>,
    freeCoverLimit?: number,
    totalSA?: number
): IGTLMemberPremiumDetail {
    const gender = normalizeGender(member.gender)
    const isAboveFCL =
        freeCoverLimit != null ? member.sumAssured > freeCoverLimit : false

    // 1. Reinsurance split
    const { retainedSA, cededSA } = calculateReinsuranceSplit(
        member.sumAssured,
        config.retentionLimit
    )

    // 2. Death rate lookup
    const { insurerRate, reinsurerRate } = lookupDeathRate(rateTable, {
        age: member.age,
        gender,
        occClass: member.occupationClass,
        sumAssured: member.sumAssured,
        benefitOption: config.benefitOption,
    })

    // 3. Compute 7 premium components
    const insuranceCost = ((insurerRate * retainedSA) / 1000) * config.emr
    const reinsuranceCost =
        ((reinsurerRate * cededSA) / 1000) * config.riLoading

    const effectiveTotalSA =
        totalSA && totalSA > 0 ? totalSA : member.sumAssured
    const fixedCost =
        config.fixedCostPerPolicy * (member.sumAssured / effectiveTotalSA)

    const perMemberExpense =
        member.occupationClass === 'CLASS5' ? 0 : config.perMemberExpense
    const stampDuty = (config.stampDutyRate * member.sumAssured) / 1000
    const uwCost = isAboveFCL ? config.uwCostPerFCLMember : 0

    const subtotal =
        insuranceCost +
        reinsuranceCost +
        fixedCost +
        perMemberExpense +
        stampDuty +
        uwCost

    // Commission loading: subtotal / (1 - commission%) - subtotal
    const commissionFactor = config.commissionPercent / 100
    const commissionLoading =
        commissionFactor < 1 ? subtotal / (1 - commissionFactor) - subtotal : 0

    const totalPremium = subtotal + commissionLoading

    // 4. Compute rider premiums
    const riderPremiums: Record<string, number> = {}
    for (const [code, riderConfig] of Object.entries(riders)) {
        if (!riderConfig.enabled) continue
        if (code === 'BASEGTL') continue // Base is not a rider

        const riderRate = lookupRiderRate(rateTable, code, {
            age: member.age,
            gender,
            occClass: member.occupationClass,
        })

        if (riderRate <= 0) continue

        // Rider SA: linked to base -> use member SA, else use rider's configured SA
        const riderSA = riderConfig.linkedToBase
            ? member.sumAssured
            : riderConfig.sumAssured || 0

        const riderPremium = (riderRate * riderSA) / 1000
        riderPremiums[code] = Math.round(riderPremium * 100) / 100
    }

    return {
        employeeId: member.employeeId,
        name: member.insuredName,
        age: member.age,
        gender,
        occupationClass: member.occupationClass,
        sumAssured: member.sumAssured,
        retainedSA,
        cededSA,
        isAboveFCL,
        insuranceCost: Math.round(insuranceCost * 100) / 100,
        reinsuranceCost: Math.round(reinsuranceCost * 100) / 100,
        fixedCost: Math.round(fixedCost * 100) / 100,
        perMemberExpense: Math.round(perMemberExpense * 100) / 100,
        stampDuty: Math.round(stampDuty * 100) / 100,
        uwCost: Math.round(uwCost * 100) / 100,
        commissionLoading: Math.round(commissionLoading * 100) / 100,
        totalPremium: Math.round(totalPremium * 100) / 100,
        riderPremiums,
    }
}

// ============================================================================
// Main: Per-Member Premium Calculation
// ============================================================================

/**
 * Build a zeroed-out enhanced premium summary (used as fallback on error).
 */
function buildZeroedSummary(): IGTLEnhancedPremiumSummary {
    return {
        totalLives: 0,
        totalSA: 0,
        totalRetainedSA: 0,
        totalCededSA: 0,
        avgSAPerMember: 0,
        insuranceCost: 0,
        reinsuranceCost: 0,
        fixedCost: 0,
        perMemberExpense: 0,
        stampDuty: 0,
        uwCost: 0,
        commissionLoading: 0,
        netPremium: 0,
        gstAmount: 0,
        totalPremium: 0,
        ratePerMille: 0,
        ratePerMilleInclGST: 0,
        riderTotals: [],
        memberPremiums: [],
        membersAboveFCL: 0,
        totalAboveFCLSA: 0,
    }
}

/**
 * Main per-member premium calculation engine.
 * For each member: calculates reinsurance split, looks up rates, computes 7 components
 * and rider premiums. Then aggregates all members into a summary.
 */
export function calculatePerMemberPremium(
    input: IPerMemberCalcInput
): IGTLEnhancedPremiumSummary {
    try {
        const { members, rateTable, pricingConfig, riders, freeCoverLimit } =
            input

        if (!members || members.length === 0) {
            logger.warn(
                'GTLPerMemberCalc',
                'No members provided for calculation'
            )
            return buildZeroedSummary()
        }

        // Pre-compute total SA for proportional fixed cost allocation
        let totalSA = 0
        for (const member of members) {
            totalSA += member.sumAssured
        }

        // Calculate premium for each member
        const memberPremiums: IGTLMemberPremiumDetail[] = []
        for (const member of members) {
            const detail = calculateSingleMemberPremium(
                member,
                rateTable,
                pricingConfig,
                riders,
                freeCoverLimit,
                totalSA
            )
            memberPremiums.push(detail)
        }

        // Aggregate totals
        let aggInsuranceCost = 0
        let aggReinsuranceCost = 0
        let aggFixedCost = 0
        let aggPerMemberExpense = 0
        let aggStampDuty = 0
        let aggUwCost = 0
        let aggCommissionLoading = 0
        let aggTotalPremium = 0
        let aggRetainedSA = 0
        let aggCededSA = 0
        let membersAboveFCLCount = 0
        let totalAboveFCLSA = 0

        // Track rider totals across members
        const riderTotalMap = new Map<string, number>()

        for (const mp of memberPremiums) {
            aggInsuranceCost += mp.insuranceCost
            aggReinsuranceCost += mp.reinsuranceCost
            aggFixedCost += mp.fixedCost
            aggPerMemberExpense += mp.perMemberExpense
            aggStampDuty += mp.stampDuty
            aggUwCost += mp.uwCost
            aggCommissionLoading += mp.commissionLoading
            aggTotalPremium += mp.totalPremium
            aggRetainedSA += mp.retainedSA
            aggCededSA += mp.cededSA

            if (mp.isAboveFCL) {
                membersAboveFCLCount += 1
                totalAboveFCLSA += mp.sumAssured
            }

            // Aggregate rider premiums
            for (const [riderCode, riderPremium] of Object.entries(
                mp.riderPremiums
            )) {
                const current = riderTotalMap.get(riderCode) || 0
                riderTotalMap.set(riderCode, current + riderPremium)
            }
        }

        // Add rider totals to the aggregated premium
        let totalRiderPremium = 0
        for (const [, riderTotal] of riderTotalMap) {
            totalRiderPremium += riderTotal
        }

        // Net premium = base components + rider totals
        const netPremium = aggTotalPremium + totalRiderPremium
        const gstAmount = netPremium * pricingConfig.gstRate
        const grandTotal = netPremium + gstAmount

        // Build rider totals array
        const riderTotals: IGTLEnhancedPremiumSummary['riderTotals'] = []
        for (const [code, total] of riderTotalMap) {
            const riderConfig = riders[code]
            riderTotals.push({
                riderCode: code,
                riderName: riderConfig?.name || code,
                premium: Math.round(total),
            })
        }

        const totalLives = members.length
        const avgSAPerMember =
            totalLives > 0 ? Math.round(totalSA / totalLives) : 0
        const ratePerMille =
            totalSA > 0
                ? Math.round((netPremium / totalSA) * 1000 * 100) / 100
                : 0
        const ratePerMilleInclGST =
            totalSA > 0
                ? Math.round((grandTotal / totalSA) * 1000 * 100) / 100
                : 0

        return {
            totalLives,
            totalSA,
            totalRetainedSA: Math.round(aggRetainedSA),
            totalCededSA: Math.round(aggCededSA),
            avgSAPerMember,
            insuranceCost: Math.round(aggInsuranceCost),
            reinsuranceCost: Math.round(aggReinsuranceCost),
            fixedCost: Math.round(aggFixedCost),
            perMemberExpense: Math.round(aggPerMemberExpense),
            stampDuty: Math.round(aggStampDuty),
            uwCost: Math.round(aggUwCost),
            commissionLoading: Math.round(aggCommissionLoading),
            netPremium: Math.round(netPremium),
            gstAmount: Math.round(gstAmount),
            totalPremium: Math.round(grandTotal),
            ratePerMille,
            ratePerMilleInclGST,
            riderTotals,
            memberPremiums,
            membersAboveFCL: membersAboveFCLCount,
            totalAboveFCLSA: Math.round(totalAboveFCLSA),
        }
    } catch (error) {
        logger.error(
            'GTLPerMemberCalc',
            'Per-member premium calculation failed',
            error
        )
        return buildZeroedSummary()
    }
}
