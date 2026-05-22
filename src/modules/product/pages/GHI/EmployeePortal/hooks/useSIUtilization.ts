/**
 * useSIUtilization Hook
 *
 * Loads SI utilization data (mock), computes per-member breakdown,
 * and returns data with loading state.
 */
import { useState, useEffect, useMemo } from 'react'

import { logger } from '@/utils/logger'
import type { ISIUtilization } from '../../types/ghiEmployeePortal.types'

// ============================================================================
// Types
// ============================================================================

interface ISIUtilizationSummary {
    totalSI: number
    totalClaimed: number
    totalRemaining: number
    utilizationPercent: number
}

interface IUseSIUtilizationReturn {
    members: ISIUtilization[]
    summary: ISIUtilizationSummary
    isLoading: boolean
    expandedMemberId: string | null
    toggleMember: (memberId: string) => void
}

// ============================================================================
// Mock Data
// ============================================================================

const MOCK_UTILIZATION: ISIUtilization[] = [
    {
        memberId: 'MBR-100420001',
        memberName: 'Rajesh Kumar Sharma',
        totalSI: 500000,
        claimedAmount: 125000,
        remainingSI: 375000,
        utilizationPercent: 25,
        claims: [
            {
                claimId: 'CLM-20250801',
                date: '2025-08-15',
                amount: 75000,
                status: 'Settled',
            },
            {
                claimId: 'CLM-20251101',
                date: '2025-11-02',
                amount: 50000,
                status: 'Settled',
            },
        ],
    },
    {
        memberId: 'MBR-100420002',
        memberName: 'Priya Sharma',
        totalSI: 500000,
        claimedAmount: 45000,
        remainingSI: 455000,
        utilizationPercent: 9,
        claims: [
            {
                claimId: 'CLM-20251220',
                date: '2025-12-20',
                amount: 45000,
                status: 'Settled',
            },
        ],
    },
    {
        memberId: 'MBR-100420003',
        memberName: 'Arjun Sharma',
        totalSI: 500000,
        claimedAmount: 0,
        remainingSI: 500000,
        utilizationPercent: 0,
        claims: [],
    },
    {
        memberId: 'MBR-100420004',
        memberName: 'Ananya Sharma',
        totalSI: 500000,
        claimedAmount: 210000,
        remainingSI: 290000,
        utilizationPercent: 42,
        claims: [
            {
                claimId: 'CLM-20250605',
                date: '2025-06-05',
                amount: 85000,
                status: 'Settled',
            },
            {
                claimId: 'CLM-20250920',
                date: '2025-09-20',
                amount: 60000,
                status: 'Settled',
            },
            {
                claimId: 'CLM-20260110',
                date: '2026-01-10',
                amount: 65000,
                status: 'Approved',
            },
        ],
    },
]

// ============================================================================
// Hook
// ============================================================================

export function useSIUtilization(_groupId?: string): IUseSIUtilizationReturn {
    const [members, setMembers] = useState<ISIUtilization[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [expandedMemberId, setExpandedMemberId] = useState<string | null>(
        null
    )

    useEffect(() => {
        let cancelled = false

        async function loadUtilization() {
            setIsLoading(true)
            try {
                // Mock API delay
                await new Promise((resolve) => setTimeout(resolve, 800))

                if (!cancelled) {
                    setMembers(MOCK_UTILIZATION)
                }
            } catch (err) {
                logger.error(
                    'useSIUtilization',
                    'Failed to load SI utilization',
                    err
                )
                if (!cancelled) {
                    setMembers([])
                }
            } finally {
                if (!cancelled) setIsLoading(false)
            }
        }

        loadUtilization()
        return () => {
            cancelled = true
        }
    }, [_groupId])

    const summary = useMemo<ISIUtilizationSummary>(() => {
        const totalSI = members.reduce((sum, m) => sum + m.totalSI, 0)
        const totalClaimed = members.reduce(
            (sum, m) => sum + m.claimedAmount,
            0
        )
        const totalRemaining = totalSI - totalClaimed
        const utilizationPercent =
            totalSI > 0 ? Math.round((totalClaimed / totalSI) * 100) : 0
        return { totalSI, totalClaimed, totalRemaining, utilizationPercent }
    }, [members])

    const toggleMember = (memberId: string) => {
        setExpandedMemberId((prev) => (prev === memberId ? null : memberId))
    }

    return { members, summary, isLoading, expandedMemberId, toggleMember }
}
