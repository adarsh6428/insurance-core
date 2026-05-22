/**
 * QuotePremiumSection — Inline premium calculation + quote submission + "Proceed to Proposal" CTA
 *
 * Embedded at the bottom of the last quotation step. Extracts and reuses
 * premium calculation + submission logic from BaseReviewStep.
 *
 * Renders:
 * 1. Calculate Premium button + PremiumBreakdown
 * 2. QuoteSubmissionSection (Submit Quote / workflow actions / success)
 * 3. "Proceed to Proposal" CTA (merged into QuoteSubmissionSection)
 */
import React, { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Button } from '@/components/ui/Button'
import { Calculator, ArrowRight, Sparkles, FlaskConical } from 'lucide-react'
import { clsx } from 'clsx'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'
import { useHasTemplateAccess } from '@/store/templateAccessStore'
import { storage } from '@/hooks/useStorage'
import { encryptForUrl } from '@/hooks/useSecureUrl'
import { logger } from '@/utils/logger'
import { getTodayApiFormat } from '@/constants/date'
import { submitQuote, referToUW } from '@/services/applicationService'
import { saveQuotation } from '@/services/productConfig'
import type { ProductKeyword } from '@/services/productConfig'
import { useProductConfig } from '@/context/ProductConfigContext'
import { filterFormDataForApi } from '../../../Shared/utils/apiDataFilter'
import { derivePremiumDisplayInfo } from '../../../Shared/utils/premiumDisplayUtils'
import { saveActivityComment } from '@/components/CommentSection/commentServices'
import { STAGE_CODES, RECORD_STATUS } from '@/constants/status'
import { usePremiumCalculation } from '../../../Shared/hooks'
import { useProductSuggestion } from '../hooks/useProductSuggestion'
import type { ParsedPremiumData } from '../../../Shared/hooks/usePremiumCalculation'
import { PremiumBreakdown } from '../../../Shared/components/PremiumBreakdown'
import { ProductSuggestionCards } from './ProductSuggestionCards'
import { QuoteSubmissionSection } from './QuoteSubmissionSection'
import {
    QuoteActionsModal,
    determineWorkflowStatus,
    type SubmitQuoteResponse,
    type WorkflowActionResponse,
    type WorkflowFinalStatus,
} from '../../../Shared/components/QuoteActionsModal'

/** Premium sidebar component — portaled outside the step container */
const SidebarPremium: React.FC<{
    premiumData: ParsedPremiumData | null
    premiumLoading: boolean
    premiumError: string | null
    quoteSubmitted: boolean
    readOnly: boolean
    lob: string
    sublob: string
    formData: Record<string, unknown>
    getKeywordOptions: (
        keyword: string
    ) => Array<{ value: string; label: string }>
    onRetry: () => void
}> = ({
    premiumData,
    premiumLoading,
    premiumError,
    quoteSubmitted,
    readOnly,
    lob,
    sublob,
    formData,
    getKeywordOptions,
    onRetry,
}) => {
    const { t } = useTranslation()
    const display = derivePremiumDisplayInfo(formData, getKeywordOptions)

    // Has data — show full premium breakdown
    if (premiumData || premiumLoading || premiumError) {
        return (
            <PremiumBreakdown
                premiumData={premiumData}
                loading={premiumLoading}
                error={premiumError}
                onRetry={quoteSubmitted || readOnly ? undefined : onRetry}
                lob={lob}
                sublob={sublob}
                monthlyAmount={display.monthlyAmount}
                premiumModeLabel={display.premiumModeLabel}
            />
        )
    }

    // No data but previously calculated (data was cleared after coverage change) — show recalculate prompt
    if (!readOnly) {
        return (
            <div className="bg-white dark:bg-slate-800 border border-amber-200 dark:border-amber-700 rounded-xl p-5">
                <div className="flex items-center gap-2.5 mb-3">
                    <Calculator className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {t('premium.premiumSummary', 'Premium Summary')}
                    </h3>
                </div>
                <p className="text-xs text-amber-600 dark:text-amber-400 mb-3">
                    {t(
                        'premium.coverageChanged',
                        'Coverage changed. Please recalculate.'
                    )}
                </p>
                <button
                    type="button"
                    onClick={onRetry}
                    className="w-full py-2.5 rounded-lg text-sm font-semibold bg-primary-600 hover:bg-primary-700 text-white transition-colors"
                >
                    {t('premium.recalculate', 'Recalculate')}
                </button>
            </div>
        )
    }

    return null
}

export interface QuotePremiumSectionProps {
    formData: Record<string, unknown>
    updateFormData: (updates: Record<string, unknown>) => void
    lob: string
    sublob: string
    productId: number
    /** Custom premium calculation (for GHI) */
    customCalculate?: () => Promise<ParsedPremiumData>
    readOnly?: boolean
    viewMode?: boolean
    /** When true, removes top margin and divider for sidebar layout */
    sidebarMode?: boolean
    /** Validate mandatory fields before calculating premium. Returns true if valid. */
    onValidate?: () => boolean
    /** Section codes to exclude from suggestion params (e.g. coverage sections filled by suggestion) */
    suggestionExcludeSections?: string[]
    /** DOM id of the portal target for the premium sidebar (used in suggestion journey) */
    sidebarPortalId?: string
    /** Content to render between suggestion cards and submit section (e.g., CoverageAddonsStep).
     *  Only rendered when suggestion has been applied. */
    children?: React.ReactNode
}

export const QuotePremiumSection: React.FC<QuotePremiumSectionProps> = ({
    formData,
    updateFormData,
    lob,
    sublob,
    productId,
    customCalculate,
    readOnly = false,
    viewMode = false,
    sidebarMode = false,
    onValidate,
    suggestionExcludeSections,
    sidebarPortalId,
    children,
}) => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { user } = useAuthStore()
    const {
        config: productConfig,
        checkFieldVisibility,
        getKeywordOptions,
    } = useProductConfig()

    // Workflow bucket detection (same logic as BaseReviewStep)
    const workflowCurrentRoles = (formData.workflowCurrentRoles ||
        []) as Array<{ rolecode: string }>
    const userRole = user?.role
    const isInWorkflowBucket = userRole
        ? workflowCurrentRoles.some((r) => r.rolecode === userRole)
        : false

    type WorkflowInfoEntry = {
        wfrequestid?: number
        wfrequestmaster?: { currentroles?: Array<{ rolecode: string }> }
        allowedactions?: Array<
            { actioncode: string; actionname?: string } | string
        >
    }
    const workflowInfos = (formData.workflowInfos || []) as WorkflowInfoEntry[]
    const userWorkflowEntry = workflowInfos.find((wf) =>
        wf.wfrequestmaster?.currentroles?.some((r) => r.rolecode === userRole)
    )
    const userWorkflowActions = (userWorkflowEntry?.allowedactions || []).map(
        (action) => {
            if (typeof action === 'string')
                return { actioncode: action, actionname: action }
            return {
                actioncode: action.actioncode,
                actionname: action.actionname || action.actioncode,
            }
        }
    )
    const userAllowedActions = userWorkflowActions.map((a) => a.actioncode)
    const workflowAllowedActions =
        userAllowedActions.length > 0
            ? userAllowedActions
            : ((formData.workflowAllowedActions || []) as string[])
    const userWfrequestId = userWorkflowEntry?.wfrequestid

    const hasWorkflow = workflowCurrentRoles.length > 0
    const hasAllowedActions = workflowAllowedActions.length > 0
    const canTakeWorkflowActions =
        !viewMode && (!hasWorkflow || (isInWorkflowBucket && hasAllowedActions))

    // Quote submission state
    const getInitialQuoteSubmitted = (): boolean => {
        if (formData.quoteSubmitted === true) return true
        const config = storage.getData<{ quoteSubmitted?: boolean }>(
            'selectedConfig'
        )
        return config?.quoteSubmitted === true
    }

    const [quoteSubmitted, setQuoteSubmitted] = useState(
        getInitialQuoteSubmitted
    )
    const [quoteError, setQuoteError] = useState<string | null>(null)
    const [quoteLoading, setQuoteLoading] = useState(false)
    const [isExecutingAction, setIsExecutingAction] = useState(false)
    const [actionsModalOpen, setActionsModalOpen] = useState(false)
    const [submitQuoteResponse, setSubmitQuoteResponse] =
        useState<SubmitQuoteResponse | null>(null)

    // Clear quoteSubmitted from storage on mount
    useEffect(() => {
        const config = storage.getData<{ quoteSubmitted?: boolean }>(
            'selectedConfig'
        )
        if (config?.quoteSubmitted) {
            const { quoteSubmitted: _, ...rest } = config
            storage.setData('selectedConfig', rest)
            updateFormData({ quoteSubmitted: true })
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    // ============ PRODUCT SUGGESTION FLOW ============
    const hasAccess = useHasTemplateAccess()
    const showSuggestions = hasAccess('product-suggestions')

    // Single source of truth: formData.suggestionApplied (persists across re-renders/re-mounts)
    const suggestionApplied = !!(formData as Record<string, unknown>)
        .suggestionApplied

    const {
        suggestions,
        loading: suggestionsLoading,
        error: suggestionsError,
        messages: suggestionMessages,
        selectedCode: selectedSuggestionCode,
        fetchSuggestions,
        selectSuggestion,
        applySuggestion: applySelectedSuggestion,
        reset: resetSuggestions,
        coverageNameMap,
    } = useProductSuggestion({
        lob,
        sublob,
        productId,
        formData,
        updateFormData,
        excludeSections: suggestionExcludeSections,
        calcstep: 'NBQUOTE',
    })

    // Track whether suggestions have been fetched at least once (survives re-renders but not re-mounts)
    const [suggestionsFetched, setSuggestionsFetched] = useState(
        suggestions.length > 0 || suggestionApplied
    )

    /** Single-click handler: select + apply + auto-calculate premium */
    const handleSelectAndApply = (code: string) => {
        selectSuggestion(code)
        const suggestion = suggestions.find((s) => s.suggestioncode === code)
        if (!suggestion) return
        const updates: Record<string, unknown> = {}
        for (const detail of suggestion.suggestiondetail) {
            updates[detail.keyword] = detail.keywordvalue
        }
        updates.suggestionApplied = true
        updateFormData(updates)
        // Auto-save + calculate premium after applying suggestion
        setTimeout(() => handleCalculatePremium(), 300)
    }

    const handleGetSuggestions = () => {
        if (onValidate && !onValidate()) return
        setSuggestionsFetched(true)
        resetSuggestions()
        fetchSuggestions()
    }

    // Derived states for cleaner conditions
    const hasSuggestions =
        suggestions.length > 0 || suggestionsLoading || suggestionsError
    const showGetSuggestionsButton =
        showSuggestions && !readOnly && !suggestionsFetched && !hasSuggestions
    const showSuggestionCards = showSuggestions && !readOnly && hasSuggestions

    // ─── Mock Test Data (DEV only) ──────────────────────────────────
    const [showMockCards, setShowMockCards] = useState(false)
    const [mockSelectedCode, setMockSelectedCode] = useState<string | null>(
        null
    )

    const MOCK_SUGGESTIONS: import('@/services/quoteCalculationService').SuggestedProduct[] =
        [
            {
                suggestioncode: 'SILVER_PLAN',
                suggestionname: 'Silver Health Guard',
                suggestiondetail: [
                    {
                        keyword: 'SUMINSURED',
                        keywordvalue: '500000',
                        keyworddisplay: 'Sum Insured',
                    },
                    {
                        keyword: 'PLANVARIANT',
                        keywordvalue: 'Silver',
                        keyworddisplay: 'Plan Variant',
                    },
                ],
                calcoutput: { PR: { PREMIUM_WITH_TAX: 8500 } },
            },
            {
                suggestioncode: 'GOLD_PLAN',
                suggestionname: 'Gold Health Shield',
                suggestiondetail: [
                    {
                        keyword: 'SUMINSURED',
                        keywordvalue: '1000000',
                        keyworddisplay: 'Sum Insured',
                    },
                    {
                        keyword: 'PLANVARIANT',
                        keywordvalue: 'Gold',
                        keyworddisplay: 'Plan Variant',
                    },
                ],
                calcoutput: { PR: { PREMIUM_WITH_TAX: 14200 } },
            },
        ]

    // When suggestions are enabled: show Calculate Premium only after suggestion is applied
    const showCalculatePremiumForD2C = !showSuggestions || suggestionApplied

    // Premium calculation hook
    const { premiumData, premiumLoading, premiumError, calculatePremium } =
        usePremiumCalculation({
            lob,
            sublob,
            productId,
            formData,
            customCalculate,
            onPremiumCalculated: (parsed, totalWithTaxes) => {
                updateFormData({
                    premiumAmount: totalWithTaxes,
                    premiumData: parsed,
                })
            },
        })

    // Handle Submit Quote
    const handleSubmitQuote = async () => {
        setQuoteError(null)
        setQuoteLoading(true)

        try {
            // Save quotation first if no quotationid exists (same pattern as handleCalculatePremium)
            let selectedConfig = storage.getData<{
                quotationid?: string
                proposalid?: string
                prospectid?: string
            }>('selectedConfig')

            if (lob && sublob && productId && !selectedConfig?.quotationid) {
                const validKeywords =
                    productConfig?.keywords.map(
                        (k: ProductKeyword) => k.keyword
                    ) || []
                const filtered = filterFormDataForApi(
                    formData as Record<string, unknown>,
                    validKeywords,
                    checkFieldVisibility
                )
                const dataToSave = {
                    ...filtered,
                    PR_ID: productId,
                }

                const result = await saveQuotation(
                    productId,
                    lob,
                    sublob,
                    dataToSave,
                    {
                        proposalid: selectedConfig?.proposalid,
                        prospectid: selectedConfig?.prospectid,
                    },
                    { status: RECORD_STATUS.DRAFT }
                )

                if (
                    result.data?.statusCode === 200 &&
                    result.data?.response?.quotationid
                ) {
                    storage.updateObject('selectedConfig', {
                        quotationid: result.data.response.quotationid,
                    })
                    // Re-read config after save
                    selectedConfig = storage.getData('selectedConfig')
                } else {
                    throw new Error('Failed to save quote before submission')
                }
            }

            const quotationId = selectedConfig?.quotationid
            if (!quotationId) {
                setQuoteError(
                    t(
                        'steps.review.quoteIdNotFound',
                        'Quote ID not found. Please save the quote first.'
                    )
                )
                return
            }

            const response = await submitQuote({
                quotationid: quotationId,
                userid: user?.id || '',
                effectivedate: (formData.EFFECTIVEDATE ||
                    formData.effectivedate ||
                    getTodayApiFormat()) as string,
                stagecode: STAGE_CODES.SUBMIT_QUOTE,
            })
            if (response) {
                setSubmitQuoteResponse(
                    response as unknown as SubmitQuoteResponse
                )
            }
            setActionsModalOpen(true)
        } catch (err) {
            const errorMessage =
                err instanceof Error ? err.message : 'Failed to submit quote'
            setQuoteError(errorMessage)
        } finally {
            setQuoteLoading(false)
        }
    }

    // Handle direct workflow action
    const handleDirectWorkflowAction = async (action: {
        actioncode: string
        actionname: string
    }) => {
        const selectedConfig = storage.getData<{ quotationid?: string }>(
            'selectedConfig'
        )
        const quotationId = selectedConfig?.quotationid
        if (!quotationId || !userWfrequestId) {
            setQuoteError(
                t(
                    'steps.review.quoteIdNotFound',
                    'Quote ID not found. Please save the quote first.'
                )
            )
            return
        }
        setQuoteError(null)
        setIsExecutingAction(true)
        try {
            const response = (await referToUW({
                quotationid: quotationId,
                userid: user?.id || '',
                rolecode: user?.role || 'SALES',
                wfrequestid: userWfrequestId,
                actioncode: action.actioncode,
            })) as WorkflowActionResponse
            if (!response)
                throw new Error(
                    t(
                        'steps.review.actionFailed',
                        'Action failed. Please try again.'
                    )
                )
            const status = determineWorkflowStatus(response)
            if (status === 'COMPLETE') {
                setQuoteSubmitted(true)
                updateFormData({ quoteSubmitted: true })
            } else if (status === 'IN_PROGRESS') {
                window.location.href = '/product/workspace'
            }
        } catch (err) {
            const errorMessage =
                err instanceof Error ? err.message : 'Failed to execute action'
            setQuoteError(errorMessage)
            logger.error('QuotePremiumSection', 'Workflow action failed', err)
        } finally {
            setIsExecutingAction(false)
        }
    }

    // Handle quote action from modal
    const handleQuoteAction = async (
        actionCode: string,
        wfRequestId?: number,
        comment?: string
    ): Promise<WorkflowFinalStatus> => {
        const selectedConfig = storage.getData<{ quotationid?: string }>(
            'selectedConfig'
        )
        const quotationId = selectedConfig?.quotationid
        if (!quotationId) {
            throw new Error(
                t('steps.review.quoteIdNotFound', 'Quote ID not found.')
            )
        }
        if (comment?.trim()) {
            try {
                await saveActivityComment({
                    comments: comment.trim(),
                    createdby: user?.id || '',
                    filterparam: { quotationid: quotationId },
                })
            } catch (err) {
                logger.error(
                    'QuotePremiumSection',
                    'Failed to save comment',
                    err
                )
            }
        }
        const response = (await referToUW({
            quotationid: quotationId,
            userid: user?.id || '',
            rolecode: user?.role || 'SALES',
            wfrequestid: wfRequestId || submitQuoteResponse?.wfrequestid,
            actioncode: actionCode,
        })) as WorkflowActionResponse
        if (!response)
            throw new Error(t('steps.review.actionFailed', 'Action failed.'))
        const status = determineWorkflowStatus(response)
        if (status === 'COMPLETE') {
            if (response?.proposalid) {
                const existingConfig =
                    storage.getData<Record<string, unknown>>(
                        'selectedConfig'
                    ) || {}
                storage.setData('selectedConfig', {
                    ...existingConfig,
                    proposalid: response.proposalid,
                })
                updateFormData({ proposalid: response.proposalid })
            }
            setQuoteSubmitted(true)
            updateFormData({ quoteSubmitted: true })
            setActionsModalOpen(false)
        }
        return status
    }

    // Navigate to proposal page — calls FINALIZEQUOTE to create proposalid first
    const handleProceedToProposal = async () => {
        const selectedConfig =
            storage.getData<Record<string, unknown>>('selectedConfig') || {}
        const quotationId = selectedConfig.quotationid as string | undefined

        if (quotationId) {
            try {
                const response = await submitQuote({
                    quotationid: quotationId,
                    userid: user?.id || '',
                    effectivedate: (formData.EFFECTIVEDATE ||
                        formData.effectivedate ||
                        getTodayApiFormat()) as string,
                    stagecode: STAGE_CODES.FINALIZE_QUOTE,
                })

                if (response?.proposalid) {
                    storage.setData('selectedConfig', {
                        ...selectedConfig,
                        proposalid: response.proposalid,
                    })
                    updateFormData({ proposalid: response.proposalid })
                }
            } catch (err) {
                logger.warn(
                    'QuotePremiumSection',
                    'FINALIZEQUOTE failed, proceeding without proposalid',
                    err
                )
            }
        }

        const encryptedProductId = await encryptForUrl(productId)
        navigate(`/product/proposal/${lob}/${sublob}/${encryptedProductId}`)
    }

    // Validate mandatory fields, save quote, then calculate premium
    // In view-all wizard mode there's no Next button to trigger a save,
    // so we save before ValidateAndCalculate to ensure latest form data is persisted
    const handleCalculatePremium = async () => {
        // Prevent duplicate calls while calculation is in progress
        if (premiumLoading) return
        if (onValidate && !onValidate()) return

        // Save quotation before calculating when no quotationid exists
        const selectedConfig = storage.getData<{
            quotationid?: string
            proposalid?: string
            prospectid?: string
        }>('selectedConfig')

        if (lob && sublob && productId && !selectedConfig?.quotationid) {
            try {
                const validKeywords =
                    productConfig?.keywords.map(
                        (k: ProductKeyword) => k.keyword
                    ) || []
                const filtered = filterFormDataForApi(
                    formData as Record<string, unknown>,
                    validKeywords,
                    checkFieldVisibility
                )
                const dataToSave = {
                    ...filtered,
                    PR_ID: productId,
                }

                const result = await saveQuotation(
                    productId,
                    lob,
                    sublob,
                    dataToSave,
                    {
                        proposalid: selectedConfig?.proposalid,
                        prospectid: selectedConfig?.prospectid,
                    },
                    { status: RECORD_STATUS.DRAFT }
                )

                // Persist quotationid from newly created quote
                if (
                    result.data?.statusCode === 200 &&
                    result.data?.response?.quotationid
                ) {
                    storage.updateObject('selectedConfig', {
                        quotationid: result.data.response.quotationid,
                    })
                    updateFormData({
                        quotationid: result.data.response.quotationid,
                    })
                }

                logger.debug(
                    'QuotePremiumSection',
                    'New quote saved before premium calculation'
                )
            } catch (err) {
                logger.error(
                    'QuotePremiumSection',
                    'Failed to save new quote before calculation',
                    err
                )
                // Abort — don't call ValidateAndCalculate if save failed
                return
            }
        }

        await calculatePremium()
    }

    const showPremiumSection = premiumLoading || premiumError || premiumData

    // Premium sidebar portal target — once shown, stays visible (shows recalculate when stale)
    const shouldShowSidebar = showSuggestions && suggestionApplied
    const sidebarTarget = sidebarPortalId
        ? document.getElementById(sidebarPortalId)
        : null

    return (
        <div
            className={
                sidebarMode
                    ? 'space-y-4'
                    : showSuggestions
                      ? 'space-y-6'
                      : 'mt-4 bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-4 md:p-5 space-y-6'
            }
        >
            {/* Section heading — hidden in sidebar and side-by-side modes */}
            {!sidebarMode && !showSuggestions && (
                <div className="flex items-center gap-2.5">
                    <Calculator className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                    <h3 className="text-sm md:text-base font-semibold text-gray-900 dark:text-gray-100">
                        {t(
                            'steps.quote.premiumAndSubmission',
                            'Premium & Submission'
                        )}
                    </h3>
                </div>
            )}

            {/* D2C: Get Suggestions button — shown only before first fetch */}
            {showGetSuggestionsButton && (
                <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
                    <div className="flex flex-col items-center gap-4">
                        <div className="w-14 h-14 bg-gradient-to-br from-primary-500 to-primary-600 dark:from-primary-400 dark:to-primary-500 rounded-full flex items-center justify-center shadow-sm">
                            <Sparkles className="w-7 h-7 text-white" />
                        </div>
                        <div className="text-center">
                            <h3 className="font-semibold text-gray-800 dark:text-gray-200">
                                {t(
                                    'steps.quote.getSuggestions',
                                    'Get Product Suggestions'
                                )}
                            </h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                {t(
                                    'steps.quote.getSuggestionsHint',
                                    'Get product recommendations based on your inputs'
                                )}
                            </p>
                        </div>
                        <Button
                            variant="primary"
                            size="lg"
                            icon={<Sparkles />}
                            onClick={handleGetSuggestions}
                            className="w-full! max-w-xs"
                        >
                            {t(
                                'steps.quote.getSuggestions',
                                'Get Product Suggestions'
                            )}
                        </Button>
                    </div>
                </div>
            )}

            {/* D2C: Product suggestion cards — always visible once fetched so user can switch */}
            {showSuggestionCards && (
                <ProductSuggestionCards
                    suggestions={suggestions}
                    loading={suggestionsLoading}
                    error={suggestionsError}
                    messages={suggestionMessages}
                    selectedCode={selectedSuggestionCode}
                    coverageNameMap={coverageNameMap}
                    onSelect={handleSelectAndApply}
                    onApply={() => {}}
                    onRetry={handleGetSuggestions}
                />
            )}

            {/* DEV: Mock Test Button — hidden from UI, set showMockCards via devtools to enable */}
            {showMockCards && (
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30 px-2.5 py-1 rounded-md">
                            Mock Preview — Not real data
                        </span>
                        <Button
                            variant="link"
                            size="sm"
                            onClick={() => {
                                setShowMockCards(false)
                                setMockSelectedCode(null)
                            }}
                            className="text-slate-400! hover:text-red-500!"
                        >
                            Close Preview
                        </Button>
                    </div>
                    <ProductSuggestionCards
                        suggestions={MOCK_SUGGESTIONS}
                        loading={false}
                        error={null}
                        selectedCode={mockSelectedCode}
                        onSelect={setMockSelectedCode}
                        onApply={() => {
                            setShowMockCards(false)
                            setMockSelectedCode(null)
                        }}
                        onRetry={() => {}}
                    />
                </div>
            )}

            {/* Injected content (e.g., CoverageAddonsStep) — shown when no suggestions or after suggestion applied */}
            {(!showSuggestions || suggestionApplied) && children}

            {/* Calculate Premium button — hidden when suggestions handle auto-calc */}
            {!showSuggestions &&
                showCalculatePremiumForD2C &&
                !premiumData &&
                !premiumLoading &&
                !premiumError &&
                !readOnly && (
                    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
                        <div className="flex flex-col items-center gap-4">
                            <div className="w-14 h-14 bg-primary-100 dark:bg-primary-800 rounded-full flex items-center justify-center">
                                <Calculator className="w-7 h-7 text-primary-600 dark:text-primary-400" />
                            </div>
                            <div className="text-center">
                                <h3 className="font-semibold text-gray-800 dark:text-gray-200">
                                    {t('steps.review.calculatePremium')}
                                </h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                    {t('steps.review.calculatePremiumHint')}
                                </p>
                            </div>
                            <Button
                                variant="primary"
                                size="lg"
                                icon={<Calculator />}
                                onClick={handleCalculatePremium}
                                disabled={premiumLoading}
                                className="w-full! max-w-xs"
                            >
                                {t('steps.review.calculatePremium')}
                            </Button>
                        </div>
                    </div>
                )}

            {/* Premium Breakdown — skip in suggestion journey (shown in portal sidebar) */}
            {!showSuggestions &&
                showPremiumSection &&
                (() => {
                    const display = derivePremiumDisplayInfo(
                        formData,
                        getKeywordOptions
                    )
                    return (
                        <PremiumBreakdown
                            premiumData={premiumData}
                            loading={premiumLoading}
                            error={premiumError}
                            onRetry={
                                quoteSubmitted || readOnly
                                    ? undefined
                                    : handleCalculatePremium
                            }
                            lob={lob}
                            sublob={sublob}
                            monthlyAmount={display.monthlyAmount}
                            premiumModeLabel={display.premiumModeLabel}
                        />
                    )
                })()}

            {/* Submit Quote / Workflow Actions */}
            {canTakeWorkflowActions && (
                <div className="min-h-[120px]">
                    {((premiumData && !premiumError) || quoteSubmitted) && (
                        <QuoteSubmissionSection
                            quoteSubmitted={quoteSubmitted}
                            quoteSubmitting={quoteLoading}
                            quoteError={quoteError}
                            onSubmitQuote={handleSubmitQuote}
                            showSuccess={true}
                            quotationId={
                                storage.getData<{ quotationid?: string }>(
                                    'selectedConfig'
                                )?.quotationid
                            }
                            workflowActions={
                                hasWorkflow ? userWorkflowActions : undefined
                            }
                            onWorkflowAction={
                                hasWorkflow
                                    ? handleDirectWorkflowAction
                                    : undefined
                            }
                            isExecutingAction={isExecutingAction}
                            onProceedToProposal={
                                quoteSubmitted
                                    ? handleProceedToProposal
                                    : undefined
                            }
                        />
                    )}
                </div>
            )}

            {/* Proceed to Proposal CTA merged into QuoteSubmissionSection above */}

            {/* Quote Actions Modal */}
            <QuoteActionsModal
                isOpen={actionsModalOpen}
                onClose={() => setActionsModalOpen(false)}
                onActionSelect={handleQuoteAction}
                submitQuoteResponse={submitQuoteResponse || undefined}
            />

            {/* Premium sidebar — portaled outside the step container */}
            {shouldShowSidebar &&
                sidebarTarget &&
                createPortal(
                    <SidebarPremium
                        premiumData={premiumData}
                        premiumLoading={premiumLoading}
                        premiumError={premiumError}
                        quoteSubmitted={quoteSubmitted}
                        readOnly={readOnly}
                        lob={lob}
                        sublob={sublob}
                        formData={formData}
                        getKeywordOptions={getKeywordOptions}
                        onRetry={handleCalculatePremium}
                    />,
                    sidebarTarget
                )}
        </div>
    )
}

QuotePremiumSection.displayName = 'QuotePremiumSection'
