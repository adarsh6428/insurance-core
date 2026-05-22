/**
 * useBrokerCommission Hook (GTL)
 *
 * Commission entries with date range filter.
 * Uses mock data for development.
 */
import { useState, useEffect, useMemo, useCallback } from 'react'

import { logger } from '@/utils/logger'

// ============================================================================
// Types
// ============================================================================

interface IGTLCommissionEntry {
    commissionId: string
    policyNumber: string
    companyName: string
    premiumAmount: number
    commissionRate: number
    commissionAmount: number
    status: 'PENDING' | 'PAID' | 'OVERDUE'
    dueDate: string
    paidDate?: string
}

interface IGTLCommissionSummary {
    totalEarned: number
    totalPending: number
    totalPaid: number
    avgCommissionRate: number
}

interface IUseBrokerCommissionReturn {
    entries: IGTLCommissionEntry[]
    filteredEntries: IGTLCommissionEntry[]
    summary: IGTLCommissionSummary
    dateFrom: string
    dateTo: string
    setDateFrom: (val: string) => void
    setDateTo: (val: string) => void
    statusFilter: string
    setStatusFilter: (val: string) => void
    isLoading: boolean
}

// ============================================================================
// Mock Data
// ============================================================================

const MOCK_ENTRIES: IGTLCommissionEntry[] = [
    {
        commissionId: 'COM-001',
        policyNumber: 'GTL/2025/MUM/00541',
        companyName: 'Acme Corporation Pvt. Ltd.',
        premiumAmount: 4486250,
        commissionRate: 15,
        commissionAmount: 672937,
        status: 'PAID',
        dueDate: '2025-05-01',
        paidDate: '2025-05-05',
    },
    {
        commissionId: 'COM-002',
        policyNumber: 'GTL/2025/BLR/00312',
        companyName: 'TechVista Solutions Pvt. Ltd.',
        premiumAmount: 1628000,
        commissionRate: 12,
        commissionAmount: 195360,
        status: 'PAID',
        dueDate: '2025-07-01',
        paidDate: '2025-07-03',
    },
    {
        commissionId: 'COM-003',
        policyNumber: 'GTL/2025/PUN/00198',
        companyName: 'GreenField Manufacturing Ltd.',
        premiumAmount: 5850000,
        commissionRate: 15,
        commissionAmount: 877500,
        status: 'PENDING',
        dueDate: '2026-01-01',
    },
    {
        commissionId: 'COM-004',
        policyNumber: 'GTL/2025/HYD/00087',
        companyName: 'Stellar Pharmaceuticals Pvt. Ltd.',
        premiumAmount: 1332000,
        commissionRate: 12,
        commissionAmount: 159840,
        status: 'PAID',
        dueDate: '2025-08-01',
        paidDate: '2025-08-04',
    },
    {
        commissionId: 'COM-005',
        policyNumber: 'GTL/2024/DEL/00456',
        companyName: 'UrbanCraft Interiors LLP',
        premiumAmount: 405000,
        commissionRate: 10,
        commissionAmount: 40500,
        status: 'OVERDUE',
        dueDate: '2025-11-01',
    },
    {
        commissionId: 'COM-006',
        policyNumber: 'GTL/2025/CHN/00673',
        companyName: 'CloudNine IT Services Ltd.',
        premiumAmount: 2294000,
        commissionRate: 12,
        commissionAmount: 275280,
        status: 'PENDING',
        dueDate: '2025-09-01',
    },
]

// ============================================================================
// Hook
// ============================================================================

export function useBrokerCommission(): IUseBrokerCommissionReturn {
    const [entries, setEntries] = useState<IGTLCommissionEntry[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [dateFrom, setDateFrom] = useState('')
    const [dateTo, setDateTo] = useState('')
    const [statusFilter, setStatusFilter] = useState('')

    useEffect(() => {
        let cancelled = false

        async function load() {
            setIsLoading(true)
            try {
                await new Promise((resolve) => setTimeout(resolve, 600))
                if (!cancelled) {
                    logger.info(
                        'useBrokerCommission [GTL]',
                        'Using mock commission data for development'
                    )
                    setEntries(MOCK_ENTRIES)
                }
            } catch (err) {
                logger.error(
                    'useBrokerCommission [GTL]',
                    'Failed to load commission data',
                    err
                )
                if (!cancelled) setEntries(MOCK_ENTRIES)
            } finally {
                if (!cancelled) setIsLoading(false)
            }
        }

        load()
        return () => {
            cancelled = true
        }
    }, [])

    const filteredEntries = useMemo(() => {
        return entries.filter((e) => {
            if (statusFilter && e.status !== statusFilter) return false
            if (dateFrom && e.dueDate < dateFrom) return false
            if (dateTo && e.dueDate > dateTo) return false
            return true
        })
    }, [entries, statusFilter, dateFrom, dateTo])

    const summary = useMemo<IGTLCommissionSummary>(() => {
        const totalEarned = entries.reduce(
            (sum, e) => sum + e.commissionAmount,
            0
        )
        const totalPaid = entries
            .filter((e) => e.status === 'PAID')
            .reduce((sum, e) => sum + e.commissionAmount, 0)
        const totalPending = entries
            .filter((e) => e.status === 'PENDING' || e.status === 'OVERDUE')
            .reduce((sum, e) => sum + e.commissionAmount, 0)
        const rates = entries.map((e) => e.commissionRate)
        const avgRate = rates.length
            ? Math.round(
                  (rates.reduce((a, b) => a + b, 0) / rates.length) * 10
              ) / 10
            : 0

        return {
            totalEarned,
            totalPending,
            totalPaid,
            avgCommissionRate: avgRate,
        }
    }, [entries])

    return {
        entries,
        filteredEntries,
        summary,
        dateFrom,
        dateTo,
        setDateFrom,
        setDateTo,
        statusFilter,
        setStatusFilter,
        isLoading,
    }
}

export type { IGTLCommissionEntry, IGTLCommissionSummary }
