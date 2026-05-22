import { useQueryClient } from '@tanstack/react-query'
import { useState, useCallback, useMemo, useEffect } from 'react'
import { useParams } from 'react-router-dom'

import { useFeedback } from '@/components/ui/feedback'
import { useTranslation } from '@/context/LanguageContext'
import { useGoBack } from '@/hooks'
import { logger } from '@/utils/logger'

import {
    GTL_DEFAULT_PLAN_NAMES,
    GTL_ATTRIBUTE_TYPES,
    GTL_RECORD_STATUS,
    GTL_PLAN_STATUS,
    GTL_WORKFLOW_ACTIONS,
} from '../constants/gtl'
import {
    cloneGTLQuotation,
    getGTLQuotationInfo,
    saveGTLQuotation,
    getQuotationAttribute,
    saveQuotationAttribute,
    parseGTLPremiumFromOutput,
    parseWorkflowFromQuotationInfo,
    parseSTPFromQuotationInfo,
    getMemberQuotationData,
    parseMemberValidationResponse,
} from '../services/index'
import type { IGTLQuotationInfoResponse } from '../services/index'
import { useGTLStore } from '../store/gtlStore'
import type {
    IGTLPlanVariant,
    IGTLCoverageSectionState,
    IGTLMemberValidationResult,
} from '../types/gtl.types'
import type { GTLEditDrawerType } from '../types/gtlUW.types'

import {
    useGTLAllQuotations,
    useSaveGTLWorkflowAction,
    gtlQueryKeys,
} from './queries/useGTLQueries'
import { useGTLUWGroupData } from './useGTLUWGroupData'
import { useGTLUWStpRules } from './useGTLUWStpRules'
import { useGTLUWTimeline } from './useGTLUWTimeline'
import { useUWReviewState } from './useUWReviewState'

// =============================================================================
// Types
// =============================================================================

interface IEnrichedPlanData {
    info: IGTLQuotationInfoResponse
    riskData: Record<string, unknown> | null
    coverData: Record<string, unknown> | null
}

interface IUseGTLUWReviewPage {
    // Page state
    isDecrypting: boolean
    isLoadingQuotations: boolean
    groupIdStr: string | undefined

    // Navigation
    goBack: () => void
    activeTab: string
    handleTabChange: (tab: string) => void

    // Plans
    plans: IGTLPlanVariant[]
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
    groupData: ReturnType<typeof useGTLUWGroupData>['groupData']
    isLoadingGroupData: boolean

    // STP
    stpRules: ReturnType<typeof useGTLUWStpRules>['stpRules']
    stpCount: number
    canAutoApprove: boolean

    // Timeline
    timelineEvents: ReturnType<typeof useGTLUWTimeline>['events']
    isLoadingTimeline: boolean

    // Overlays
    isCommentsOpen: boolean
    setIsCommentsOpen: (open: boolean) => void
    isViewQuoteOpen: boolean
    setIsViewQuoteOpen: (open: boolean) => void
    editDrawerType: GTLEditDrawerType | null
    isEditDrawerOpen: boolean
    openEditDrawer: (type: GTLEditDrawerType) => void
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
    memberValidationResult: IGTLMemberValidationResult | null
    isLoadingMemberValidation: boolean

    // All quotations raw data
    allQuotations: ReturnType<typeof useGTLAllQuotations>['data']
}

// =============================================================================
// Hook
// =============================================================================

export function useGTLUWReviewPage(): IUseGTLUWReviewPage {
    const { t } = useTranslation()
    const goBack = useGoBack('/product/gtl/workspace')
    const { id: rawId } = useParams<{ id: string }>()
    const quotationGroupId = rawId || null
    const isDecrypting = false
    const queryClient = useQueryClient()
    const { showSuccess, showError, showWarning } = useFeedback()

    // Navigation state
    const [activeTab, setActiveTab] = useState<string>('')
    const [activePlanId, setActivePlanId] = useState<string>('')
    const [isCloningPlan, setIsCloningPlan] = useState(false)

    // Overlay state
    const [isCommentsOpen, setIsCommentsOpen] = useState(false)
    const [isViewQuoteOpen, setIsViewQuoteOpen] = useState(false)
    const [editDrawerType, setEditDrawerType] =
        useState<GTLEditDrawerType | null>(null)
    const [isEditDrawerOpen, setIsEditDrawerOpen] = useState(false)

    const groupIdStr = quotationGroupId ? String(quotationGroupId) : undefined

    // Workflow mutation
    const workflowMutation = useSaveGTLWorkflowAction()

    // Core data hooks
    const state = useUWReviewState(activePlanId, groupIdStr)
    const { data: allQuotations, isLoading: isLoadingQuotations } =
        useGTLAllQuotations(groupIdStr)
    const { groupData, isLoading: isLoadingGroupData } =
        useGTLUWGroupData(groupIdStr)

    // Active plan's STP data
    const { stpRules, stpCount, canAutoApprove } = useGTLUWStpRules(
        state.stpDetail
    )

    // Enrich plan data with getGTLQuotationInfo (premium, workflow, STP)
    const [enrichedPlanData, setEnrichedPlanData] = useState<
        Map<string, IEnrichedPlanData>
    >(new Map())
    const [isEnrichingPlans, setIsEnrichingPlans] = useState(false)

    useEffect(() => {
        if (!allQuotations || allQuotations.length === 0 || !groupIdStr) return
        let cancelled = false
        setIsEnrichingPlans(true)

        const activeQuots = (
            allQuotations as Array<Record<string, unknown>>
        ).filter((q) => q.status !== GTL_RECORD_STATUS.INACTIVE)
        Promise.all(
            activeQuots.map(async (q) => {
                const quotationid = String(q.quotationid || '')
                const [attrResp, infoResp] = await Promise.all([
                    getQuotationAttribute(
                        groupIdStr,
                        GTL_ATTRIBUTE_TYPES.RISK_PAGE as never,
                        quotationid
                    ).catch((err) => {
                        logger.warn(
                            'GTLUWReview',
                            'Failed to fetch attributes',
                            err
                        )
                        return null
                    }),
                    queryClient
                        .fetchQuery({
                            queryKey: gtlQueryKeys.quotationInfo(quotationid),
                            queryFn: async () => {
                                const response = await getGTLQuotationInfo(
                                    quotationid,
                                    groupIdStr
                                )
                                return response
                            },
                            staleTime: 0,
                        })
                        .catch((err) => {
                            logger.warn(
                                'GTLUWReview',
                                'Failed to fetch quotation info',
                                err
                            )
                            return null
                        }),
                ])

                let riskData: Record<string, unknown> | null = null
                let coverData: Record<string, unknown> | null = null

                if (attrResp) {
                    const items = Array.isArray(attrResp) ? attrResp : []
                    for (const item of items) {
                        try {
                            const data =
                                item.attributedata ||
                                (item.quotationdata
                                    ? JSON.parse(String(item.quotationdata))
                                    : {})
                            if (
                                item.attributetype ===
                                GTL_ATTRIBUTE_TYPES.RISK_PAGE
                            )
                                riskData = data
                            if (
                                item.attributetype ===
                                GTL_ATTRIBUTE_TYPES.COVERAGE
                            )
                                coverData = data
                        } catch {
                            /* ignore */
                        }
                    }
                }

                return {
                    quotationid,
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
                            info: r.info as IGTLQuotationInfoResponse,
                            riskData: r.riskData,
                            coverData: r.coverData,
                        })
                }
                setEnrichedPlanData(map)
            })
            .catch((error) => {
                if (!cancelled)
                    logger.error(
                        'GTLUWReview',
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

    // Filter quotations to only the active plan for per-plan timeline
    const activePlanQuotations = useMemo(() => {
        if (!allQuotations || !activePlanId) return undefined
        return (allQuotations as Array<Record<string, unknown>>)
            .filter((q) => String(q.quotationid) === activePlanId)
            .map((q) => {
                const info = enrichedPlanData.get(String(q.quotationid))?.info
                return {
                    ...q,
                    workflowinfo:
                        (info as Record<string, unknown>)?.workflowinfo ??
                        q.workflowinfo,
                }
            })
    }, [allQuotations, activePlanId, enrichedPlanData])

    const { events: timelineEvents, isLoading: isLoadingTimeline } =
        useGTLUWTimeline(
            activePlanQuotations as Parameters<typeof useGTLUWTimeline>[0],
            isLoadingQuotations || isEnrichingPlans
        )

    // Build plans list
    const plans = useMemo<IGTLPlanVariant[]>(() => {
        if (!allQuotations) return []
        return (allQuotations as Array<Record<string, unknown>>)
            .filter((q) => q.status !== GTL_RECORD_STATUS.INACTIVE)
            .map((q, index) => {
                const quotationid = String(q.quotationid || '')
                const enriched = enrichedPlanData.get(quotationid)
                const info = enriched?.info
                const premiumData = info
                    ? parseGTLPremiumFromOutput(
                          info as unknown as Parameters<
                              typeof parseGTLPremiumFromOutput
                          >[0]
                      )
                    : null
                const workflow = info
                    ? parseWorkflowFromQuotationInfo(info)
                    : {
                          wfrequestid: 0,
                          currentState: '',
                          allowedActions: [],
                          stpResult: null,
                      }

                let status: IGTLPlanVariant['status'] =
                    GTL_PLAN_STATUS.DRAFT as IGTLPlanVariant['status']
                if (
                    workflow.currentState ||
                    workflow.allowedActions.length > 0
                ) {
                    status =
                        GTL_PLAN_STATUS.SUBMITTED as IGTLPlanVariant['status']
                } else if (premiumData) {
                    status =
                        GTL_PLAN_STATUS.CALCULATED as IGTLPlanVariant['status']
                }

                const coverageValues: Record<string, unknown> = {}
                const coverageSections: Record<
                    string,
                    IGTLCoverageSectionState
                > = {}
                let enabledCoversCount = 0

                // Fallback: inputstring/inputjson
                const infoRecord = info as Record<string, unknown> | null
                const inputRaw =
                    infoRecord?.inputstring ||
                    infoRecord?.inputjson ||
                    infoRecord?.inputdata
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
                                coverageValues[key] = value
                            }
                        }
                    } catch {
                        /* skip malformed input */
                    }
                }

                // Primary source: quotation attributes
                if (enriched?.coverData) {
                    for (const [key, value] of Object.entries(
                        enriched.coverData
                    )) {
                        coverageValues[key] = value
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
                    quotationid,
                    planName:
                        String(q.planname || '') ||
                        (index === 0
                            ? GTL_DEFAULT_PLAN_NAMES.PRIMARY
                            : `${GTL_DEFAULT_PLAN_NAMES.OPTION_PREFIX} ${index}`),
                    quotationtype: String(q.quotationtype || 'PLAN') as
                        | 'QUOTATION'
                        | 'PLAN',
                    status,
                    coverageValues,
                    coverageSections,
                    riderConfigs: {},
                    premiumData: premiumData || undefined,
                    enabledCoversCount,
                    isPrimary: index === 0,
                    isDirty: false,
                    riskPageValues: {},
                    wfstatus: workflow.currentState || '',
                }
            })
    }, [allQuotations, enrichedPlanData])

    // Per-plan status map
    const planStatusMap = useMemo<Record<string, string>>(() => {
        if (!allQuotations) return {}
        const map: Record<string, string> = {}
        for (const q of allQuotations as Array<Record<string, unknown>>) {
            const quotationid = String(q.quotationid || '')
            const info = enrichedPlanData.get(quotationid)?.info
            const workflow = info ? parseWorkflowFromQuotationInfo(info) : null
            if (workflow?.currentState) map[quotationid] = workflow.currentState
        }
        return map
    }, [allQuotations, enrichedPlanData])

    // Per-plan STP failed rule count
    const planStpCountMap = useMemo<Record<string, number>>(() => {
        if (!allQuotations) return {}
        const map: Record<string, number> = {}
        for (const q of allQuotations as Array<Record<string, unknown>>) {
            const quotationid = String(q.quotationid || '')
            const info = enrichedPlanData.get(quotationid)?.info
            const stp = info ? parseSTPFromQuotationInfo(info) : null
            if (stp === 'STPFAIL') map[quotationid] = 1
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
                        'gtl.uw.unsavedChanges',
                        'You have unsaved changes. Discard and switch plan?'
                    ),
                    {
                        variant: 'modal',
                        title: t('gtl.uw.unsavedTitle', 'Unsaved Changes'),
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

    const handleTabChange = useCallback(
        (tab: string) => {
            if (tab === 'overview') {
                setActiveTab('overview')
                return
            }
            handlePlanChange(tab)
        },
        [handlePlanChange]
    )

    const handleCompareAll = useCallback(() => {
        const store = useGTLStore.getState()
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
                    actionCode === GTL_WORKFLOW_ACTIONS.APPROVE
                        ? t('gtl.uw.approved', 'Quote approved successfully')
                        : actionCode === GTL_WORKFLOW_ACTIONS.REJECT
                          ? t('gtl.uw.rejected', 'Quote rejected')
                          : t('gtl.uw.referred', 'Quote referred successfully')
                )

                state.refreshData()

                await queryClient.refetchQueries({
                    queryKey: gtlQueryKeys.allQuotations(groupIdStr || ''),
                })

                const freshQuotations = queryClient.getQueryData(
                    gtlQueryKeys.allQuotations(groupIdStr || '')
                ) as typeof allQuotations
                const nextPlan = (
                    freshQuotations as
                        | Array<Record<string, unknown>>
                        | undefined
                )?.find(
                    (q) =>
                        String(q.quotationid) !== activePlanId &&
                        q.status !== GTL_RECORD_STATUS.INACTIVE &&
                        !String(q.wfstatus || '').includes('APPROVED')
                )
                if (nextPlan) {
                    setActivePlanId(String(nextPlan.quotationid))
                    setActiveTab(String(nextPlan.quotationid))
                } else {
                    goBack()
                }
            } catch {
                showError(t('gtl.uw.actionFailed', 'Failed to submit action'))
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

                const response = await cloneGTLQuotation({
                    sourceQuotationId: sourcePlanId,
                    quotationgroupid: groupIdStr,
                    planname: planName,
                })
                const newQuotationId = response?.quotationid
                if (!newQuotationId)
                    throw new Error('Clone failed — no quotation ID returned')

                const sourceInfo = await getGTLQuotationInfo(
                    sourcePlanId,
                    groupIdStr
                )
                const sourceInput =
                    (sourceInfo as Record<string, unknown>)?.inputstring ||
                    (sourceInfo as Record<string, unknown>)?.inputdata
                if (sourceInput) {
                    let parsedInput: Record<string, unknown> = {}
                    try {
                        parsedInput =
                            typeof sourceInput === 'string'
                                ? JSON.parse(sourceInput)
                                : (sourceInput as Record<string, unknown>)
                    } catch {
                        /* invalid JSON — use empty */
                    }
                    await saveGTLQuotation(
                        groupIdStr,
                        parsedInput,
                        newQuotationId
                    )
                }

                const attrResponse = await getQuotationAttribute(
                    groupIdStr,
                    'RISKPAGE' as never,
                    sourcePlanId
                )
                const attrs = Array.isArray(attrResponse) ? attrResponse : []
                if (attrs.length > 0) {
                    await saveQuotationAttribute(
                        groupIdStr,
                        attrs.map((a) => ({
                            attributetype: a.attributetype,
                            quotationdata: JSON.stringify(
                                a.attributedata ||
                                    (a.quotationdata
                                        ? typeof a.quotationdata === 'string'
                                            ? JSON.parse(a.quotationdata)
                                            : a.quotationdata
                                        : {})
                            ),
                        })),
                        'Y',
                        newQuotationId
                    )
                }

                await queryClient.refetchQueries({
                    queryKey: gtlQueryKeys.allQuotations(groupIdStr),
                })
                setActivePlanId(newQuotationId)
                setActiveTab(newQuotationId)
                showSuccess(
                    t('gtl.uw.cloneSuccess', 'Plan cloned successfully')
                )
            } catch (error) {
                logger.error('GTLUWReview', 'Clone plan failed', error)
                showError(t('gtl.uw.cloneFailed', 'Failed to clone plan'))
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
                await saveQuotationAttribute(
                    groupIdStr,
                    items.map((item) => ({
                        attributetype: item.attributetype as never,
                        quotationdata: JSON.stringify(item.data),
                    })),
                    'N'
                )
                await queryClient.invalidateQueries({
                    queryKey: gtlQueryKeys.quotationAttribute(groupIdStr),
                })
                showSuccess(
                    t('gtl.uw.saveSuccess', 'Details saved successfully')
                )
                setIsEditDrawerOpen(false)
                setEditDrawerType(null)
            } catch (error) {
                logger.error('GTLUWReview', 'Save group data failed', error)
                showError(t('gtl.uw.saveFailed', 'Failed to save details'))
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
                const attributeType =
                    editDrawerType === 'coverage'
                        ? GTL_ATTRIBUTE_TYPES.COVERAGE
                        : GTL_ATTRIBUTE_TYPES.RISK_PAGE

                const isReplace = editDrawerType === 'coverage' ? 'Y' : 'N'

                await saveQuotationAttribute(
                    groupIdStr,
                    [
                        {
                            attributetype: attributeType as never,
                            quotationdata: JSON.stringify(data),
                        },
                    ],
                    isReplace as 'Y' | 'N',
                    activePlanId
                )

                state.refreshData()
                showSuccess(
                    t('gtl.uw.saveSuccess', 'Details saved successfully')
                )
                setIsEditDrawerOpen(false)
                setEditDrawerType(null)
            } catch (error) {
                logger.error('GTLUWReview', 'Save plan input failed', error)
                showError(t('gtl.uw.saveFailed', 'Failed to save details'))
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

    // Member validation data for active plan
    const [memberValidationResult, setMemberValidationResult] =
        useState<IGTLMemberValidationResult | null>(null)
    const [isLoadingMemberValidation, setIsLoadingMemberValidation] =
        useState(false)

    useEffect(() => {
        if (!activePlanId || !groupIdStr) {
            setMemberValidationResult(null)
            return
        }

        const info = enrichedPlanData.get(activePlanId)?.info
        const infoRecord = info as Record<string, unknown> | null
        const inputjson =
            infoRecord?.inputjson ||
            infoRecord?.inputstring ||
            infoRecord?.inputdata
        let hasMemberValidation = false

        if (inputjson) {
            try {
                const parsed =
                    typeof inputjson === 'string'
                        ? JSON.parse(inputjson)
                        : inputjson
                const meta =
                    (parsed as Record<string, unknown>)?.metadata || parsed
                hasMemberValidation = [
                    GTL_PLAN_STATUS.MEMBER_REVIEW,
                    GTL_PLAN_STATUS.MEMBER_VALIDATED,
                    GTL_PLAN_STATUS.MEMBER_APPROVED,
                ].includes(
                    String(
                        (meta as Record<string, unknown>)
                            ?.memberValidationStatus || ''
                    )
                )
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

        getMemberQuotationData(groupIdStr, activePlanId)
            .then((resp) => {
                if (cancelled) return
                const result = parseMemberValidationResponse(resp)
                setMemberValidationResult(result)
            })
            .catch((error) => {
                if (!cancelled) {
                    logger.error(
                        'GTLUWReview',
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
    }, [activePlanId, groupIdStr, enrichedPlanData])

    // Edit drawer
    const openEditDrawer = useCallback((type: GTLEditDrawerType) => {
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
        canAutoApprove,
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
