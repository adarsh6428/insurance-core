/**
 * useGTLPolicyDetail Hook
 *
 * Orchestration hook for the GTL Policy Detail page.
 * Manages tab state, data loading (demo fallback), and action handlers.
 */
import { useState, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

import { useTranslation } from '@/context/LanguageContext'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

import { getGTLDemoMode } from '../../store/gtlDemoStore'
import { DEMO_POLICY_DETAIL } from '../data/policyDetailDemoData'
import type { PolicyDetailTab, IGTLPolicyDetailData } from '../types'

// ============================================================================
// Types
// ============================================================================

export interface IUseGTLPolicyDetailReturn {
    activeTab: PolicyDetailTab
    setActiveTab: (tab: PolicyDetailTab) => void
    data: IGTLPolicyDetailData
    isLoading: boolean
    memberSearch: string
    setMemberSearch: (val: string) => void
    claimsStatusFilter: string
    setClaimsStatusFilter: (val: string) => void
    expandedMemberId: string | null
    toggleMemberExpand: (employeeId: string) => void
    handleEndorse: () => void
    handleRenew: () => void
    handleDownloadSchedule: () => void
    handleCancelPolicy: () => void
    canEndorse: boolean
    canRenew: boolean
    canCancel: boolean
}

// ============================================================================
// Helpers
// ============================================================================

function canEndorsePolicy(status: string): boolean {
    return status === 'INFORCE'
}

function canRenewPolicy(status: string): boolean {
    return status === 'INFORCE' || status === 'EXPIRED'
}

function canCancelPolicy(status: string): boolean {
    return status === 'INFORCE'
}

// ============================================================================
// Hook
// ============================================================================

export function useGTLPolicyDetail(
    policyId: string | undefined
): IUseGTLPolicyDetailReturn {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const isDemoMode = getGTLDemoMode()

    const [activeTab, setActiveTab] = useState<PolicyDetailTab>('overview')
    const [memberSearch, setMemberSearch] = useState('')
    const [claimsStatusFilter, setClaimsStatusFilter] = useState('')
    const [expandedMemberId, setExpandedMemberId] = useState<string | null>(
        null
    )
    const [isLoading] = useState(false)

    const data: IGTLPolicyDetailData = useMemo(() => {
        logger.info('useGTLPolicyDetail', 'Loading policy detail', {
            policyId,
            isDemoMode,
        })
        // In demo mode or when API is not ready, use mock data
        return DEMO_POLICY_DETAIL
    }, [policyId, isDemoMode])

    const toggleMemberExpand = useCallback((employeeId: string) => {
        setExpandedMemberId((prev) => (prev === employeeId ? null : employeeId))
    }, [])

    const handleEndorse = useCallback(() => {
        navigate(`/product/gtl/endorsement/new/${policyId}`)
    }, [navigate, policyId])

    const handleRenew = useCallback(() => {
        navigate(`/product/gtl/renewal/compare/${policyId}`)
    }, [navigate, policyId])

    const handleDownloadSchedule = useCallback(() => {
        toast.info(
            t(
                'gtl.policyDetail.downloadStarted',
                'Policy schedule download started...'
            )
        )
        logger.info('useGTLPolicyDetail', 'Download schedule triggered', {
            policyId,
        })
    }, [policyId, t])

    const handleCancelPolicy = useCallback(() => {
        toast.info(
            t(
                'gtl.policyDetail.cancelRequested',
                'Policy cancellation request submitted.'
            )
        )
        logger.info('useGTLPolicyDetail', 'Cancel policy triggered', {
            policyId,
        })
    }, [policyId, t])

    const status = data.overview.status

    return {
        activeTab,
        setActiveTab,
        data,
        isLoading,
        memberSearch,
        setMemberSearch,
        claimsStatusFilter,
        setClaimsStatusFilter,
        expandedMemberId,
        toggleMemberExpand,
        handleEndorse,
        handleRenew,
        handleDownloadSchedule,
        handleCancelPolicy,
        canEndorse: canEndorsePolicy(status),
        canRenew: canRenewPolicy(status),
        canCancel: canCancelPolicy(status),
    }
}
