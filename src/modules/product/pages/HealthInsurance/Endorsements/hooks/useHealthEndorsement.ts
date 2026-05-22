/**
 * useHealthEndorsement
 * State management and navigation for Health Insurance Endorsements workspace.
 */
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import type {
    IHealthEndorsementListItem,
    IHealthPolicySummary,
    HealthEndorsementType,
    HealthEndorsementStatus,
} from '../../types/health.types'
import { DEMO_HEALTH_ENDORSEMENTS } from '../constants/endorsement.constants'
import { DEMO_HEALTH_POLICIES } from '../../data/policyListingDemoData'

// ─── Re-export convenience types ─────────────────────────────────────────────

export type { HealthEndorsementType, HealthEndorsementStatus }

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useHealthEndorsement() {
    const navigate = useNavigate()

    const [statusFilter, setStatusFilter] = useState('')
    const [typeFilter, setTypeFilter] = useState('')
    const [searchQuery, setSearchQuery] = useState('')

    // Policy selection modal state
    const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false)
    const [policySearchQuery, setPolicySearchQuery] = useState('')

    const endorsements: IHealthEndorsementListItem[] = DEMO_HEALTH_ENDORSEMENTS

    // Only INFORCE policies can have endorsements
    const endorsablePolicies = useMemo(() => {
        const q = policySearchQuery.toLowerCase()
        return DEMO_HEALTH_POLICIES.filter(
            (p) =>
                p.policyStatus === 'INFORCE' &&
                (!q ||
                    p.policyNumber.toLowerCase().includes(q) ||
                    p.policyHolderName.toLowerCase().includes(q) ||
                    p.planName.toLowerCase().includes(q))
        )
    }, [policySearchQuery])

    const handleViewEndorsement = (endorsementId: string) => {
        navigate(`/product/health-ins/endorsement/${endorsementId}`)
    }

    const handleNewEndorsement = () => {
        setPolicySearchQuery('')
        setIsPolicyModalOpen(true)
    }

    const handleSelectPolicy = (policy: IHealthPolicySummary) => {
        setIsPolicyModalOpen(false)
        navigate(`/product/health-ins/endorsement/new/${policy.policyId}`)
    }

    return {
        endorsements,
        statusFilter,
        setStatusFilter,
        typeFilter,
        setTypeFilter,
        searchQuery,
        setSearchQuery,
        handleViewEndorsement,
        handleNewEndorsement,
        // Policy selection modal
        isPolicyModalOpen,
        setIsPolicyModalOpen,
        policySearchQuery,
        setPolicySearchQuery,
        endorsablePolicies,
        handleSelectPolicy,
    }
}
