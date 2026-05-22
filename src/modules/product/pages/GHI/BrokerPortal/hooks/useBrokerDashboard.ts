/**
 * useBrokerDashboard Hook
 *
 * Loads broker client portfolio data and computes summary statistics.
 * Falls back to mock data for development.
 */
import { useState, useEffect, useMemo } from 'react'

import { logger } from '@/utils/logger'

// ============================================================================
// Types
// ============================================================================

interface IBrokerClient {
    clientId: string
    companyName: string
    policyNumber: string
    policyStatus: 'ACTIVE' | 'EXPIRED' | 'IN_RENEWAL' | 'PENDING'
    premium: number
    renewalDate: string
    lives: number
    planName: string
    contactPerson: string
    contactEmail: string
}

interface IBrokerDashboardStats {
    totalClients: number
    activePolicies: number
    totalPremium: number
    upcomingRenewals: number
}

interface IUseBrokerDashboardReturn {
    clients: IBrokerClient[]
    filteredClients: IBrokerClient[]
    stats: IBrokerDashboardStats | null
    searchTerm: string
    statusFilter: string
    isLoading: boolean
    error: string | null
    setSearchTerm: (term: string) => void
    setStatusFilter: (status: string) => void
}

// ============================================================================
// Mock Data
// ============================================================================

const MOCK_CLIENTS: IBrokerClient[] = [
    {
        clientId: 'CLT-001',
        companyName: 'Acme Corporation Pvt. Ltd.',
        policyNumber: 'GHI/2025/MUM/00872',
        policyStatus: 'ACTIVE',
        premium: 4850000,
        renewalDate: '2026-03-31',
        lives: 342,
        planName: 'Gold Plus Family Floater',
        contactPerson: 'Rajesh Kumar',
        contactEmail: 'rajesh@acme.com',
    },
    {
        clientId: 'CLT-002',
        companyName: 'TechStar Solutions Ltd.',
        policyNumber: 'GHI/2025/BLR/01234',
        policyStatus: 'IN_RENEWAL',
        premium: 2300000,
        renewalDate: '2026-03-15',
        lives: 186,
        planName: 'Silver Employee Only',
        contactPerson: 'Priya Sharma',
        contactEmail: 'priya@techstar.com',
    },
    {
        clientId: 'CLT-003',
        companyName: 'GreenLeaf Industries',
        policyNumber: 'GHI/2025/DEL/00567',
        policyStatus: 'ACTIVE',
        premium: 7200000,
        renewalDate: '2026-09-30',
        lives: 520,
        planName: 'Platinum Family Floater',
        contactPerson: 'Ankit Verma',
        contactEmail: 'ankit@greenleaf.in',
    },
    {
        clientId: 'CLT-004',
        companyName: 'MediCare Pharma',
        policyNumber: 'GHI/2024/HYD/00321',
        policyStatus: 'EXPIRED',
        premium: 1100000,
        renewalDate: '2026-01-31',
        lives: 95,
        planName: 'Bronze Employee Only',
        contactPerson: 'Sneha Reddy',
        contactEmail: 'sneha@medicare.com',
    },
    {
        clientId: 'CLT-005',
        companyName: 'NovaTech Enterprises',
        policyNumber: 'GHI/2025/PUN/00789',
        policyStatus: 'PENDING',
        premium: 3400000,
        renewalDate: '2026-06-30',
        lives: 275,
        planName: 'Gold Employee + Spouse',
        contactPerson: 'Karan Mehta',
        contactEmail: 'karan@novatech.in',
    },
    {
        clientId: 'CLT-006',
        companyName: 'BlueSky Logistics',
        policyNumber: 'GHI/2025/CHN/00456',
        policyStatus: 'ACTIVE',
        premium: 1850000,
        renewalDate: '2026-04-15',
        lives: 148,
        planName: 'Silver Family Floater',
        contactPerson: 'Deepa Nair',
        contactEmail: 'deepa@bluesky.com',
    },
]

// ============================================================================
// Hook
// ============================================================================

export function useBrokerDashboard(): IUseBrokerDashboardReturn {
    const [clients, setClients] = useState<IBrokerClient[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [searchTerm, setSearchTerm] = useState('')
    const [statusFilter, setStatusFilter] = useState('')

    useEffect(() => {
        let cancelled = false

        async function loadClients() {
            setIsLoading(true)
            setError(null)

            try {
                // TODO: Replace with actual API call when broker endpoint is available
                // const response = await getAllGHIQuotations({ role: 'BROKER' });
                await new Promise((resolve) => setTimeout(resolve, 600))

                if (!cancelled) {
                    logger.info(
                        'useBrokerDashboard',
                        'Using mock broker client data for development'
                    )
                    setClients(MOCK_CLIENTS)
                }
            } catch (err) {
                if (!cancelled) {
                    logger.warn(
                        'useBrokerDashboard',
                        'Failed to load broker data, using mock',
                        err
                    )
                    setClients(MOCK_CLIENTS)
                    setError(null)
                }
            } finally {
                if (!cancelled) setIsLoading(false)
            }
        }

        loadClients()
        return () => {
            cancelled = true
        }
    }, [])

    const filteredClients = useMemo(() => {
        let result = clients

        if (searchTerm.trim()) {
            const lower = searchTerm.toLowerCase()
            result = result.filter(
                (c) =>
                    c.companyName.toLowerCase().includes(lower) ||
                    c.policyNumber.toLowerCase().includes(lower) ||
                    c.contactPerson.toLowerCase().includes(lower)
            )
        }

        if (statusFilter) {
            result = result.filter((c) => c.policyStatus === statusFilter)
        }

        return result
    }, [clients, searchTerm, statusFilter])

    const stats = useMemo<IBrokerDashboardStats | null>(() => {
        if (clients.length === 0) return null

        const now = new Date()
        const sixtyDaysFromNow = new Date(
            now.getTime() + 60 * 24 * 60 * 60 * 1000
        )

        return {
            totalClients: clients.length,
            activePolicies: clients.filter((c) => c.policyStatus === 'ACTIVE')
                .length,
            totalPremium: clients.reduce((sum, c) => sum + c.premium, 0),
            upcomingRenewals: clients.filter((c) => {
                const renewal = new Date(c.renewalDate)
                return renewal >= now && renewal <= sixtyDaysFromNow
            }).length,
        }
    }, [clients])

    return {
        clients,
        filteredClients,
        stats,
        searchTerm,
        statusFilter,
        isLoading,
        error,
        setSearchTerm,
        setStatusFilter,
    }
}

export type { IBrokerClient, IBrokerDashboardStats }
