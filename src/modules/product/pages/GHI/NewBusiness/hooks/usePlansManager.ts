/**
 * usePlansManager - Core hook for multi-plan quotation management
 *
 * Manages plan CRUD, coverage + risk page data swapping between plans,
 * per-plan premium calculation, STP evaluation, submission, and comparison selection.
 *
 * Data swapping: When switching between plans, the hook snapshots both
 * COVERAGE and RISKPAGE formData values and restores the target plan's values.
 */
import { useCallback, useMemo, useRef, useState } from 'react'
import { useFormContext } from 'react-hook-form'
import { useGHIStore } from '../../store/ghiStore'
import { useProductConfig } from '@/context/ProductConfigContext'
import { useUIStore } from '@/store'
import { useTranslation } from '@/context/LanguageContext'
import {
    saveGHIQuotation,
    saveQuotationAttribute,
    getAllGHIQuotations,
    getQuotationAttribute,
    getGHIQuotationInfo,
    submitGHIPlan,
    parseGHIPremiumFromOutput,
    parseWorkflowFromQuotationInfo,
    parseSTPFromQuotationInfo,
    parseWorkflowHistory,
    finalizeQuote,
    createProposal,
    saveWorkflowAction,
} from '../../services'
import type {
    QuotationAttributeItem,
    ISubmitGHIPlanResponse,
} from '../../services'

import { calculateGHIPremium } from '../utils/ghiPremiumAdapter'
import { storage } from '@/hooks/useStorage'
import { getTodayApiFormat } from '@/constants/date'
import {
    GHI_PLAN_LIMITS,
    GHI_PLAN_STATUS,
    GHI_DEFAULT_PLAN_NAMES,
    GHI_ATTRIBUTE_TYPES,
    GHI_BUSINESS_TYPES,
    GHI_RECORD_STATUS,
    GHI_QUOTATION_TYPES,
    GHI_WORKFLOW_ACTIONS,
} from '../../constants/ghi'
import {
    UI_TO_API_SECTION,
    getMultiselectKeywords,
    toMultiselectArray,
    buildCoverageAttributeData,
    getHiddenKeywords,
} from './useGHISaveFlow'
import type {
    IGHIFormData,
    IGHICoverageSectionState,
    IGHIPlanVariant,
    IGHIPlanPremiumSummary,
    IDemographyRow,
} from '../../types/ghi.types'
import type { CoverageMapItem } from '@/services/quoteCalculationService'
import type { CoverageSectionConfig } from '@/services/productConfig/types'
import type { WorkflowFinalStatus } from '@modules/product/pages/NewBusiness/Shared/components'
import { logger } from '@/utils'

// ============================================================================
// Types
// ============================================================================

interface IUsePlansManagerParams {
    formData?: IGHIFormData
    updateFormData?: (updates: Partial<IGHIFormData>) => void
    readOnly?: boolean
}

interface IUsePlansManagerReturn {
    plans: IGHIPlanVariant[]
    activePlanId: string | null
    isEditing: boolean
    isLoading: boolean
    isAnyOperationInProgress: boolean

    handleAddPlan: () => Promise<void>
    handleClonePlan: (sourcePlanId: string) => Promise<void>
    handleDeletePlan: (planId: string) => Promise<void>
    handleRenamePlan: (planId: string, name: string) => void

    handleEditPlan: (planId: string) => void
    handleExitEdit: () => Promise<void>

    handleCalculatePlan: (planId: string) => Promise<void>
    handleSaveAndCalculate: () => Promise<void>
    handleCalculateAll: () => Promise<void>

    handleSubmitPlan: (planId: string) => Promise<ISubmitGHIPlanResponse | null>
    handlePlanWorkflowAction: (
        planId: string,
        actioncode: string,
        wfrequestid: number,
        comment?: string
    ) => Promise<WorkflowFinalStatus>
    handleProceedPlan: (planId: string) => Promise<void>
    handleValidateMembers: (planId: string) => Promise<void>
    handleMemberWorkflowAction: (
        planId: string,
        actioncode: string,
        wfrequestid: number,
        comment?: string
    ) => Promise<void>
    handleFinalizePlan: (planId: string) => Promise<void>

    selectedForComparison: string[]
    toggleComparison: (planId: string) => void
    canCompare: boolean

    loadPlansFromServer: (groupId: string) => Promise<void>
    initializePlans: (groupId: string) => Promise<void>
    refreshPlanData: (groupId: string) => Promise<void>

    /** Save coverage data for a specific plan quotationid */
    savePlanCoverage: (planQuotationId: string) => Promise<void>

    /** Save risk page data for a specific plan quotationid */
    savePlanRiskPage: (planQuotationId: string) => Promise<void>

    coverageMap: CoverageMapItem[]

    /** RISKPAGE keywords from ProductConfig (for PlansManagerStep to know which fields are risk-page) */
    riskPageKeywords: string[]
}

// ============================================================================
// Helpers
// ============================================================================

/** Extract coverage-related keys from formData based on ProductConfig */
function extractCoverageSnapshot(
    formData: IGHIFormData,
    coverageKeywords: string[]
): {
    values: Record<string, unknown>
    sections: Record<string, IGHICoverageSectionState>
    limitListData: Record<string, unknown>
    enabledCoversCount: number
} {
    const values: Record<string, unknown> = {}
    const limitListData: Record<string, unknown> = {}
    const formRecord = formData as Record<string, unknown>

    for (const kw of coverageKeywords) {
        if (formRecord[kw] !== undefined) {
            values[kw] = formRecord[kw]
        }
    }

    // Capture _FLAG keywords and LIM_*_LIST entries
    for (const key of Object.keys(formRecord)) {
        if (key.endsWith('_FLAG') && !values[key]) {
            values[key] = formRecord[key]
        }
        if (key.startsWith('LIM_') && key.endsWith('_LIST')) {
            limitListData[key] = formRecord[key]
        }
    }

    const sections = formData.coverageSections
        ? { ...formData.coverageSections }
        : {}
    const enabledCoversCount = Object.values(sections).filter(
        (s) => s.enabled
    ).length

    return { values, sections, limitListData, enabledCoversCount }
}

/** Build coverage defaults from ProductConfig for new plans (same shape as extractCoverageSnapshot) */
function buildCoverageDefaults(
    allDefaults: Record<string, string>,
    coverageKeywords: string[],
    coverageSections: CoverageSectionConfig[]
): {
    values: Record<string, unknown>
    sections: Record<string, IGHICoverageSectionState>
    limitListData: Record<string, unknown>
    enabledCoversCount: number
} {
    const values: Record<string, unknown> = {}
    for (const kw of coverageKeywords) {
        if (allDefaults[kw] !== undefined) values[kw] = allDefaults[kw]
    }
    for (const [key, value] of Object.entries(allDefaults)) {
        if (key.endsWith('_FLAG')) values[key] = value
    }

    const sections: Record<string, IGHICoverageSectionState> = {}
    let enabledCoversCount = 0
    for (const section of coverageSections) {
        const flagKey = `${section.code}_FLAG`
        const isEnabled =
            values[flagKey] === 'Y' ||
            section.isMandatory ||
            section.defaultSelected
        if (section.isMandatory || section.defaultSelected)
            values[flagKey] = 'Y'
        sections[section.code] = { enabled: isEnabled, values: {} }
        if (isEnabled) enabledCoversCount++
    }

    return { values, sections, limitListData: {}, enabledCoversCount }
}

/** Extract risk page keyword values from formData */
function extractRiskPageSnapshot(
    formData: IGHIFormData,
    riskPageKeywords: string[]
): {
    riskPageValues: Record<string, unknown>
    planDemography?: IDemographyRow[]
} {
    const riskPageValues: Record<string, unknown> = {}
    const formRecord = formData as Record<string, unknown>

    for (const kw of riskPageKeywords) {
        if (formRecord[kw] !== undefined) {
            riskPageValues[kw] = formRecord[kw]
        }
    }

    const planDemography = formData.demography?.length
        ? [...formData.demography]
        : undefined

    return { riskPageValues, planDemography }
}

/** Extract both coverage + risk page snapshot together */
function extractPlanSnapshot(
    formData: IGHIFormData,
    coverageKeywords: string[],
    riskPageKeywords: string[]
): {
    values: Record<string, unknown>
    sections: Record<string, IGHICoverageSectionState>
    limitListData: Record<string, unknown>
    enabledCoversCount: number
    riskPageValues: Record<string, unknown>
    planDemography?: IDemographyRow[]
} {
    const coverageSnap = extractCoverageSnapshot(formData, coverageKeywords)
    const riskSnap = extractRiskPageSnapshot(formData, riskPageKeywords)
    return { ...coverageSnap, ...riskSnap }
}

/**
 * Derive plan status from server workflow/metadata after submission.
 * Called during loadPlansFromServer to correctly restore statuses on refresh.
 */
function derivePostSubmitStatus(
    workflow: {
        wfrequestid?: number
        allowedActions: Array<{ actioncode: string; actionname?: string }>
        wfstatus?: string
        masterStatus?: string
        lastActionCategory?: string
        lastActionCode?: string
    },
    _stp: {
        stpResult?: 'PASS' | 'FAIL'
        stpFailedRules: unknown[]
        stpFailedCount: number
    },
    infoData?: unknown
): IGHIPlanVariant['status'] {
    const info = infoData as Record<string, unknown> | null | undefined
    const wfstatus = workflow.wfstatus?.toUpperCase()

    // Terminal rejection — check both wfstatus and lastActionCategory/lastActionCode
    if (wfstatus === 'REJT')
        return GHI_PLAN_STATUS.REJECTED as IGHIPlanVariant['status']
    if (
        workflow.lastActionCategory === 'FINALREJT' ||
        workflow.lastActionCode === 'REJT'
    )
        return GHI_PLAN_STATUS.REJECTED as IGHIPlanVariant['status']

    // Check if finalized via stage code in inputjson/metadata
    const inputStr = info?.inputstring || info?.inputjson
    if (inputStr) {
        try {
            const inputData =
                typeof inputStr === 'string' ? JSON.parse(inputStr) : inputStr
            if (
                inputData?.stagecode === 'FINALIZEQUOTE' ||
                inputData?.isFinalized === true
            ) {
                return GHI_PLAN_STATUS.FINALIZED as IGHIPlanVariant['status']
            }
        } catch {
            /* ignore */
        }
    }

    // Check member validation from metadata
    const metadata = info?.metadata
    if (metadata) {
        try {
            const meta =
                typeof metadata === 'string' ? JSON.parse(metadata) : metadata
            if (meta.memberValidationStatus === 'MEMBER_APPROVED')
                return GHI_PLAN_STATUS.MEMBER_APPROVED as IGHIPlanVariant['status']
            if (meta.memberValidationStatus === 'MEMBER_REVIEW')
                return GHI_PLAN_STATUS.MEMBER_REVIEW as IGHIPlanVariant['status']
            if (meta.memberValidationStatus === 'MEMBER_VALIDATED')
                return GHI_PLAN_STATUS.MEMBER_VALIDATED as IGHIPlanVariant['status']
            if (meta.memberValidationStatus === 'PROCEEDED')
                return GHI_PLAN_STATUS.PROCEEDED as IGHIPlanVariant['status']
        } catch {
            /* ignore */
        }
    }

    // UW final approval — masterStatus=FINAL + lastActionCategory=FINALAPPR (primary detection)
    if (
        workflow.masterStatus === 'FINAL' &&
        workflow.lastActionCategory === 'FINALAPPR'
    ) {
        return GHI_PLAN_STATUS.APPROVED as IGHIPlanVariant['status']
    }

    // Workflow complete = approved (backward-compatibility fallback)
    if (wfstatus === 'CMPL') {
        // Check if allowedActions still has PRCD → means APPROVED, waiting for sales to proceed
        const hasPRCD = workflow.allowedActions.some(
            (a) => a.actioncode === 'PRCD'
        )
        if (hasPRCD)
            return GHI_PLAN_STATUS.APPROVED as IGHIPlanVariant['status']
        // No actions left on CMPL → APPROVED (terminal approval)
        return GHI_PLAN_STATUS.APPROVED as IGHIPlanVariant['status']
    }

    // Still in workflow
    return GHI_PLAN_STATUS.SUBMITTED as IGHIPlanVariant['status']
}

/** Build formData updates from a plan's snapshot (coverage + risk page) */
function buildFormDataFromPlan(
    plan: IGHIPlanVariant,
    coverageKeywords: string[],
    riskPageKeywords: string[]
): Partial<IGHIFormData> {
    const updates: Record<string, unknown> = {}

    // Restore coverage keyword values
    for (const kw of coverageKeywords) {
        updates[kw] = plan.coverageValues[kw] ?? undefined
    }

    // Restore _FLAG keywords
    for (const [key, value] of Object.entries(plan.coverageValues)) {
        if (key.endsWith('_FLAG')) {
            updates[key] = value
        }
    }

    // Restore limit list data
    for (const [key, value] of Object.entries(plan.limitListData)) {
        updates[key] = value
    }

    // Restore coverage sections
    updates.coverageSections = plan.coverageSections

    // Restore risk page keyword values
    for (const kw of riskPageKeywords) {
        if (plan.riskPageValues[kw] !== undefined) {
            updates[kw] = plan.riskPageValues[kw]
        }
    }

    // Restore demography
    if (plan.planDemography) {
        updates.demography = plan.planDemography
    }

    return updates as Partial<IGHIFormData>
}

// ============================================================================
// Hook
// ============================================================================

export function usePlansManager({
    formData,
    updateFormData,
    readOnly,
}: IUsePlansManagerParams): IUsePlansManagerReturn {
    const { t } = useTranslation()
    const formContext = useFormContext()
    const resolvedFormData = formData ??
        (formContext?.getValues() as unknown as IGHIFormData) ?? {
            demography: [],
            coverageSections: {},
            repeaters: {},
        }
    const resolvedUpdateFormData = useCallback(
        (updates: Partial<IGHIFormData>) => {
            if (updateFormData) {
                updateFormData(updates)
            } else if (formContext) {
                Object.entries(updates).forEach(([key, value]) => {
                    formContext.setValue(key, value)
                })
            }
        },
        [updateFormData, formContext]
    )
    const { showToast } = useUIStore()
    const { config, getCoverageSections, getDefaultValues } = useProductConfig()

    const {
        planVariants,
        activePlanId,
        isEditingPlan,
        comparisonPlanIds,
        setPlanVariants,
        addPlanVariant,
        updatePlanVariant,
        removePlanVariant,
        setActivePlanId,
        setIsEditingPlan,
        toggleComparisonPlan,
    } = useGHIStore()

    const [isLoading, setIsLoading] = useState(false)
    const [isOperationInProgress, setIsOperationInProgress] = useState(false)

    // Ref-based guard to prevent StrictMode double-invocation of finalize
    const finalizingRef = useRef<Set<string>>(new Set())

    // Build list of COVERAGE_DATA keywords from ProductConfig
    const coverageKeywords = useMemo(() => {
        if (!config) return []
        return config.keywords
            .filter((kw) => kw.keywordsection === 'COVERAGE_DATA')
            .map((kw) => kw.keyword)
    }, [config])

    // Build list of RISKPAGE keywords from ProductConfig
    const riskPageKeywords = useMemo(() => {
        if (!config) return []
        return config.keywords
            .filter((kw) => {
                const apiSection =
                    kw.apiKeywordsection ||
                    UI_TO_API_SECTION[kw.keywordsection] ||
                    kw.keywordsection
                return apiSection === 'RISKPAGE'
            })
            .map((kw) => kw.keyword)
    }, [config])

    // Build set of System/Output keywords (should not be sent in save payloads)
    const systemOutputKeywords = useMemo(() => {
        if (!config) return new Set<string>()
        const set = new Set<string>()
        for (const kw of config.keywords) {
            const io = kw.inputoroutput?.toUpperCase()
            if (io && io !== 'I' && io !== 'INPUT') set.add(kw.keyword)
        }
        return set
    }, [config])

    // Multiselect metadata for API value conversion (comma-string → typed array)
    const msInfo = useMemo(() => {
        if (!config)
            return {
                multiselectFields: new Set<string>(),
                numericFields: new Set<string>(),
            }
        return getMultiselectKeywords(config)
    }, [config])

    // Build coverage map for premium breakdown
    const coverageMap = useMemo<CoverageMapItem[]>(() => {
        if (config?.coverageMap && config.coverageMap.length > 0) {
            return config.coverageMap
        }
        const sections = getCoverageSections()
        return sections.map((s) => ({
            coveragecode: s.code,
            coveragename: s.name,
        }))
    }, [config, getCoverageSections])

    const isAnyOperationInProgress = useMemo(
        () =>
            planVariants.some((p) => p.isCalculating || p.isSubmitting) ||
            isOperationInProgress,
        [planVariants, isOperationInProgress]
    )

    // ── Helpers ──

    const getGroupId = useCallback((): string => {
        const selectedConfig =
            storage.getData<Record<string, string>>('selectedConfig')
        return (
            (resolvedFormData.quotationgroupid as string) ||
            selectedConfig?.quotationgroupid ||
            ''
        )
    }, [resolvedFormData.quotationgroupid])

    const getPrimaryQuotationId = useCallback((): string => {
        const selectedConfig =
            storage.getData<Record<string, string>>('selectedConfig')
        return (
            (resolvedFormData.quotationid as string) ||
            selectedConfig?.quotationid ||
            ''
        )
    }, [resolvedFormData.quotationid])

    /** Save COVERSECTION attribute for a plan's quotationid (uses shared buildCoverageAttributeData) */
    const savePlanCoverage = useCallback(
        async (planQuotationId: string) => {
            const groupId = getGroupId()
            if (!groupId || !config) return

            const coverageData = buildCoverageAttributeData(
                resolvedFormData,
                config
            )
            if (Object.keys(coverageData).length === 0) return

            const items: QuotationAttributeItem[] = [
                {
                    attributetype: GHI_ATTRIBUTE_TYPES.COVERAGE,
                    data: coverageData,
                },
            ]

            await saveQuotationAttribute(groupId, items, true, planQuotationId)
        },
        [getGroupId, config, resolvedFormData]
    )

    /** Save RISKPAGE attribute for a plan's quotationid (uses shared getHiddenKeywords for filtering) */
    const savePlanRiskPage = useCallback(
        async (planQuotationId: string) => {
            const groupId = getGroupId()
            if (!groupId || !config) return

            const hidden = getHiddenKeywords(
                config,
                resolvedFormData as unknown as Record<string, string>
            )
            const formRecord = resolvedFormData as Record<string, unknown>
            const data: Record<string, unknown> = {}

            for (const kw of riskPageKeywords) {
                if (hidden.has(kw)) continue
                if (systemOutputKeywords.has(kw)) continue
                const value = formRecord[kw]
                if (value === undefined || value === null || value === '')
                    continue
                data[kw] = msInfo.multiselectFields.has(kw)
                    ? toMultiselectArray(value, msInfo.numericFields.has(kw))
                    : value
            }

            if (resolvedFormData.demography?.length) {
                data.DEMOGRAPHYDETAILS = resolvedFormData.demography.map(
                    (row) => ({
                        FROMAGEDEMOGRAPHY: row.fromAge,
                        TOAGEDEMOGRAPHY: row.toAge,
                        SIDEMOGRAPHY: row.sumInsured,
                        COUNTOFMEMBERS: row.countOfMembers,
                    })
                )
            }

            if (Object.keys(data).length === 0) return

            const items: QuotationAttributeItem[] = [
                { attributetype: GHI_ATTRIBUTE_TYPES.RISK_PAGE, data },
            ]

            await saveQuotationAttribute(groupId, items, true, planQuotationId)
        },
        [
            getGroupId,
            config,
            resolvedFormData,
            riskPageKeywords,
            msInfo,
            systemOutputKeywords,
        ]
    )

    /** Copy RISKPAGE from a source plan (or primary) to a target plan quotationid */
    const copyRiskPageFromPlan = useCallback(
        async (sourceQuotationId: string, targetQuotationId: string) => {
            const groupId = getGroupId()
            if (!groupId) return

            const response = await getQuotationAttribute(
                groupId,
                [GHI_ATTRIBUTE_TYPES.RISK_PAGE],
                sourceQuotationId || undefined
            )
            const rawRiskPage = response.data.response
            const riskPageItems = Array.isArray(rawRiskPage)
                ? rawRiskPage
                : rawRiskPage?.quotationattributelist
            if (!riskPageItems || riskPageItems.length === 0) {
                logger.warn(
                    'GHI',
                    `RISKPAGE not found for source ${sourceQuotationId} — new plan ${targetQuotationId} may fail calculation`
                )
                return
            }

            try {
                const riskPageData = JSON.parse(riskPageItems[0].quotationdata)
                const items: QuotationAttributeItem[] = [
                    {
                        attributetype: GHI_ATTRIBUTE_TYPES.RISK_PAGE,
                        data: riskPageData,
                    },
                ]

                await saveQuotationAttribute(
                    groupId,
                    items,
                    true,
                    targetQuotationId
                )
            } catch (error) {
                logger.error(
                    'GHI',
                    `Failed to copy RISKPAGE to plan ${targetQuotationId}`,
                    error
                )
            }
        },
        [getGroupId]
    )

    /** Copy COVERSECTION from a source plan to a target plan quotationid (for clone scenario) */
    // ── Plan CRUD ──

    const handleAddPlan = useCallback(async () => {
        if (readOnly || planVariants.length >= GHI_PLAN_LIMITS.MAX_PLANS) {
            if (planVariants.length >= GHI_PLAN_LIMITS.MAX_PLANS) {
                showToast(
                    t(
                        'ghi.plans.maxReached',
                        'Maximum number of plans reached'
                    ),
                    'warning'
                )
            }
            return
        }

        setIsOperationInProgress(true)
        try {
            const groupId = getGroupId()
            if (!groupId) {
                showToast(
                    t(
                        'ghi.plans.noGroup',
                        'Please complete previous steps first'
                    ),
                    'error'
                )
                return
            }

            const optionNumber =
                planVariants.filter((p) => !p.isPrimary).length + 1
            const planName = `${GHI_DEFAULT_PLAN_NAMES.OPTION_PREFIX} ${optionNumber}`

            const response = await saveGHIQuotation({
                quotationgroupid: groupId,
                quotationtype: GHI_QUOTATION_TYPES.PLAN,
                planname: planName,
                effectivedate: getTodayApiFormat(),
                inputData: {},
                status: GHI_PLAN_STATUS.DRAFT,
            })

            const newQuotationId = response.data?.response?.quotationid
            if (!newQuotationId) {
                throw new Error('No quotation ID returned')
            }

            // Copy RISKPAGE from primary to new plan so calc engine can read it
            const primaryId = getPrimaryQuotationId()
            await copyRiskPageFromPlan(primaryId, newQuotationId)

            // Snapshot current formData's RISKPAGE keywords for the new plan
            const riskSnap = extractRiskPageSnapshot(
                resolvedFormData,
                riskPageKeywords
            )

            // Apply coverage defaults from ProductConfig (same defaults BaseQuoteWizard applies for first plan)
            const defaults = buildCoverageDefaults(
                getDefaultValues(),
                coverageKeywords,
                getCoverageSections()
            )

            const newPlan: IGHIPlanVariant = {
                quotationid: newQuotationId,
                planName,
                quotationtype: GHI_QUOTATION_TYPES.PLAN,
                status: GHI_PLAN_STATUS.DRAFT as IGHIPlanVariant['status'],
                coverageValues: defaults.values,
                coverageSections: defaults.sections,
                limitListData: defaults.limitListData,
                enabledCoversCount: defaults.enabledCoversCount,
                isPrimary: false,
                isDirty: true,
                riskPageValues: riskSnap.riskPageValues,
                planDemography: riskSnap.planDemography,
            }

            addPlanVariant(newPlan)

            // Persist coverage defaults to server (same pattern as copyCoverageFromPlan)
            const flagData: Record<string, unknown> = {}
            for (const [key, value] of Object.entries(defaults.values)) {
                if (key.endsWith('_FLAG')) flagData[key] = value
            }
            if (Object.keys(flagData).length > 0) {
                saveQuotationAttribute(
                    groupId,
                    [
                        {
                            attributetype: GHI_ATTRIBUTE_TYPES.COVERAGE,
                            data: flagData,
                        },
                    ],
                    true,
                    newQuotationId
                ).catch((error) =>
                    logger.error(
                        'GHI',
                        'Failed to save coverage defaults',
                        error
                    )
                )
            }

            showToast(
                t('ghi.plans.created', 'Plan created successfully'),
                'success'
            )
        } catch (error) {
            logger.error('GHI', 'Failed to create plan', error)
            showToast(
                t('ghi.plans.createFailed', 'Failed to create plan'),
                'error'
            )
        } finally {
            setIsOperationInProgress(false)
        }
    }, [
        readOnly,
        planVariants.length,
        formData,
        riskPageKeywords,
        coverageKeywords,
        getGroupId,
        getPrimaryQuotationId,
        copyRiskPageFromPlan,
        addPlanVariant,
        getDefaultValues,
        getCoverageSections,
        showToast,
        t,
    ])

    const handleClonePlan = useCallback(
        async (sourcePlanId: string) => {
            if (readOnly || planVariants.length >= GHI_PLAN_LIMITS.MAX_PLANS)
                return

            setIsOperationInProgress(true)
            try {
                const groupId = getGroupId()
                const sourcePlan = planVariants.find(
                    (p) => p.quotationid === sourcePlanId
                )
                if (!groupId || !sourcePlan) return

                const planName = `Copy of ${sourcePlan.planName}`

                const response = await saveGHIQuotation({
                    quotationgroupid: groupId,
                    quotationtype: GHI_QUOTATION_TYPES.PLAN,
                    planname: planName,
                    effectivedate: getTodayApiFormat(),
                    inputData: {},
                    status: GHI_PLAN_STATUS.DRAFT,
                })

                const newQuotationId = response.data?.response?.quotationid
                if (!newQuotationId) throw new Error('No quotation ID returned')

                // Copy RISKPAGE + COVERSECTION from source to new plan
                const [riskResp, coverResp] = await Promise.all([
                    getQuotationAttribute(
                        groupId,
                        [GHI_ATTRIBUTE_TYPES.RISK_PAGE],
                        sourcePlanId
                    ),
                    getQuotationAttribute(
                        groupId,
                        [GHI_ATTRIBUTE_TYPES.COVERAGE],
                        sourcePlanId
                    ),
                ])

                const saveCalls: Promise<unknown>[] = []

                const rawRiskResp = riskResp.data?.response
                const riskItems = Array.isArray(rawRiskResp)
                    ? rawRiskResp
                    : rawRiskResp?.quotationattributelist
                if (riskItems && riskItems.length > 0) {
                    const rawRisk = riskItems[0].quotationdata
                    const riskData =
                        typeof rawRisk === 'string'
                            ? JSON.parse(rawRisk)
                            : rawRisk
                    saveCalls.push(
                        saveQuotationAttribute(
                            groupId,
                            [
                                {
                                    attributetype:
                                        GHI_ATTRIBUTE_TYPES.RISK_PAGE,
                                    data: riskData,
                                },
                            ],
                            true,
                            newQuotationId
                        )
                    )
                }

                const rawCoverResp = coverResp.data?.response
                const coverItems = Array.isArray(rawCoverResp)
                    ? rawCoverResp
                    : rawCoverResp?.quotationattributelist
                if (coverItems && coverItems.length > 0) {
                    const rawCover = coverItems[0].quotationdata
                    const coverData =
                        typeof rawCover === 'string'
                            ? JSON.parse(rawCover)
                            : rawCover
                    saveCalls.push(
                        saveQuotationAttribute(
                            groupId,
                            [
                                {
                                    attributetype: GHI_ATTRIBUTE_TYPES.COVERAGE,
                                    data: coverData,
                                },
                            ],
                            true,
                            newQuotationId
                        )
                    )
                }

                if (saveCalls.length > 0) {
                    await Promise.all(saveCalls)
                }

                const clonedPlan: IGHIPlanVariant = {
                    quotationid: newQuotationId,
                    planName,
                    quotationtype: GHI_QUOTATION_TYPES.PLAN,
                    status: GHI_PLAN_STATUS.CONFIGURED as IGHIPlanVariant['status'],
                    coverageValues: { ...sourcePlan.coverageValues },
                    coverageSections: { ...sourcePlan.coverageSections },
                    limitListData: { ...sourcePlan.limitListData },
                    enabledCoversCount: sourcePlan.enabledCoversCount,
                    isPrimary: false,
                    isDirty: true,
                    riskPageValues: { ...sourcePlan.riskPageValues },
                    planDemography: sourcePlan.planDemography
                        ? [...sourcePlan.planDemography]
                        : undefined,
                }

                addPlanVariant(clonedPlan)
                showToast(
                    t('ghi.plans.cloned', 'Plan cloned successfully'),
                    'success'
                )
            } catch (error) {
                logger.error('GHI', 'Failed to clone plan', error)
                showToast(
                    t('ghi.plans.cloneFailed', 'Failed to clone plan'),
                    'error'
                )
            } finally {
                setIsOperationInProgress(false)
            }
        },
        [readOnly, planVariants, getGroupId, addPlanVariant, showToast, t]
    )

    const handleDeletePlan = useCallback(
        async (planId: string) => {
            const plan = planVariants.find((p) => p.quotationid === planId)
            if (!plan || plan.isPrimary || readOnly) {
                if (plan?.isPrimary) {
                    showToast(
                        t(
                            'ghi.plans.cannotDeletePrimary',
                            'Primary plan cannot be deleted'
                        ),
                        'warning'
                    )
                }
                return
            }

            setIsOperationInProgress(true)
            try {
                await saveGHIQuotation({
                    quotationid: planId,
                    inputData: {},
                    status: GHI_RECORD_STATUS.INACTIVE,
                })

                removePlanVariant(planId)

                if (activePlanId === planId) {
                    setActivePlanId(null)
                    setIsEditingPlan(false)
                }

                showToast(t('ghi.plans.deleted', 'Plan deleted'), 'success')
            } catch (error) {
                logger.error('GHI', 'Failed to delete plan', error)
                showToast(
                    t('ghi.plans.deleteFailed', 'Failed to delete plan'),
                    'error'
                )
            } finally {
                setIsOperationInProgress(false)
            }
        },
        [
            planVariants,
            readOnly,
            activePlanId,
            removePlanVariant,
            setActivePlanId,
            setIsEditingPlan,
            showToast,
            t,
        ]
    )

    const handleRenamePlan = useCallback(
        (planId: string, name: string) => {
            if (readOnly || !name.trim()) return
            updatePlanVariant(planId, { planName: name.trim() })
            // Fire-and-forget server rename
            saveGHIQuotation({
                quotationid: planId,
                planname: name.trim(),
                inputData: {},
                mergeinput: true,
            }).catch((error) =>
                logger.error('GHI', 'Failed to rename plan', error)
            )
        },
        [readOnly, updatePlanVariant]
    )

    // ── Edit mode (coverage + risk page data swapping) ──

    const handleEditPlan = useCallback(
        (planId: string) => {
            if (readOnly) return
            const plan = planVariants.find((p) => p.quotationid === planId)
            if (plan?.isFinalized || plan?.status === GHI_PLAN_STATUS.FINALIZED)
                return

            // Snapshot current formData → save to previous plan
            if (activePlanId && activePlanId !== planId) {
                const snapshot = extractPlanSnapshot(
                    resolvedFormData,
                    coverageKeywords,
                    riskPageKeywords
                )
                updatePlanVariant(activePlanId, {
                    coverageValues: snapshot.values,
                    coverageSections: snapshot.sections,
                    limitListData: snapshot.limitListData,
                    enabledCoversCount: snapshot.enabledCoversCount,
                    riskPageValues: snapshot.riskPageValues,
                    planDemography: snapshot.planDemography,
                })
            }

            // Load target plan's values into formData
            const targetPlan = planVariants.find(
                (p) => p.quotationid === planId
            )
            if (targetPlan) {
                const hasCoverageData =
                    Object.keys(targetPlan.coverageValues).length > 0
                if (hasCoverageData) {
                    const updates = buildFormDataFromPlan(
                        targetPlan,
                        coverageKeywords,
                        riskPageKeywords
                    )
                    resolvedUpdateFormData(updates)
                } else {
                    // New plan with no coverage data — apply ProductConfig defaults
                    const defaults = buildCoverageDefaults(
                        getDefaultValues(),
                        coverageKeywords,
                        getCoverageSections()
                    )
                    const planWithDefaults: IGHIPlanVariant = {
                        ...targetPlan,
                        coverageValues: defaults.values,
                        coverageSections: defaults.sections,
                        limitListData: defaults.limitListData,
                    }
                    const updates = buildFormDataFromPlan(
                        planWithDefaults,
                        coverageKeywords,
                        riskPageKeywords
                    )
                    resolvedUpdateFormData(updates)
                    updatePlanVariant(planId, {
                        coverageValues: defaults.values,
                        coverageSections: defaults.sections,
                        enabledCoversCount: defaults.enabledCoversCount,
                    })
                }
            }

            setActivePlanId(planId)
            setIsEditingPlan(true)
        },
        [
            readOnly,
            activePlanId,
            planVariants,
            formData,
            coverageKeywords,
            riskPageKeywords,
            updateFormData,
            updatePlanVariant,
            setActivePlanId,
            setIsEditingPlan,
            getDefaultValues,
            getCoverageSections,
        ]
    )

    const handleExitEdit = useCallback(async () => {
        if (!activePlanId) return

        // Snapshot current formData → save to active plan
        const snapshot = extractPlanSnapshot(
            resolvedFormData,
            coverageKeywords,
            riskPageKeywords
        )
        updatePlanVariant(activePlanId, {
            coverageValues: snapshot.values,
            coverageSections: snapshot.sections,
            limitListData: snapshot.limitListData,
            enabledCoversCount: snapshot.enabledCoversCount,
            riskPageValues: snapshot.riskPageValues,
            planDemography: snapshot.planDemography,
            isDirty: true,
            status:
                snapshot.enabledCoversCount > 0
                    ? GHI_PLAN_STATUS.CONFIGURED
                    : GHI_PLAN_STATUS.DRAFT,
        })

        // Save COVERSECTION (always) + RISKPAGE (only when demography exists) to server
        try {
            const saveCalls: Promise<void>[] = [savePlanCoverage(activePlanId)]
            if (
                resolvedFormData.demography &&
                resolvedFormData.demography.length > 0
            ) {
                saveCalls.push(savePlanRiskPage(activePlanId))
            }
            await Promise.all(saveCalls)
        } catch (error) {
            logger.error('GHI', 'Failed to save plan data on exit', error)
        }

        setIsEditingPlan(false)
    }, [
        activePlanId,
        resolvedFormData,
        coverageKeywords,
        riskPageKeywords,
        updatePlanVariant,
        savePlanCoverage,
        savePlanRiskPage,
        setIsEditingPlan,
    ])

    // ── Premium calculation ──

    const handleCalculatePlan = useCallback(
        async (planId: string) => {
            const plan = planVariants.find((p) => p.quotationid === planId)
            if (!plan) return
            if (plan.isFinalized || plan.status === GHI_PLAN_STATUS.FINALIZED)
                return

            updatePlanVariant(planId, {
                isCalculating: true,
                calculationError: null,
            })

            try {
                const result = await calculateGHIPremium(
                    resolvedFormData,
                    coverageMap,
                    planId
                )

                const planPremium: IGHIPlanPremiumSummary = {
                    basePremium: result.premiumData.basePremium,
                    netPremium: result.premiumData.netPremium,
                    gstAmount: result.premiumData.totalTax,
                    finalPremium: result.premiumData.finalPremium,
                    coveragePremiums: result.premiumData.addonPremiums.map(
                        (a) => ({
                            coverageCode: a.code,
                            coverageName: a.name,
                            premium: a.premium,
                        })
                    ),
                }

                updatePlanVariant(planId, {
                    premiumData: planPremium,
                    isDirty: false,
                    isCalculating: false,
                    status: GHI_PLAN_STATUS.CALCULATED,
                    lastCalculatedAt: new Date().toISOString(),
                    calculationError: null,
                    stpResult: result.stpResult,
                    stpFailedRules: result.stpFailedRules,
                })
            } catch (error) {
                const message =
                    error instanceof Error
                        ? error.message
                        : 'Calculation failed'
                updatePlanVariant(planId, {
                    isCalculating: false,
                    calculationError: message,
                })
                showToast(message, 'error')
            }
        },
        [
            planVariants,
            resolvedFormData,
            coverageMap,
            updatePlanVariant,
            showToast,
        ]
    )

    const handleSaveAndCalculate = useCallback(async () => {
        if (!activePlanId) return

        const snapshot = extractPlanSnapshot(
            resolvedFormData,
            coverageKeywords,
            riskPageKeywords
        )
        updatePlanVariant(activePlanId, {
            coverageValues: snapshot.values,
            coverageSections: snapshot.sections,
            limitListData: snapshot.limitListData,
            enabledCoversCount: snapshot.enabledCoversCount,
            riskPageValues: snapshot.riskPageValues,
            planDemography: snapshot.planDemography,
            isCalculating: true,
            calculationError: null,
        })

        try {
            // Save both RISKPAGE + COVERSECTION data
            await Promise.all([
                savePlanCoverage(activePlanId),
                savePlanRiskPage(activePlanId),
            ])

            // Calculate premium
            const result = await calculateGHIPremium(
                resolvedFormData,
                coverageMap,
                activePlanId
            )

            const planPremium: IGHIPlanPremiumSummary = {
                basePremium: result.premiumData.basePremium,
                netPremium: result.premiumData.netPremium,
                gstAmount: result.premiumData.totalTax,
                finalPremium: result.premiumData.finalPremium,
                coveragePremiums: result.premiumData.addonPremiums.map((a) => ({
                    coverageCode: a.code,
                    coverageName: a.name,
                    premium: a.premium,
                })),
            }

            updatePlanVariant(activePlanId, {
                premiumData: planPremium,
                isDirty: false,
                isCalculating: false,
                status: GHI_PLAN_STATUS.CALCULATED,
                lastCalculatedAt: new Date().toISOString(),
                calculationError: null,
                stpResult: result.stpResult,
                stpFailedRules: result.stpFailedRules,
            })

            showToast(
                t('ghi.plans.calculated', 'Premium calculated successfully'),
                'success'
            )
        } catch (error) {
            const message =
                error instanceof Error ? error.message : 'Calculation failed'
            updatePlanVariant(activePlanId, {
                isCalculating: false,
                calculationError: message,
            })
            showToast(message, 'error')
        }
    }, [
        activePlanId,
        formData,
        coverageKeywords,
        riskPageKeywords,
        coverageMap,
        savePlanCoverage,
        savePlanRiskPage,
        updatePlanVariant,
        showToast,
        t,
    ])

    const handleCalculateAll = useCallback(async () => {
        const configuredPlans = planVariants.filter(
            (p) =>
                p.status !== GHI_PLAN_STATUS.DRAFT && p.enabledCoversCount > 0
        )

        let failedCount = 0
        for (const plan of configuredPlans) {
            try {
                await handleCalculatePlan(plan.quotationid)
            } catch {
                failedCount++
            }
        }
        if (failedCount > 0) {
            showToast(
                t(
                    'ghi.plans.calcAllPartialFail',
                    `${failedCount} of ${configuredPlans.length} plans failed to calculate`
                ),
                'warning'
            )
        }
    }, [planVariants, handleCalculatePlan, showToast, t])

    // ── Submit per plan ──

    const handleSubmitPlan = useCallback(
        async (planId: string): Promise<ISubmitGHIPlanResponse | null> => {
            const plan = planVariants.find((p) => p.quotationid === planId)
            if (!plan || plan.status !== GHI_PLAN_STATUS.CALCULATED) return null

            updatePlanVariant(planId, { isSubmitting: true })
            try {
                const response = await submitGHIPlan(
                    planId,
                    getTodayApiFormat()
                )

                // Extract workflow data from response
                const wfResponse = response.workflowresponse?.[0]
                const allowedActions =
                    wfResponse?.allowedactions
                        ?.filter((a) => !a.isdisabled)
                        .map((a) => ({
                            actioncode: a.actioncode,
                            actionname: a.actionname,
                        })) || []

                updatePlanVariant(planId, {
                    isSubmitting: false,
                    status: GHI_PLAN_STATUS.SUBMITTED,
                    wfrequestid:
                        wfResponse?.wfrequestid || response.wfrequestid,
                    allowedActions,
                    wfstatus: response.wfstatus,
                })
                showToast(
                    t('ghi.plans.submitted', 'Quote submitted successfully'),
                    'success'
                )
                return response
            } catch (error) {
                const message =
                    error instanceof Error ? error.message : 'Submission failed'
                updatePlanVariant(planId, { isSubmitting: false })
                showToast(message, 'error')
                return null
            }
        },
        [planVariants, updatePlanVariant, showToast, t]
    )

    // ── Workflow action per plan ──

    const handlePlanWorkflowAction = useCallback(
        async (
            planId: string,
            actioncode: string,
            wfrequestid: number,
            comment?: string
        ): Promise<WorkflowFinalStatus> => {
            try {
                await saveWorkflowAction(
                    actioncode,
                    'SALES',
                    planId,
                    wfrequestid,
                    comment
                )

                // Re-fetch authoritative state from server instead of guessing
                try {
                    const infoResp = await getGHIQuotationInfo(planId)
                    const data = infoResp.data?.response
                    if (data) {
                        const workflow = parseWorkflowFromQuotationInfo(
                            data.workflowinfo
                        )
                        const stp = parseSTPFromQuotationInfo(
                            data.stpdetail,
                            data.outputvalues
                        )
                        const premiumData = parseGHIPremiumFromOutput(
                            data.outputvalues
                        )
                        const workflowHistory = parseWorkflowHistory(
                            data.workflowinfo
                        )
                        const derivedStatus = derivePostSubmitStatus(
                            workflow,
                            stp,
                            data
                        )

                        updatePlanVariant(planId, {
                            wfrequestid: workflow.wfrequestid,
                            allowedActions: workflow.allowedActions,
                            wfstatus: workflow.wfstatus,
                            status: derivedStatus,
                            workflowHistory,
                            ...(premiumData && { premiumData }),
                            ...(stp.stpResult && {
                                stpResult: stp.stpResult,
                                stpFailedRules: stp.stpFailedRules,
                            }),
                        })
                    }
                } catch {
                    // Fallback: derive from action code if re-fetch fails
                    const completionActions = ['APPR', 'FINALAPPR', 'PRCD']
                    const rejectionActions = ['REJT']
                    if (completionActions.includes(actioncode.toUpperCase())) {
                        updatePlanVariant(planId, {
                            allowedActions: [],
                            wfstatus: 'CMPL',
                            status:
                                actioncode.toUpperCase() === 'PRCD'
                                    ? GHI_PLAN_STATUS.PROCEEDED
                                    : GHI_PLAN_STATUS.APPROVED,
                        })
                    } else if (
                        rejectionActions.includes(actioncode.toUpperCase())
                    ) {
                        updatePlanVariant(planId, {
                            allowedActions: [],
                            wfstatus: 'REJT',
                            status: GHI_PLAN_STATUS.REJECTED,
                        })
                    } else {
                        updatePlanVariant(planId, {
                            allowedActions: [],
                            wfstatus: 'INPR',
                        })
                    }
                }

                const completionActions = ['APPR', 'FINALAPPR', 'PRCD']
                const rejectionActions = ['REJT']
                let status: WorkflowFinalStatus = 'IN_PROGRESS'
                if (completionActions.includes(actioncode.toUpperCase()))
                    status = 'COMPLETE'
                if (rejectionActions.includes(actioncode.toUpperCase()))
                    status = 'REJECTED'

                if (status === 'COMPLETE') {
                    showToast(
                        t(
                            'ghi.plans.workflowComplete',
                            'Workflow action completed'
                        ),
                        'success'
                    )
                } else if (status === 'REJECTED') {
                    showToast(
                        t('ghi.plans.workflowRejected', 'Quote rejected'),
                        'info'
                    )
                } else {
                    showToast(
                        t(
                            'ghi.plans.workflowReferred',
                            'Quote referred successfully'
                        ),
                        'success'
                    )
                }

                return status
            } catch (error) {
                const message =
                    error instanceof Error
                        ? error.message
                        : 'Workflow action failed'
                showToast(message, 'error')
                return 'IN_PROGRESS'
            }
        },
        [updatePlanVariant, showToast, t]
    )

    // ── Proceed (sales accepts approved quote) ──

    const handleProceedPlan = useCallback(
        async (planId: string) => {
            const plan = planVariants.find((p) => p.quotationid === planId)
            if (!plan) return

            // PRCD is a workflow action — use the plan's wfrequestid
            if (
                plan.wfrequestid &&
                plan.allowedActions?.some((a) => a.actioncode === 'PRCD')
            ) {
                try {
                    await saveWorkflowAction(
                        'PRCD',
                        'SALES',
                        planId,
                        plan.wfrequestid
                    )
                    // Re-fetch server state
                    const infoResp = await getGHIQuotationInfo(planId)
                    const data = infoResp.data?.response
                    if (data) {
                        const workflow = parseWorkflowFromQuotationInfo(
                            data.workflowinfo
                        )
                        const stp = parseSTPFromQuotationInfo(
                            data.stpdetail,
                            data.outputvalues
                        )
                        const workflowHistory = parseWorkflowHistory(
                            data.workflowinfo
                        )
                        const derivedStatus = derivePostSubmitStatus(
                            workflow,
                            stp,
                            data
                        )
                        updatePlanVariant(planId, {
                            wfrequestid: workflow.wfrequestid,
                            allowedActions: workflow.allowedActions,
                            wfstatus: workflow.wfstatus,
                            status: derivedStatus,
                            workflowHistory,
                        })
                    } else {
                        updatePlanVariant(planId, {
                            status: GHI_PLAN_STATUS.PROCEEDED,
                            allowedActions: [],
                        })
                    }
                    showToast(
                        t(
                            'ghi.plans.proceeded',
                            'Quote accepted — ready for member validation'
                        ),
                        'success'
                    )
                } catch (error) {
                    const message =
                        error instanceof Error
                            ? error.message
                            : 'Proceed action failed'
                    showToast(message, 'error')
                }
            } else {
                // Direct status transition (no workflow action available)
                updatePlanVariant(planId, { status: GHI_PLAN_STATUS.PROCEEDED })
                showToast(
                    t(
                        'ghi.plans.proceeded',
                        'Quote accepted — ready for member validation'
                    ),
                    'success'
                )
            }
        },
        [planVariants, updatePlanVariant, showToast, t]
    )

    // ── Validate Members ──

    const handleValidateMembers = useCallback(
        async (planId: string) => {
            const plan = planVariants.find((p) => p.quotationid === planId)
            if (
                !plan ||
                (plan.status !== GHI_PLAN_STATUS.PROCEEDED &&
                    plan.status !== GHI_PLAN_STATUS.MEMBER_REVIEW)
            ) {
                showToast(
                    t(
                        'ghi.plans.wrongStatusForValidation',
                        'Plan must be in Proceeded status to validate members'
                    ),
                    'warning'
                )
                return
            }

            if (!(formData as Record<string, unknown>)._memberDataUploaded) {
                showToast(
                    t('ghi.plans.noMemberData', 'Upload member data first'),
                    'warning'
                )
                return
            }

            updatePlanVariant(planId, { isSubmitting: true })
            try {
                // Dynamically import the validation service
                const { validateMemberData, parseMemberValidationResponse } =
                    await import('../../services/ghiMemberValidationService')
                const groupId = getGroupId()
                const response = await validateMemberData(planId, groupId)
                const result = parseMemberValidationResponse(
                    response.data?.response
                )

                if (result.overallResult) {
                    updatePlanVariant(planId, {
                        status: GHI_PLAN_STATUS.MEMBER_VALIDATED,
                        memberValidationResult: result,
                        isSubmitting: false,
                    })
                    showToast(
                        t(
                            'ghi.plans.membersValidated',
                            'All members validated successfully'
                        ),
                        'success'
                    )
                } else {
                    updatePlanVariant(planId, {
                        status: GHI_PLAN_STATUS.MEMBER_REVIEW,
                        memberValidationResult: result,
                        isSubmitting: false,
                    })
                    showToast(
                        t(
                            'ghi.plans.memberValidationFailed',
                            `${result.failedMemberSerials.length} member validation failures found`
                        ),
                        'warning'
                    )
                }
            } catch (error) {
                // The validate API returns HTTP 400 when validation fails, but the
                // response body still contains the detailed validation results
                const errResp = (
                    error as { response?: { data?: { response?: unknown } } }
                ).response?.data?.response

                if (errResp) {
                    const { parseMemberValidationResponse } =
                        await import('../../services/ghiMemberValidationService')
                    const result = parseMemberValidationResponse(errResp)

                    updatePlanVariant(planId, {
                        status: result.overallResult
                            ? GHI_PLAN_STATUS.MEMBER_VALIDATED
                            : GHI_PLAN_STATUS.MEMBER_REVIEW,
                        memberValidationResult: result,
                        isSubmitting: false,
                    })

                    if (result.overallResult) {
                        showToast(
                            t(
                                'ghi.plans.membersValidated',
                                'All members validated successfully'
                            ),
                            'success'
                        )
                    } else {
                        showToast(
                            t(
                                'ghi.plans.memberValidationFailed',
                                `${result.failedMemberSerials.length} member validation failures found`
                            ),
                            'warning'
                        )
                    }
                    return
                }

                // Genuine error — no validation data in response
                updatePlanVariant(planId, { isSubmitting: false })
                logger.error('GHI', 'Failed to validate members', {
                    planId,
                    error,
                })
                const message =
                    error instanceof Error
                        ? error.message
                        : 'Member validation failed'
                showToast(message, 'error')
            }
        },
        [planVariants, formData, getGroupId, updatePlanVariant, showToast, t]
    )

    // ── Member-level workflow action (UW approve/reject/refer for member failures) ──

    const handleMemberWorkflowAction = useCallback(
        async (
            planId: string,
            actioncode: string,
            wfrequestid: number,
            comment?: string
        ) => {
            try {
                await saveWorkflowAction(
                    actioncode,
                    'UW',
                    planId,
                    wfrequestid,
                    comment
                )

                // Re-fetch server state
                try {
                    const infoResp = await getGHIQuotationInfo(planId)
                    const data = infoResp.data?.response
                    if (data) {
                        const workflow = parseWorkflowFromQuotationInfo(
                            data.workflowinfo
                        )
                        const stp = parseSTPFromQuotationInfo(
                            data.stpdetail,
                            data.outputvalues
                        )
                        const workflowHistory = parseWorkflowHistory(
                            data.workflowinfo
                        )
                        const derivedStatus = derivePostSubmitStatus(
                            workflow,
                            stp,
                            data
                        )
                        updatePlanVariant(planId, {
                            wfrequestid: workflow.wfrequestid,
                            allowedActions: workflow.allowedActions,
                            wfstatus: workflow.wfstatus,
                            status: derivedStatus,
                            workflowHistory,
                        })
                    }
                } catch (error) {
                    logger.warn(
                        'GHI',
                        'Failed to refresh after member workflow action, using client fallback',
                        error
                    )
                    if (actioncode === GHI_WORKFLOW_ACTIONS.APPROVE)
                        updatePlanVariant(planId, {
                            status: GHI_PLAN_STATUS.MEMBER_APPROVED,
                        })
                    else if (actioncode === GHI_WORKFLOW_ACTIONS.REJECT)
                        updatePlanVariant(planId, {
                            status: GHI_PLAN_STATUS.REJECTED,
                        })
                    else if (actioncode === GHI_WORKFLOW_ACTIONS.REFER_TO_SALES)
                        updatePlanVariant(planId, {
                            status: GHI_PLAN_STATUS.PROCEEDED,
                        })
                }

                showToast(
                    t(
                        'ghi.plans.memberWorkflowDone',
                        'Member review action completed'
                    ),
                    'success'
                )
            } catch (error) {
                const message =
                    error instanceof Error
                        ? error.message
                        : 'Workflow action failed'
                showToast(message, 'error')
            }
        },
        [updatePlanVariant, showToast, t]
    )

    // ── Finalize Plan ──

    const handleFinalizePlan = useCallback(
        async (planId: string) => {
            // Ref-based guard: prevents duplicate calls from React StrictMode double-invoke
            if (finalizingRef.current.has(planId)) return
            finalizingRef.current.add(planId)

            try {
                const plan = planVariants.find((p) => p.quotationid === planId)
                if (!plan) return

                // Guard: only MEMBER_VALIDATED, MEMBER_APPROVED, or MEMBER_REVIEW can be finalized
                // TODO: remove MEMBER_REVIEW once backend UW routing + allowed actions is ready
                if (
                    plan.status !== GHI_PLAN_STATUS.MEMBER_VALIDATED &&
                    plan.status !== GHI_PLAN_STATUS.MEMBER_APPROVED &&
                    plan.status !== GHI_PLAN_STATUS.MEMBER_REVIEW
                ) {
                    showToast(
                        t(
                            'ghi.plans.cannotFinalize',
                            'Plan must have validated members before finalizing'
                        ),
                        'warning'
                    )
                    return
                }

                // Guard: check if another plan is already finalized
                const alreadyFinalized = planVariants.some(
                    (p) =>
                        p.isFinalized || p.status === GHI_PLAN_STATUS.FINALIZED
                )
                if (alreadyFinalized) {
                    showToast(
                        t(
                            'ghi.plans.alreadyFinalized',
                            'Another plan is already finalized'
                        ),
                        'warning'
                    )
                    return
                }

                updatePlanVariant(planId, { isSubmitting: true })

                const effectiveDate =
                    ((formData as Record<string, unknown>)
                        .EFFECTIVEDATE as string) || getTodayApiFormat()

                // Step 1: Finalize the quote
                await finalizeQuote(planId, effectiveDate)

                // Step 2: Create proposal
                const proposalResp = await createProposal(planId, planId)
                const proposalId = proposalResp.data?.response?.quotationid

                updatePlanVariant(planId, {
                    status: GHI_PLAN_STATUS.FINALIZED,
                    isFinalized: true,
                    proposalId: proposalId || undefined,
                    isSubmitting: false,
                })

                // Store proposalId in selectedConfig for payment step
                if (proposalId) {
                    const selectedConfig =
                        storage.getData<Record<string, string>>(
                            'selectedConfig'
                        ) || {}
                    storage.setData('selectedConfig', {
                        ...selectedConfig,
                        proposalid: proposalId,
                    })
                }

                showToast(
                    t(
                        'ghi.plans.finalized',
                        'Quote finalized. Proposal created.'
                    ),
                    'success'
                )
            } catch (error) {
                updatePlanVariant(planId, { isSubmitting: false })
                const message =
                    error instanceof Error
                        ? error.message
                        : 'Finalization failed'
                showToast(message, 'error')
            } finally {
                finalizingRef.current.delete(planId)
            }
        },
        [planVariants, formData, updatePlanVariant, showToast, t]
    )

    // ── Comparison ──

    const canCompare = comparisonPlanIds.length >= 2

    // ── Server loading ──

    const loadPlansFromServer = useCallback(
        async (groupId: string) => {
            if (!groupId) return

            setIsLoading(true)
            try {
                const response = await getAllGHIQuotations(groupId)
                const quotations = response.data.response || []

                const activeQuotations = quotations.filter(
                    (q) => q.status !== GHI_RECORD_STATUS.INACTIVE
                )

                // Detect primary: quotationtype 'QUOTATION' is the original plan, 'PLAN' are variants.
                const primaryId =
                    activeQuotations.find(
                        (q) => q.quotationtype === 'QUOTATION'
                    )?.quotationid || activeQuotations[0]?.quotationid

                // Per-plan: fetch (RISKPAGE + COVERSECTION attributes) ‖ (quotation info)
                const { freshDraftIds } = useGHIStore.getState()
                const perPlanData = await Promise.all(
                    activeQuotations.map(async (q) => {
                        // Skip per-plan API calls for freshly created DRAFTs — no RISKPAGE/COVERSECTION/premium on server yet
                        if (freshDraftIds.includes(q.quotationid)) {
                            return {
                                quotationid: q.quotationid,
                                riskData: null,
                                coverData: null,
                                infoData: null,
                            }
                        }

                        const [attrResp, infoResp] = await Promise.all([
                            getQuotationAttribute(
                                groupId,
                                [
                                    GHI_ATTRIBUTE_TYPES.RISK_PAGE,
                                    GHI_ATTRIBUTE_TYPES.COVERAGE,
                                ],
                                q.quotationid
                            ).catch(() => null),
                            getGHIQuotationInfo(q.quotationid).catch(
                                () => null
                            ),
                        ])

                        let riskData: Record<string, unknown> | null = null
                        let coverData: Record<string, unknown> | null = null

                        if (attrResp) {
                            const rawItems = attrResp.data.response
                            const items = Array.isArray(rawItems)
                                ? rawItems
                                : rawItems?.quotationattributelist
                            if (items) {
                                for (const item of items) {
                                    try {
                                        const parsed = JSON.parse(
                                            item.quotationdata
                                        )
                                        if (
                                            item.attributetype ===
                                            GHI_ATTRIBUTE_TYPES.RISK_PAGE
                                        )
                                            riskData = parsed
                                        if (
                                            item.attributetype ===
                                            GHI_ATTRIBUTE_TYPES.COVERAGE
                                        )
                                            coverData = parsed
                                    } catch {
                                        /* ignore parse errors */
                                    }
                                }
                            }
                        }

                        const infoData = infoResp?.data?.response ?? null

                        return {
                            quotationid: q.quotationid,
                            riskData,
                            coverData,
                            infoData,
                        }
                    })
                )
                const dataMap = new Map(
                    perPlanData.map((d) => [d.quotationid, d])
                )

                let optionIndex = 0
                const plans: IGHIPlanVariant[] = activeQuotations.map((q) => {
                    const isPrimary = q.quotationid === primaryId
                    const coverageValues: Record<string, unknown> = {}
                    const coverageSections: Record<
                        string,
                        IGHICoverageSectionState
                    > = {}
                    const limitListData: Record<string, unknown> = {}

                    const planData = dataMap.get(q.quotationid)

                    // Parse coverage data from COVERSECTION attribute
                    if (planData?.coverData) {
                        for (const [key, value] of Object.entries(
                            planData.coverData
                        )) {
                            if (
                                key.endsWith('_FLAG') ||
                                key.startsWith('LIM_') ||
                                coverageKeywords.includes(key)
                            ) {
                                coverageValues[key] = value
                            }
                            if (
                                key.startsWith('LIM_') &&
                                key.endsWith('_LIST')
                            ) {
                                limitListData[key] = value
                            }
                        }
                    }

                    // Parse premium from getGHIQuotationInfo's outputvalues
                    const premiumData = parseGHIPremiumFromOutput(
                        planData?.infoData?.outputvalues
                    )

                    // Count enabled covers from _FLAG keys
                    let enabledCoversCount = 0
                    for (const [key, value] of Object.entries(coverageValues)) {
                        if (key.endsWith('_FLAG') && value === 'Y') {
                            const code = key.replace('_FLAG', '')
                            coverageSections[code] = {
                                enabled: true,
                                values: {},
                            }
                            enabledCoversCount++
                        }
                    }

                    // Parse RISKPAGE data into riskPageValues + planDemography
                    const riskPageValues: Record<string, unknown> = {}
                    let planDemography: IDemographyRow[] | undefined
                    if (
                        planData?.riskData &&
                        typeof planData.riskData === 'object'
                    ) {
                        for (const [key, value] of Object.entries(
                            planData.riskData
                        )) {
                            if (
                                key === 'DEMOGRAPHYDETAILS' &&
                                Array.isArray(value)
                            ) {
                                planDemography = value.map(
                                    (row: Record<string, unknown>) => ({
                                        fromAge: Number(
                                            row.FROMAGEDEMOGRAPHY ?? 0
                                        ),
                                        toAge: Number(row.TOAGEDEMOGRAPHY ?? 0),
                                        sumInsured: Number(
                                            row.SIDEMOGRAPHY ?? 0
                                        ),
                                        countOfMembers: Number(
                                            row.COUNTOFMEMBERS ?? 0
                                        ),
                                    })
                                )
                            } else {
                                riskPageValues[key] = value
                            }
                        }
                    }

                    // Generate fallback name if server doesn't have one
                    let planName = q.planname
                    if (!planName) {
                        if (isPrimary) {
                            planName = GHI_DEFAULT_PLAN_NAMES.PRIMARY
                        } else {
                            optionIndex++
                            planName = `${GHI_DEFAULT_PLAN_NAMES.OPTION_PREFIX} ${optionIndex}`
                        }
                    }

                    // Parse workflow + STP from getGHIQuotationInfo
                    const workflow = parseWorkflowFromQuotationInfo(
                        planData?.infoData?.workflowinfo,
                        q.wfstatus
                    )
                    const stp = parseSTPFromQuotationInfo(
                        planData?.infoData?.stpdetail,
                        planData?.infoData?.outputvalues
                    )

                    // Parse workflow history from workflowinfo
                    const workflowHistory = parseWorkflowHistory(
                        planData?.infoData?.workflowinfo
                    )

                    // Derive status: workflow state > premium > covers
                    let planStatus: IGHIPlanVariant['status']
                    if (
                        workflow.wfstatus ||
                        workflow.allowedActions.length > 0
                    ) {
                        planStatus = derivePostSubmitStatus(
                            workflow,
                            stp,
                            planData?.infoData
                        )
                    } else if (premiumData) {
                        planStatus = GHI_PLAN_STATUS.CALCULATED
                    } else if (enabledCoversCount > 0) {
                        planStatus = GHI_PLAN_STATUS.CONFIGURED
                    } else {
                        planStatus = GHI_PLAN_STATUS.DRAFT
                    }

                    return {
                        quotationid: q.quotationid,
                        planName,
                        quotationtype: (q.quotationtype ||
                            GHI_QUOTATION_TYPES.PLAN) as 'QUOTATION' | 'PLAN',
                        referenceid: q.referenceid,
                        status: planStatus,
                        coverageValues,
                        coverageSections,
                        limitListData,
                        premiumData,
                        enabledCoversCount,
                        isPrimary,
                        isDirty: false,
                        lastCalculatedAt: premiumData
                            ? new Date().toISOString()
                            : undefined,
                        riskPageValues,
                        planDemography,
                        stpResult: stp.stpResult,
                        stpFailedRules: stp.stpFailedRules,
                        wfrequestid: workflow.wfrequestid,
                        allowedActions: workflow.allowedActions,
                        wfstatus: workflow.wfstatus,
                        workflowHistory,
                    }
                })

                setPlanVariants(plans)
            } catch (error) {
                logger.error('GHI', 'Failed to load plans from server', error)
            } finally {
                setIsLoading(false)
            }
        },
        [coverageKeywords, setPlanVariants]
    )

    /** Light server refresh — merges premium/STP/workflow into existing store without overwriting coverage/risk edits */
    const refreshPlanData = useCallback(
        async (_groupId: string) => {
            const currentPlans = useGHIStore.getState().planVariants
            if (currentPlans.length === 0) return

            try {
                const results = await Promise.all(
                    currentPlans.map(async (plan) => {
                        try {
                            const resp = await getGHIQuotationInfo(
                                plan.quotationid
                            )
                            return {
                                quotationid: plan.quotationid,
                                data: resp.data?.response ?? null,
                            }
                        } catch {
                            return { quotationid: plan.quotationid, data: null }
                        }
                    })
                )

                for (const { quotationid, data } of results) {
                    if (!data) continue

                    const premiumData = parseGHIPremiumFromOutput(
                        data.outputvalues
                    )
                    const workflow = parseWorkflowFromQuotationInfo(
                        data.workflowinfo
                    )
                    const stp = parseSTPFromQuotationInfo(
                        data.stpdetail,
                        data.outputvalues
                    )

                    const updates: Partial<IGHIPlanVariant> = {}
                    // Protect fresh in-memory premium from server overwrite.
                    // If the plan already has premiumData and isDirty === false (just calculated,
                    // whether from Plans page or Review page), trust in-memory data over server data.
                    const currentPlan = currentPlans.find(
                        (p) => p.quotationid === quotationid
                    )
                    const shouldUpdatePremium =
                        premiumData &&
                        (!currentPlan?.premiumData || currentPlan.isDirty)
                    if (shouldUpdatePremium) {
                        updates.premiumData = premiumData
                        updates.lastCalculatedAt = new Date().toISOString()
                    }
                    if (stp.stpResult) {
                        updates.stpResult = stp.stpResult
                        updates.stpFailedRules = stp.stpFailedRules
                    }
                    if (workflow.wfrequestid)
                        updates.wfrequestid = workflow.wfrequestid
                    if (workflow.allowedActions.length > 0)
                        updates.allowedActions = workflow.allowedActions

                    // Parse workflow history
                    const workflowHistory = parseWorkflowHistory(
                        data.workflowinfo
                    )
                    if (workflowHistory.length > 0)
                        updates.workflowHistory = workflowHistory

                    // Derive status: workflow state takes priority, then premium presence
                    if (
                        workflow.wfstatus ||
                        workflow.allowedActions.length > 0
                    ) {
                        updates.wfstatus = workflow.wfstatus
                        updates.allowedActions = workflow.allowedActions
                        updates.status = derivePostSubmitStatus(
                            workflow,
                            stp,
                            data
                        )
                    } else if (premiumData) {
                        updates.status = GHI_PLAN_STATUS.CALCULATED
                    }

                    if (Object.keys(updates).length > 0) {
                        updatePlanVariant(quotationid, updates)
                    }
                }
            } catch (error) {
                logger.error(
                    'GHI',
                    'Failed to refresh plan data from server',
                    error
                )
            }
        },
        [updatePlanVariant]
    )

    /** Initialize plans for a new or existing group */
    const initializePlans = useCallback(
        async (groupId: string) => {
            if (!groupId || planVariants.length > 0) return

            // Try loading from server first
            await loadPlansFromServer(groupId)

            // Check what we loaded
            const currentPlans = useGHIStore.getState().planVariants

            if (currentPlans.length === 0) {
                // 0 plans: auto-create the primary plan and enter edit mode
                const businessType = (formData as Record<string, unknown>)
                    .TYPEOFBUSINESS as string
                const isRenewalOrRollover =
                    businessType === GHI_BUSINESS_TYPES.RENEWAL ||
                    businessType === GHI_BUSINESS_TYPES.ROLLOVER
                const planName = isRenewalOrRollover
                    ? GHI_DEFAULT_PLAN_NAMES.EXPIRING
                    : GHI_DEFAULT_PLAN_NAMES.PRIMARY

                // Use the existing quotationid as the primary plan
                const primaryQuotationId = getPrimaryQuotationId()
                if (primaryQuotationId) {
                    const primaryPlan: IGHIPlanVariant = {
                        quotationid: primaryQuotationId,
                        planName,
                        quotationtype: 'QUOTATION',
                        status: GHI_PLAN_STATUS.DRAFT,
                        coverageValues: {},
                        coverageSections: {},
                        limitListData: {},
                        enabledCoversCount: 0,
                        isPrimary: true,
                        isDirty: true,
                        riskPageValues: {},
                    }

                    // Apply coverage defaults from ProductConfig
                    const defaults = buildCoverageDefaults(
                        getDefaultValues(),
                        coverageKeywords,
                        getCoverageSections()
                    )
                    primaryPlan.coverageValues = defaults.values
                    primaryPlan.coverageSections = defaults.sections
                    primaryPlan.limitListData = defaults.limitListData
                    primaryPlan.enabledCoversCount = defaults.enabledCoversCount
                    if (defaults.enabledCoversCount > 0)
                        primaryPlan.status = GHI_PLAN_STATUS.CONFIGURED

                    const riskSnap = extractRiskPageSnapshot(
                        resolvedFormData,
                        riskPageKeywords
                    )
                    primaryPlan.riskPageValues = riskSnap.riskPageValues
                    primaryPlan.planDemography = riskSnap.planDemography

                    resolvedUpdateFormData({
                        coverageSections: defaults.sections,
                        ...defaults.values,
                    } as Partial<IGHIFormData>)

                    setPlanVariants([primaryPlan])
                    setActivePlanId(primaryQuotationId)
                    setIsEditingPlan(true)
                }
            } else if (currentPlans.length === 1) {
                // 1 plan from server, unconfigured: auto-enter edit mode
                const plan = currentPlans[0]
                if (
                    plan.status === GHI_PLAN_STATUS.DRAFT &&
                    plan.enabledCoversCount === 0
                ) {
                    // Load plan's values into formData
                    const hasCoverageData =
                        Object.keys(plan.coverageValues).length > 0
                    if (hasCoverageData) {
                        const updates = buildFormDataFromPlan(
                            plan,
                            coverageKeywords,
                            riskPageKeywords
                        )
                        resolvedUpdateFormData(updates)
                    } else {
                        // No coverage data — apply defaults; risk page data preserved via planWithDefaults
                        const defaults = buildCoverageDefaults(
                            getDefaultValues(),
                            coverageKeywords,
                            getCoverageSections()
                        )
                        const planWithDefaults: IGHIPlanVariant = {
                            ...plan,
                            coverageValues: defaults.values,
                            coverageSections: defaults.sections,
                            limitListData: defaults.limitListData,
                            enabledCoversCount: defaults.enabledCoversCount,
                        }
                        const updates = buildFormDataFromPlan(
                            planWithDefaults,
                            coverageKeywords,
                            riskPageKeywords
                        )
                        resolvedUpdateFormData(updates)
                        updatePlanVariant(plan.quotationid, {
                            coverageValues: defaults.values,
                            coverageSections: defaults.sections,
                            enabledCoversCount: defaults.enabledCoversCount,
                        })
                    }
                    setActivePlanId(plan.quotationid)
                    setIsEditingPlan(true)
                }
            }
            // 2+ plans or 1 configured plan: stay on grid (mount effect handles view decision)
        },
        [
            planVariants.length,
            loadPlansFromServer,
            formData,
            coverageKeywords,
            riskPageKeywords,
            getPrimaryQuotationId,
            setPlanVariants,
            setActivePlanId,
            setIsEditingPlan,
            updateFormData,
            getDefaultValues,
            getCoverageSections,
            updatePlanVariant,
        ]
    )

    return {
        plans: planVariants,
        activePlanId,
        isEditing: isEditingPlan,
        isLoading,
        isAnyOperationInProgress,

        handleAddPlan,
        handleClonePlan,
        handleDeletePlan,
        handleRenamePlan,

        handleEditPlan,
        handleExitEdit,

        handleCalculatePlan,
        handleSaveAndCalculate,
        handleCalculateAll,

        handleSubmitPlan,
        handlePlanWorkflowAction,
        handleProceedPlan,
        handleValidateMembers,
        handleMemberWorkflowAction,
        handleFinalizePlan,

        selectedForComparison: comparisonPlanIds,
        toggleComparison: toggleComparisonPlan,
        canCompare,

        loadPlansFromServer,
        initializePlans,
        refreshPlanData,

        savePlanCoverage,
        savePlanRiskPage,

        coverageMap,
        riskPageKeywords,
    }
}
