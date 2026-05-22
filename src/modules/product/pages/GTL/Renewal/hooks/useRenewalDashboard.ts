/**
 * useRenewalDashboard - Loads GTL renewal candidates and computes dashboard stats
 *
 * Groups policies by days-to-expiry bucket and derives summary metrics.
 * Supports filtering by company name, ICR threshold, and urgency category.
 */
import { useState, useEffect, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

import { getRenewalCandidates } from '../../services/gtlRenewalService'
import type { IGTLRenewalCandidate } from '../../services/gtlRenewalService'

// ============================================================================
// Types
// ============================================================================

export interface IGTLRenewalSummary {
    totalPolicies: number
    dueThisMonth: number
    totalPremiumAtRisk: number
    totalLivesAtRisk: number
}

export interface IGTLRenewalBuckets {
    urgent: IGTLRenewalCandidate[]
    warning: IGTLRenewalCandidate[]
    upcoming: IGTLRenewalCandidate[]
}

export interface IGTLRenewalFilters {
    search: string
    icrThreshold: number | null
}

interface IUseRenewalDashboardReturn {
    isLoading: boolean
    candidates: IGTLRenewalCandidate[]
    filteredCandidates: IGTLRenewalCandidate[]
    buckets: IGTLRenewalBuckets
    summary: IGTLRenewalSummary
    activeTab: 'urgent' | 'warning' | 'upcoming'
    setActiveTab: (tab: 'urgent' | 'warning' | 'upcoming') => void
    filters: IGTLRenewalFilters
    setSearch: (search: string) => void
    setIcrThreshold: (threshold: number | null) => void
    refresh: () => void
    navigateToComparison: (policyId: string) => void
}

// ============================================================================
// Hook
// ============================================================================

export function useRenewalDashboard(): IUseRenewalDashboardReturn {
    const navigate = useNavigate()
    const [isLoading, setIsLoading] = useState(true)
    const [candidates, setCandidates] = useState<IGTLRenewalCandidate[]>([])
    const [activeTab, setActiveTab] = useState<
        'urgent' | 'warning' | 'upcoming'
    >('urgent')
    const [filters, setFilters] = useState<IGTLRenewalFilters>({
        search: '',
        icrThreshold: null,
    })

    const loadCandidates = useCallback(async () => {
        setIsLoading(true)
        try {
            const data = await getRenewalCandidates()
            // Sort by urgency (ascending days to expiry)
            const sorted = [...data].sort(
                (a, b) => a.daysToExpiry - b.daysToExpiry
            )
            setCandidates(sorted)
        } catch {
            setCandidates([])
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        loadCandidates()
    }, [loadCandidates])

    const filteredCandidates = useMemo(() => {
        let result = candidates

        if (filters.search.trim()) {
            const searchLower = filters.search.toLowerCase()
            result = result.filter(
                (c) =>
                    c.companyName.toLowerCase().includes(searchLower) ||
                    c.policyNumber.toLowerCase().includes(searchLower) ||
                    c.planName.toLowerCase().includes(searchLower)
            )
        }

        if (filters.icrThreshold !== null) {
            result = result.filter((c) => c.icr >= filters.icrThreshold!)
        }

        return result
    }, [candidates, filters])

    const buckets = useMemo<IGTLRenewalBuckets>(() => {
        const urgent: IGTLRenewalCandidate[] = []
        const warning: IGTLRenewalCandidate[] = []
        const upcoming: IGTLRenewalCandidate[] = []

        for (const candidate of filteredCandidates) {
            if (candidate.daysToExpiry <= 30) {
                urgent.push(candidate)
            } else if (candidate.daysToExpiry <= 60) {
                warning.push(candidate)
            } else {
                upcoming.push(candidate)
            }
        }

        return { urgent, warning, upcoming }
    }, [filteredCandidates])

    const summary = useMemo<IGTLRenewalSummary>(
        () => ({
            totalPolicies: filteredCandidates.length,
            dueThisMonth: buckets.urgent.length,
            totalPremiumAtRisk: filteredCandidates.reduce(
                (sum, c) => sum + c.currentPremium,
                0
            ),
            totalLivesAtRisk: filteredCandidates.reduce(
                (sum, c) => sum + c.totalLives,
                0
            ),
        }),
        [filteredCandidates, buckets.urgent.length]
    )

    const setSearch = useCallback((search: string) => {
        setFilters((prev) => ({ ...prev, search }))
    }, [])

    const setIcrThreshold = useCallback((icrThreshold: number | null) => {
        setFilters((prev) => ({ ...prev, icrThreshold }))
    }, [])

    const navigateToComparison = useCallback(
        (policyId: string) => {
            navigate(`/product/gtl/renewal/compare/${policyId}`)
        },
        [navigate]
    )

    return {
        isLoading,
        candidates,
        filteredCandidates,
        buckets,
        summary,
        activeTab,
        setActiveTab,
        filters,
        setSearch,
        setIcrThreshold,
        refresh: loadCandidates,
        navigateToComparison,
    }
}
