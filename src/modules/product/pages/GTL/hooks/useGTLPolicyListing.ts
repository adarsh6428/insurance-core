/**
 * useGTLPolicyListing Hook
 *
 * Policy listing for workspace "Policies" tab.
 * Uses demo data; will integrate with usePoliciesList when API is ready.
 */
import { useState, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

// ============================================================================
// Types
// ============================================================================

export interface IGTLPolicyItem {
    policyId: string
    policyNumber: string
    policyholderName: string
    status: string
    startDate: string
    endDate: string
    totalLives: number
    totalPremium: number
}

// ============================================================================
// Demo Data
// ============================================================================

const DEMO_POLICIES: IGTLPolicyItem[] = [
    {
        policyId: 'POL001',
        policyNumber: 'GTL/LIFE/2026/000087',
        policyholderName: 'TechCorp Solutions Pvt. Ltd.',
        status: 'INFORCE',
        startDate: '2026-03-01',
        endDate: '2027-02-28',
        totalLives: 312,
        totalPremium: 1748760,
    },
    {
        policyId: 'POL002',
        policyNumber: 'GTL/LIFE/2025/000064',
        policyholderName: 'Infosys Technologies Ltd.',
        status: 'EXPIRED',
        startDate: '2025-04-01',
        endDate: '2026-03-31',
        totalLives: 580,
        totalPremium: 3250000,
    },
    {
        policyId: 'POL003',
        policyNumber: 'GTL/LIFE/2026/000091',
        policyholderName: 'Wipro Ltd.',
        status: 'INFORCE',
        startDate: '2026-05-01',
        endDate: '2027-04-30',
        totalLives: 420,
        totalPremium: 2100000,
    },
    {
        policyId: 'POL004',
        policyNumber: 'GTL/LIFE/2025/000052',
        policyholderName: 'HCL Technologies',
        status: 'CANCELLED',
        startDate: '2025-01-01',
        endDate: '2025-12-31',
        totalLives: 200,
        totalPremium: 980000,
    },
    {
        policyId: 'POL005',
        policyNumber: 'GTL/LIFE/2026/000102',
        policyholderName: 'Tata Consultancy Services',
        status: 'INFORCE',
        startDate: '2026-06-01',
        endDate: '2027-05-31',
        totalLives: 1250,
        totalPremium: 6800000,
    },
]

// ============================================================================
// Hook
// ============================================================================

export interface IUseGTLPolicyListingReturn {
    policies: IGTLPolicyItem[]
    searchTerm: string
    statusFilter: string
    isLoading: boolean
    handlePolicyClick: (policy: IGTLPolicyItem) => void
    handleSearchChange: (e: React.ChangeEvent<HTMLInputElement>) => void
    handleStatusFilterChange: (e: React.ChangeEvent<HTMLSelectElement>) => void
}

export function useGTLPolicyListing(): IUseGTLPolicyListingReturn {
    const navigate = useNavigate()
    const [searchTerm, setSearchTerm] = useState('')
    const [statusFilter, setStatusFilter] = useState('')

    const policies = useMemo(() => {
        let filtered = DEMO_POLICIES
        if (searchTerm) {
            const q = searchTerm.toLowerCase()
            filtered = filtered.filter(
                (p) =>
                    p.policyNumber.toLowerCase().includes(q) ||
                    p.policyholderName.toLowerCase().includes(q)
            )
        }
        if (statusFilter) {
            filtered = filtered.filter((p) => p.status === statusFilter)
        }
        return filtered
    }, [searchTerm, statusFilter])

    const handlePolicyClick = useCallback(
        (policy: IGTLPolicyItem) => {
            navigate(`/product/gtl/policy/${policy.policyId}/detail`)
        },
        [navigate]
    )

    const handleSearchChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            setSearchTerm(e.target.value)
        },
        []
    )

    const handleStatusFilterChange = useCallback(
        (e: React.ChangeEvent<HTMLSelectElement>) => {
            setStatusFilter(e.target.value)
        },
        []
    )

    return {
        policies,
        searchTerm,
        statusFilter,
        isLoading: false,
        handlePolicyClick,
        handleSearchChange,
        handleStatusFilterChange,
    }
}
