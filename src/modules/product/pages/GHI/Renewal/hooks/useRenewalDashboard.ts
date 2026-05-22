/**
 * useRenewalDashboard - Loads renewal candidates and computes dashboard stats
 *
 * Groups policies by days-to-expiry bucket and derives summary metrics.
 */
import { useState, useEffect, useMemo, useCallback } from 'react'
import { getRenewalCandidates } from '../../services/ghiRenewalService'
import type { IRenewalCandidate } from '../../services/ghiRenewalService'

// ============================================================================
// Types
// ============================================================================

export interface IRenewalSummary {
    totalPolicies: number
    dueThisMonth: number
    totalPremiumAtRisk: number
}

export interface IRenewalBuckets {
    urgent: IRenewalCandidate[]
    warning: IRenewalCandidate[]
    upcoming: IRenewalCandidate[]
}

interface IUseRenewalDashboardReturn {
    isLoading: boolean
    candidates: IRenewalCandidate[]
    buckets: IRenewalBuckets
    summary: IRenewalSummary
    activeTab: 'urgent' | 'warning' | 'upcoming'
    setActiveTab: (tab: 'urgent' | 'warning' | 'upcoming') => void
    refresh: () => void
}

// ============================================================================
// Hook
// ============================================================================

export function useRenewalDashboard(): IUseRenewalDashboardReturn {
    const [isLoading, setIsLoading] = useState(true)
    const [candidates, setCandidates] = useState<IRenewalCandidate[]>([])
    const [activeTab, setActiveTab] = useState<
        'urgent' | 'warning' | 'upcoming'
    >('urgent')

    const loadCandidates = useCallback(async () => {
        setIsLoading(true)
        try {
            const data = await getRenewalCandidates()
            setCandidates(data)
        } catch {
            setCandidates([])
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        loadCandidates()
    }, [loadCandidates])

    const buckets = useMemo<IRenewalBuckets>(() => {
        const urgent: IRenewalCandidate[] = []
        const warning: IRenewalCandidate[] = []
        const upcoming: IRenewalCandidate[] = []

        for (const candidate of candidates) {
            if (candidate.daysToExpiry <= 30) {
                urgent.push(candidate)
            } else if (candidate.daysToExpiry <= 60) {
                warning.push(candidate)
            } else {
                upcoming.push(candidate)
            }
        }

        return { urgent, warning, upcoming }
    }, [candidates])

    const summary = useMemo<IRenewalSummary>(
        () => ({
            totalPolicies: candidates.length,
            dueThisMonth: buckets.urgent.length,
            totalPremiumAtRisk: candidates.reduce(
                (sum, c) => sum + c.currentPremium,
                0
            ),
        }),
        [candidates, buckets.urgent.length]
    )

    return {
        isLoading,
        candidates,
        buckets,
        summary,
        activeTab,
        setActiveTab,
        refresh: loadCandidates,
    }
}
