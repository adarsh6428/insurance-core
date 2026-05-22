/**
 * useBrokerDashboard Hook (GTL)
 *
 * Loads broker client portfolio with search and filter support.
 * Uses mock data for development.
 */
import { useState, useEffect, useMemo, useCallback } from 'react'

import { logger } from '@/utils/logger'

// ============================================================================
// Types
// ============================================================================

interface IGTLBrokerClient {
    clientId: string
    companyName: string
    policyNumber: string
    totalLives: number
    totalSumAssured: number
    annualPremium: number
    policyStartDate: string
    policyEndDate: string
    status: 'ACTIVE' | 'LAPSED' | 'RENEWAL_DUE'
    renewalDate: string
    planName: string
}

interface IGTLBrokerDashboardStats {
    totalClients: number
    activePolicies: number
    totalPremium: number
    upcomingRenewals: number
    totalLives: number
    totalSumAssured: number
}

interface IUseBrokerDashboardReturn {
    clients: IGTLBrokerClient[]
    filteredClients: IGTLBrokerClient[]
    stats: IGTLBrokerDashboardStats | null
    search: string
    setSearch: (val: string) => void
    statusFilter: string
    setStatusFilter: (val: string) => void
    isLoading: boolean
    error: string | null
}

// ============================================================================
// Mock Data
// ============================================================================

const MOCK_CLIENTS: IGTLBrokerClient[] = [
    {
        clientId: 'CL-001',
        companyName: 'Acme Corporation Pvt. Ltd.',
        policyNumber: 'GTL/2025/MUM/00541',
        totalLives: 485,
        totalSumAssured: 2425000000,
        annualPremium: 4486250,
        policyStartDate: '2025-04-01',
        policyEndDate: '2026-03-31',
        status: 'ACTIVE',
        renewalDate: '2026-03-31',
        planName: 'GTL Gold - 3x CTC',
    },
    {
        clientId: 'CL-002',
        companyName: 'TechVista Solutions Pvt. Ltd.',
        policyNumber: 'GTL/2025/BLR/00312',
        totalLives: 220,
        totalSumAssured: 880000000,
        annualPremium: 1628000,
        policyStartDate: '2025-06-01',
        policyEndDate: '2026-05-31',
        status: 'ACTIVE',
        renewalDate: '2026-05-31',
        planName: 'GTL Silver - 2x CTC',
    },
    {
        clientId: 'CL-003',
        companyName: 'GreenField Manufacturing Ltd.',
        policyNumber: 'GTL/2025/PUN/00198',
        totalLives: 650,
        totalSumAssured: 1950000000,
        annualPremium: 5850000,
        policyStartDate: '2025-01-01',
        policyEndDate: '2025-12-31',
        status: 'RENEWAL_DUE',
        renewalDate: '2025-12-31',
        planName: 'GTL Platinum - Flat SA',
    },
    {
        clientId: 'CL-004',
        companyName: 'Stellar Pharmaceuticals Pvt. Ltd.',
        policyNumber: 'GTL/2025/HYD/00087',
        totalLives: 180,
        totalSumAssured: 720000000,
        annualPremium: 1332000,
        policyStartDate: '2025-07-01',
        policyEndDate: '2026-06-30',
        status: 'ACTIVE',
        renewalDate: '2026-06-30',
        planName: 'GTL Gold - 3x CTC',
    },
    {
        clientId: 'CL-005',
        companyName: 'UrbanCraft Interiors LLP',
        policyNumber: 'GTL/2024/DEL/00456',
        totalLives: 45,
        totalSumAssured: 135000000,
        annualPremium: 405000,
        policyStartDate: '2024-10-01',
        policyEndDate: '2025-09-30',
        status: 'LAPSED',
        renewalDate: '2025-09-30',
        planName: 'GTL Silver - 2x CTC',
    },
    {
        clientId: 'CL-006',
        companyName: 'CloudNine IT Services Ltd.',
        policyNumber: 'GTL/2025/CHN/00673',
        totalLives: 310,
        totalSumAssured: 1240000000,
        annualPremium: 2294000,
        policyStartDate: '2025-08-01',
        policyEndDate: '2026-07-31',
        status: 'ACTIVE',
        renewalDate: '2026-07-31',
        planName: 'GTL Gold - 3x CTC',
    },
]

// ============================================================================
// Hook
// ============================================================================

export function useBrokerDashboard(): IUseBrokerDashboardReturn {
    const [clients, setClients] = useState<IGTLBrokerClient[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('')

    useEffect(() => {
        let cancelled = false

        async function load() {
            setIsLoading(true)
            setError(null)
            try {
                await new Promise((resolve) => setTimeout(resolve, 600))
                if (!cancelled) {
                    logger.info(
                        'useBrokerDashboard [GTL]',
                        'Using mock broker data for development'
                    )
                    setClients(MOCK_CLIENTS)
                }
            } catch (err) {
                logger.error(
                    'useBrokerDashboard [GTL]',
                    'Failed to load broker data',
                    err
                )
                if (!cancelled) {
                    setClients(MOCK_CLIENTS)
                }
            } finally {
                if (!cancelled) setIsLoading(false)
            }
        }

        load()
        return () => {
            cancelled = true
        }
    }, [])

    const filteredClients = useMemo(() => {
        const q = search.toLowerCase().trim()
        return clients.filter((c) => {
            const matchesSearch =
                !q ||
                c.companyName.toLowerCase().includes(q) ||
                c.policyNumber.toLowerCase().includes(q)
            const matchesStatus = !statusFilter || c.status === statusFilter
            return matchesSearch && matchesStatus
        })
    }, [clients, search, statusFilter])

    const stats = useMemo<IGTLBrokerDashboardStats | null>(() => {
        if (!clients.length) return null
        return {
            totalClients: clients.length,
            activePolicies: clients.filter((c) => c.status === 'ACTIVE').length,
            totalPremium: clients.reduce((sum, c) => sum + c.annualPremium, 0),
            upcomingRenewals: clients.filter((c) => c.status === 'RENEWAL_DUE')
                .length,
            totalLives: clients.reduce((sum, c) => sum + c.totalLives, 0),
            totalSumAssured: clients.reduce(
                (sum, c) => sum + c.totalSumAssured,
                0
            ),
        }
    }, [clients])

    return {
        clients,
        filteredClients,
        stats,
        search,
        setSearch,
        statusFilter,
        setStatusFilter,
        isLoading,
        error,
    }
}

export type { IGTLBrokerClient, IGTLBrokerDashboardStats }
