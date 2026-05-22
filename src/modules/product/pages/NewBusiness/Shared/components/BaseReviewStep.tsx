/**
 * BaseReviewStep - Shared base component for Review step
 * Used by both Engineering and Fire ReviewStep components
 * Handles premium calculation, quote submission, and proposal submission
 */
import React, { useState, useRef, useEffect } from 'react'
import { useFormContext } from 'react-hook-form'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import { ArrowLeft, Calculator } from 'lucide-react'
import { logger } from '@/utils/logger'
import { getTodayApiFormat } from '@/constants/date'
import { StepHeader } from './Section'
import { PremiumBreakdown } from './PremiumBreakdown'
import { CollapsibleReviewSection } from './CollapsibleReviewSection'
import { QuoteSubmissionSection } from '../../Quote/shared/components/QuoteSubmissionSection'
import { ProposalSubmissionSection } from '../../Proposal/shared/components/ProposalSubmissionSection'
import { StepEditModal } from './StepEditModal'
import {
    QuoteActionsModal,
    determineWorkflowStatus,
    type SubmitQuoteResponse,
    type WorkflowActionResponse,
    type WorkflowFinalStatus,
} from './QuoteActionsModal'
import { useAuthStore } from '@/store/authStore'
import { storage } from '@/hooks/useStorage'
import {
    submitQuote,
    referToUW,
    saveProposal,
} from '@/services/applicationService'
import { saveCustomerWithDetails } from '@/services/customerService'
import { saveActivityComment } from '@/components/CommentSection/commentServices'
import { saveQuotation } from '@/services/productConfig'
import { queryClient, queryKeys } from '@/lib/queryClient'
import { useProductConfig } from '@/context/ProductConfigContext'
import { usePremiumCalculation } from '../hooks'
import { SKIP_FIELDS } from '../utils'
import { derivePremiumDisplayInfo } from '../utils/premiumDisplayUtils'
import { STAGE_CODES } from '@/constants/status'
import { encryptForUrl } from '@/hooks/useSecureUrl'

/** Configuration for a step to render in review */
export interface ReviewStepConfig {
    /** Step index for navigation */
    stepIndex: number
    /** Step key for component lookup (e.g., 'proposer', 'projectinfo') */
    stepKey: string
    /** Display title */
    title: string
    /** Icon element */
    icon: React.ReactNode
    /** Icon color class */
    iconColor: string
    /** The step component to render - uses any to support various step component prop types */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Component: React.FC<any>
    /** Additional props to pass to the component */
    componentProps?: Record<string, unknown>
    /** Sub-step index for deep-linking from Review (e.g., clicking Edit on "Demography" → Policy Setup tab 1) */
    subStep?: number
    /** Color variant for themed CollapsibleReviewSection header + accent bar */
    variant?: import('./CollapsibleReviewSection').ReviewSectionVariant
}

export interface BaseReviewStepProps {
    /** Form data — optional when inside FormProvider (reads from useFormContext) */
    formData?: Record<string, unknown>
    /** Update handler — optional when inside FormProvider (writes via form.setValue) */
    updateFormData?: (updates: Record<string, unknown>) => void
    /** Navigate to step for editing (optional subStep for deep-linking to a specific tab) */
    onEditStep?: (stepIndex: number, subStep?: number) => void
    /** Edit mode: 'modal' (inline editing) or 'navigate' (go to step). Default: 'modal' */
    editMode?: 'modal' | 'navigate'
    /** LOB code for API call */
    lob?: string
    /** Sub-LOB code for API call */
    sublob?: string
    /** Product ID for API call */
    productId?: number
    /** Step configurations to render */
    stepConfigs: ReviewStepConfig[]
    /** Whether we're in view mode (from ApplicationDetail) - uses modal editing instead of navigation */
    viewMode?: boolean
    /** Whether the view is read-only (no editing allowed) - for Pool view */
    readOnly?: boolean
    /** Auto-scroll to Calculate Premium section on mount */
    autoScrollToCalculate?: boolean
    /** Optional render prop for LOB-specific summary section (e.g., Fire Coverage Summary) */
    renderSummary?: () => React.ReactNode
    /** Custom calculate function (e.g., GHI premium adapter). Replaces standard pipeline when set. */
    customCalculate?: () => Promise<
        import('../hooks/usePremiumCalculation').ParsedPremiumData
    >
    /** Whether to show the quote submission section (Submit Quote / workflow actions). Default: true */
    showQuoteSubmission?: boolean
    /** Whether to show the proposal section (Declaration + Submit Proposal). Default: true */
    showProposalSection?: boolean
    /** Whether to show the premium sidebar (Calculate Premium + PremiumBreakdown). Default: true */
    showPremiumSidebar?: boolean
    /** Wizard stage: determines which submission gates the edit button.
     *  - 'quotation': edit hidden after quote submitted
     *  - 'proposal': edit hidden after proposal submitted (quote submission is irrelevant)
     *  Default: inferred from showQuoteSubmission/showProposalSection for backward compat */
    wizardType?: 'quotation' | 'proposal'
}

export const BaseReviewStep: React.FC<BaseReviewStepProps> = ({
    formData: propsFormData,
    updateFormData: propsUpdateFormData,
    onEditStep,
    editMode = 'modal',
    lob,
    sublob,
    productId,
    stepConfigs,
    viewMode = false,
    readOnly = false,
    autoScrollToCalculate = false,
    renderSummary,
    customCalculate,
    showQuoteSubmission = true,
    showProposalSection = true,
    showPremiumSidebar = true,
    wizardType: wizardTypeProp,
}) => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { user } = useAuthStore()
    const { getKeywordOptions } = useProductConfig()
    const [searchParams] = useSearchParams()

    // Resolve from FormProvider context when props not provided
    const formContext = useFormContext()
    const formData =
        propsFormData ??
        (formContext?.getValues() as Record<string, unknown>) ??
        {}
    const updateFormData =
        propsUpdateFormData ??
        ((updates: Record<string, unknown>) => {
            if (formContext) {
                Object.entries(updates).forEach(([key, value]) => {
                    formContext.setValue(key, value)
                })
            }
        })

    // If navigated from workspace (pool/myqueue), redirect back there; otherwise dashboard
    const fromWorkspace = ['pool', 'myqueue'].includes(
        searchParams.get('from') || ''
    )
    const workflowRedirectPath = fromWorkspace
        ? '/product/workspace'
        : '/product/dashboard'

    // Workflow bucket detection - determines if user can take workflow actions
    // "In bucket" = user's role is in workflowCurrentRoles from API
    const workflowCurrentRoles = (formData.workflowCurrentRoles ||
        []) as Array<{ rolecode: string }>
    const userRole = user?.role

    // User is in bucket if their role matches one in currentRoles (aggregated from all workflow entries)
    const isInWorkflowBucket = userRole
        ? workflowCurrentRoles.some((r) => r.rolecode === userRole)
        : false

    // Get role-specific allowed actions from the user's workflow entry
    // workflowInfos contains multiple entries, one per role in the bucket
    type WorkflowInfoEntry = {
        wfrequestid?: number
        wfrequestmaster?: { currentroles?: Array<{ rolecode: string }> }
        allowedactions?: Array<
            { actioncode: string; actionname?: string } | string
        >
    }
    const workflowInfos = (formData.workflowInfos || []) as WorkflowInfoEntry[]

    // Find the workflow entry for the current user's role
    const userWorkflowEntry = workflowInfos.find((wf) =>
        wf.wfrequestmaster?.currentroles?.some((r) => r.rolecode === userRole)
    )

    // Extract full action objects for display (with actioncode and actionname)
    const userWorkflowActions = (userWorkflowEntry?.allowedactions || []).map(
        (action) => {
            if (typeof action === 'string') {
                return { actioncode: action, actionname: action }
            }
            return {
                actioncode: action.actioncode,
                actionname: action.actionname || action.actioncode,
            }
        }
    )

    // Extract action codes for hasAllowedActions check
    const userAllowedActions = userWorkflowActions.map((a) => a.actioncode)

    // Fallback to aggregated actions if no role-specific entry found (backward compatibility)
    const workflowAllowedActions =
        userAllowedActions.length > 0
            ? userAllowedActions
            : ((formData.workflowAllowedActions || []) as string[])

    // Get wfrequestid for workflow action API calls
    const userWfrequestId = userWorkflowEntry?.wfrequestid

    // User can take workflow actions if:
    // 1. NOT in Pool view mode (viewMode from URL), AND
    // 2. Either: (a) no workflow exists yet (first submit), OR
    //            (b) user is in bucket with allowed actions
    const hasWorkflow = workflowCurrentRoles.length > 0
    const hasAllowedActions = workflowAllowedActions.length > 0
    const canTakeWorkflowActions =
        !viewMode && (!hasWorkflow || (isInWorkflowBucket && hasAllowedActions))

    // Check storage for workflow state (set by ApplicationDetail when owner continues)
    const getInitialQuoteSubmitted = (): boolean => {
        if (formData.quoteSubmitted === true) return true
        const config = storage.getData<{ quoteSubmitted?: boolean }>(
            'selectedConfig'
        )
        return config?.quoteSubmitted === true
    }

    // Declaration and submission states
    const [declaration, setDeclaration] = useState(
        formData.proposalSubmitted === true
    )
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [proposalSubmitted, setProposalSubmitted] = useState(
        formData.proposalSubmitted === true
    )

    // Quote submission state - also check storage for state from ApplicationDetail
    const [quoteSubmitted, setQuoteSubmitted] = useState(
        getInitialQuoteSubmitted
    )
    const [quoteError, setQuoteError] = useState<string | null>(null)
    const [quoteLoading, setQuoteLoading] = useState(false)

    // Workflow action execution state
    const [isExecutingAction, setIsExecutingAction] = useState(false)

    // Sync proposalSubmitted state from form data when it changes
    // (e.g., after syncWithServer sets proposalSubmitted=true for ispfsubmitted=CMPL)
    useEffect(() => {
        const currentFormData = formContext?.getValues?.() as
            | Record<string, unknown>
            | undefined
        if (currentFormData?.proposalSubmitted === true && !proposalSubmitted) {
            setProposalSubmitted(true)
            setDeclaration(true)
            setQuoteSubmitted(true)
        }
    })

    // Clear quoteSubmitted from storage after reading (one-time transfer from ApplicationDetail)
    useEffect(() => {
        const config = storage.getData<{ quoteSubmitted?: boolean }>(
            'selectedConfig'
        )
        if (config?.quoteSubmitted) {
            // Remove the flag from storage so it doesn't persist incorrectly on refresh
            const { quoteSubmitted: _, ...rest } = config
            storage.setData('selectedConfig', rest)

            // Also update formData to keep wizard state in sync
            updateFormData({ quoteSubmitted: true })
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps -- intentionally run once on mount
    }, [])

    // Quote actions modal state
    const [actionsModalOpen, setActionsModalOpen] = useState(false)

    // Modal state for view mode editing
    const [editModalOpen, setEditModalOpen] = useState(false)
    const [editingStepConfig, setEditingStepConfig] =
        useState<ReviewStepConfig | null>(null)
    const [modalSaving, setModalSaving] = useState(false)

    const values = formData as Record<string, string>

    // Ref for Calculate Premium section - auto-scroll on mount
    const calculatePremiumRef = useRef<HTMLDivElement>(null)

    // Use shared premium calculation hook
    const {
        premiumData,
        premiumLoading,
        premiumError,
        calculatePremium,
        setPremiumData,
    } = usePremiumCalculation({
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

    // Auto-scroll to Calculate Premium section when landing on Review page
    useEffect(() => {
        if (!autoScrollToCalculate) return
        const timer = setTimeout(() => {
            if (calculatePremiumRef.current) {
                calculatePremiumRef.current.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center',
                })
            }
        }, 300)
        return () => clearTimeout(timer)
    }, [autoScrollToCalculate])

    // State for SUBMITQUOTE response (contains workflowresponse with allowed actions)
    const [submitQuoteResponse, setSubmitQuoteResponse] =
        useState<SubmitQuoteResponse | null>(null)

    // Handle Submit Quote button click - calls SUBMITQUOTE and opens modal
    const handleSubmitQuote = async () => {
        const selectedConfig = storage.getData<{ quotationid?: string }>(
            'selectedConfig'
        )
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

        setQuoteError(null)
        setQuoteLoading(true)

        try {
            // Call SUBMITQUOTE to get available actions
            const response = await submitQuote({
                quotationid: quotationId,
                userid: user?.id || '',
                effectivedate: (formData.EFFECTIVEDATE ||
                    formData.effectivedate ||
                    getTodayApiFormat()) as string,
                stagecode: STAGE_CODES.SUBMIT_QUOTE,
            })

            // Store full response for QuoteActionsModal (includes workflowresponse with allowed actions)
            if (response) {
                setSubmitQuoteResponse(
                    response as unknown as SubmitQuoteResponse
                )
            }

            // Open modal with dynamic actions from response
            setActionsModalOpen(true)
        } catch (err) {
            const errorMessage =
                err instanceof Error ? err.message : 'Failed to submit quote'
            setQuoteError(errorMessage)
        } finally {
            setQuoteLoading(false)
        }
    }

    // Handle workflow action directly from QuoteSubmissionSection (when workflow already exists)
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
            // Call workflow action API
            const response = (await referToUW({
                quotationid: quotationId,
                userid: user?.id || '',
                rolecode: user?.role || 'SALES',
                wfrequestid: userWfrequestId,
                actioncode: action.actioncode,
            })) as WorkflowActionResponse

            if (!response) {
                throw new Error(
                    t(
                        'steps.review.actionFailed',
                        'Action failed. Please try again.'
                    )
                )
            }

            // Determine next step based on lastactioncategory
            const status = determineWorkflowStatus(response)

            if (status === 'COMPLETE') {
                // All workflows approved - proceed to proposal declaration
                setQuoteSubmitted(true)
                updateFormData({ quoteSubmitted: true })
            } else if (status === 'IN_PROGRESS') {
                // Referred to another team - redirect based on role
                window.location.href = workflowRedirectPath
            }
        } catch (err) {
            const errorMessage =
                err instanceof Error ? err.message : 'Failed to execute action'
            setQuoteError(errorMessage)
            logger.error('BaseReviewStep', 'Workflow action failed', err)
        } finally {
            setIsExecutingAction(false)
        }
    }

    // Navigate to proposal wizard (quote flow only — after quote is submitted)
    // Calls FINALIZEQUOTE to create proposalid, stores it, then navigates
    const handleProceedToProposal = async () => {
        if (!productId || !lob || !sublob) return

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
                    'BaseReviewStep',
                    'FINALIZEQUOTE failed, proceeding to proposal without proposalid',
                    err
                )
            }
        }

        const encryptedProductId = await encryptForUrl(productId)
        navigate(`/product/proposal/${lob}/${sublob}/${encryptedProductId}`)
    }

    // Handle quote action selection from modal
    // All actions use the same workflow API - status determined from lastactioncategory in response
    // Returns the workflow status so modal can show appropriate message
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
                t(
                    'steps.review.quoteIdNotFound',
                    'Quote ID not found. Please save the quote first.'
                )
            )
        }

        // Save comment if provided (before workflow action)
        if (comment?.trim()) {
            try {
                await saveActivityComment({
                    comments: comment.trim(),
                    createdby: user?.id || '',
                    filterparam: { quotationid: quotationId },
                })
            } catch (err) {
                // Log but don't block workflow action if comment fails
                logger.error('BaseReviewStep', 'Failed to save comment', err)
            }
        }

        // Call workflow action API for all actions
        const response = (await referToUW({
            quotationid: quotationId,
            userid: user?.id || '',
            rolecode: user?.role || 'SALES',
            wfrequestid: wfRequestId || submitQuoteResponse?.wfrequestid,
            actioncode: actionCode,
        })) as WorkflowActionResponse

        // Check if response is valid
        if (!response) {
            throw new Error(
                t(
                    'steps.review.actionFailed',
                    'Action failed. Please try again.'
                )
            )
        }

        // Determine next step based on lastactioncategory
        const status = determineWorkflowStatus(response)

        if (status === 'COMPLETE') {
            // All workflows approved - proceed to proposal declaration
            // Store proposalid from response for payment step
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
        // For IN_PROGRESS or REJECTED, modal handles the UI (success/redirect)

        return status
    }

    // Resolve wizard stage from prop or infer from section visibility
    const isProposalStage =
        wizardTypeProp === 'proposal' ||
        (showProposalSection && !showQuoteSubmission)

    /**
     * Create customer record + address + bank details.
     * Best-effort: logs warning on failure, returns null so saveProposal gets customerid=null.
     */
    const ensureCustomer = async (): Promise<string | null> => {
        try {
            const result = await saveCustomerWithDetails(
                formData as Record<string, unknown>
            )
            if (result?.customerid) {
                storage.updateObject('selectedConfig', {
                    customerid: result.customerid,
                })
                return result.customerid
            }
            return null
        } catch (err) {
            logger.warn(
                'Review',
                `SaveCustomerWithDetails failed: ${err instanceof Error ? err.message : 'Unknown error'}`
            )
            return null
        }
    }

    /**
     * Submit proposal — two distinct flows based on wizard stage:
     *
     * Quote stage (no proposalid):
     *   1. saveCustomer
     *   2. FINALIZEQUOTE → creates proposalid
     *   3. saveProposal(DECLARATION)
     *
     * Proposal stage (proposalid exists from "Proceed to Proposal"):
     *   1. saveCustomer
     *   2. saveProposal(DECLARATION)
     */
    const handleSubmit = async () => {
        if (!declaration) return

        const selectedConfig = storage.getData<{
            quotationid?: string
            proposalid?: string
        }>('selectedConfig')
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

        setIsSubmitting(true)

        try {
            // Step 1: Create customer record
            const customerId = await ensureCustomer()

            // Step 2: Resolve proposalid
            let proposalId: string | undefined

            if (isProposalStage) {
                // Proposal wizard: proposalid already exists from "Proceed to Proposal"
                proposalId = selectedConfig?.proposalid
                if (!proposalId) {
                    throw new Error(
                        t(
                            'steps.review.proposalIdNotFound',
                            'Proposal ID not found. Please go back and try again.'
                        )
                    )
                }
            } else {
                // Quote wizard: call FINALIZEQUOTE to create proposal
                const response = await submitQuote({
                    quotationid: quotationId,
                    userid: user?.id || '',
                    effectivedate: (formData.EFFECTIVEDATE ||
                        formData.effectivedate ||
                        getTodayApiFormat()) as string,
                    stagecode: STAGE_CODES.FINALIZE_QUOTE,
                })
                proposalId = response?.proposalid
            }

            if (!proposalId) {
                throw new Error(
                    t(
                        'steps.review.proposalCreationFailed',
                        'Failed to create proposal. Please try again.'
                    )
                )
            }

            // Step 3: Persist proposalid + customerid to storage
            const existingConfig =
                storage.getData<Record<string, unknown>>('selectedConfig') || {}
            storage.setData('selectedConfig', {
                ...existingConfig,
                proposalid: proposalId,
                ...(customerId && { customerid: customerId }),
            })
            updateFormData({ proposalid: proposalId })

            // Step 4: Save declaration
            await saveProposal({
                proposalid: proposalId,
                quotationid: quotationId,
                userid: user?.id || '',
                customerid: customerId,
                stagecode: 'DECLARATION',
                proposalformdata: {
                    declaration: true,
                    declarationAcceptedAt: new Date().toISOString(),
                    declarationAcceptedBy: user?.id || '',
                },
            })

            setProposalSubmitted(true)
            updateFormData({ proposalSubmitted: true })
        } catch (err) {
            const errorMessage =
                err instanceof Error
                    ? err.message
                    : 'Failed to finalize proposal'
            setQuoteError(errorMessage)
        } finally {
            setIsSubmitting(false)
        }
    }

    // Handle edit click - opens modal or navigates based on editMode prop
    const handleEditClick = (stepConfig: ReviewStepConfig) => {
        if (editMode === 'navigate' && onEditStep) {
            onEditStep(stepConfig.stepIndex, stepConfig.subStep)
        } else {
            setEditingStepConfig(stepConfig)
            setEditModalOpen(true)
        }
    }

    // Handle modal save - updates form data and persists to API
    const handleModalSave = async (updates: Record<string, unknown>) => {
        const selectedConfig = storage.getData<{
            quotationid?: string
            prospectid?: string
            proposalid?: string
        }>('selectedConfig')
        const quotationId = selectedConfig?.quotationid

        // Always clear premium when data changes - it's now stale
        // Combine all updates into one atomic call to prevent race conditions
        setPremiumData(null)
        updateFormData({
            ...updates,
            premiumData: undefined,
            premiumAmount: undefined,
        })

        // Call API to persist only the changed step data (partial save)
        if (quotationId && productId && lob && sublob) {
            setModalSaving(true)
            try {
                // Only send the updated fields, not the entire form data
                // Filter out fields that are saved separately or are internal state
                const filteredUpdates = Object.fromEntries(
                    Object.entries(updates).filter(
                        ([key]) => !SKIP_FIELDS.includes(key)
                    )
                )

                await saveQuotation(
                    productId,
                    lob,
                    sublob,
                    {
                        ...filteredUpdates,
                        PR_ID: productId, // Product ID - required by API
                    },
                    {
                        quotationid: quotationId,
                        prospectid: selectedConfig?.prospectid,
                        proposalid: selectedConfig?.proposalid,
                    },
                    { mergeinput: true } // Partial save - only merge changed fields
                )

                // Invalidate cache so ApplicationDetail gets fresh data
                queryClient.invalidateQueries({
                    queryKey: queryKeys.quotations.detail(quotationId),
                })
            } catch (err) {
                logger.error(
                    'BaseReviewStep',
                    'Failed to save step data after modal edit',
                    err
                )
                // Show error but don't block - local data is already updated
                setQuoteError(
                    t(
                        'steps.review.saveFailed',
                        'Failed to save changes. Please try again.'
                    )
                )
            } finally {
                setModalSaving(false)
            }
        }

        setEditModalOpen(false)
        setEditingStepConfig(null)
    }

    // Check if premium section should be shown (loading, error, or has data)
    const showPremiumSection = premiumLoading || premiumError || premiumData

    return (
        <div className="space-y-4">
            {/* Back button + Step header */}
            <div className="flex items-start gap-3">
                <button
                    onClick={() => navigate(-1)}
                    className="shrink-0 mt-0.5 w-10 h-10 rounded-xl flex items-center justify-center bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 hover:border-slate-300 dark:hover:border-slate-500 shadow-xs hover:shadow-md transition-all duration-200"
                >
                    <ArrowLeft className="w-5 h-5" />
                </button>
                <StepHeader
                    title={t('steps.review.title')}
                    subtitle={t('steps.review.subtitle')}
                />
            </div>

            {/* Two-column layout: Content on left, Premium Summary sticky on right */}
            <div className="flex flex-col lg:flex-row gap-5">
                {/* Left column - Scrollable content */}
                <div className="flex-1 min-w-0 space-y-4">
                    {/* Render each step in read-only mode */}
                    {stepConfigs.map((stepConfig) => {
                        const {
                            stepIndex,
                            title,
                            icon,
                            iconColor,
                            Component,
                            componentProps = {},
                        } = stepConfig

                        // Stage-aware edit visibility:
                        // - quotation stage: hide after quoteSubmitted
                        // - proposal stage: hide after proposalSubmitted (quote is always submitted here)
                        // Fallback: infer stage from showQuoteSubmission/showProposalSection
                        const stage =
                            wizardTypeProp ??
                            (showProposalSection && !showQuoteSubmission
                                ? 'proposal'
                                : 'quotation')
                        const isSubmitted =
                            stage === 'proposal'
                                ? proposalSubmitted
                                : quoteSubmitted || proposalSubmitted
                        const hideEditButton = isSubmitted || readOnly

                        return (
                            <CollapsibleReviewSection
                                key={stepIndex}
                                title={title}
                                icon={icon}
                                iconColor={iconColor}
                                variant={stepConfig.variant}
                                onEdit={
                                    hideEditButton
                                        ? undefined
                                        : () => handleEditClick(stepConfig)
                                }
                            >
                                <Component
                                    formData={formData}
                                    updateFormData={updateFormData}
                                    readOnly={true}
                                    {...componentProps}
                                />
                            </CollapsibleReviewSection>
                        )
                    })}

                    {/* LOB-specific summary section (e.g., Fire Coverage Summary) */}
                    {renderSummary?.()}

                    {/* Submit Quote / Quote Success
              Show when user can take workflow actions:
              - NOT in Pool view mode, AND
              - Either no workflow exists (first submit) OR user is in bucket with allowed actions
              AND premium is calculated or quote already submitted
              Container has min-height to prevent CLS when section appears */}
                    {showQuoteSubmission && canTakeWorkflowActions && (
                        <div className="min-h-[120px]">
                            {((premiumData && !premiumError) ||
                                quoteSubmitted) && (
                                <QuoteSubmissionSection
                                    quoteSubmitted={quoteSubmitted}
                                    quoteSubmitting={quoteLoading}
                                    quoteError={quoteError}
                                    onSubmitQuote={handleSubmitQuote}
                                    showSuccess={!proposalSubmitted}
                                    quotationId={
                                        storage.getData<{
                                            quotationid?: string
                                        }>('selectedConfig')?.quotationid
                                    }
                                    // Pass workflow actions if workflow exists (user already submitted quote)
                                    workflowActions={
                                        hasWorkflow
                                            ? userWorkflowActions
                                            : undefined
                                    }
                                    onWorkflowAction={
                                        hasWorkflow
                                            ? handleDirectWorkflowAction
                                            : undefined
                                    }
                                    isExecutingAction={isExecutingAction}
                                    onProceedToProposal={
                                        handleProceedToProposal
                                    }
                                />
                            )}
                        </div>
                    )}

                    {/* Declaration + Submit Proposal
              Only in proposal flow (showQuoteSubmission=false) — quote was already submitted in prior phase.
              In quote flow, the QuoteSubmissionSection success state shows a "Proceed to Proposal" redirect instead.
              Proposal wizards bypass workflow check since it's a new proposal submission (old quote workflow is irrelevant). */}
                    {showProposalSection && !showQuoteSubmission && (
                        <ProposalSubmissionSection
                            declaration={declaration}
                            onDeclarationChange={setDeclaration}
                            proposerName={
                                values.PROPOSERNAME || values.INSUREDNAME
                            }
                            isSubmitting={isSubmitting}
                            proposalSubmitted={proposalSubmitted}
                            onSubmitProposal={handleSubmit}
                            premiumError={!!premiumError}
                            viewMode={viewMode}
                            proposalId={values.proposalid}
                        />
                    )}
                </div>

                {/* Right column - Sticky Premium Summary */}
                {showPremiumSidebar && (
                    <div className="lg:w-96 lg:shrink-0">
                        {/* top-20 accounts for header (pt-16) + padding
              min-h-[400px] prevents CLS when switching between Calculate/PremiumBreakdown */}
                        <div className="lg:sticky lg:top-20 space-y-4 max-h-[calc(100vh-6rem)] overflow-y-auto min-h-[400px]">
                            {/* Premium Calculation - Initial state before any calculation */}
                            {!premiumData &&
                                !premiumLoading &&
                                !premiumError && (
                                    <div
                                        ref={calculatePremiumRef}
                                        className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6 min-h-[200px]"
                                    >
                                        <div className="flex flex-col items-center gap-4">
                                            <div className="w-14 h-14 bg-primary-100 dark:bg-primary-800 rounded-full flex items-center justify-center">
                                                <Calculator className="w-7 h-7 text-primary-600 dark:text-primary-400" />
                                            </div>
                                            <div className="text-center">
                                                <h3 className="font-semibold text-gray-800 dark:text-gray-200">
                                                    {t(
                                                        'steps.review.calculatePremium'
                                                    )}
                                                </h3>
                                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                                    {readOnly
                                                        ? t(
                                                              'steps.review.premiumNotCalculated',
                                                              'Premium has not been calculated yet'
                                                          )
                                                        : t(
                                                              'steps.review.calculatePremiumHint'
                                                          )}
                                                </p>
                                            </div>
                                            {!readOnly && (
                                                <button
                                                    type="button"
                                                    onClick={calculatePremium}
                                                    disabled={premiumLoading}
                                                    className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-primary-600 dark:bg-primary-500 text-white rounded-lg font-medium hover:bg-primary-700 dark:hover:bg-primary-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                >
                                                    <Calculator className="w-5 h-5" />
                                                    {t(
                                                        'steps.review.calculatePremium'
                                                    )}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                )}

                            {/* Premium Breakdown - show when loading, has error, or has data */}
                            {showPremiumSection &&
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
                                                    : calculatePremium
                                            }
                                            lob={lob}
                                            sublob={sublob}
                                            monthlyAmount={
                                                display.monthlyAmount
                                            }
                                            premiumModeLabel={
                                                display.premiumModeLabel
                                            }
                                        />
                                    )
                                })()}
                        </div>
                    </div>
                )}
            </div>

            {/* Step Edit Modal for view mode */}
            {editingStepConfig && (
                <StepEditModal
                    isOpen={editModalOpen}
                    onClose={() => {
                        setEditModalOpen(false)
                        setEditingStepConfig(null)
                    }}
                    onSave={handleModalSave}
                    stepTitle={editingStepConfig.title}
                    stepIcon={editingStepConfig.icon}
                    StepComponent={editingStepConfig.Component}
                    initialFormData={formData}
                    stepProps={editingStepConfig.componentProps}
                    saving={modalSaving}
                />
            )}

            {/* Quote Actions Modal */}
            <QuoteActionsModal
                isOpen={actionsModalOpen}
                onClose={() => setActionsModalOpen(false)}
                onActionSelect={handleQuoteAction}
                submitQuoteResponse={submitQuoteResponse || undefined}
                redirectPath={workflowRedirectPath}
            />
        </div>
    )
}

BaseReviewStep.displayName = 'BaseReviewStep'
