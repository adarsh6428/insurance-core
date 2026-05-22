/**
 * useHRDashboard Hook
 *
 * Loads aggregate data for the HR dashboard view.
 * Falls back to mock data for development.
 */
import { useState, useEffect } from 'react'

import { getQuotationAttribute } from '../../services/ghiQuotationService'
import { logger } from '@/utils/logger'

// ============================================================================
// Types
// ============================================================================

interface IHRDashboardStats {
    totalLives: number
    activeMembers: number
    premiumAmount: number
    claimsFiled: number
    policyNumber: string
    policyStartDate: string
    policyEndDate: string
    planName: string
    companyName: string
    insurerName: string
}

interface IEndorsementEntry {
    endorsementId: string
    type: 'ADDITION' | 'DELETION' | 'CORRECTION'
    description: string
    date: string
    status: 'PENDING' | 'APPROVED' | 'REJECTED'
    membersAffected: number
}

interface IUseHRDashboardReturn {
    stats: IHRDashboardStats | null
    recentEndorsements: IEndorsementEntry[]
    isLoading: boolean
    error: string | null
}

// ============================================================================
// Mock Data
// ============================================================================

const MOCK_STATS: IHRDashboardStats = {
    totalLives: 342,
    activeMembers: 328,
    premiumAmount: 4850000,
    claimsFiled: 47,
    policyNumber: 'GHI/2025/MUM/00872',
    policyStartDate: '2025-04-01',
    policyEndDate: '2026-03-31',
    planName: 'Gold Plus Family Floater',
    companyName: 'Acme Corporation Pvt. Ltd.',
    insurerName: 'ICICI Lombard General Insurance',
}

const MOCK_ENDORSEMENTS: IEndorsementEntry[] = [
    {
        endorsementId: 'END-001',
        type: 'ADDITION',
        description: 'New joinee addition - 3 members',
        date: '2026-02-15',
        status: 'APPROVED',
        membersAffected: 3,
    },
    {
        endorsementId: 'END-002',
        type: 'DELETION',
        description: 'Resignation deletion - 1 member',
        date: '2026-02-10',
        status: 'PENDING',
        membersAffected: 1,
    },
    {
        endorsementId: 'END-003',
        type: 'CORRECTION',
        description: 'DOB correction for 2 members',
        date: '2026-02-05',
        status: 'APPROVED',
        membersAffected: 2,
    },
    {
        endorsementId: 'END-004',
        type: 'ADDITION',
        description: 'New joinee batch - 5 members',
        date: '2026-01-20',
        status: 'APPROVED',
        membersAffected: 5,
    },
    {
        endorsementId: 'END-005',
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

export function useHRDashboard(
    groupId: string | undefined
): IUseHRDashboardReturn {
    const [stats, setStats] = useState<IHRDashboardStats | null>(null)
    const [recentEndorsements, setRecentEndorsements] = useState<
        IEndorsementEntry[]
    >([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        let cancelled = false

        async function loadDashboard() {
            setIsLoading(true)
            setError(null)

            try {
                if (groupId) {
                    const response = await getQuotationAttribute(groupId, [
                        'MEMBERDATA',
                    ])
                    const responseData = response?.data?.response
                    const attrs = Array.isArray(responseData)
                        ? responseData
                        : responseData &&
                            'quotationattributelist' in responseData
                          ? responseData.quotationattributelist
                          : []

                    if (attrs?.length) {
                        const memberAttr = attrs.find(
                            (a) => a.attributetype === 'MEMBERDATA'
                        )
                        if (memberAttr) {
                            const rawData = memberAttr.quotationdata
                            const parsed =
                                typeof rawData === 'string'
                                    ? JSON.parse(rawData)
                                    : rawData
                            if (
                                !cancelled &&
                                Array.isArray(parsed) &&
                                parsed.length > 0
                            ) {
                                // Derive stats from actual member data, fill gaps with mock
                                const derivedStats: IHRDashboardStats = {
                                    ...MOCK_STATS,
                                    totalLives: parsed.length,
                                    activeMembers: parsed.filter(
                                        (m: Record<string, unknown>) =>
                                            m.coverageStatus === 'ACTIVE'
                                    ).length,
                                }
                                setStats(derivedStats)
                                setRecentEndorsements(MOCK_ENDORSEMENTS)
                                setIsLoading(false)
                                return
                            }
                        }
                    }
                }

                // No real data available — use mock
                if (!cancelled) {
                    logger.info(
                        'useHRDashboard',
                        'Using mock HR dashboard data for development'
                    )
                    setStats(MOCK_STATS)
                    setRecentEndorsements(MOCK_ENDORSEMENTS)
                }
            } catch (err) {
                logger.error(
                    'useHRDashboard',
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
    }, [groupId])

    return { stats, recentEndorsements, isLoading, error }
}

export type { IHRDashboardStats, IEndorsementEntry }
