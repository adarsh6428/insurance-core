/**
 * useHRAnalytics Hook (GTL)
 *
 * Loads death claim analytics for HR dashboard.
 * Uses mock data for development. Provides filter state.
 */
import { useState, useEffect, useMemo, useCallback } from 'react'

import { logger } from '@/utils/logger'

// ============================================================================
// Types
// ============================================================================

interface IGTLClaimAnalyticsEntry {
    claimId: string
    claimType: string
    status: string
    deceasedName: string
    employeeId: string
    department: string
    location: string
    dateOfDeath: string
    claimAmount: number
    settledAmount: number
    submittedDate: string
    turnaroundDays?: number
}

interface IGTLClaimsAnalytics {
    totalClaims: number
    totalClaimedAmount: number
    totalSettledAmount: number
    avgTurnaroundDays: number
    statusBreakdown: Record<string, number>
    typeBreakdown: Record<string, number>
    departmentBreakdown: Record<string, number>
    monthlyTrend: Array<{ month: string; claims: number; amount: number }>
}

interface IGTLClaimsFilterState {
    department: string
    location: string
    claimType: string
    dateFrom: string
    dateTo: string
}

interface IUseHRAnalyticsReturn {
    analytics: IGTLClaimsAnalytics | null
    filteredAnalytics: IGTLClaimsAnalytics | null
    filters: IGTLClaimsFilterState
    setFilters: (filters: Partial<IGTLClaimsFilterState>) => void
    departmentOptions: string[]
    locationOptions: string[]
    isLoading: boolean
    claimsData: IGTLClaimAnalyticsEntry[]
}

// ============================================================================
// Mock Data
// ============================================================================

const MOCK_CLAIMS: IGTLClaimAnalyticsEntry[] = [
    {
        claimId: 'GTL-CLM-001',
        claimType: 'DEATH',
        status: 'PAID',
        deceasedName: 'Ramesh Tiwari',
        employeeId: 'EMP-10060',
        department: 'Operations',
        location: 'Mumbai',
        dateOfDeath: '2025-06-15',
        claimAmount: 5000000,
        settledAmount: 5000000,
        submittedDate: '2025-06-20',
        turnaroundDays: 45,
    },
    {
        claimId: 'GTL-CLM-002',
        claimType: 'ADB',
        status: 'PAID',
        deceasedName: 'Vikram Desai',
        employeeId: 'EMP-10061',
        department: 'Sales',
        location: 'Bangalore',
        dateOfDeath: '2025-10-05',
        claimAmount: 10000000,
        settledAmount: 10000000,
        submittedDate: '2025-10-10',
        turnaroundDays: 60,
    },
    {
        claimId: 'GTL-CLM-003',
        claimType: 'DEATH',
        status: 'APPROVED',
        deceasedName: 'Suresh Patil',
        employeeId: 'EMP-10062',
        department: 'Engineering',
        location: 'Pune',
        dateOfDeath: '2025-08-22',
        claimAmount: 3500000,
        settledAmount: 0,
        submittedDate: '2025-08-28',
        turnaroundDays: 30,
    },
    {
        claimId: 'GTL-CLM-004',
        claimType: 'DEATH',
        status: 'DENIED',
        deceasedName: 'Mohan Kulkarni',
        employeeId: 'EMP-10063',
        department: 'Finance',
        location: 'Delhi',
        dateOfDeath: '2025-05-12',
        claimAmount: 7500000,
        settledAmount: 0,
        submittedDate: '2025-05-18',
        turnaroundDays: 55,
    },
    {
        claimId: 'GTL-CLM-005',
        claimType: 'CI',
        status: 'UNDER_REVIEW',
        deceasedName: 'Anand Joshi',
        employeeId: 'EMP-10064',
        department: 'HR',
        location: 'Chennai',
        dateOfDeath: '2025-12-01',
        claimAmount: 2500000,
        settledAmount: 0,
        submittedDate: '2025-12-08',
    },
    {
        claimId: 'GTL-CLM-006',
        claimType: 'DEATH',
        status: 'PAID',
        deceasedName: 'Gopal Reddy',
        employeeId: 'EMP-10065',
        department: 'Manufacturing',
        location: 'Hyderabad',
        dateOfDeath: '2025-04-18',
        claimAmount: 4000000,
        settledAmount: 4000000,
        submittedDate: '2025-04-25',
        turnaroundDays: 40,
    },
    {
        claimId: 'GTL-CLM-007',
        claimType: 'ATPD',
        status: 'INVESTIGATION',
        deceasedName: 'Rakesh Mehra',
        employeeId: 'EMP-10066',
        department: 'Operations',
        location: 'Mumbai',
        dateOfDeath: '2026-01-10',
        claimAmount: 5500000,
        settledAmount: 0,
        submittedDate: '2026-01-15',
    },
]

const INITIAL_FILTERS: IGTLClaimsFilterState = {
    department: '',
    location: '',
    claimType: '',
    dateFrom: '',
    dateTo: '',
}

// ============================================================================
// Helpers
// ============================================================================

function computeAnalytics(
    data: IGTLClaimAnalyticsEntry[]
): IGTLClaimsAnalytics {
    const statusBreakdown: Record<string, number> = {}
    const typeBreakdown: Record<string, number> = {}
    const departmentBreakdown: Record<string, number> = {}
    const monthlyMap: Record<string, { claims: number; amount: number }> = {}

    let totalClaimed = 0
    let totalSettled = 0
    let turnaroundSum = 0
    let turnaroundCount = 0

    for (const entry of data) {
        totalClaimed += entry.claimAmount
        totalSettled += entry.settledAmount

        statusBreakdown[entry.status] = (statusBreakdown[entry.status] || 0) + 1
        typeBreakdown[entry.claimType] =
            (typeBreakdown[entry.claimType] || 0) + 1
        departmentBreakdown[entry.department] =
            (departmentBreakdown[entry.department] || 0) + 1

        if (entry.turnaroundDays !== undefined) {
            turnaroundSum += entry.turnaroundDays
            turnaroundCount++
        }

        const month = entry.submittedDate.slice(0, 7)
        if (!monthlyMap[month]) monthlyMap[month] = { claims: 0, amount: 0 }
        monthlyMap[month].claims++
        monthlyMap[month].amount += entry.claimAmount
    }

    const monthlyTrend = Object.entries(monthlyMap)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, vals]) => ({ month, ...vals }))

    return {
        totalClaims: data.length,
        totalClaimedAmount: totalClaimed,
        totalSettledAmount: totalSettled,
        avgTurnaroundDays:
            turnaroundCount > 0
                ? Math.round(turnaroundSum / turnaroundCount)
                : 0,
        statusBreakdown,
        typeBreakdown,
        departmentBreakdown,
        monthlyTrend,
    }
}

// ============================================================================
// Hook
// ============================================================================

export function useHRAnalytics(): IUseHRAnalyticsReturn {
    const [claimsData, setClaimsData] = useState<IGTLClaimAnalyticsEntry[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [filters, setFiltersState] =
        useState<IGTLClaimsFilterState>(INITIAL_FILTERS)

    useEffect(() => {
        let cancelled = false

        async function loadClaims() {
            setIsLoading(true)
            try {
                await new Promise((resolve) => setTimeout(resolve, 600))
                if (!cancelled) {
                    logger.info(
                        'useHRAnalytics [GTL]',
                        'Using mock claims data for development'
                    )
                    setClaimsData(MOCK_CLAIMS)
                }
            } catch (err) {
                if (!cancelled) {
                    logger.warn(
                        'useHRAnalytics [GTL]',
                        'Failed to load claims data, using mock',
                        err
                    )
                    setClaimsData(MOCK_CLAIMS)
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

    const analytics = useMemo(() => {
        if (!claimsData.length) return null
        return computeAnalytics(claimsData)
    }, [claimsData])

    const filteredAnalytics = useMemo(() => {
        if (!claimsData.length) return null
        const hasFilter = Object.values(filters).some(Boolean)
        if (!hasFilter) return analytics

        const filtered = claimsData.filter((c) => {
            if (filters.department && c.department !== filters.department)
                return false
            if (filters.location && c.location !== filters.location)
                return false
            if (filters.claimType && c.claimType !== filters.claimType)
                return false
            if (filters.dateFrom && c.submittedDate < filters.dateFrom)
                return false
            if (filters.dateTo && c.submittedDate > filters.dateTo) return false
            return true
        })
        return computeAnalytics(filtered)
    }, [claimsData, filters, analytics])

    const departmentOptions = useMemo(() => {
        const depts = new Set<string>()
        claimsData.forEach((c) => depts.add(c.department))
        return Array.from(depts).sort()
    }, [claimsData])

    const locationOptions = useMemo(() => {
        const locs = new Set<string>()
        claimsData.forEach((c) => locs.add(c.location))
        return Array.from(locs).sort()
    }, [claimsData])

    const setFilters = useCallback((update: Partial<IGTLClaimsFilterState>) => {
        setFiltersState((prev) => ({ ...prev, ...update }))
    }, [])

    return {
        analytics,
        filteredAnalytics,
        filters,
        setFilters,
        departmentOptions,
        locationOptions,
        isLoading,
        claimsData,
    }
}

export type {
    IGTLClaimAnalyticsEntry,
    IGTLClaimsAnalytics,
    IGTLClaimsFilterState,
}
