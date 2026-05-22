import { useMemo, useCallback } from 'react'

import { logger } from '@/utils/logger'

import { GTL_FCL_DEFAULTS } from '../constants/gtl'
import type { IGTLFCLResult, IGTLMemberRecord } from '../types/gtl.types'

// =============================================================================
// Types
// =============================================================================

interface IAboveFCLMember {
    employeeId: string
    insuredName: string
    sumAssured: number
    excessAmount: number
    medicalEvidenceStatus: string
}

interface IUseUWFCLDataReturn {
    fclAmount: number
    aboveFCLMembers: IAboveFCLMember[]
    aboveFCLCount: number
    belowFCLCount: number
    totalMembers: number
    medicalEvidenceStatus: {
        pending: number
        submitted: number
        approved: number
        rejected: number
    }
    fclResult: IGTLFCLResult | null
    computeFCL: (totalLives: number, freeCoverLimitOverride?: number) => number
}

// =============================================================================
// Helpers
// =============================================================================

function getDefaultFCL(totalLives: number): number {
    if (totalLives >= 2000) return GTL_FCL_DEFAULTS.ENTERPRISE_GROUP
    if (totalLives >= 500) return GTL_FCL_DEFAULTS.LARGE_GROUP
    if (totalLives >= 100) return GTL_FCL_DEFAULTS.MEDIUM_GROUP
    return GTL_FCL_DEFAULTS.SMALL_GROUP
}

function identifyAboveFCLMembers(
    members: IGTLMemberRecord[],
    freeCoverLimit: number
): IAboveFCLMember[] {
    const aboveFCL: IAboveFCLMember[] = []

    for (const member of members) {
        if (member.sumAssured > freeCoverLimit) {
            aboveFCL.push({
                employeeId: member.employeeId,
                insuredName: member.insuredName,
                sumAssured: member.sumAssured,
                excessAmount: member.sumAssured - freeCoverLimit,
                medicalEvidenceStatus:
                    member.medicalEvidenceStatus || 'PENDING',
            })
        }
    }

    return aboveFCL.sort((a, b) => b.excessAmount - a.excessAmount)
}

function countMedicalEvidenceStatuses(aboveFCLMembers: IAboveFCLMember[]): {
    pending: number
    submitted: number
    approved: number
    rejected: number
} {
    const counts = { pending: 0, submitted: 0, approved: 0, rejected: 0 }
    for (const member of aboveFCLMembers) {
        const status = member.medicalEvidenceStatus.toUpperCase()
        if (status === 'SUBMITTED') counts.submitted++
        else if (status === 'APPROVED') counts.approved++
        else if (status === 'REJECTED') counts.rejected++
        else counts.pending++
    }
    return counts
}

// =============================================================================
// Hook
// =============================================================================

export function useUWFCLData(
    members: IGTLMemberRecord[] | undefined,
    freeCoverLimitFromQuote: number | undefined,
    totalLives: number
): IUseUWFCLDataReturn {
    const fclAmount = useMemo<number>(() => {
        if (freeCoverLimitFromQuote && freeCoverLimitFromQuote > 0) {
            return freeCoverLimitFromQuote
        }
        return getDefaultFCL(totalLives)
    }, [freeCoverLimitFromQuote, totalLives])

    const aboveFCLMembers = useMemo<IAboveFCLMember[]>(() => {
        if (!members || members.length === 0) return []
        try {
            return identifyAboveFCLMembers(members, fclAmount)
        } catch (error) {
            logger.error(
                'useUWFCLData',
                'Failed to identify above-FCL members',
                error
            )
            return []
        }
    }, [members, fclAmount])

    const aboveFCLCount = aboveFCLMembers.length
    const totalMembers = members?.length || 0
    const belowFCLCount = totalMembers - aboveFCLCount

    const medicalEvidenceStatus = useMemo(
        () => countMedicalEvidenceStatuses(aboveFCLMembers),
        [aboveFCLMembers]
    )

    const fclResult = useMemo<IGTLFCLResult | null>(() => {
        if (!members) return null
        return {
            freeCoverLimit: fclAmount,
            totalMembers,
            membersAboveFCL: aboveFCLCount,
            membersBelowFCL: belowFCLCount,
            aboveFCLDetails: aboveFCLMembers.map((m) => ({
                employeeId: m.employeeId,
                insuredName: m.insuredName,
                sumAssured: m.sumAssured,
                excessAmount: m.excessAmount,
                medicalEvidenceStatus: m.medicalEvidenceStatus,
            })),
        }
    }, [
        members,
        fclAmount,
        totalMembers,
        aboveFCLCount,
        belowFCLCount,
        aboveFCLMembers,
    ])

    const computeFCL = useCallback(
        (lives: number, freeCoverLimitOverride?: number): number => {
            if (freeCoverLimitOverride && freeCoverLimitOverride > 0)
                return freeCoverLimitOverride
            return getDefaultFCL(lives)
        },
        []
    )

    return {
        fclAmount,
        aboveFCLMembers,
        aboveFCLCount,
        belowFCLCount,
        totalMembers,
        medicalEvidenceStatus,
        fclResult,
        computeFCL,
    }
}
