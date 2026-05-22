/**
 * useBrokerCommission Hook
 *
 * Loads commission data for broker's policies, computes totals,
 * and manages date range filtering.
 * Falls back to mock data for development.
 */
import { useState, useEffect, useMemo, useCallback } from 'react'

import { logger } from '@/utils/logger'

// ============================================================================
// Types
// ============================================================================

interface ICommissionEntry {
    commissionId: string
    policyNumber: string
    clientName: string
    premium: number
    commissionRate: number
    earned: number
    paid: number
    due: number
    policyStartDate: string
    paymentDate: string | null
}

interface ICommissionTotals {
    totalEarned: number
    totalPaid: number
    totalDue: number
}

interface IDateRange {
    from: string
    to: string
}

interface IUseBrokerCommissionReturn {
    entries: ICommissionEntry[]
    filteredEntries: ICommissionEntry[]
    totals: ICommissionTotals
    dateRange: IDateRange
    isLoading: boolean
    error: string | null
    setDateRange: (range: IDateRange) => void
    resetDateRange: () => void
}

// ============================================================================
// Constants
// ============================================================================

const DEFAULT_DATE_RANGE: IDateRange = {
    from: '2025-04-01',
    to: '2026-03-31',
}

// ============================================================================
// Mock Data
// ============================================================================

const MOCK_COMMISSIONS: ICommissionEntry[] = [
    {
        commissionId: 'COM-001',
        policyNumber: 'GHI/2025/MUM/00872',
        clientName: 'Acme Corporation Pvt. Ltd.',
        premium: 4850000,
        commissionRate: 12.5,
        earned: 606250,
        paid: 606250,
        due: 0,
        policyStartDate: '2025-04-01',
        paymentDate: '2025-05-15',
    },
    {
        commissionId: 'COM-002',
        policyNumber: 'GHI/2025/BLR/01234',
        clientName: 'TechStar Solutions Ltd.',
        premium: 2300000,
        commissionRate: 10.0,
        earned: 230000,
        paid: 230000,
        due: 0,
        policyStartDate: '2025-06-01',
        paymentDate: '2025-07-10',
    },
    {
        commissionId: 'COM-003',
        policyNumber: 'GHI/2025/DEL/00567',
        clientName: 'GreenLeaf Industries',
        premium: 7200000,
        commissionRate: 15.0,
        earned: 1080000,
        paid: 720000,
        due: 360000,
        policyStartDate: '2025-10-01',
        paymentDate: '2025-11-20',
    },
    {
        commissionId: 'COM-004',
        policyNumber: 'GHI/2024/HYD/00321',
        clientName: 'MediCare Pharma',
        premium: 1100000,
        commissionRate: 8.0,
        earned: 88000,
        paid: 88000,
        due: 0,
        policyStartDate: '2024-07-01',
        paymentDate: '2024-08-15',
    },
    {
        commissionId: 'COM-005',
        policyNumber: 'GHI/2025/PUN/00789',
        clientName: 'NovaTech Enterprises',
        premium: 3400000,
        commissionRate: 11.0,
        earned: 374000,
        paid: 0,
        due: 374000,
        policyStartDate: '2025-12-01',
        paymentDate: null,
    },
    {
        commissionId: 'COM-006',
        policyNumber: 'GHI/2025/CHN/00456',
        clientName: 'BlueSky Logistics',
        premium: 1850000,
        commissionRate: 10.0,
        earned: 185000,
        paid: 185000,
        due: 0,
        policyStartDate: '2025-08-01',
        paymentDate: '2025-09-12',
    },
    {
        commissionId: 'COM-007',
        policyNumber: 'GHI/2025/MUM/01100',
        clientName: 'CityMall Retail',
        premium: 4100000,
        commissionRate: 13.0,
        earned: 533000,
        paid: 266500,
        due: 266500,
        policyStartDate: '2025-11-01',
        paymentDate: '2025-12-20',
    },
    {
        commissionId: 'COM-008',
        policyNumber: 'GHI/2025/BLR/01500',
        clientName: 'NexGen Pharma',
        premium: 2800000,
        commissionRate: 12.0,
        earned: 336000,
        paid: 0,
        due: 336000,
        policyStartDate: '2026-01-01',
        paymentDate: null,
    },
]

// ============================================================================
// Hook
// ============================================================================

export function useBrokerCommission(): IUseBrokerCommissionReturn {
    const [entries, setEntries] = useState<ICommissionEntry[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [dateRange, setDateRange] = useState<IDateRange>(DEFAULT_DATE_RANGE)

    useEffect(() => {
        let cancelled = false

        async function loadCommissions() {
            setIsLoading(true)
            setError(null)

            try {
                // TODO: Replace with actual API call when commission endpoint is available
                await new Promise((resolve) => setTimeout(resolve, 500))

                if (!cancelled) {
                    logger.info(
                        'useBrokerCommission',
                        'Using mock commission data for development'
                    )
                    setEntries(MOCK_COMMISSIONS)
                }
            } catch (err) {
                if (!cancelled) {
                    logger.warn(
                        'useBrokerCommission',
                        'Failed to load commissions, using mock',
                        err
                    )
                    setEntries(MOCK_COMMISSIONS)
                    setError(null)
                }
            } finally {
                if (!cancelled) setIsLoading(false)
            }
        }

        loadCommissions()
        return () => {
            cancelled = true
        }
    }, [])

    const filteredEntries = useMemo(() => {
        const fromDate = new Date(dateRange.from)
        const toDate = new Date(dateRange.to)

        return entries.filter((e) => {
            const policyDate = new Date(e.policyStartDate)
            return policyDate >= fromDate && policyDate <= toDate
        })
    }, [entries, dateRange])

    const totals = useMemo<ICommissionTotals>(() => {
        return filteredEntries.reduce(
            (acc, e) => ({
                totalEarned: acc.totalEarned + e.earned,
                totalPaid: acc.totalPaid + e.paid,
                totalDue: acc.totalDue + e.due,
            }),
            { totalEarned: 0, totalPaid: 0, totalDue: 0 }
        )
    }, [filteredEntries])

    const resetDateRange = useCallback(() => {
        setDateRange(DEFAULT_DATE_RANGE)
    }, [])

    return {
        entries,
        filteredEntries,
        totals,
        dateRange,
        isLoading,
        error,
        setDateRange,
        resetDateRange,
    }
}

export type { ICommissionEntry, ICommissionTotals, IDateRange }
