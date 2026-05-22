/**
 * usePlansManager - Core hook for multi-plan GTL quotation management
 *
 * Manages plan CRUD, coverage + risk page data swapping between plans,
 * per-plan premium calculation, STP evaluation, submission, and comparison.
 *
 * GTL-specific additions over GHI:
 * - SA types: FLAT, GRADED, SALARY_MULTIPLE
 * - Occupation class distribution per plan
 * - Nomination management
 * - FCL (Free Cover Limit) calculation
 * - Rate per mille display
 * - Rider config management per plan
 */
import { useCallback, useMemo, useRef, useState } from 'react'

import { getTodayApiFormat } from '@/constants/date'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import { storage } from '@/hooks/useStorage'
import type { CoverageSectionConfig } from '@/services/productConfig/types'
import { useUIStore } from '@/store'
import { logger } from '@/utils'
import type { WorkflowFinalStatus } from '@modules/product/pages/NewBusiness/Shared/components'

import {
    GTL_PLAN_LIMITS,
    GTL_PLAN_STATUS,
    GTL_DEFAULT_PLAN_NAMES,
    GTL_ATTRIBUTE_TYPES,
    GTL_BUSINESS_TYPES,
    GTL_RECORD_STATUS,
    GTL_QUOTATION_TYPES,
    GTL_WORKFLOW_ACTIONS,
} from '../../constants/gtl'
import {
    saveGTLQuotation,
    saveQuotationAttribute,
    getAllGTLQuotations,
    getQuotationAttribute,
    getGTLQuotationInfo,
    submitGTLPlan,
    parseGTLPremiumFromOutput,
    parseWorkflowFromQuotationInfo,
    parseSTPFromQuotationInfo,
    parseWorkflowHistory,
    validateAndCalculate,
    saveWorkflowAction,
    finalizeQuote,
    createProposal,
} from '../../services/index'
import type {
    QuotationAttributeItem,
    ISubmitGTLPlanResponse,
} from '../../services/index'
import { useGTLStore } from '../../store/gtlStore'
import type {
    IGTLFormData,
    IGTLCoverageSectionState,
    IGTLPlanVariant,
    IGTLDemographyRow,
    IGTLRiderConfig,
    IGTLCalculationOutput,
} from '../../types/gtl.types'

import {
    getHiddenKeywords,
    getMultiselectKeywords,
    toMultiselectArray,
    UI_TO_API_SECTION,
} from './useGTLSaveFlow'

// ============================================================================
// Types
// ============================================================================

interface IUsePlansManagerParams {
    formData: IGTLFormData
    updateFormData: (updates: Partial<IGTLFormData>) => void
    readOnly?: boolean
}

interface IUsePlansManagerReturn {
    plans: IGTLPlanVariant[]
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

    handleSubmitPlan: (planId: string) => Promise<ISubmitGTLPlanResponse | null>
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

    savePlanCoverage: (planQuotationId: string) => Promise<void>
    savePlanRiskPage: (planQuotationId: string) => Promise<void>

    riskPageKeywords: string[]
}

// ============================================================================
// Helpers
// ============================================================================

/** Extract coverage-related keys from formData */
function extractCoverageSnapshot(
    formData: IGTLFormData,
    coverageKeywords: string[]
): {
    values: Record<string, unknown>
    sections: Record<string, IGTLCoverageSectionState>
    enabledCoversCount: number
} {
    const values: Record<string, unknown> = {}
    const formRecord = formData as Record<string, unknown>

    for (const kw of coverageKeywords) {
        if (formRecord[kw] !== undefined) values[kw] = formRecord[kw]
    }

    for (const key of Object.keys(formRecord)) {
        if (key.endsWith('_FLAG') && !values[key]) values[key] = formRecord[key]
    }

    const sections = formData.coverageSections
        ? { ...formData.coverageSections }
        : {}
    const enabledCoversCount = Object.values(sections).filter(
        (s) => s.enabled
    ).length

    return { values, sections, enabledCoversCount }
}

/** Extract risk page keyword values from formData */
function extractRiskPageSnapshot(
    formData: IGTLFormData,
    riskPageKeywords: string[]
): {
    riskPageValues: Record<string, unknown>
    planDemography?: IGTLDemographyRow[]
    riderConfigs?: Record<string, IGTLRiderConfig>
} {
    const riskPageValues: Record<string, unknown> = {}
    const formRecord = formData as Record<string, unknown>

    for (const kw of riskPageKeywords) {
        if (formRecord[kw] !== undefined) riskPageValues[kw] = formRecord[kw]
    }

    const planDemography = formData.demography?.length
        ? [...formData.demography]
        : undefined
    const riderConfigs = formData.riderConfigs
        ? { ...formData.riderConfigs }
        : undefined

    return { riskPageValues, planDemography, riderConfigs }
}

/** Extract both coverage + risk page snapshot together */
function extractPlanSnapshot(
    formData: IGTLFormData,
    coverageKeywords: string[],
    riskPageKeywords: string[]
): {
    values: Record<string, unknown>
    sections: Record<string, IGTLCoverageSectionState>
    enabledCoversCount: number
    riskPageValues: Record<string, unknown>
    planDemography?: IGTLDemographyRow[]
    riderConfigs?: Record<string, IGTLRiderConfig>
} {
    const coverageSnap = extractCoverageSnapshot(formData, coverageKeywords)
    const riskSnap = extractRiskPageSnapshot(formData, riskPageKeywords)
    return { ...coverageSnap, ...riskSnap }
}

/** Build coverage defaults from ProductConfig for new plans */
function buildCoverageDefaults(
    allDefaults: Record<string, string>,
    coverageKeywords: string[],
    coverageSections: CoverageSectionConfig[]
): {
    values: Record<string, unknown>
    sections: Record<string, IGTLCoverageSectionState>
    enabledCoversCount: number
} {
    const values: Record<string, unknown> = {}
    for (const kw of coverageKeywords) {
        if (allDefaults[kw] !== undefined) values[kw] = allDefaults[kw]
    }
    for (const [key, value] of Object.entries(allDefaults)) {
        if (key.endsWith('_FLAG')) values[key] = value
    }

    const sections: Record<string, IGTLCoverageSectionState> = {}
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

    return { values, sections, enabledCoversCount }
}

/**
 * Derive plan status from server workflow/metadata after submission.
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
    _stp: { stpResult?: string | null },
    infoData?: unknown
): IGTLPlanVariant['status'] {
    const info = infoData as Record<string, unknown> | null | undefined
    const wfstatus = workflow.wfstatus?.toUpperCase()

    if (wfstatus === 'REJT')
        return GTL_PLAN_STATUS.REJECTED as IGTLPlanVariant['status']
    if (
        workflow.lastActionCategory === 'FINALREJT' ||
        workflow.lastActionCode === 'REJT'
    )
        return GTL_PLAN_STATUS.REJECTED as IGTLPlanVariant['status']

    // Check for finalization via metadata/inputjson
    const inputStr = info?.inputstring || info?.inputjson
    if (inputStr) {
        try {
            const inputData =
                typeof inputStr === 'string' ? JSON.parse(inputStr) : inputStr
            if (
                inputData?.stagecode === 'FINALIZEQUOTE' ||
                inputData?.isFinalized === true
            ) {
                return GTL_PLAN_STATUS.FINALIZED as IGTLPlanVariant['status']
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
                return GTL_PLAN_STATUS.MEMBER_APPROVED as IGTLPlanVariant['status']
            if (meta.memberValidationStatus === 'MEMBER_REVIEW')
                return GTL_PLAN_STATUS.MEMBER_REVIEW as IGTLPlanVariant['status']
            if (meta.memberValidationStatus === 'MEMBER_VALIDATED')
                return GTL_PLAN_STATUS.MEMBER_VALIDATED as IGTLPlanVariant['status']
            if (meta.memberValidationStatus === 'PROCEEDED')
                return GTL_PLAN_STATUS.PROCEEDED as IGTLPlanVariant['status']
        } catch {
            /* ignore */
        }
    }

    // UW final approval
    if (
        workflow.masterStatus === 'FINAL' &&
        workflow.lastActionCategory === 'FINALAPPR'
    ) {
        return GTL_PLAN_STATUS.APPROVED as IGTLPlanVariant['status']
    }

    // Workflow complete = approved
    if (wfstatus === 'CMPL') {
        return GTL_PLAN_STATUS.APPROVED as IGTLPlanVariant['status']
    }

    return GTL_PLAN_STATUS.SUBMITTED as IGTLPlanVariant['status']
}

/** Build formData updates from a plan's snapshot (coverage + risk page) */
function buildFormDataFromPlan(
    plan: IGTLPlanVariant,
    coverageKeywords: string[],
    riskPageKeywords: string[]
): Partial<IGTLFormData> {
    const updates: Record<string, unknown> = {}

    for (const kw of coverageKeywords) {
        updates[kw] = plan.coverageValues[kw] ?? undefined
    }

    for (const [key, value] of Object.entries(plan.coverageValues)) {
        if (key.endsWith('_FLAG')) updates[key] = value
    }

    updates.coverageSections = plan.coverageSections

    for (const kw of riskPageKeywords) {
        if (plan.riskPageValues[kw] !== undefined)
            updates[kw] = plan.riskPageValues[kw]
    }

    if (plan.planDemography) updates.demography = plan.planDemography
    if (plan.riderConfigs) updates.riderConfigs = plan.riderConfigs
    if (plan.saType) updates.saType = plan.saType
    if (plan.freeCoverLimit !== undefined)
        updates.freeCoverLimit = plan.freeCoverLimit

    return updates as Partial<IGTLFormData>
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
    } = useGTLStore()

    const [isLoading, setIsLoading] = useState(false)
    const [isOperationInProgress, setIsOperationInProgress] = useState(false)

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

    // Build set of System/Output keywords
    const systemOutputKeywords = useMemo(() => {
        if (!config) return new Set<string>()
        const set = new Set<string>()
        for (const kw of config.keywords) {
            const io = kw.inputoroutput?.toUpperCase()
            if (io && io !== 'I' && io !== 'INPUT') set.add(kw.keyword)
        }
        return set
    }, [config])

    const msInfo = useMemo(() => {
        if (!config)
            return {
                multiselectFields: new Set<string>(),
                numericFields: new Set<string>(),
            }
        return getMultiselectKeywords(config)
    }, [config])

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
            (formData.quotationgroupid as string) ||
            selectedConfig?.quotationgroupid ||
            ''
        )
    }, [formData.quotationgroupid])

    const getPrimaryQuotationId = useCallback((): string => {
        const selectedConfig =
            storage.getData<Record<string, string>>('selectedConfig')
        return (
            ((formData as Record<string, unknown>).quotationid as string) ||
            selectedConfig?.quotationid ||
            ''
        )
    }, [formData])

    /** Save COVERSECTION attribute for a plan's quotationid */
    const savePlanCoverage = useCallback(
        async (planQuotationId: string) => {
            const groupId = getGroupId()
            if (!groupId || !config) return

            const coverageData: Record<string, unknown> = {}

            // Add coverage keyword values
            const covKeywords = config.keywords.filter(
                (kw) => kw.keywordsection === 'COVERAGE_DATA'
            )
            covKeywords.forEach((kw) => {
                const value = (formData as Record<string, unknown>)[kw.keyword]
                if (value === undefined || value === null || value === '')
                    return
                coverageData[kw.keyword] = msInfo.multiselectFields.has(
                    kw.keyword
                )
                    ? toMultiselectArray(
                          value,
                          msInfo.numericFields.has(kw.keyword)
                      )
                    : value
            })

            // Add coverage section flags
            if (formData.coverageSections) {
                Object.entries(formData.coverageSections).forEach(
                    ([sectionKey, state]) => {
                        coverageData[`${sectionKey}_FLAG`] = state.enabled
                            ? 'Y'
                            : 'N'
                        if (state.enabled) {
                            Object.entries(state.values).forEach(([k, v]) => {
                                if (v !== undefined && v !== null && v !== '') {
                                    coverageData[k] =
                                        msInfo.multiselectFields.has(k)
                                            ? toMultiselectArray(
                                                  v,
                                                  msInfo.numericFields.has(k)
                                              )
                                            : v
                                }
                            })
                        }
                    }
                )
            }

            if (Object.keys(coverageData).length === 0) return

            const items: QuotationAttributeItem[] = [
                {
                    attributetype: GTL_ATTRIBUTE_TYPES.COVERAGE,
                    quotationdata: JSON.stringify(coverageData),
                },
            ]
            await saveQuotationAttribute(groupId, items, 'Y', planQuotationId)
        },
        [getGroupId, config, formData, msInfo]
    )

    /** Save RISKPAGE attribute for a plan's quotationid */
    const savePlanRiskPage = useCallback(
        async (planQuotationId: string) => {
            const groupId = getGroupId()
            if (!groupId || !config) return

            const hidden = getHiddenKeywords(
                config,
                formData as unknown as Record<string, string>
            )
            const formRecord = formData as Record<string, unknown>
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

            // Add demography with GTL-specific fields
            if (formData.demography?.length) {
                data.DEMOGRAPHYDETAILS = formData.demography.map((row) => ({
                    FROMAGEDEMOGRAPHY: row.fromAge,
                    TOAGEDEMOGRAPHY: row.toAge,
                    SADEMOGRAPHY: row.sumAssured,
                    COUNTOFMEMBERS: row.countOfMembers,
                    OCCUPATIONCLASS: row.occupationClass || '',
                }))
            }

            if (Object.keys(data).length === 0) return

            const items: QuotationAttributeItem[] = [
                {
                    attributetype: GTL_ATTRIBUTE_TYPES.RISK_PAGE,
                    quotationdata: JSON.stringify(data),
                },
            ]
            await saveQuotationAttribute(groupId, items, 'Y', planQuotationId)
        },
        [
            getGroupId,
            config,
            formData,
            riskPageKeywords,
            msInfo,
            systemOutputKeywords,
        ]
    )

    /** Copy RISKPAGE from a source plan to a target plan quotationid */
    const copyRiskPageFromPlan = useCallback(
        async (sourceQuotationId: string, targetQuotationId: string) => {
            const groupId = getGroupId()
            if (!groupId) return

            try {
                const riskItems = await getQuotationAttribute(
                    groupId,
                    GTL_ATTRIBUTE_TYPES.RISK_PAGE,
                    sourceQuotationId || undefined
                )
                if (!riskItems || riskItems.length === 0) {
                    logger.warn(
                        'GTL',
                        `RISKPAGE not found for source ${sourceQuotationId}`
                    )
                    return
                }

                const riskData =
                    riskItems[0].attributedata ||
                    (riskItems[0] as unknown as Record<string, unknown>)
                        .quotationdata
                const parsed =
                    typeof riskData === 'string'
                        ? JSON.parse(riskData)
                        : riskData
                const items: QuotationAttributeItem[] = [
                    {
                        attributetype: GTL_ATTRIBUTE_TYPES.RISK_PAGE,
                        quotationdata: JSON.stringify(parsed),
                    },
                ]
                await saveQuotationAttribute(
                    groupId,
                    items,
                    'Y',
                    targetQuotationId
                )
            } catch (error) {
                logger.error(
                    'GTL',
                    `Failed to copy RISKPAGE to plan ${targetQuotationId}`,
                    error
                )
            }
        },
        [getGroupId]
    )

    // ── Plan CRUD ──

    const handleAddPlan = useCallback(async () => {
        if (readOnly || planVariants.length >= GTL_PLAN_LIMITS.MAX_PLANS) {
            if (planVariants.length >= GTL_PLAN_LIMITS.MAX_PLANS) {
                showToast(
                    t(
                        'gtl.plans.maxReached',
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
                        'gtl.plans.noGroup',
                        'Please complete previous steps first'
                    ),
                    'error'
                )
                return
            }

            const optionNumber =
                planVariants.filter((p) => !p.isPrimary).length + 1
            const planName = `${GTL_DEFAULT_PLAN_NAMES.OPTION_PREFIX} ${optionNumber}`

            const response = await saveGTLQuotation(groupId, {
                quotationtype: GTL_QUOTATION_TYPES.PLAN,
                planname: planName,
                effectivedate: getTodayApiFormat(),
                status: GTL_PLAN_STATUS.DRAFT,
            })

            const newQuotationId = response?.quotationid
            if (!newQuotationId) throw new Error('No quotation ID returned')

            const primaryId = getPrimaryQuotationId()
            await copyRiskPageFromPlan(primaryId, newQuotationId)

            const riskSnap = extractRiskPageSnapshot(formData, riskPageKeywords)
            const defaults = buildCoverageDefaults(
                getDefaultValues(),
                coverageKeywords,
                getCoverageSections()
            )

            const newPlan: IGTLPlanVariant = {
                quotationid: newQuotationId,
                planName,
                quotationtype: GTL_QUOTATION_TYPES.PLAN as 'PLAN',
                status: GTL_PLAN_STATUS.DRAFT as IGTLPlanVariant['status'],
                coverageValues: defaults.values,
                coverageSections: defaults.sections,
                riderConfigs: riskSnap.riderConfigs || {},
                enabledCoversCount: defaults.enabledCoversCount,
                isPrimary: false,
                isDirty: true,
                riskPageValues: riskSnap.riskPageValues,
                planDemography: riskSnap.planDemography,
            }

            addPlanVariant(newPlan)
            showToast(
                t('gtl.plans.created', 'Plan created successfully'),
                'success'
            )
        } catch (error) {
            logger.error('GTL', 'Failed to create plan', error)
            showToast(
                t('gtl.plans.createFailed', 'Failed to create plan'),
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
            if (readOnly || planVariants.length >= GTL_PLAN_LIMITS.MAX_PLANS)
                return

            setIsOperationInProgress(true)
            try {
                const groupId = getGroupId()
                const sourcePlan = planVariants.find(
                    (p) => p.quotationid === sourcePlanId
                )
                if (!groupId || !sourcePlan) return

                const planName = `Copy of ${sourcePlan.planName}`

                const response = await saveGTLQuotation(groupId, {
                    quotationtype: GTL_QUOTATION_TYPES.PLAN,
                    planname: planName,
                    effectivedate: getTodayApiFormat(),
                    status: GTL_PLAN_STATUS.DRAFT,
                })

                const newQuotationId = response?.quotationid
                if (!newQuotationId) throw new Error('No quotation ID returned')

                // Copy RISKPAGE + COVERSECTION from source
                const [riskItems, coverItems] = await Promise.all([
                    getQuotationAttribute(
                        groupId,
                        GTL_ATTRIBUTE_TYPES.RISK_PAGE,
                        sourcePlanId
                    ).catch(() => []),
                    getQuotationAttribute(
                        groupId,
                        GTL_ATTRIBUTE_TYPES.COVERAGE,
                        sourcePlanId
                    ).catch(() => []),
                ])

                const saveCalls: Promise<unknown>[] = []

                if (riskItems && riskItems.length > 0) {
                    const riskData =
                        riskItems[0].attributedata ||
                        (riskItems[0] as unknown as Record<string, unknown>)
                            .quotationdata
                    const parsed =
                        typeof riskData === 'string'
                            ? JSON.parse(riskData)
                            : riskData
                    saveCalls.push(
                        saveQuotationAttribute(
                            groupId,
                            [
                                {
                                    attributetype:
                                        GTL_ATTRIBUTE_TYPES.RISK_PAGE,
                                    quotationdata: JSON.stringify(parsed),
                                },
                            ],
                            'Y',
                            newQuotationId
                        )
                    )
                }

                if (coverItems && coverItems.length > 0) {
                    const coverData =
                        coverItems[0].attributedata ||
                        (coverItems[0] as unknown as Record<string, unknown>)
                            .quotationdata
                    const parsed =
                        typeof coverData === 'string'
                            ? JSON.parse(coverData)
                            : coverData
                    saveCalls.push(
                        saveQuotationAttribute(
                            groupId,
                            [
                                {
                                    attributetype: GTL_ATTRIBUTE_TYPES.COVERAGE,
                                    quotationdata: JSON.stringify(parsed),
                                },
                            ],
                            'Y',
                            newQuotationId
                        )
                    )
                }

                if (saveCalls.length > 0) await Promise.all(saveCalls)

                const clonedPlan: IGTLPlanVariant = {
                    quotationid: newQuotationId,
                    planName,
                    quotationtype: GTL_QUOTATION_TYPES.PLAN as 'PLAN',
                    status: GTL_PLAN_STATUS.CONFIGURED as IGTLPlanVariant['status'],
                    coverageValues: { ...sourcePlan.coverageValues },
                    coverageSections: { ...sourcePlan.coverageSections },
                    riderConfigs: { ...sourcePlan.riderConfigs },
                    enabledCoversCount: sourcePlan.enabledCoversCount,
                    isPrimary: false,
                    isDirty: true,
                    riskPageValues: { ...sourcePlan.riskPageValues },
                    planDemography: sourcePlan.planDemography
                        ? [...sourcePlan.planDemography]
                        : undefined,
                    saType: sourcePlan.saType,
                    freeCoverLimit: sourcePlan.freeCoverLimit,
                }

                addPlanVariant(clonedPlan)
                showToast(
                    t('gtl.plans.cloned', 'Plan cloned successfully'),
                    'success'
                )
            } catch (error) {
                logger.error('GTL', 'Failed to clone plan', error)
                showToast(
                    t('gtl.plans.cloneFailed', 'Failed to clone plan'),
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
                            'gtl.plans.cannotDeletePrimary',
                            'Primary plan cannot be deleted'
                        ),
                        'warning'
                    )
                }
                return
            }

            setIsOperationInProgress(true)
            try {
                const groupId = getGroupId()
                await saveGTLQuotation(
                    groupId,
                    { status: GTL_RECORD_STATUS.INACTIVE },
                    planId
                )

                removePlanVariant(planId)

                if (activePlanId === planId) {
                    setActivePlanId(null)
                    setIsEditingPlan(false)
                }

                showToast(t('gtl.plans.deleted', 'Plan deleted'), 'success')
            } catch (error) {
                logger.error('GTL', 'Failed to delete plan', error)
                showToast(
                    t('gtl.plans.deleteFailed', 'Failed to delete plan'),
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
            getGroupId,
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
            const groupId = getGroupId()
            saveGTLQuotation(groupId, { planname: name.trim() }, planId).catch(
                (error) => logger.error('GTL', 'Failed to rename plan', error)
            )
        },
        [readOnly, updatePlanVariant, getGroupId]
    )

    // ── Edit mode (coverage + risk page data swapping) ──

    const handleEditPlan = useCallback(
        (planId: string) => {
            if (readOnly) return
            const plan = planVariants.find((p) => p.quotationid === planId)
            if (plan?.isFinalized || plan?.status === GTL_PLAN_STATUS.FINALIZED)
                return

            // Snapshot current formData -> save to previous plan
            if (activePlanId && activePlanId !== planId) {
                const snapshot = extractPlanSnapshot(
                    formData,
                    coverageKeywords,
                    riskPageKeywords
                )
                updatePlanVariant(activePlanId, {
                    coverageValues: snapshot.values,
                    coverageSections: snapshot.sections,
                    enabledCoversCount: snapshot.enabledCoversCount,
                    riskPageValues: snapshot.riskPageValues,
                    planDemography: snapshot.planDemography,
                    riderConfigs: snapshot.riderConfigs || {},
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
                    updateFormData(updates)
                } else {
                    const defaults = buildCoverageDefaults(
                        getDefaultValues(),
                        coverageKeywords,
                        getCoverageSections()
                    )
                    const planWithDefaults: IGTLPlanVariant = {
                        ...targetPlan,
                        coverageValues: defaults.values,
                        coverageSections: defaults.sections,
                    }
                    const updates = buildFormDataFromPlan(
                        planWithDefaults,
                        coverageKeywords,
                        riskPageKeywords
                    )
                    updateFormData(updates)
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

        const snapshot = extractPlanSnapshot(
            formData,
            coverageKeywords,
            riskPageKeywords
        )
        updatePlanVariant(activePlanId, {
            coverageValues: snapshot.values,
            coverageSections: snapshot.sections,
            enabledCoversCount: snapshot.enabledCoversCount,
            riskPageValues: snapshot.riskPageValues,
            planDemography: snapshot.planDemography,
            riderConfigs: snapshot.riderConfigs || {},
            isDirty: true,
            status:
                snapshot.enabledCoversCount > 0
                    ? GTL_PLAN_STATUS.CONFIGURED
                    : GTL_PLAN_STATUS.DRAFT,
        })

        try {
            const saveCalls: Promise<void>[] = [savePlanCoverage(activePlanId)]
            if (formData.demography && formData.demography.length > 0) {
                saveCalls.push(savePlanRiskPage(activePlanId))
            }
            await Promise.all(saveCalls)
        } catch (error) {
            logger.error('GTL', 'Failed to save plan data on exit', error)
        }

        setIsEditingPlan(false)
    }, [
        activePlanId,
        formData,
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
            if (plan.isFinalized || plan.status === GTL_PLAN_STATUS.FINALIZED)
                return

            updatePlanVariant(planId, {
                isCalculating: true,
                calculationError: null,
            })

            try {
                const groupId = getGroupId()
                const calcResponse = await validateAndCalculate(groupId, planId)
                const output = calcResponse.data?.response
                const premiumData = parseGTLPremiumFromOutput(output)

                if (premiumData) {
                    updatePlanVariant(planId, {
                        premiumData,
                        isDirty: false,
                        isCalculating: false,
                        status: GTL_PLAN_STATUS.CALCULATED,
                        lastCalculatedAt: new Date().toISOString(),
                        calculationError: null,
                    })
                } else {
                    updatePlanVariant(planId, {
                        isCalculating: false,
                        calculationError:
                            'No premium data returned from calculation',
                    })
                }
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
        [planVariants, getGroupId, updatePlanVariant, showToast]
    )

    const handleSaveAndCalculate = useCallback(async () => {
        if (!activePlanId) return

        const snapshot = extractPlanSnapshot(
            formData,
            coverageKeywords,
            riskPageKeywords
        )
        updatePlanVariant(activePlanId, {
            coverageValues: snapshot.values,
            coverageSections: snapshot.sections,
            enabledCoversCount: snapshot.enabledCoversCount,
            riskPageValues: snapshot.riskPageValues,
            planDemography: snapshot.planDemography,
            riderConfigs: snapshot.riderConfigs || {},
            isCalculating: true,
            calculationError: null,
        })

        try {
            await Promise.all([
                savePlanCoverage(activePlanId),
                savePlanRiskPage(activePlanId),
            ])

            const groupId = getGroupId()
            const calcResponse = await validateAndCalculate(
                groupId,
                activePlanId
            )
            const output = calcResponse.data?.response
            const premiumData = parseGTLPremiumFromOutput(output)

            if (premiumData) {
                updatePlanVariant(activePlanId, {
                    premiumData,
                    isDirty: false,
                    isCalculating: false,
                    status: GTL_PLAN_STATUS.CALCULATED,
                    lastCalculatedAt: new Date().toISOString(),
                    calculationError: null,
                })
                showToast(
                    t(
                        'gtl.plans.calculated',
                        'Premium calculated successfully'
                    ),
                    'success'
                )
            } else {
                updatePlanVariant(activePlanId, {
                    isCalculating: false,
                    calculationError: 'No premium data returned',
                })
            }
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
        getGroupId,
        savePlanCoverage,
        savePlanRiskPage,
        updatePlanVariant,
        showToast,
        t,
    ])

    const handleCalculateAll = useCallback(async () => {
        const configuredPlans = planVariants.filter(
            (p) =>
                p.status !== GTL_PLAN_STATUS.DRAFT && p.enabledCoversCount > 0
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
                    'gtl.plans.calcAllPartialFail',
                    `${failedCount} of ${configuredPlans.length} plans failed to calculate`
                ),
                'warning'
            )
        }
    }, [planVariants, handleCalculatePlan, showToast, t])

    // ── Submit per plan ──

    const handleSubmitPlan = useCallback(
        async (planId: string): Promise<ISubmitGTLPlanResponse | null> => {
            const plan = planVariants.find((p) => p.quotationid === planId)
            if (!plan || plan.status !== GTL_PLAN_STATUS.CALCULATED) return null

            updatePlanVariant(planId, { isSubmitting: true })
            try {
                const groupId = getGroupId()
                const response = await submitGTLPlan(planId, groupId)

                updatePlanVariant(planId, {
                    isSubmitting: false,
                    status: GTL_PLAN_STATUS.SUBMITTED,
                    wfrequestid: response.wfrequestid,
                })
                showToast(
                    t('gtl.plans.submitted', 'Quote submitted successfully'),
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
        [planVariants, getGroupId, updatePlanVariant, showToast, t]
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

                // Re-fetch server state
                try {
                    const groupId = getGroupId()
                    const infoData = await getGTLQuotationInfo(planId, groupId)
                    if (infoData) {
                        const workflow =
                            parseWorkflowFromQuotationInfo(infoData)
                        const stp = parseSTPFromQuotationInfo(infoData)
                        const history = parseWorkflowHistory(
                            (infoData as unknown as Record<string, unknown>)
                                .workflowinfo as unknown[]
                        )
                        const derivedStatus = derivePostSubmitStatus(
                            {
                                ...workflow,
                                allowedActions: workflow.allowedActions.map(
                                    (a) => ({
                                        actioncode: a.actioncode,
                                        actionname: a.actionname,
                                    })
                                ),
                            },
                            { stpResult: stp },
                            infoData
                        )

                        updatePlanVariant(planId, {
                            wfrequestid: workflow.wfrequestid,
                            allowedActions: workflow.allowedActions.map(
                                (a) => ({
                                    actioncode: a.actioncode,
                                    actionname: a.actionname,
                                })
                            ),
                            wfstatus: workflow.currentState,
                            status: derivedStatus,
                            workflowHistory: history,
                        })
                    }
                } catch {
                    // Fallback
                    const completionActions = ['APPR', 'FINALAPPR', 'PRCD']
                    const rejectionActions = ['REJT']
                    if (completionActions.includes(actioncode.toUpperCase())) {
                        updatePlanVariant(planId, {
                            allowedActions: [],
                            wfstatus: 'CMPL',
                            status: GTL_PLAN_STATUS.APPROVED,
                        })
                    } else if (
                        rejectionActions.includes(actioncode.toUpperCase())
                    ) {
                        updatePlanVariant(planId, {
                            allowedActions: [],
                            wfstatus: 'REJT',
                            status: GTL_PLAN_STATUS.REJECTED,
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
                            'gtl.plans.workflowComplete',
                            'Workflow action completed'
                        ),
                        'success'
                    )
                } else if (status === 'REJECTED') {
                    showToast(
                        t('gtl.plans.workflowRejected', 'Quote rejected'),
                        'info'
                    )
                } else {
                    showToast(
                        t(
                            'gtl.plans.workflowReferred',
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
        [getGroupId, updatePlanVariant, showToast, t]
    )

    // ── Proceed (sales accepts approved quote) ──

    const handleProceedPlan = useCallback(
        async (planId: string) => {
            const plan = planVariants.find((p) => p.quotationid === planId)
            if (!plan) return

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
                    updatePlanVariant(planId, {
                        status: GTL_PLAN_STATUS.PROCEEDED,
                        allowedActions: [],
                    })
                    showToast(
                        t(
                            'gtl.plans.proceeded',
                            'Quote accepted - ready for member validation'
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
                updatePlanVariant(planId, { status: GTL_PLAN_STATUS.PROCEEDED })
                showToast(
                    t(
                        'gtl.plans.proceeded',
                        'Quote accepted - ready for member validation'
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
                (plan.status !== GTL_PLAN_STATUS.PROCEEDED &&
                    plan.status !== GTL_PLAN_STATUS.MEMBER_REVIEW)
            ) {
                showToast(
                    t(
                        'gtl.plans.wrongStatusForValidation',
                        'Plan must be in Proceeded status to validate members'
                    ),
                    'warning'
                )
                return
            }

            if (!(formData as Record<string, unknown>)._memberDataUploaded) {
                showToast(
                    t('gtl.plans.noMemberData', 'Upload member data first'),
                    'warning'
                )
                return
            }

            updatePlanVariant(planId, { isSubmitting: true })
            try {
                const { validateMemberData } =
                    await import('../../services/gtlMemberValidationService')
                const groupId = getGroupId()
                const result = await validateMemberData(groupId, planId)

                if (result.overallResult) {
                    updatePlanVariant(planId, {
                        status: GTL_PLAN_STATUS.MEMBER_VALIDATED,
                        memberValidationResult: result,
                        isSubmitting: false,
                    })
                    showToast(
                        t(
                            'gtl.plans.membersValidated',
                            'All members validated successfully'
                        ),
                        'success'
                    )
                } else {
                    updatePlanVariant(planId, {
                        status: GTL_PLAN_STATUS.MEMBER_REVIEW,
                        memberValidationResult: result,
                        isSubmitting: false,
                    })
                    showToast(
                        t(
                            'gtl.plans.memberValidationFailed',
                            `${result.failedMemberSerials.length} member validation failures found`
                        ),
                        'warning'
                    )
                }
            } catch (error) {
                updatePlanVariant(planId, { isSubmitting: false })
                logger.error('GTL', 'Failed to validate members', {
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

    // ── Member-level workflow action ──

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

                if (actioncode === GTL_WORKFLOW_ACTIONS.APPROVE)
                    updatePlanVariant(planId, {
                        status: GTL_PLAN_STATUS.MEMBER_APPROVED,
                    })
                else if (actioncode === GTL_WORKFLOW_ACTIONS.REJECT)
                    updatePlanVariant(planId, {
                        status: GTL_PLAN_STATUS.REJECTED,
                    })
                else if (actioncode === GTL_WORKFLOW_ACTIONS.REFER_TO_SALES)
                    updatePlanVariant(planId, {
                        status: GTL_PLAN_STATUS.PROCEEDED,
                    })

                showToast(
                    t(
                        'gtl.plans.memberWorkflowDone',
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
            if (finalizingRef.current.has(planId)) return
            finalizingRef.current.add(planId)

            try {
                const plan = planVariants.find((p) => p.quotationid === planId)
                if (!plan) return

                if (
                    plan.status !== GTL_PLAN_STATUS.MEMBER_VALIDATED &&
                    plan.status !== GTL_PLAN_STATUS.MEMBER_APPROVED &&
                    plan.status !== GTL_PLAN_STATUS.MEMBER_REVIEW
                ) {
                    showToast(
                        t(
                            'gtl.plans.cannotFinalize',
                            'Plan must have validated members before finalizing'
                        ),
                        'warning'
                    )
                    return
                }

                const alreadyFinalized = planVariants.some(
                    (p) =>
                        p.isFinalized || p.status === GTL_PLAN_STATUS.FINALIZED
                )
                if (alreadyFinalized) {
                    showToast(
                        t(
                            'gtl.plans.alreadyFinalized',
                            'Another plan is already finalized'
                        ),
                        'warning'
                    )
                    return
                }

                updatePlanVariant(planId, { isSubmitting: true })

                const groupId = getGroupId()

                await finalizeQuote(planId, groupId)
                const proposalResp = await createProposal(planId, groupId)
                const proposalId = proposalResp?.proposalid

                updatePlanVariant(planId, {
                    status: GTL_PLAN_STATUS.FINALIZED,
                    isFinalized: true,
                    proposalId: proposalId || undefined,
                    isSubmitting: false,
                })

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
                        'gtl.plans.finalized',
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
        [planVariants, getGroupId, updatePlanVariant, showToast, t]
    )

    // ── Comparison ──

    const canCompare = comparisonPlanIds.length >= 2

    // ── Server loading ──

    const loadPlansFromServer = useCallback(
        async (groupId: string) => {
            if (!groupId) return

            setIsLoading(true)
            try {
                const quotations = await getAllGTLQuotations()
                // The API returns quotation records (may be groups or flattened quotations)
                const groupQuotations = (Array.isArray(quotations)
                    ? quotations
                    : []) as unknown as Record<string, unknown>[]

                // Filter to current group's active quotations
                const activeQuotations = groupQuotations.filter(
                    (q) =>
                        q.quotationgroupid === groupId &&
                        q.status !== GTL_RECORD_STATUS.INACTIVE
                )

                if (activeQuotations.length === 0) {
                    setPlanVariants([])
                    return
                }

                const primaryId =
                    (activeQuotations.find(
                        (q) => q.quotationtype === 'QUOTATION'
                    )?.quotationid as string) ||
                    (activeQuotations[0]?.quotationid as string)

                const { freshDraftIds } = useGTLStore.getState()
                const perPlanData = await Promise.all(
                    activeQuotations.map(async (q) => {
                        const qid = q.quotationid as string
                        if (freshDraftIds.includes(qid)) {
                            return {
                                quotationid: qid,
                                riskData: null,
                                coverData: null,
                                infoData: null,
                            }
                        }

                        const [riskItems, coverItems, infoData] =
                            await Promise.all([
                                getQuotationAttribute(
                                    groupId,
                                    GTL_ATTRIBUTE_TYPES.RISK_PAGE,
                                    qid
                                ).catch(() => []),
                                getQuotationAttribute(
                                    groupId,
                                    GTL_ATTRIBUTE_TYPES.COVERAGE,
                                    qid
                                ).catch(() => []),
                                getGTLQuotationInfo(qid, groupId).catch(
                                    () => null
                                ),
                            ])

                        let riskData: Record<string, unknown> | null = null
                        let coverData: Record<string, unknown> | null = null

                        if (riskItems && riskItems.length > 0) {
                            const raw =
                                riskItems[0].attributedata ||
                                (
                                    riskItems[0] as unknown as Record<
                                        string,
                                        unknown
                                    >
                                ).quotationdata
                            riskData =
                                typeof raw === 'string' ? JSON.parse(raw) : raw
                        }

                        if (coverItems && coverItems.length > 0) {
                            const raw =
                                coverItems[0].attributedata ||
                                (
                                    coverItems[0] as unknown as Record<
                                        string,
                                        unknown
                                    >
                                ).quotationdata
                            coverData =
                                typeof raw === 'string' ? JSON.parse(raw) : raw
                        }

                        return {
                            quotationid: qid,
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
                const plans: IGTLPlanVariant[] = activeQuotations.map((q) => {
                    const qid = q.quotationid as string
                    const isPrimary = qid === primaryId
                    const coverageValues: Record<string, unknown> = {}
                    const coverageSections: Record<
                        string,
                        IGTLCoverageSectionState
                    > = {}

                    const planData = dataMap.get(qid)

                    // Parse coverage data
                    if (planData?.coverData) {
                        for (const [key, value] of Object.entries(
                            planData.coverData
                        )) {
                            if (
                                key.endsWith('_FLAG') ||
                                coverageKeywords.includes(key)
                            ) {
                                coverageValues[key] = value
                            }
                        }
                    }

                    // Parse premium
                    const premiumData = planData?.infoData
                        ? parseGTLPremiumFromOutput(
                              planData.infoData
                                  .outputdata as unknown as IGTLCalculationOutput
                          )
                        : null

                    // Count enabled covers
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

                    // Parse RISKPAGE data
                    const riskPageValues: Record<string, unknown> = {}
                    let planDemography: IGTLDemographyRow[] | undefined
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
                                        sumAssured: Number(
                                            row.SADEMOGRAPHY ?? 0
                                        ),
                                        countOfMembers: Number(
                                            row.COUNTOFMEMBERS ?? 0
                                        ),
                                        occupationClass: String(
                                            row.OCCUPATIONCLASS || ''
                                        ),
                                    })
                                )
                            } else {
                                riskPageValues[key] = value
                            }
                        }
                    }

                    // Generate fallback name
                    let planName = q.planname as string
                    if (!planName) {
                        if (isPrimary) {
                            planName = GTL_DEFAULT_PLAN_NAMES.PRIMARY
                        } else {
                            optionIndex++
                            planName = `${GTL_DEFAULT_PLAN_NAMES.OPTION_PREFIX} ${optionIndex}`
                        }
                    }

                    // Parse workflow + STP
                    const workflow = planData?.infoData
                        ? parseWorkflowFromQuotationInfo(planData.infoData)
                        : {
                              wfrequestid: 0,
                              currentState: '',
                              allowedActions: [],
                              stpResult: null,
                          }
                    const stp = planData?.infoData
                        ? parseSTPFromQuotationInfo(planData.infoData)
                        : null
                    const workflowHistory = planData?.infoData
                        ? parseWorkflowHistory(
                              (
                                  planData.infoData as unknown as Record<
                                      string,
                                      unknown
                                  >
                              ).workflowinfo as unknown[]
                          )
                        : []

                    // Derive status
                    let planStatus: IGTLPlanVariant['status']
                    if (
                        workflow.currentState ||
                        workflow.allowedActions.length > 0
                    ) {
                        planStatus = derivePostSubmitStatus(
                            {
                                ...workflow,
                                allowedActions: workflow.allowedActions.map(
                                    (a) => ({
                                        actioncode: a.actioncode,
                                        actionname: a.actionname,
                                    })
                                ),
                            },
                            { stpResult: stp },
                            planData?.infoData
                        )
                    } else if (premiumData) {
                        planStatus = GTL_PLAN_STATUS.CALCULATED
                    } else if (enabledCoversCount > 0) {
                        planStatus = GTL_PLAN_STATUS.CONFIGURED
                    } else {
                        planStatus = GTL_PLAN_STATUS.DRAFT
                    }

                    return {
                        quotationid: qid,
                        planName,
                        quotationtype: ((q.quotationtype as string) ||
                            GTL_QUOTATION_TYPES.PLAN) as 'QUOTATION' | 'PLAN',
                        referenceid: q.referenceid as string,
                        status: planStatus,
                        coverageValues,
                        coverageSections,
                        riderConfigs: {},
                        premiumData,
                        enabledCoversCount,
                        isPrimary,
                        isDirty: false,
                        lastCalculatedAt: premiumData
                            ? new Date().toISOString()
                            : undefined,
                        riskPageValues,
                        planDemography,
                        stpResult:
                            stp === 'STPFAIL'
                                ? 'FAIL'
                                : stp === 'NEEW'
                                  ? 'PASS'
                                  : null,
                        wfrequestid: workflow.wfrequestid,
                        allowedActions: workflow.allowedActions.map((a) => ({
                            actioncode: a.actioncode,
                            actionname: a.actionname,
                        })),
                        wfstatus: workflow.currentState,
                        workflowHistory,
                    } as IGTLPlanVariant
                })

                setPlanVariants(plans)
            } catch (error) {
                logger.error('GTL', 'Failed to load plans from server', error)
            } finally {
                setIsLoading(false)
            }
        },
        [coverageKeywords, setPlanVariants]
    )

    /** Light server refresh -- merges premium/STP/workflow into existing store */
    const refreshPlanData = useCallback(
        async (_groupId: string) => {
            const currentPlans = useGTLStore.getState().planVariants
            if (currentPlans.length === 0) return

            const groupId = _groupId || getGroupId()

            try {
                const results = await Promise.all(
                    currentPlans.map(async (plan) => {
                        try {
                            const data = await getGTLQuotationInfo(
                                plan.quotationid,
                                groupId
                            )
                            return { quotationid: plan.quotationid, data }
                        } catch {
                            return { quotationid: plan.quotationid, data: null }
                        }
                    })
                )

                for (const { quotationid, data } of results) {
                    if (!data) continue

                    const premiumData = parseGTLPremiumFromOutput(
                        data.outputdata as unknown as IGTLCalculationOutput
                    )
                    const workflow = parseWorkflowFromQuotationInfo(data)

                    const updates: Partial<IGTLPlanVariant> = {}
                    if (premiumData) {
                        updates.premiumData = premiumData
                        updates.lastCalculatedAt = new Date().toISOString()
                    }
                    if (workflow.wfrequestid)
                        updates.wfrequestid = workflow.wfrequestid
                    if (workflow.allowedActions.length > 0) {
                        updates.allowedActions = workflow.allowedActions.map(
                            (a) => ({
                                actioncode: a.actioncode,
                                actionname: a.actionname,
                            })
                        )
                    }

                    if (Object.keys(updates).length > 0) {
                        updatePlanVariant(quotationid, updates)
                    }
                }
            } catch (error) {
                logger.error(
                    'GTL',
                    'Failed to refresh plan data from server',
                    error
                )
            }
        },
        [getGroupId, updatePlanVariant]
    )

    /** Initialize plans for a new or existing group */
    const initializePlans = useCallback(
        async (groupId: string) => {
            if (!groupId || planVariants.length > 0) return

            await loadPlansFromServer(groupId)

            const currentPlans = useGTLStore.getState().planVariants

            if (currentPlans.length === 0) {
                const businessType = (formData as Record<string, unknown>)
                    .TYPEOFBUSINESS as string
                const isRenewalOrRollover =
                    businessType === GTL_BUSINESS_TYPES.RENEWAL ||
                    businessType === GTL_BUSINESS_TYPES.ROLLOVER
                const planName = isRenewalOrRollover
                    ? GTL_DEFAULT_PLAN_NAMES.EXPIRING
                    : GTL_DEFAULT_PLAN_NAMES.PRIMARY

                const primaryQuotationId = getPrimaryQuotationId()
                if (primaryQuotationId) {
                    const defaults = buildCoverageDefaults(
                        getDefaultValues(),
                        coverageKeywords,
                        getCoverageSections()
                    )
                    const riskSnap = extractRiskPageSnapshot(
                        formData,
                        riskPageKeywords
                    )

                    const primaryPlan: IGTLPlanVariant = {
                        quotationid: primaryQuotationId,
                        planName,
                        quotationtype: 'QUOTATION',
                        status:
                            defaults.enabledCoversCount > 0
                                ? GTL_PLAN_STATUS.CONFIGURED
                                : GTL_PLAN_STATUS.DRAFT,
                        coverageValues: defaults.values,
                        coverageSections: defaults.sections,
                        riderConfigs: riskSnap.riderConfigs || {},
                        enabledCoversCount: defaults.enabledCoversCount,
                        isPrimary: true,
                        isDirty: true,
                        riskPageValues: riskSnap.riskPageValues,
                        planDemography: riskSnap.planDemography,
                    }

                    updateFormData({
                        coverageSections: defaults.sections,
                        ...defaults.values,
                    } as Partial<IGTLFormData>)
                    setPlanVariants([primaryPlan])
                    setActivePlanId(primaryQuotationId)
                    setIsEditingPlan(true)
                }
            } else if (currentPlans.length === 1) {
                const plan = currentPlans[0]
                if (
                    plan.status === GTL_PLAN_STATUS.DRAFT &&
                    plan.enabledCoversCount === 0
                ) {
                    const hasCoverageData =
                        Object.keys(plan.coverageValues).length > 0
                    if (hasCoverageData) {
                        const updates = buildFormDataFromPlan(
                            plan,
                            coverageKeywords,
                            riskPageKeywords
                        )
                        updateFormData(updates)
                    } else {
                        const defaults = buildCoverageDefaults(
                            getDefaultValues(),
                            coverageKeywords,
                            getCoverageSections()
                        )
                        const planWithDefaults: IGTLPlanVariant = {
                            ...plan,
                            coverageValues: defaults.values,
                            coverageSections: defaults.sections,
                        }
                        const updates = buildFormDataFromPlan(
                            planWithDefaults,
                            coverageKeywords,
                            riskPageKeywords
                        )
                        updateFormData(updates)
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

        riskPageKeywords,
    }
}
