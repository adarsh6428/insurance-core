import { useState, useCallback, useMemo, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'

import { useTranslation } from '@/context/LanguageContext'
import { useGoBack } from '@/hooks'
import { useDecryptedParam } from '@/hooks/useSecureUrl'
import { useFeedback } from '@/components/ui/feedback'
import { logger } from '@/utils/logger'
import {
    useGHIAllQuotations,
    useSaveWorkflowAction,
    ghiQueryKeys,
} from '../hooks/queries/useGHIQueries'
import { useGHIStore } from '../store/ghiStore'
import {
    cloneGHIQuotation,
    getGHIQuotationInfo,
    saveGHIQuotation,
    getQuotationAttribute,
    saveQuotationAttribute,
    parseGHIPremiumFromOutput,
    parseWorkflowFromQuotationInfo,
    parseSTPFromQuotationInfo,
    getMemberQuotationData,
    parseMemberValidationResponse,
} from '../services'
import type { IGHIQuotationInfoResponse } from '../services'
import {
    GHI_DEFAULT_PLAN_NAMES,
    GHI_ATTRIBUTE_TYPES,
    GHI_RECORD_STATUS,
    GHI_PLAN_STATUS,
    GHI_WORKFLOW_ACTIONS,
} from '../constants/ghi'
import type { EditDrawerType } from '../types/ghiUW.types'
import type {
    IGHIPlanVariant,
    IGHICoverageSectionState,
    IMemberValidationResult,
} from '../types/ghi.types'
import { useUWReviewState } from './useUWReviewState'
import { useGHIUWGroupData } from './useGHIUWGroupData'
import { useGHIUWStpRules } from './useGHIUWStpRules'
import { useGHIUWTimeline } from './useGHIUWTimeline'

// =============================================================================
// Types
// =============================================================================

interface IEnrichedPlanData {
    info: IGHIQuotationInfoResponse
    riskData: Record<string, unknown> | null
    coverData: Record<string, unknown> | null
}

interface IUseGHIUWReviewPage {
    // Page state
    isDecrypting: boolean
    isLoadingQuotations: boolean
    groupIdStr: string | undefined

    // Navigation
    goBack: () => void
    activeTab: string // 'overview' or planId
    handleTabChange: (tab: string) => void

    // Plans
    plans: IGHIPlanVariant[]
    activePlanId: string
    handlePlanChange: (planId: string) => void
    handleCompareAll: () => void
    handleClonePlan: (sourcePlanId: string) => void
    isCloningPlan: boolean
    planStatusMap: Record<string, string>
    planStpCountMap: Record<string, number>

    // UW review state (pass-through)
    state: ReturnType<typeof useUWReviewState>

    // Group data
    groupData: ReturnType<typeof useGHIUWGroupData>['groupData']
    isLoadingGroupData: boolean

    // STP
    stpRules: ReturnType<typeof useGHIUWStpRules>['stpRules']
    stpCount: number

    // Timeline
    timelineEvents: ReturnType<typeof useGHIUWTimeline>['events']
    isLoadingTimeline: boolean

    // Overlays
    isCommentsOpen: boolean
    setIsCommentsOpen: (open: boolean) => void
    isViewQuoteOpen: boolean
    setIsViewQuoteOpen: (open: boolean) => void
    editDrawerType: EditDrawerType | null
    isEditDrawerOpen: boolean
    openEditDrawer: (type: EditDrawerType) => void
    closeEditDrawer: () => void

    // Group data save
    handleSaveGroupData: (
        items: Array<{ attributetype: string; data: Record<string, unknown> }>
    ) => Promise<void>
    isSavingGroupData: boolean

    // Plan input save
    handleSavePlanInput: (data: Record<string, unknown>) => Promise<void>
    isSavingPlanInput: boolean

    // Workflow
    handleWorkflowSubmit: (actionCode: string, remarks: string) => Promise<void>

    // Member validation
    memberValidationResult: IMemberValidationResult | null
    isLoadingMemberValidation: boolean

    // All quotations raw data for timeline/STP
    allQuotations: ReturnType<typeof useGHIAllQuotations>['data']
}

// =============================================================================
// Hook
// =============================================================================

export function useGHIUWReviewPage(): IUseGHIUWReviewPage {
    const { t } = useTranslation()
    const goBack = useGoBack('/product/workspace')
    const { id: quotationGroupId, isLoading: isDecrypting } =
        useDecryptedParam('id')
    const queryClient = useQueryClient()
    const { showSuccess, showError, showWarning } = useFeedback()

    // Navigation state — 'overview' or a planId
    const [activeTab, setActiveTab] = useState<string>('')
    const [activePlanId, setActivePlanId] = useState<string>('')
    const [isCloningPlan, setIsCloningPlan] = useState(false)

    // Overlay state
    const [isCommentsOpen, setIsCommentsOpen] = useState(false)
    const [isViewQuoteOpen, setIsViewQuoteOpen] = useState(false)
    const [editDrawerType, setEditDrawerType] = useState<EditDrawerType | null>(
        null
    )
    const [isEditDrawerOpen, setIsEditDrawerOpen] = useState(false)

    const groupIdStr = quotationGroupId ? String(quotationGroupId) : undefined

    // Workflow mutation (invalidates all GHI caches on success)
    const workflowMutation = useSaveWorkflowAction()

    // Core data hooks
    const { groupData, isLoading: isLoadingGroupData } =
        useGHIUWGroupData(groupIdStr)
    const { data: allQuotations, isLoading: isLoadingQuotations } =
        useGHIAllQuotations(groupIdStr)
    const productId = allQuotations?.[0]?.productid ?? 0
    const state = useUWReviewState(activePlanId, groupIdStr, productId)

    // Active plan's STP data — sourced from getquotationinfo (STPDETAILS)
    const { stpRules, stpCount } = useGHIUWStpRules(state.stpDetail)

    // Enrich plan data with getGHIQuotationInfo (premium, workflow, STP)
    const [enrichedPlanData, setEnrichedPlanData] = useState<
        Map<string, IEnrichedPlanData>
    >(new Map())
    const [isEnrichingPlans, setIsEnrichingPlans] = useState(false)

    useEffect(() => {
        if (!allQuotations || allQuotations.length === 0 || !groupIdStr) return
        let cancelled = false
        setIsEnrichingPlans(true)

        const activeQuots = allQuotations.filter(
            (q) => q.status !== GHI_RECORD_STATUS.INACTIVE
        )
        Promise.all(
            activeQuots.map(async (q) => {
                const [attrResp, infoResp] = await Promise.all([
                    getQuotationAttribute(
                        groupIdStr,
                        [
                            GHI_ATTRIBUTE_TYPES.RISK_PAGE,
                            GHI_ATTRIBUTE_TYPES.COVERAGE,
                        ],
                        q.quotationid
                    ).catch((err) => {
                        logger.warn(
                            'UWReview',
                            'Failed to fetch attributes',
                            err
                        )
                        return null
                    }),
                    queryClient
                        .fetchQuery({
                            queryKey: ghiQueryKeys.quotationInfo(q.quotationid),
                            queryFn: async () => {
                                const response = await getGHIQuotationInfo(
                                    q.quotationid
                                )
                                return response.data?.response
                            },
                            staleTime: 0,
                        })
                        .catch((err) => {
                            logger.warn(
                                'UWReview',
                                'Failed to fetch quotation info',
                                err
                            )
                            return null
                        }),
                ])

                let riskData: Record<string, unknown> | null = null
                let coverData: Record<string, unknown> | null = null

                if (attrResp) {
                    const rawItems = attrResp.data?.response
                    const items = Array.isArray(rawItems)
                        ? rawItems
                        : rawItems?.quotationattributelist
                    if (items) {
                        for (const item of items) {
                            try {
                                const parsed = JSON.parse(item.quotationdata)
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
                                /* ignore */
                            }
                        }
                    }
                }

                return {
                    quotationid: q.quotationid,
                    info: infoResp ?? null,
                    riskData,
                    coverData,
                }
            })
        )
            .then((results) => {
                if (cancelled) return
                const map = new Map<string, IEnrichedPlanData>()
                for (const r of results) {
                    if (r.info)
                        map.set(r.quotationid, {
                            info: r.info,
                            riskData: r.riskData,
                            coverData: r.coverData,
                        })
                }
                setEnrichedPlanData(map)
            })
            .catch((error) => {
                if (!cancelled)
                    logger.error(
                        'UWReview',
                        'Failed to enrich plan data',
                        error
                    )
            })
            .finally(() => {
                if (!cancelled) setIsEnrichingPlans(false)
            })
        return () => {
            cancelled = true
        }
    }, [allQuotations, groupIdStr])

    // Filter quotations to only the active plan for per-plan timeline (with enriched workflowinfo)
    const activePlanQuotations = useMemo(() => {
        if (!allQuotations || !activePlanId) return undefined
        return allQuotations
            .filter((q) => q.quotationid === activePlanId)
            .map((q) => {
                const info = enrichedPlanData.get(q.quotationid)?.info
                return {
                    ...q,
                    workflowinfo: info?.workflowinfo ?? q.workflowinfo,
                }
            })
    }, [allQuotations, activePlanId, enrichedPlanData])

    const { events: timelineEvents, isLoading: isLoadingTimeline } =
        useGHIUWTimeline(
            activePlanQuotations as Parameters<typeof useGHIUWTimeline>[0],
            isLoadingQuotations || isEnrichingPlans
        )

    // Build plans list
    const plans = useMemo<IGHIPlanVariant[]>(() => {
        if (!allQuotations) return []
        return allQuotations
            .filter((q) => q.status !== GHI_RECORD_STATUS.INACTIVE)
            .map((q, index) => {
                const enriched = enrichedPlanData.get(q.quotationid)
                const info = enriched?.info
                const premiumData = parseGHIPremiumFromOutput(
                    info?.outputvalues
                )
                const workflow = parseWorkflowFromQuotationInfo(
                    info?.workflowinfo,
                    q.wfstatus
                )

                // Derive status: workflow > premium > draft
                let status: IGHIPlanVariant['status'] = GHI_PLAN_STATUS.DRAFT
                if (workflow.wfstatus || workflow.allowedActions.length > 0) {
                    status = GHI_PLAN_STATUS.SUBMITTED
                } else if (premiumData) {
                    status = GHI_PLAN_STATUS.CALCULATED
                }

                const coverageValues: Record<string, unknown> = {}
                const coverageSections: Record<
                    string,
                    IGHICoverageSectionState
                > = {}
                const limitListData: Record<string, unknown> = {}
                let enabledCoversCount = 0

                // Fallback: inputstring/inputjson (for cloned plans, backward compat)
                const inputRaw = info?.inputstring || info?.inputjson
                if (inputRaw) {
                    try {
                        const inputData =
                            typeof inputRaw === 'string'
                                ? JSON.parse(inputRaw)
                                : inputRaw
                        if (inputData && typeof inputData === 'object') {
                            for (const [key, value] of Object.entries(
                                inputData as Record<string, unknown>
                            )) {
                                if (
                                    key.startsWith('LIM_') &&
                                    key.endsWith('_LIST') &&
                                    Array.isArray(value)
                                ) {
                                    limitListData[key] = value
                                }
                                coverageValues[key] = value
                            }
                        }
                    } catch {
                        /* skip malformed input */
                    }
                }

                // Primary source: quotation attributes (override fallback)
                if (enriched?.coverData) {
                    for (const [key, value] of Object.entries(
                        enriched.coverData
                    )) {
                        coverageValues[key] = value
                        if (
                            key.startsWith('LIM_') &&
                            key.endsWith('_LIST') &&
                            Array.isArray(value)
                        ) {
                            limitListData[key] = value
                        }
                    }
                }
                if (enriched?.riskData) {
                    for (const [key, value] of Object.entries(
                        enriched.riskData
                    )) {
                        coverageValues[key] = value
                    }
                }

                // Derive coverageSections from merged data
                for (const [key, value] of Object.entries(coverageValues)) {
                    if (key.endsWith('_FLAG') && value === 'Y') {
                        const code = key.replace('_FLAG', '')
                        coverageSections[code] = { enabled: true, values: {} }
                        enabledCoversCount++
                    }
                }

                return {
                    quotationid: q.quotationid,
                    planName:
                        q.planname ||
                        (index === 0
                            ? GHI_DEFAULT_PLAN_NAMES.PRIMARY
                            : `${GHI_DEFAULT_PLAN_NAMES.OPTION_PREFIX} ${index}`),
                    quotationtype: (q.quotationtype || 'PLAN') as
                        | 'QUOTATION'
                        | 'PLAN',
                    status,
                    coverageValues,
                    coverageSections,
                    limitListData,
                    riskPageValues: {},
                    premiumData,
                    enabledCoversCount,
                    isPrimary: index === 0,
                    isDirty: false,
                    wfstatus: workflow.wfstatus || '',
                }
            })
    }, [allQuotations, enrichedPlanData])

    // Per-plan status map for PlanSwitcherBar badges
    const planStatusMap = useMemo<Record<string, string>>(() => {
        if (!allQuotations) return {}
        const map: Record<string, string> = {}
        for (const q of allQuotations) {
            const info = enrichedPlanData.get(q.quotationid)?.info
            const workflow = parseWorkflowFromQuotationInfo(
                info?.workflowinfo,
                q.wfstatus
            )
            if (workflow.wfstatus) map[q.quotationid] = workflow.wfstatus
        }
        return map
    }, [allQuotations, enrichedPlanData])

    // Per-plan STP failed rule count for PlanSwitcherBar badges
    const planStpCountMap = useMemo<Record<string, number>>(() => {
        if (!allQuotations) return {}
        const map: Record<string, number> = {}
        for (const q of allQuotations) {
            const info = enrichedPlanData.get(q.quotationid)?.info
            const stp = parseSTPFromQuotationInfo(info?.stpdetail)
            if (stp.stpFailedCount > 0) map[q.quotationid] = stp.stpFailedCount
        }
        return map
    }, [allQuotations, enrichedPlanData])

    // Auto-select first plan and set initial tab
    useEffect(() => {
        if (plans.length > 0 && !activePlanId) {
            setActivePlanId(plans[0].quotationid)
            setActiveTab(plans[0].quotationid)
        }
    }, [plans, activePlanId])

    // Dirty check on plan switch
    const handlePlanChange = useCallback(
        (planId: string) => {
            if (state.isDirty) {
                showWarning(
                    t(
                        'ghi.uw.unsavedChanges',
                        'You have unsaved changes. Discard and switch plan?'
                    ),
                    {
                        variant: 'modal',
                        title: t('ghi.uw.unsavedTitle', 'Unsaved Changes'),
                        onConfirm: () => {
                            state.resetAllChanges()
                            setActivePlanId(planId)
                            setActiveTab(planId)
                        },
                    }
                )
                return
            }
            setActivePlanId(planId)
            setActiveTab(planId)
        },
        [state, showWarning, t]
    )

    // Top-level tab change (overview or planId)
    const handleTabChange = useCallback(
        (tab: string) => {
            if (tab === 'overview') {
                setActiveTab('overview')
                return
            }
            // Switching to a plan tab — use dirty check
            handlePlanChange(tab)
        },
        [handlePlanChange]
    )

    const handleCompareAll = useCallback(() => {
        const store = useGHIStore.getState()
        store.setPlanVariants(plans)
        store.clearComparison()
        plans.forEach((p) => store.toggleComparisonPlan(p.quotationid))
        store.setComparisonOpen(true)
    }, [plans])

    const handleWorkflowSubmit = useCallback(
        async (actionCode: string, remarks: string) => {
            if (!activePlanId) return
            try {
                await workflowMutation.mutateAsync({
                    actioncode: actionCode,
                    rolecode: 'UW',
                    quotationRefNo: activePlanId,
                    wfrequestid: state.wfrequestid,
                    remarks,
                })
                showSuccess(
                    actionCode === GHI_WORKFLOW_ACTIONS.APPROVE
                        ? t('ghi.uw.approved', 'Quote approved successfully')
                        : actionCode === GHI_WORKFLOW_ACTIONS.REJECT
                          ? t('ghi.uw.rejected', 'Quote rejected')
                          : t('ghi.uw.referred', 'Quote referred successfully')
                )

                // Force useUWReviewState's data effect to re-run with fresh data
                state.refreshData()

                // Refetch quotations after workflow action
                await queryClient.refetchQueries({
                    queryKey: ghiQueryKeys.allQuotations(groupIdStr || ''),
                })

                // Read fresh data from cache (not stale closure) to find next unactioned plan
                const freshQuotations = queryClient.getQueryData(
                    ghiQueryKeys.allQuotations(groupIdStr || '')
                ) as typeof allQuotations
                const nextPlan = freshQuotations?.find(
                    (q) =>
                        q.quotationid !== activePlanId &&
                        q.status !== GHI_RECORD_STATUS.INACTIVE &&
                        !(q.wfstatus || '').includes('APPROVED')
                )
                if (nextPlan) {
                    setActivePlanId(nextPlan.quotationid)
                    setActiveTab(nextPlan.quotationid)
                } else {
                    goBack()
                }
            } catch {
                showError(t('ghi.uw.actionFailed', 'Failed to submit action'))
            }
        },
        [
            workflowMutation,
            state,
            showSuccess,
            showError,
            goBack,
            t,
            queryClient,
            groupIdStr,
            activePlanId,
        ]
    )

    const handleClonePlan = useCallback(
        async (sourcePlanId: string) => {
            if (!groupIdStr) return
            setIsCloningPlan(true)
            try {
                const sourcePlan = plans.find(
                    (p) => p.quotationid === sourcePlanId
                )
                const planName = `Copy of ${sourcePlan?.planName || 'Plan'}`

                const response = await cloneGHIQuotation({
                    sourceQuotationId: sourcePlanId,
                    quotationgroupid: groupIdStr,
                    planname: planName,
                })
                const newQuotationId = response.data?.response?.quotationid
                if (!newQuotationId)
                    throw new Error('Clone failed — no quotation ID returned')

                const sourceInfo = await getGHIQuotationInfo(sourcePlanId)
                const sourceInput = sourceInfo.data?.response?.inputstring
                if (sourceInput) {
                    let parsedInput: Record<string, unknown> = {}
                    try {
                        parsedInput = JSON.parse(sourceInput)
                    } catch {
                        /* invalid JSON — use empty */
                    }
                    await saveGHIQuotation({
                        quotationid: newQuotationId,
                        quotationgroupid: groupIdStr,
                        inputData: parsedInput,
                        mergeinput: false,
                    })
                }

                const attrResponse = await getQuotationAttribute(
                    groupIdStr,
                    ['RISKPAGE', 'COVERSECTION'],
                    sourcePlanId
                )
                const rawAttr = attrResponse.data?.response
                const attrs = Array.isArray(rawAttr)
                    ? rawAttr
                    : rawAttr?.quotationattributelist || []
                if (attrs.length > 0) {
                    await saveQuotationAttribute(
                        groupIdStr,
                        attrs.map((a) => ({
                            attributetype: a.attributetype,
                            data: (() => {
                                try {
                                    return a.quotationdata
                                        ? JSON.parse(a.quotationdata)
                                        : {}
                                } catch {
                                    return {}
                                }
                            })(),
                        })),
                        true,
                        newQuotationId
                    )
                }

                await queryClient.refetchQueries({
                    queryKey: ghiQueryKeys.allQuotations(groupIdStr),
                })
                setActivePlanId(newQuotationId)
                setActiveTab(newQuotationId)
                showSuccess(
                    t('ghi.uw.cloneSuccess', 'Plan cloned successfully')
                )
            } catch (error) {
                logger.error('UWReview', 'Clone plan failed', error)
                showError(t('ghi.uw.cloneFailed', 'Failed to clone plan'))
            } finally {
                setIsCloningPlan(false)
            }
        },
        [groupIdStr, plans, queryClient, showSuccess, showError, t]
    )

    // Group data save
    const [isSavingGroupData, setIsSavingGroupData] = useState(false)

    const handleSaveGroupData = useCallback(
        async (
            items: Array<{
                attributetype: string
                data: Record<string, unknown>
            }>
        ) => {
            if (!groupIdStr) return
            setIsSavingGroupData(true)
            try {
                await saveQuotationAttribute(groupIdStr, items, false)
                await queryClient.invalidateQueries({
                    queryKey: ghiQueryKeys.quotationAttribute(groupIdStr),
                })
                showSuccess(
                    t('ghi.uw.saveSuccess', 'Details saved successfully')
                )
                setIsEditDrawerOpen(false)
                setEditDrawerType(null)
            } catch (error) {
                logger.error('UWReview', 'Save group data failed', error)
                showError(t('ghi.uw.saveFailed', 'Failed to save details'))
            } finally {
                setIsSavingGroupData(false)
            }
        },
        [groupIdStr, queryClient, showSuccess, showError, t]
    )

    // Plan input save
    const [isSavingPlanInput, setIsSavingPlanInput] = useState(false)

    const handleSavePlanInput = useCallback(
        async (data: Record<string, unknown>) => {
            if (!activePlanId || !groupIdStr) return
            setIsSavingPlanInput(true)
            try {
                // Determine attribute type: coverage → COVERSECTION, all others → RISKPAGE
                const attributeType =
                    editDrawerType === 'coverage'
                        ? GHI_ATTRIBUTE_TYPES.COVERAGE
                        : GHI_ATTRIBUTE_TYPES.RISK_PAGE

                // COVERSECTION: full replace (matches NB's usePlansManager pattern)
                // RISKPAGE: merge (policyConfig drawer has subset of RISKPAGE data)
                const isReplace = editDrawerType === 'coverage'

                await saveQuotationAttribute(
                    groupIdStr,
                    [{ attributetype: attributeType, data }],
                    isReplace,
                    activePlanId
                )

                state.refreshData()
                showSuccess(
                    t('ghi.uw.saveSuccess', 'Details saved successfully')
                )
                setIsEditDrawerOpen(false)
                setEditDrawerType(null)
            } catch (error) {
                logger.error('UWReview', 'Save plan input failed', error)
                showError(t('ghi.uw.saveFailed', 'Failed to save details'))
            } finally {
                setIsSavingPlanInput(false)
            }
        },
        [
            activePlanId,
            groupIdStr,
            editDrawerType,
            state,
            showSuccess,
            showError,
            t,
        ]
    )

    // Member validation data for active plan (fetched when plan is in member review state)
    const [memberValidationResult, setMemberValidationResult] =
        useState<IMemberValidationResult | null>(null)
    const [isLoadingMemberValidation, setIsLoadingMemberValidation] =
        useState(false)

    useEffect(() => {
        if (!activePlanId) {
            setMemberValidationResult(null)
            return
        }

        // Check if active plan has a workflow status that indicates member validation exists
        const info = enrichedPlanData.get(activePlanId)?.info
        const inputjson = info?.inputjson || info?.inputstring
        let hasMemberValidation = false

        if (inputjson) {
            try {
                const parsed =
                    typeof inputjson === 'string'
                        ? JSON.parse(inputjson)
                        : inputjson
                const meta = parsed?.metadata || parsed
                hasMemberValidation = [
                    GHI_PLAN_STATUS.MEMBER_REVIEW,
                    GHI_PLAN_STATUS.MEMBER_VALIDATED,
                    GHI_PLAN_STATUS.MEMBER_APPROVED,
                ].includes(meta?.memberValidationStatus || '')
            } catch {
                /* ignore */
            }
        }

        if (!hasMemberValidation) {
            setMemberValidationResult(null)
            return
        }

        let cancelled = false
        setIsLoadingMemberValidation(true)

        getMemberQuotationData(activePlanId)
            .then((resp) => {
                if (cancelled) return
                const result = parseMemberValidationResponse(
                    resp.data?.response
                )
                setMemberValidationResult(result)
            })
            .catch((error) => {
                if (!cancelled) {
                    logger.error(
                        'UWReview',
                        'Failed to load member validation data',
                        error
                    )
                    setMemberValidationResult(null)
                }
            })
            .finally(() => {
                if (!cancelled) setIsLoadingMemberValidation(false)
            })

        return () => {
            cancelled = true
        }
    }, [activePlanId, enrichedPlanData])

    // Edit drawer
    const openEditDrawer = useCallback((type: EditDrawerType) => {
        setEditDrawerType(type)
        setIsEditDrawerOpen(true)
    }, [])

    const closeEditDrawer = useCallback(() => {
        setIsEditDrawerOpen(false)
        setEditDrawerType(null)
    }, [])

    return {
        isDecrypting,
        isLoadingQuotations: isLoadingQuotations || isEnrichingPlans,
        groupIdStr,
        goBack,
        activeTab,
        handleTabChange,
        plans,
        activePlanId,
        handlePlanChange,
        handleCompareAll,
        handleClonePlan,
        isCloningPlan,
        planStatusMap,
        planStpCountMap,
        state,
        groupData,
        isLoadingGroupData,
        stpRules,
        stpCount,
        timelineEvents,
        isLoadingTimeline,
        isCommentsOpen,
        setIsCommentsOpen,
        isViewQuoteOpen,
        setIsViewQuoteOpen,
        editDrawerType,
        isEditDrawerOpen,
        openEditDrawer,
        closeEditDrawer,
        handleSaveGroupData,
        isSavingGroupData,
        handleSavePlanInput,
        isSavingPlanInput,
        handleWorkflowSubmit,
        memberValidationResult,
        isLoadingMemberValidation,
        allQuotations,
    }
}
