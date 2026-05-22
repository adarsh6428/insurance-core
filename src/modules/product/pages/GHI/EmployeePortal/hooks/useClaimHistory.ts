/**
 * useClaimHistory Hook
 *
 * Loads all claims for a member with filtering support.
 * Falls back to mock data for development.
 */
import { useState, useEffect, useMemo, useCallback } from 'react'

import { logger } from '@/utils/logger'
import type { IClaimStatus } from '../../types/ghiEmployeePortal.types'

// ============================================================================
// Types
// ============================================================================

interface IClaimFilters {
    status: string
    claimType: string
}

interface IUseClaimHistoryReturn {
    claims: IClaimStatus[]
    filteredClaims: IClaimStatus[]
    filters: IClaimFilters
    isLoading: boolean
    updateFilter: (field: keyof IClaimFilters, value: string) => void
    resetFilters: () => void
}

// ============================================================================
// Mock Data
// ============================================================================

const MOCK_CLAIMS: IClaimStatus[] = [
    {
        claimId: 'CLM-20260187',
        claimType: 'CASHLESS',
        status: 'UNDER_REVIEW',
        hospitalName: 'Apollo Hospitals, Bannerghatta Road',
        diagnosis: 'Acute Appendicitis - Emergency Appendectomy',
        claimedAmount: 185000,
        submittedDate: '2026-02-10',
        lastUpdated: '2026-02-18',
        timeline: [],
    },
    {
        claimId: 'CLM-20260134',
        claimType: 'REIMBURSEMENT',
        status: 'SETTLED',
        hospitalName: 'Manipal Hospital, Old Airport Road',
        diagnosis: 'Dengue Fever - 5 day hospitalization',
        claimedAmount: 72000,
        approvedAmount: 68500,
        settledAmount: 68500,
        submittedDate: '2026-01-05',
        lastUpdated: '2026-01-22',
        timeline: [],
    },
    {
        claimId: 'CLM-20250892',
        claimType: 'CASHLESS',
        status: 'APPROVED',
        hospitalName: 'Fortis Hospital, Cunningham Road',
        diagnosis: 'Knee Arthroscopy - Day care procedure',
        claimedAmount: 95000,
        approvedAmount: 90000,
        submittedDate: '2025-11-20',
        lastUpdated: '2025-12-02',
        timeline: [],
    },
    {
        claimId: 'CLM-20250645',
        claimType: 'REIMBURSEMENT',
        status: 'REJECTED',
        hospitalName: 'City Medical Centre',
        diagnosis: 'Dental Implant - Not covered under policy',
        claimedAmount: 45000,
        submittedDate: '2025-09-12',
        lastUpdated: '2025-09-25',
        timeline: [],
    },
    {
        claimId: 'CLM-20250401',
        claimType: 'CASHLESS',
        status: 'PAYMENT_INITIATED',
        hospitalName: 'Narayana Health, Bommasandra',
        diagnosis: 'Cataract Surgery - Left Eye',
        claimedAmount: 55000,
        approvedAmount: 52000,
        submittedDate: '2025-07-08',
        lastUpdated: '2025-07-30',
        timeline: [],
    },
]

// ============================================================================
// Constants
// ============================================================================

const INITIAL_FILTERS: IClaimFilters = {
    status: '',
    claimType: '',
}

// ============================================================================
// Hook
// ============================================================================

export function useClaimHistory(
    _groupId: string | undefined
): IUseClaimHistoryReturn {
    const [claims, setClaims] = useState<IClaimStatus[]>([])
    const [filters, setFilters] = useState<IClaimFilters>(INITIAL_FILTERS)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        let cancelled = false

        async function loadClaims() {
            setIsLoading(true)
            try {
                // Mock API delay
                await new Promise((resolve) => setTimeout(resolve, 600))

                if (!cancelled) {
                    setClaims(MOCK_CLAIMS)
                }
            } catch (err) {
                logger.error('useClaimHistory', 'Failed to load claims', err)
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
    }, [_groupId])

    const filteredClaims = useMemo(() => {
        return claims.filter((claim) => {
            if (filters.status && claim.status !== filters.status) return false
            if (filters.claimType && claim.claimType !== filters.claimType)
                return false
            return true
        })
    }, [claims, filters])

    const updateFilter = useCallback(
        (field: keyof IClaimFilters, value: string) => {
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
