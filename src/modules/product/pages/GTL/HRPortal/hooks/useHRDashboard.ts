/**
 * useHRDashboard Hook (GTL)
 *
 * Loads aggregate data for the GTL HR dashboard view.
 * Uses mock data for development.
 */
import { useState, useEffect } from 'react'

import { logger } from '@/utils/logger'

// ============================================================================
// Types
// ============================================================================

interface IGTLHRDashboardStats {
    totalLives: number
    activeMembers: number
    totalSumAssured: number
    deathClaims: number
    policyNumber: string
    policyStartDate: string
    policyEndDate: string
    planName: string
    companyName: string
    insurerName: string
    premiumPerMille: number
    annualPremium: number
}

interface IGTLEndorsementEntry {
    endorsementId: string
    type: 'ADDITION' | 'DELETION' | 'CORRECTION'
    description: string
    date: string
    status: 'PENDING' | 'APPROVED' | 'REJECTED'
    membersAffected: number
}

interface IUseHRDashboardReturn {
    stats: IGTLHRDashboardStats | null
    recentEndorsements: IGTLEndorsementEntry[]
    isLoading: boolean
    error: string | null
}

// ============================================================================
// Mock Data
// ============================================================================

const MOCK_STATS: IGTLHRDashboardStats = {
    totalLives: 485,
    activeMembers: 472,
    totalSumAssured: 2425000000,
    deathClaims: 3,
    policyNumber: 'GTL/2025/MUM/00541',
    policyStartDate: '2025-04-01',
    policyEndDate: '2026-03-31',
    planName: 'GTL Gold - 3x CTC',
    companyName: 'Acme Corporation Pvt. Ltd.',
    insurerName: 'ICICI Prudential Life Insurance Company Ltd.',
    premiumPerMille: 1.85,
    annualPremium: 4486250,
}

const MOCK_ENDORSEMENTS: IGTLEndorsementEntry[] = [
    {
        endorsementId: 'END-GTL-001',
        type: 'ADDITION',
        description: 'New joinee addition - 8 members',
        date: '2026-02-15',
        status: 'APPROVED',
        membersAffected: 8,
    },
    {
        endorsementId: 'END-GTL-002',
        type: 'DELETION',
        description: 'Resignation deletion - 3 members',
        date: '2026-02-10',
        status: 'PENDING',
        membersAffected: 3,
    },
    {
        endorsementId: 'END-GTL-003',
        type: 'CORRECTION',
        description: 'Salary revision for 12 members',
        date: '2026-02-05',
        status: 'APPROVED',
        membersAffected: 12,
    },
    {
        endorsementId: 'END-GTL-004',
        type: 'ADDITION',
        description: 'Lateral hire batch - 5 members',
        date: '2026-01-20',
        status: 'APPROVED',
        membersAffected: 5,
    },
    {
        endorsementId: 'END-GTL-005',
        type: 'DELETION',
        description: 'Mid-term exit - 2 members',
        date: '2026-01-10',
        status: 'REJECTED',
        membersAffected: 2,
    },
]

// ============================================================================
// Hook
// ============================================================================

export function useHRDashboard(): IUseHRDashboardReturn {
    const [stats, setStats] = useState<IGTLHRDashboardStats | null>(null)
    const [recentEndorsements, setRecentEndorsements] = useState<
        IGTLEndorsementEntry[]
    >([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        let cancelled = false

        async function loadDashboard() {
            setIsLoading(true)
            setError(null)

            try {
                await new Promise((resolve) => setTimeout(resolve, 600))

                if (!cancelled) {
                    logger.info(
                        'useHRDashboard [GTL]',
                        'Using mock HR dashboard data for development'
                    )
                    setStats(MOCK_STATS)
                    setRecentEndorsements(MOCK_ENDORSEMENTS)
                }
            } catch (err) {
                logger.error(
                    'useHRDashboard [GTL]',
                    'Failed to load HR dashboard',
                    err
                )
                if (!cancelled) {
                    setStats(MOCK_STATS)
                    setRecentEndorsements(MOCK_ENDORSEMENTS)
                }
            } finally {
                if (!cancelled) setIsLoading(false)
            }
        }

        loadDashboard()
        return () => {
            cancelled = true
        }
    }, [])

    return { stats, recentEndorsements, isLoading, error }
}

export type { IGTLHRDashboardStats, IGTLEndorsementEntry }
