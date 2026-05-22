/**
 * Motor Claims — Hook
 * Business logic, state, and navigation for the Claims Workspace and Detail pages.
 */

import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

import { toast } from '@/utils/toast'
import { PATHS } from '@/routes/paths'

import type {
    IMotorClaimsKPI,
    IMotorClaimSummary,
    IMotorFullClaim,
    MotorClaimStatus,
} from '../../types/motor.types'
import {
    DEMO_CLAIMS_KPI,
    DEMO_CLAIMS_LIST,
    DEMO_CLAIM_DETAIL,
} from '../data/claimsDemoData'

// ─── Types ────────────────────────────────────────────────────────────────────

export type ClaimDetailTab =
    | 'info'
    | 'survey'
    | 'settlement'
    | 'documents'
    | 'timeline'

export type EnrichedClaim = IMotorClaimSummary & {
    policyNumber: string
    registrationNumber: string
    vehicleMakeModel: string
}

export interface IUseMotorClaimsReturn {
    claims: EnrichedClaim[]
    kpi: IMotorClaimsKPI
    isLoading: boolean
    claimDetail: IMotorFullClaim | null
    isLoadingDetail: boolean
    activeTab: ClaimDetailTab
    setActiveTab: (tab: ClaimDetailTab) => void
    statusFilter: MotorClaimStatus | ''
    setStatusFilter: (v: MotorClaimStatus | '') => void
    typeFilter: string
    setTypeFilter: (v: string) => void
    searchQuery: string
    setSearchQuery: (v: string) => void
    handleViewClaim: (claimId: string) => void
    handleIntimateNew: (policyId?: string) => void
    handleUpdateStatus: () => void
    handleAssignSurveyor: () => void
    handleApproveClaim: () => void
    handleRejectClaim: () => void
}

// ─── Enrichment Map ───────────────────────────────────────────────────────────

const ENRICHED_CLAIMS = [
    {
        policyNumber: 'POL000000001026',
        registrationNumber: 'MH12AB1234',
        vehicleMakeModel: 'Hyundai Creta',
    },
    {
        policyNumber: 'POL000000001026',
        registrationNumber: 'MH12AB1234',
        vehicleMakeModel: 'Hyundai Creta',
    },
    {
        policyNumber: 'POL000000001028',
        registrationNumber: 'DL8CAB2345',
        vehicleMakeModel: 'Honda City',
    },
    {
        policyNumber: 'POL000000001028',
        registrationNumber: 'DL8CAB2345',
        vehicleMakeModel: 'Honda City',
    },
    {
        policyNumber: 'POL000000001031',
        registrationNumber: 'KA01MK5678',
        vehicleMakeModel: 'Maruti Suzuki Swift',
    },
    {
        policyNumber: 'POL000000001031',
        registrationNumber: 'KA01MK5678',
        vehicleMakeModel: 'Maruti Suzuki Swift',
    },
    {
        policyNumber: 'POL000000001033',
        registrationNumber: 'MH02BC3456',
        vehicleMakeModel: 'Toyota Fortuner',
    },
    {
        policyNumber: 'POL000000001033',
        registrationNumber: 'MH02BC3456',
        vehicleMakeModel: 'Toyota Fortuner',
    },
    {
        policyNumber: 'POL000000001090',
        registrationNumber: 'GJ05CD7890',
        vehicleMakeModel: 'Honda Activa 6G',
    },
    {
        policyNumber: 'POL000000001090',
        registrationNumber: 'GJ05CD7890',
        vehicleMakeModel: 'Honda Activa 6G',
    },
]

// ─── Hook ─────────────────────────────────────────────────────────────────────

export const useMotorClaims = (): IUseMotorClaimsReturn => {
    const navigate = useNavigate()

    // ─── Filters ──────────────────────────────────────────────────────────────
    const [statusFilter, setStatusFilter] = useState<MotorClaimStatus | ''>('')
    const [typeFilter, setTypeFilter] = useState('')
    const [searchQuery, setSearchQuery] = useState('')
    const [activeTab, setActiveTab] = useState<ClaimDetailTab>('info')

    // ─── Data ─────────────────────────────────────────────────────────────────

    const claims: EnrichedClaim[] = DEMO_CLAIMS_LIST.map((claim, i) => ({
        ...claim,
        ...(ENRICHED_CLAIMS[i] ?? {
            policyNumber: 'POL000000001096',
            registrationNumber: 'XX00XX0000',
            vehicleMakeModel: 'Unknown Vehicle',
        }),
    }))

    // ─── Navigation ───────────────────────────────────────────────────────────

    const handleViewClaim = useCallback(
        (claimId: string) => {
            navigate(
                PATHS.PRODUCT.MOTOR_CLAIM_DETAIL.replace(':claimId', claimId)
            )
        },
        [navigate]
    )

    const handleIntimateNew = useCallback(
        (policyId?: string) => {
            const path = policyId
                ? `${PATHS.PRODUCT.MOTOR_CLAIM_INTIMATE}?policyId=${policyId}`
                : PATHS.PRODUCT.MOTOR_CLAIM_INTIMATE
            navigate(path)
        },
        [navigate]
    )

    // ─── Actions ──────────────────────────────────────────────────────────────

    const handleUpdateStatus = () => {
        toast.info('Update status functionality coming soon.')
    }

    const handleAssignSurveyor = () => {
        toast.info('Assign surveyor functionality coming soon.')
    }

    const handleApproveClaim = () => {
        toast.info('Approve claim functionality coming soon.')
    }

    const handleRejectClaim = () => {
        toast.info('Reject claim functionality coming soon.')
    }

    return {
        claims,
        kpi: DEMO_CLAIMS_KPI,
        isLoading: false,
        claimDetail: DEMO_CLAIM_DETAIL,
        isLoadingDetail: false,
        activeTab,
        setActiveTab,
        statusFilter,
        setStatusFilter,
        typeFilter,
        setTypeFilter,
        searchQuery,
        setSearchQuery,
        handleViewClaim,
        handleIntimateNew,
        handleUpdateStatus,
        handleAssignSurveyor,
        handleApproveClaim,
        handleRejectClaim,
    }
}
