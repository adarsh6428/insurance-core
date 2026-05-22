/**
 * useGTLQuotationDetail Hook
 *
 * Manages state for the GTL Quotation Detail page:
 * - Tab state (5 tabs)
 * - Workflow action state
 * - Remarks field
 * - Demo display data from quotation group
 */
import { useState, useMemo, useCallback } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

import { useGTLStore } from '../store/gtlStore'

import { useGTLQuotationGroup } from './queries/useGTLQueries'

// ============================================================================
// Types
// ============================================================================

export type DetailTab =
    | 'overview'
    | 'coverage'
    | 'demography'
    | 'history'
    | 'members'

export type WorkflowAction = 'REFUW' | 'APPR' | 'REJT' | 'REFSALE'

export interface IWorkflowActionConfig {
    code: WorkflowAction
    label: string
    variant: 'primary' | 'success' | 'danger' | 'warning'
}

export interface IOverviewData {
    proposerName: string
    proposerPAN: string
    proposerGSTIN: string
    rmName: string
    rmCode: string
    imdName: string
    imdCode: string
    contactPerson: string
    contactEmail: string
    contactPhone: string
    businessType: string
    policyPeriod: string
}

export interface IRiderInfo {
    name: string
    code: string
    enabled: boolean
    saAmount: number
}

export interface IDemographyRow {
    ageBand: string
    count: number
    sumAssured: number
    occupationClass: string
}

export interface IHistoryData {
    hasPreviousPolicy: boolean
    previousPolicyNo?: string
    previousInsurer?: string
    previousPremium?: number
    previousLives?: number
    previousSA?: number
    claimsCount?: number
    claimsAmount?: number
}

export interface IMembersData {
    totalMembers: number
    uploadDate: string
    dataQualityScore: number
}

export interface IQuotationDisplayData {
    proposerName: string
    totalLives: number
    totalPremium: number
    ratePerMille: number
    status: string
    statusLabel: string
    overview: IOverviewData
    riders: IRiderInfo[]
    demography: IDemographyRow[]
    history: IHistoryData
    members: IMembersData
}

export interface IUseGTLQuotationDetailReturn {
    activeTab: DetailTab
    setActiveTab: (tab: DetailTab) => void
    selectedAction: WorkflowAction | null
    handleActionSelect: (action: WorkflowAction) => void
    remarks: string
    setRemarks: (val: string) => void
    isSubmitting: boolean
    handleSubmitAction: () => void
    availableActions: IWorkflowActionConfig[]
    displayData: IQuotationDisplayData
    isLoading: boolean
}

// ============================================================================
// Demo Data Defaults
// ============================================================================

const DEMO_OVERVIEW: IOverviewData = {
    proposerName: 'Tata Consultancy Services Ltd.',
    proposerPAN: 'AAACT2727Q',
    proposerGSTIN: '27AAACT2727Q1ZP',
    rmName: 'Rajesh Sharma',
    rmCode: 'RM-2045',
    imdName: 'Aon India Insurance Brokers',
    imdCode: 'IMD-8821',
    contactPerson: 'Priya Mehta',
    contactEmail: 'priya.mehta@tcs.com',
    contactPhone: '+91 98765 43210',
    businessType: 'New Business',
    policyPeriod: '01 Apr 2026 - 31 Mar 2027',
}

const DEMO_RIDERS: IRiderInfo[] = [
    {
        name: 'Accidental Death Benefit (ADB)',
        code: 'ADB',
        enabled: true,
        saAmount: 5000000,
    },
    {
        name: 'Accidental Total Permanent Disability (ATPD)',
        code: 'ATPD',
        enabled: true,
        saAmount: 5000000,
    },
    { name: 'Critical Illness (CI)', code: 'CI', enabled: false, saAmount: 0 },
    {
        name: 'Terminal Illness (TI)',
        code: 'TI',
        enabled: true,
        saAmount: 2500000,
    },
    {
        name: 'Waiver of Premium (WOP)',
        code: 'WOP',
        enabled: false,
        saAmount: 0,
    },
]

const DEMO_DEMOGRAPHY: IDemographyRow[] = [
    {
        ageBand: '18-25',
        count: 45,
        sumAssured: 225000000,
        occupationClass: 'Class I',
    },
    {
        ageBand: '26-35',
        count: 120,
        sumAssured: 600000000,
        occupationClass: 'Class I',
    },
    {
        ageBand: '36-45',
        count: 85,
        sumAssured: 425000000,
        occupationClass: 'Class II',
    },
    {
        ageBand: '46-55',
        count: 40,
        sumAssured: 200000000,
        occupationClass: 'Class II',
    },
    {
        ageBand: '56-65',
        count: 10,
        sumAssured: 50000000,
        occupationClass: 'Class III',
    },
]

const DEMO_HISTORY: IHistoryData = {
    hasPreviousPolicy: false,
}

const DEMO_MEMBERS: IMembersData = {
    totalMembers: 300,
    uploadDate: '2026-02-15',
    dataQualityScore: 94.5,
}

// ============================================================================
// Hook
// ============================================================================

export function useGTLQuotationDetail(
    groupId: string | undefined
): IUseGTLQuotationDetailReturn {
    const { t } = useTranslation()
    const { data: group, isLoading } = useGTLQuotationGroup(groupId)
    const { activeRole } = useGTLStore()

    const [activeTab, setActiveTab] = useState<DetailTab>('overview')
    const [selectedAction, setSelectedAction] = useState<WorkflowAction | null>(
        null
    )
    const [remarks, setRemarks] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)

    const availableActions: IWorkflowActionConfig[] = useMemo(() => {
        if (activeRole === 'UW') {
            return [
                {
                    code: 'APPR',
                    label: t('gtl.detail.actions.approve', 'Approve'),
                    variant: 'success',
                },
                {
                    code: 'REJT',
                    label: t('gtl.detail.actions.reject', 'Reject'),
                    variant: 'danger',
                },
                {
                    code: 'REFSALE',
                    label: t('gtl.detail.actions.referSales', 'Refer to Sales'),
                    variant: 'primary',
                },
            ]
        }
        // AGENT or BROKER: can only refer to UW
        return [
            {
                code: 'REFUW',
                label: t('gtl.detail.actions.referUW', 'Refer to UW'),
                variant: 'warning',
            },
        ]
    }, [t, activeRole])

    const displayData: IQuotationDisplayData = useMemo(() => {
        const totalLives = DEMO_DEMOGRAPHY.reduce((s, r) => s + r.count, 0)
        return {
            proposerName: group?.companyname || DEMO_OVERVIEW.proposerName,
            totalLives,
            totalPremium: 1875000,
            ratePerMille: 0.625,
            status: group?.status || 'DRAFT',
            statusLabel: group?.status || 'Draft',
            overview: DEMO_OVERVIEW,
            riders: DEMO_RIDERS,
            demography: DEMO_DEMOGRAPHY,
            history: DEMO_HISTORY,
            members: DEMO_MEMBERS,
        }
    }, [group])

    const handleActionSelect = useCallback((action: WorkflowAction) => {
        setSelectedAction((prev) => (prev === action ? null : action))
        setRemarks('')
    }, [])

    const handleSubmitAction = useCallback(() => {
        if (!selectedAction) return

        setIsSubmitting(true)
        logger.info('GTLQuotationDetail', 'Workflow action submitted (demo)', {
            groupId,
            action: selectedAction,
            remarks,
        })

        toast.success(
            t(
                'gtl.detail.actionSubmitted',
                'Action "{action}" submitted successfully'
            ).replace('{action}', selectedAction)
        )

        setIsSubmitting(false)
        setSelectedAction(null)
        setRemarks('')
    }, [selectedAction, groupId, remarks, t])

    return {
        activeTab,
        setActiveTab,
        selectedAction,
        handleActionSelect,
        remarks,
        setRemarks,
        isSubmitting,
        handleSubmitAction,
        availableActions,
        displayData,
        isLoading,
    }
}
