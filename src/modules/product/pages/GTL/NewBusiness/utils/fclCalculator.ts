/**
 * GTL Free Cover Limit (FCL) Calculator
 * Pure functions for computing FCL and identifying above-FCL members.
 *
 * FCL determines the maximum Sum Assured per member that does not require
 * additional medical underwriting. Members with SA > FCL must provide
 * medical evidence for the excess amount.
 */
import { GTL_FCL_DEFAULTS } from '../../constants/gtl'
import type { IGTLMemberRecord } from '../../types/gtl.types'

// ============================================================================
// Types
// ============================================================================

/** Summary of FCL analysis across all members */
export interface IFCLSummary {
    fclAmount: number
    totalMembers: number
    aboveFCLCount: number
    aboveFCLTotalSA: number
    belowFCLTotalSA: number
}

// ============================================================================
// FCL Calculation
// ============================================================================

/**
 * Calculate Free Cover Limit based on group size.
 * Formula: (totalSA / memberCount) x multiplier
 * Falls back to group-size-based default if no multiplier provided.
 *
 * @param totalSA - Total Sum Assured across all members
 * @param memberCount - Number of members in the group
 * @param multiplier - Optional multiplier (typically 1-3x). If not provided, uses group-size defaults.
 * @returns FCL amount rounded to the nearest integer
 */
export function calculateFCL(
    totalSA: number,
    memberCount: number,
    multiplier?: number
): number {
    if (memberCount <= 0) return 0

    if (multiplier !== undefined && multiplier > 0) {
        const avgSA = totalSA / memberCount
        return Math.round(avgSA * multiplier)
    }

    // Use group-size-based defaults
    return getDefaultFCL(memberCount)
}

/**
 * Get all members whose Sum Assured exceeds the Free Cover Limit.
 */
export function getAboveFCLMembers(
    members: IGTLMemberRecord[],
    fcl: number
): IGTLMemberRecord[] {
    if (fcl <= 0) return []
    return members.filter((m) => m.sumAssured > fcl)
}

/**
 * Get count of members whose Sum Assured exceeds the Free Cover Limit.
 */
export function getAboveFCLCount(
    members: IGTLMemberRecord[],
    fcl: number
): number {
    if (fcl <= 0) return 0
    return members.reduce((count, m) => count + (m.sumAssured > fcl ? 1 : 0), 0)
}

/**
 * Compute a full FCL summary for a member group.
 * Splits members into above-FCL and below-FCL buckets with SA totals.
 */
export function getFCLSummary(
    members: IGTLMemberRecord[],
    fcl: number
): IFCLSummary {
    let aboveFCLCount = 0
    let aboveFCLTotalSA = 0
    let belowFCLTotalSA = 0

    for (const member of members) {
        if (fcl > 0 && member.sumAssured > fcl) {
            aboveFCLCount += 1
            aboveFCLTotalSA += member.sumAssured
        } else {
            belowFCLTotalSA += member.sumAssured
        }
    }

    return {
        fclAmount: fcl,
        totalMembers: members.length,
        aboveFCLCount,
        aboveFCLTotalSA,
        belowFCLTotalSA,
    }
}

// ============================================================================
// Internal Helpers
// ============================================================================

/**
 * Get default FCL based on group size.
 * Uses thresholds from GTL_FCL_DEFAULTS.
 */
function getDefaultFCL(memberCount: number): number {
    if (memberCount >= 2000) return GTL_FCL_DEFAULTS.ENTERPRISE_GROUP
    if (memberCount >= 500) return GTL_FCL_DEFAULTS.LARGE_GROUP
    if (memberCount >= 100) return GTL_FCL_DEFAULTS.MEDIUM_GROUP
    return GTL_FCL_DEFAULTS.SMALL_GROUP
}
