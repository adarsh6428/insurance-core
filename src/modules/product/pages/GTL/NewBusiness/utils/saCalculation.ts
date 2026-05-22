/**
 * GTL Sum Assured Calculation Utilities
 * Pure functions for computing Sum Assured based on SA type:
 * - Flat: Same SA for all members
 * - Graded: SA by age-band or designation band
 * - Multiple of Salary: SA = salary x multiplier (e.g., 3x CTC)
 */
import { logger } from '@/utils/logger'

import { GTL_SA_TYPES, GTL_AGE_BANDS } from '../../constants/gtl'
import type { IGTLMemberRecord } from '../../types/gtl.types'

// ============================================================================
// Types
// ============================================================================

/** Parameters for SA calculation */
export interface ISACalcParams {
    /** Flat SA amount — used when saType is FLAT */
    flatSA?: number
    /** Salary multiplier — used when saType is MULTIPLESAL */
    salaryMultiplier?: number
    /** Graded SA bands — used when saType is GRADED */
    gradedBands?: ISABand[]
    /** Minimum SA floor */
    minSA?: number
    /** Maximum SA cap */
    maxSA?: number
}

/** A single SA band for graded SA */
export interface ISABand {
    fromAge: number
    toAge: number
    sumAssured: number
    designation?: string
    grade?: string
    memberCount?: number
}

/** Full SA configuration for validation */
export interface ISAConfig {
    saType: string
    params: ISACalcParams
    memberCount: number
}

// ============================================================================
// SA Calculation
// ============================================================================

/**
 * Calculate Sum Assured for a single member based on SA type.
 * - FLAT: returns flatSA
 * - GRADED: matches member age to graded bands
 * - MULTIPLESAL: salary x multiplier
 *
 * Result is clamped to [minSA, maxSA] if provided.
 */
export function calculateSA(
    saType: string,
    params: ISACalcParams,
    member?: {
        age?: number
        salary?: number
        designation?: string
        grade?: string
    }
): number {
    let sa = 0

    switch (saType) {
        case GTL_SA_TYPES.FLAT: {
            sa = params.flatSA || 0
            break
        }
        case GTL_SA_TYPES.GRADED: {
            if (!member?.age || !params.gradedBands?.length) {
                sa = 0
                break
            }
            const matchedBand = params.gradedBands.find((band) => {
                const ageMatch =
                    member.age! >= band.fromAge && member.age! <= band.toAge
                if (band.designation && member.designation) {
                    return ageMatch && band.designation === member.designation
                }
                if (band.grade && member.grade) {
                    return ageMatch && band.grade === member.grade
                }
                return ageMatch
            })
            sa = matchedBand?.sumAssured || 0
            break
        }
        case GTL_SA_TYPES.MULTIPLE_OF_SALARY: {
            const salary = member?.salary || 0
            const multiplier = params.salaryMultiplier || 1
            sa = salary * multiplier
            break
        }
        default:
            logger.warn('SACalculation', `Unknown SA type: ${saType}`)
            sa = 0
    }

    // Apply min/max clamping
    if (params.minSA && sa > 0 && sa < params.minSA) {
        sa = params.minSA
    }
    if (params.maxSA && sa > params.maxSA) {
        sa = params.maxSA
    }

    return Math.round(sa)
}

/**
 * Calculate total Sum Assured across all members.
 */
export function calculateTotalSA(
    members: IGTLMemberRecord[],
    saType: string,
    params: ISACalcParams
): number {
    let totalSA = 0

    for (const member of members) {
        const sa = calculateSA(saType, params, {
            age: member.age,
            salary: member.salary,
            designation: member.designation,
            grade: member.grade,
        })
        totalSA += sa
    }

    return totalSA
}

/**
 * Generate SA bands from members based on SA type.
 * - FLAT: single band with flat SA for all members
 * - GRADED: returns configured graded bands with member counts
 * - MULTIPLESAL: groups members by age band with computed SA
 */
export function getSABands(
    saType: string,
    members: IGTLMemberRecord[],
    params?: ISACalcParams
): ISABand[] {
    if (members.length === 0) return []

    switch (saType) {
        case GTL_SA_TYPES.FLAT: {
            const sa = params?.flatSA || (members[0]?.sumAssured ?? 0)
            return [
                {
                    fromAge: 18,
                    toAge: 65,
                    sumAssured: sa,
                    memberCount: members.length,
                },
            ]
        }
        case GTL_SA_TYPES.GRADED: {
            if (params?.gradedBands?.length) {
                return params.gradedBands.map((band) => ({
                    ...band,
                    memberCount: members.filter(
                        (m) => m.age >= band.fromAge && m.age <= band.toAge
                    ).length,
                }))
            }
            // Fall through to age-band grouping
            return groupMembersByAgeBand(members)
        }
        case GTL_SA_TYPES.MULTIPLE_OF_SALARY: {
            return groupMembersByAgeBand(members)
        }
        default:
            return groupMembersByAgeBand(members)
    }
}

/**
 * Validate SA configuration and return list of error messages.
 * Returns empty array if configuration is valid.
 */
export function validateSAConfig(config: ISAConfig): string[] {
    const errors: string[] = []
    const { saType, params, memberCount } = config

    if (!saType) {
        errors.push('SA type is required')
        return errors
    }

    if (memberCount <= 0) {
        errors.push('At least one member is required for SA calculation')
    }

    switch (saType) {
        case GTL_SA_TYPES.FLAT: {
            if (!params.flatSA || params.flatSA <= 0) {
                errors.push('Flat Sum Assured amount must be greater than zero')
            }
            break
        }
        case GTL_SA_TYPES.GRADED: {
            if (!params.gradedBands || params.gradedBands.length === 0) {
                errors.push('At least one graded SA band must be configured')
            } else {
                for (let i = 0; i < params.gradedBands.length; i++) {
                    const band = params.gradedBands[i]
                    if (band.fromAge > band.toAge) {
                        errors.push(
                            `Band ${i + 1}: From-age cannot exceed to-age`
                        )
                    }
                    if (band.sumAssured <= 0) {
                        errors.push(
                            `Band ${i + 1}: Sum Assured must be greater than zero`
                        )
                    }
                }
            }
            break
        }
        case GTL_SA_TYPES.MULTIPLE_OF_SALARY: {
            if (!params.salaryMultiplier || params.salaryMultiplier <= 0) {
                errors.push('Salary multiplier must be greater than zero')
            }
            break
        }
        default:
            errors.push(`Unknown SA type: ${saType}`)
    }

    if (params.minSA && params.maxSA && params.minSA > params.maxSA) {
        errors.push('Minimum SA cannot exceed maximum SA')
    }

    return errors
}

// ============================================================================
// Internal Helpers
// ============================================================================

/** Group members into default age bands with computed SA per band */
function groupMembersByAgeBand(members: IGTLMemberRecord[]): ISABand[] {
    return GTL_AGE_BANDS.map((band) => {
        const bandMembers = members.filter(
            (m) => m.age >= band.fromAge && m.age <= band.toAge
        )
        const totalSA = bandMembers.reduce((sum, m) => sum + m.sumAssured, 0)
        const avgSA =
            bandMembers.length > 0
                ? Math.round(totalSA / bandMembers.length)
                : 0

        return {
            fromAge: band.fromAge,
            toAge: band.toAge,
            sumAssured: avgSA,
            memberCount: bandMembers.length,
        }
    }).filter((band) => band.memberCount > 0)
}
