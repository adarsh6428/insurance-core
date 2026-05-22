/**
 * useMotorPolicyDetail Hook
 *
 * Orchestration hook for the Motor Policy Detail page.
 * Manages tab state, data loading (demo), and action handlers.
 */
import { useState, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

import { useTranslation } from '@/context/LanguageContext'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'
import { PATHS } from '@/routes/paths'

import {
    DEMO_MOTOR_POLICY,
    DEMO_POLICY_CLAIMS_KPI,
} from '../../data/policyDetailDemoData'
import { DEMO_POLICIES } from '../../data/policyListingDemoData'
import type { PolicyDetailTab } from '../types'
import type {
    IMotorPolicy,
    IMotorClaimsKPI,
    MotorClaimStatus,
} from '../../types/motor.types'

// ============================================================================
// Return Type
// ============================================================================

export interface IUseMotorPolicyDetailReturn {
    activeTab: PolicyDetailTab
    setActiveTab: (tab: PolicyDetailTab) => void
    data: IMotorPolicy
    claimsKPI: IMotorClaimsKPI
    isLoading: boolean
    claimsStatusFilter: MotorClaimStatus | ''
    setClaimsStatusFilter: (val: MotorClaimStatus | '') => void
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

export function useMotorPolicyDetail(
    policyId: string | undefined
): IUseMotorPolicyDetailReturn {
    const { t } = useTranslation()
    const navigate = useNavigate()

    const [activeTab, setActiveTab] = useState<PolicyDetailTab>('overview')
    const [claimsStatusFilter, setClaimsStatusFilter] = useState<
        MotorClaimStatus | ''
    >('')
    const [isLoading] = useState(false)

    const data: IMotorPolicy = useMemo(() => {
        // Merge listing data into the detail template so the correct policy info shows
        const listingMatch = DEMO_POLICIES.find(
            (p) => p.policyId === policyId || p.policyNumber === policyId
        )
        if (listingMatch) {
            return {
                ...DEMO_MOTOR_POLICY,
                policyId: listingMatch.policyId,
                policyNumber: listingMatch.policyNumber,
                policyStatus: listingMatch.policyStatus,
                policyHolderName: listingMatch.policyHolderName,
                registrationNumber: listingMatch.registrationNumber,
                vehicleMake: listingMatch.vehicleMake,
                vehicleModel: listingMatch.vehicleModel,
                vehicleYear: listingMatch.vehicleYear,
                coverageType: listingMatch.coverageType,
                idv: listingMatch.idv,
                totalPremium: listingMatch.totalPremium,
                policyStartDate: listingMatch.policyStartDate,
                policyEndDate: listingMatch.policyEndDate,
            }
        }
        return DEMO_MOTOR_POLICY
    }, [policyId])

    const claimsKPI: IMotorClaimsKPI = useMemo(() => DEMO_POLICY_CLAIMS_KPI, [])

    const handleEndorse = useCallback(() => {
        navigate(`/product/motor/endorsement/new/${policyId}`)
    }, [navigate, policyId])

    const handleRenew = useCallback(() => {
        navigate(
            `${PATHS.PRODUCT.MOTOR_RENEWAL_WIZARD}?policyId=${policyId ?? ''}&vehicleReg=${encodeURIComponent(data.registrationNumber ?? '')}`
        )
    }, [navigate, policyId, data.registrationNumber])

    const handleDownloadSchedule = useCallback(() => {
        toast.info(
            t(
                'motor.policyDetail.downloadStarted',
                'Policy schedule download started...'
            )
        )
        logger.info('useMotorPolicyDetail', 'Download schedule triggered', {
            policyId,
        })
    }, [policyId, t])

    const handleCancelPolicy = useCallback(() => {
        toast.info(
            t(
                'motor.policyDetail.cancelRequested',
                'Policy cancellation request submitted.'
            )
        )
        logger.info('useMotorPolicyDetail', 'Cancel policy triggered', {
            policyId,
        })
    }, [policyId, t])

    const status = data.policyStatus

    return {
        activeTab,
        setActiveTab,
        data,
        claimsKPI,
        isLoading,
        claimsStatusFilter,
        setClaimsStatusFilter,
        handleEndorse,
        handleRenew,
        handleDownloadSchedule,
        handleCancelPolicy,
        canEndorse: canEndorsePolicy(status),
        canRenew: canRenewPolicy(status),
        canCancel: canCancelPolicy(status),
    }
}
