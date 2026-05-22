/**
 * useClaimHistory Hook (GTL)
 *
 * Loads all death benefit claims with filtering support.
 * Uses mock data for development.
 */
import { useState, useEffect, useMemo, useCallback } from 'react'

import { logger } from '@/utils/logger'

// ============================================================================
// Types
// ============================================================================

interface IGTLClaimEntry {
    claimId: string
    claimType: string
    status: string
    deceasedName: string
    dateOfDeath: string
    claimAmount: number
    settledAmount?: number
    submittedDate: string
    lastUpdated: string
}

interface IGTLClaimFilters {
    status: string
    claimType: string
}

interface IUseClaimHistoryReturn {
    claims: IGTLClaimEntry[]
    filteredClaims: IGTLClaimEntry[]
    filters: IGTLClaimFilters
    isLoading: boolean
    updateFilter: (field: keyof IGTLClaimFilters, value: string) => void
    resetFilters: () => void
}

// ============================================================================
// Mock Data
// ============================================================================

const MOCK_CLAIMS: IGTLClaimEntry[] = [
    {
        claimId: 'GTL-CLM-20260087',
        claimType: 'DEATH',
        status: 'UNDER_REVIEW',
        deceasedName: 'Ramesh Tiwari',
        dateOfDeath: '2026-01-15',
        claimAmount: 5000000,
        submittedDate: '2026-01-20',
        lastUpdated: '2026-02-10',
    },
    {
        claimId: 'GTL-CLM-20250312',
        claimType: 'ADB',
        status: 'PAID',
        deceasedName: 'Vikram Desai',
        dateOfDeath: '2025-10-05',
        claimAmount: 10000000,
        settledAmount: 10000000,
        submittedDate: '2025-10-10',
        lastUpdated: '2025-12-20',
    },
    {
        claimId: 'GTL-CLM-20250198',
        claimType: 'DEATH',
        status: 'APPROVED',
        deceasedName: 'Suresh Patil',
        dateOfDeath: '2025-08-22',
        claimAmount: 3500000,
        submittedDate: '2025-08-28',
        lastUpdated: '2025-11-15',
    },
    {
        claimId: 'GTL-CLM-20250045',
        claimType: 'DEATH',
        status: 'DENIED',
        deceasedName: 'Mohan Kulkarni',
        dateOfDeath: '2025-05-12',
        claimAmount: 7500000,
        submittedDate: '2025-05-18',
        lastUpdated: '2025-07-30',
    },
    {
        claimId: 'GTL-CLM-20250401',
        claimType: 'CI',
        status: 'INVESTIGATION',
        deceasedName: 'Anand Joshi',
        dateOfDeath: '2025-12-01',
        claimAmount: 2500000,
        submittedDate: '2025-12-08',
        lastUpdated: '2026-01-15',
    },
]

const INITIAL_FILTERS: IGTLClaimFilters = {
    status: '',
    claimType: '',
}

// ============================================================================
// Hook
// ============================================================================

export function useClaimHistory(): IUseClaimHistoryReturn {
    const [claims, setClaims] = useState<IGTLClaimEntry[]>([])
    const [filters, setFilters] = useState<IGTLClaimFilters>(INITIAL_FILTERS)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        let cancelled = false

        async function loadClaims() {
            setIsLoading(true)
            try {
                await new Promise((resolve) => setTimeout(resolve, 600))

                if (!cancelled) {
                    setClaims(MOCK_CLAIMS)
                }
            } catch (err) {
                logger.error(
                    'useClaimHistory [GTL]',
                    'Failed to load claims',
                    err
                )
                if (!cancelled) {
                    setClaims([])
                }
            } finally {
                if (!cancelled) setIsLoading(false)
            }
        }

        loadClaims()
        return () => {
            cancelled = true
        }
    }, [])

    const filteredClaims = useMemo(() => {
        return claims.filter((claim) => {
            if (filters.status && claim.status !== filters.status) return false
            if (filters.claimType && claim.claimType !== filters.claimType)
                return false
            return true
        })
    }, [claims, filters])

    const updateFilter = useCallback(
        (field: keyof IGTLClaimFilters, value: string) => {
            setFilters((prev) => ({ ...prev, [field]: value }))
        },
        []
    )

    const resetFilters = useCallback(() => {
        setFilters(INITIAL_FILTERS)
    }, [])

    return {
        claims,
        filteredClaims,
        filters,
        isLoading,
        updateFilter,
        resetFilters,
    }
}

export type { IGTLClaimEntry, IGTLClaimFilters }
