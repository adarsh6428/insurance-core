/**
 * QuoteActionsModal - Modal for quote action selection (Proceed, Refer to UW)
 * Opens on Submit Quote click, provides journey actions before final submission
 *
 * Actions are dynamically loaded from SUBMITQUOTE API response:
 * - workflowresponse[0].allowedactions contains available actions
 * - wfrequestid is used for subsequent workflow API calls
 */
import React, { useState, useEffect } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { useNavigate } from 'react-router-dom'
import { clsx } from 'clsx'
import { Modal } from '@/components/ui/Modal'
import {
    ActionResultModal,
    type ActionResultType,
} from '@/components/ui/ActionResultModal'
import {
    UserCheck,
    Loader2,
    ArrowRight,
    Send,
    AlertCircle,
    XCircle,
    Shield,
    Users,
    MessageSquare,
    AlertTriangle,
    Info,
    ChevronDown,
    ChevronUp,
    type LucideIcon,
} from 'lucide-react'
import { getActionConfig } from '@/constants/workflowActions'

export type QuoteAction = 'proceed' | 'refer_to_uw' | string

// API response structure for allowed actions
export interface AllowedAction {
    wfreqallowedactionid: number
    wfrequestflowid: number
    actioncode: string
    actionname?: string
    actiondescription?: string
    actioncategory?: string
    isdisabled?: boolean
}

// STP rule message that caused referral (parsed from validationresult)
export interface STPMessage {
    rulecode?: string
    rulename?: string
    message: string
    severity?: 'info' | 'warning' | 'error'
    fieldname?: string
}

// Validation rule from API response
interface ValidationRule {
    validationcode: string
    validationresult: boolean
    errormessage: string
    addlresponsetags?: unknown
    wfactioncode?: string
}

// Rule group containing validation rules
interface RuleGroup {
    rulegroup: string
    result: boolean
    metadata?: unknown
    activestatus?: boolean
    validationrules: ValidationRule[]
}

// Rule result structure
interface RuleResult {
    result: boolean
    rulegroup: RuleGroup[]
}

// Validation result entry from API
interface ValidationResultEntry {
    ruleset: string
    ruleresult: RuleResult
}

// Workflow response from SUBMITQUOTE API
export interface WorkflowResponse {
    wfrequestid: number
    wfrequestmaster?: {
        lastactioncategory?: string
        activestatus?: boolean
        [key: string]: unknown
    }
    wfrequestflow?: Record<string, unknown>[]
    allowedactions?: AllowedAction[]
}

// Full SUBMITQUOTE API response structure
export interface SubmitQuoteResponse {
    quotationid: string
    proposalid: string | null
    wfrequestid: number
    /** Direct workflow status from API: INPR (in progress), CMPL (complete), REJT (rejected) */
    wfstatus?: string
    allowedactionresponse: unknown
    /** Can have multiple workflow responses (e.g., UW path + Reinsurer path) */
    workflowresponse?: WorkflowResponse[]
    /** STP evaluation results from SUBMITQUOTE API */
    stpevaluationresponse?: ValidationResultEntry[]
}

/**
 * Extract failed validation rules from stpevaluationresponse as STPMessages
 * Only returns rules where validationresult is false (failed rules)
 * Filters out "Additional Condition Not Met" messages (skipped rules)
 */
function extractFailedValidationMessages(
    response?: SubmitQuoteResponse
): STPMessage[] {
    if (!response?.stpevaluationresponse?.length) {
        return []
    }

    const messages: STPMessage[] = []

    for (const entry of response.stpevaluationresponse) {
        const ruleResult = entry.ruleresult
        if (!ruleResult?.rulegroup?.length) continue

        for (const group of ruleResult.rulegroup) {
            if (!group.validationrules?.length) continue

            for (const rule of group.validationrules) {
                // Only include failed rules (validationresult === false)
                // Skip "Additional Condition Not Met" messages (these are skipped rules, not failures)
                if (
                    rule.validationresult === false &&
                    rule.errormessage &&
                    !rule.errormessage.includes('Additional Condition Not Met')
                ) {
                    messages.push({
                        rulecode: rule.validationcode,
                        rulename: rule.validationcode,
                        message: rule.errormessage,
                        severity: 'error',
                    })
                }
            }
        }
    }

    return messages
}

// Aggregated action with workflow context
export interface AggregatedAction extends AllowedAction {
    /** Which workflow this action belongs to */
    wfRequestId: number
    /** Label for the workflow path (e.g., "Underwriter", "Reinsurer") */
    workflowLabel?: string
}

interface QuoteActionsModalProps {
    isOpen: boolean
    onClose: () => void
    /** Returns the workflow status after action execution */
    onActionSelect: (
        action: QuoteAction,
        wfRequestId?: number,
        comment?: string
    ) => Promise<WorkflowFinalStatus>
    /** Full response from SUBMITQUOTE API - will extract workflow responses */
    submitQuoteResponse?: SubmitQuoteResponse
    /** Legacy: Single workflow's allowed actions (for backward compatibility) */
    allowedActions?: AllowedAction[]
    /** Legacy: Single workflow request ID (for backward compatibility) */
    wfRequestId?: number
    /** Whether an action is currently being processed */
    isProcessing?: boolean
    /** Show success state and redirect to dashboard */
    showReferralSuccess?: boolean
    /** Delay in seconds before redirecting after referral success (default: 5) */
    redirectDelay?: number
    /** Path to redirect after referral/rejection (default: '/product/dashboard') */
    redirectPath?: string
    /** Called instead of redirecting when referral/rejection completes. When provided, stays on current page. */
    onReferralComplete?: () => void
}

// Use shared action config from @/constants/workflowActions
// ACTION_CONFIG and DEFAULT_ACTION_CONFIG are imported from there

// Workflow type labels for grouping
const WORKFLOW_LABELS: Record<
    string,
    { label: string; labelKey: string; icon: LucideIcon }
> = {
    UW: {
        label: 'Underwriter Path',
        labelKey: 'workflow.underwriterPath',
        icon: UserCheck,
    },
    REINSURER: {
        label: 'Reinsurer Path',
        labelKey: 'workflow.reinsurerPath',
        icon: Shield,
    },
    DEFAULT: { label: 'Actions', labelKey: 'workflow.actions', icon: Users },
}

/**
 * Workflow status after action execution
 */
export type WorkflowFinalStatus = 'COMPLETE' | 'REJECTED' | 'IN_PROGRESS'

/**
 * Response from workflow action API
 */
export interface WorkflowActionResponse {
    wfrequestid?: number
    /** Proposal ID - available when workflow is complete (FINALAPPR) */
    proposalid?: string
    /** Direct workflow status from API: INPR (in progress), CMPL (complete), REJT (rejected) */
    wfstatus?: string
    wfrequestmaster?: {
        lastactioncategory?: string
        [key: string]: unknown
    }
    workflowresponse?: WorkflowResponse[]
    [key: string]: unknown
}

/**
 * Determine final status from workflow action response
 *
 * Priority:
 * 1. Use wfstatus directly if available (INPR, CMPL, REJT)
 * 2. Fall back to checking workflowresponses for multi-workflow scenarios
 *
 * wfstatus mapping:
 * - CMPL → COMPLETE (proceed to proposal declaration)
 * - REJT → REJECTED (redirect to dashboard)
 * - INPR → IN_PROGRESS (still pending, redirect to dashboard)
 */
export function determineWorkflowStatus(
    response: WorkflowActionResponse | null
): WorkflowFinalStatus {
    if (!response) {
        return 'IN_PROGRESS'
    }

    // Priority 1: Use wfstatus directly if available
    if (response.wfstatus) {
        const status = response.wfstatus?.toUpperCase() ?? ''
        if (status === 'CMPL') return 'COMPLETE'
        if (status === 'REJT') return 'REJECTED'
        return 'IN_PROGRESS' // INPR or any other status
    }

    // Priority 2: Check workflowresponse array for multi-workflow scenarios
    const workflows = response.workflowresponse

    // If no workflow responses, check wfrequestmaster as fallback
    if (!workflows || workflows.length === 0) {
        const lastActionCategory =
            response.wfrequestmaster?.lastactioncategory?.toUpperCase()
        if (lastActionCategory === 'FINALAPPR') return 'COMPLETE'
        if (lastActionCategory === 'FINALREJT') return 'REJECTED'
        return 'IN_PROGRESS'
    }

    // Check only active workflows
    const activeWorkflows = workflows.filter(
        (wf) => wf.wfrequestmaster?.activestatus !== false
    )

    // If no active workflows, consider complete
    if (activeWorkflows.length === 0) {
        return 'COMPLETE'
    }

    const approvalCategory = 'FINALAPPR'
    const rejectionCategory = 'FINALREJT'

    // Get action category from each active workflow's wfrequestmaster
    const workflowStatuses = activeWorkflows.map((wf) => {
        const category = wf.wfrequestmaster?.lastactioncategory?.toUpperCase()
        return category || null
    })

    // Any rejected → REJECTED
    const anyRejected = workflowStatuses.some(
        (cat) => cat === rejectionCategory
    )
    if (anyRejected) {
        return 'REJECTED'
    }

    // All approved → COMPLETE
    const allApproved = workflowStatuses.every(
        (cat) => cat === approvalCategory
    )
    if (allApproved) {
        return 'COMPLETE'
    }

    // Otherwise → IN_PROGRESS (some pending)
    return 'IN_PROGRESS'
}

/**
 * Check if workflow is complete and ready for proposal declaration
 */
export function isWorkflowComplete(
    response: WorkflowActionResponse | null
): boolean {
    return determineWorkflowStatus(response) === 'COMPLETE'
}

/**
 * Check if workflow was rejected
 */
export function isWorkflowRejected(
    response: WorkflowActionResponse | null
): boolean {
    return determineWorkflowStatus(response) === 'REJECTED'
}

/**
 * Aggregate actions from all workflow responses
 * Groups by workflow path (UW, Reinsurer, etc.)
 */
function aggregateWorkflowActions(
    submitQuoteResponse?: SubmitQuoteResponse,
    legacyActions?: AllowedAction[],
    legacyWfRequestId?: number
): Map<string, AggregatedAction[]> {
    const actionsByWorkflow = new Map<string, AggregatedAction[]>()

    // Handle new multi-workflow response
    if (submitQuoteResponse?.workflowresponse?.length) {
        submitQuoteResponse.workflowresponse.forEach((wf, index) => {
            if (!wf.allowedactions?.length) return

            // Determine workflow type from wfrequestflow or by index
            const workflowType =
                index === 0
                    ? 'UW'
                    : index === 1
                      ? 'REINSURER'
                      : `WORKFLOW_${index + 1}`

            const aggregatedActions: AggregatedAction[] = wf.allowedactions
                .filter((action) => !action.isdisabled)
                .map((action) => ({
                    ...action,
                    wfRequestId: wf.wfrequestid,
                    workflowLabel:
                        WORKFLOW_LABELS[workflowType]?.label || workflowType,
                }))
                .sort((a, b) => {
                    const configA = getActionConfig(a.actioncode)
                    const configB = getActionConfig(b.actioncode)
                    return configA.order - configB.order
                })

            if (aggregatedActions.length > 0) {
                actionsByWorkflow.set(workflowType, aggregatedActions)
            }
        })
    }
    // Handle legacy single workflow (backward compatibility)
    else if (legacyActions?.length && legacyWfRequestId) {
        const aggregatedActions: AggregatedAction[] = legacyActions
            .filter((action) => !action.isdisabled)
            .map((action) => ({
                ...action,
                wfRequestId: legacyWfRequestId,
                workflowLabel: 'Actions',
            }))
            .sort((a, b) => {
                const configA = getActionConfig(a.actioncode)
                const configB = getActionConfig(b.actioncode)
                return configA.order - configB.order
            })

        if (aggregatedActions.length > 0) {
            actionsByWorkflow.set('DEFAULT', aggregatedActions)
        }
    }

    return actionsByWorkflow
}

interface ActionCardProps {
    icon: React.ReactNode
    title: string
    description: string
    onClick: () => void
    disabled?: boolean
    isProcessing?: boolean
    variant?: 'primary' | 'secondary'
}

const ActionCard: React.FC<ActionCardProps> = ({
    icon,
    title,
    description,
    onClick,
    disabled = false,
    isProcessing = false,
    variant = 'primary',
}) => {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled || isProcessing}
            className={clsx(
                'relative w-full p-5 rounded-xl text-left',
                'border-2 transition-all duration-300',
                'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2',
                'dark:focus-visible:ring-offset-slate-800',
                disabled || isProcessing
                    ? 'opacity-50 cursor-not-allowed'
                    : 'cursor-pointer group',
                variant === 'primary'
                    ? [
                          'border-primary-200 dark:border-primary-700-50',
                          'bg-linear-to-br from-primary-50 to-primary-100-50',
                          'dark:from-slate-700 dark:to-slate-800',
                          !disabled &&
                              'hover:border-primary-400 dark:hover:border-primary-500',
                          !disabled &&
                              'hover:shadow-lg hover:shadow-primary-100 dark:hover:shadow-primary-900-30',
                          'focus-visible:ring-primary-500',
                      ]
                    : [
                          'border-secondary-200 dark:border-secondary-700-50',
                          'bg-linear-to-br from-secondary-50 to-amber-50/50',
                          'dark:from-slate-700 dark:to-slate-800',
                          !disabled &&
                              'hover:border-secondary-400 dark:hover:border-secondary-500',
                          !disabled &&
                              'hover:shadow-lg hover:shadow-secondary-100 dark:hover:shadow-secondary-900-30',
                          'focus-visible:ring-secondary-500',
                      ]
            )}
        >
            <div className="flex items-start gap-4">
                {/* Icon container */}
                <div
                    className={clsx(
                        'shrink-0 w-12 h-12 rounded-xl flex items-center justify-center',
                        'transition-transform duration-300',
                        !disabled && 'group-hover:scale-110',
                        variant === 'primary'
                            ? 'bg-primary-500 dark:bg-primary-600'
                            : 'bg-secondary-500 dark:bg-secondary-600'
                    )}
                >
                    {isProcessing ? (
                        <Loader2 className="w-6 h-6 text-white animate-spin" />
                    ) : (
                        <span className="text-white">{icon}</span>
                    )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                    <h4
                        className={clsx(
                            'font-semibold text-base mb-1',
                            variant === 'primary'
                                ? 'text-primary-900 dark:text-primary-100'
                                : 'text-secondary-900 dark:text-secondary-100'
                        )}
                    >
                        {title}
                    </h4>
                    <p className="text-sm text-gray-700 dark:text-gray-200 leading-relaxed">
                        {description}
                    </p>
                </div>

                {/* Arrow indicator */}
                <ArrowRight
                    className={clsx(
                        'w-5 h-5 shrink-0 mt-3',
                        'transition-all duration-300',
                        'opacity-0 -translate-x-2',
                        !disabled &&
                            'group-hover:opacity-100 group-hover:translate-x-0',
                        variant === 'primary'
                            ? 'text-primary-500 dark:text-primary-400'
                            : 'text-secondary-500 dark:text-secondary-400'
                    )}
                />
            </div>
        </button>
    )
}

export const QuoteActionsModal: React.FC<QuoteActionsModalProps> = ({
    isOpen,
    onClose,
    onActionSelect,
    submitQuoteResponse,
    allowedActions,
    wfRequestId,
    showReferralSuccess = false,
    redirectDelay = 5,
    redirectPath = '/product/dashboard',
    onReferralComplete,
}) => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const [processingAction, setProcessingAction] = useState<string | null>(
        null
    )
    const [error, setError] = useState<string | null>(null)
    const [referralSuccess, setReferralSuccess] = useState(showReferralSuccess)
    const [actionStatus, setActionStatus] =
        useState<WorkflowFinalStatus | null>(null)
    const [comment, setComment] = useState('')
    const [stpMessagesExpanded, setStpMessagesExpanded] = useState(false)

    // Extract failed validation messages from validationresult
    const stpMessages = React.useMemo(
        () => extractFailedValidationMessages(submitQuoteResponse),
        [submitQuoteResponse]
    )

    // Aggregate actions from all workflow responses
    const actionsByWorkflow = React.useMemo(
        () =>
            aggregateWorkflowActions(
                submitQuoteResponse,
                allowedActions,
                wfRequestId
            ),
        [submitQuoteResponse, allowedActions, wfRequestId]
    )

    // Check if we have any actions
    const hasActions = actionsByWorkflow.size > 0
    const hasMultipleWorkflows = actionsByWorkflow.size > 1

    // Reset state when modal opens/closes
    useEffect(() => {
        if (!isOpen) {
            setProcessingAction(null)
            setError(null)
            setReferralSuccess(false)
            setActionStatus(null)
            setComment('')
        }
    }, [isOpen])

    const handleAction = async (
        actionCode: string,
        actionWfRequestId: number
    ) => {
        setError(null)
        setProcessingAction(actionCode)
        try {
            const status = await onActionSelect(
                actionCode,
                actionWfRequestId,
                comment
            )
            setActionStatus(status)

            // Handle based on workflow status
            if (status === 'COMPLETE') {
                // Parent closes modal and proceeds to proposal declaration
                // Nothing to do here
            } else {
                // IN_PROGRESS or REJECTED - Show message and redirect to dashboard
                setReferralSuccess(true)
            }
        } catch (err) {
            const errorMessage =
                err instanceof Error ? err.message : t('common.error')
            setError(errorMessage)
            setProcessingAction(null)
        }
    }

    const handleClose = () => {
        // Cannot close during processing or after referral success
        if (!processingAction && !referralSuccess) {
            onClose()
        }
    }

    // Handle redirect when auto-close triggers
    const handleAutoClose = () => {
        navigate(redirectPath)
    }

    // Success/Completion state - uses shared ActionResultModal
    if (referralSuccess) {
        // Map workflow status to result type
        const getResultType = (): ActionResultType => {
            if (actionStatus === 'REJECTED') return 'rejected'
            return 'referred' // IN_PROGRESS means referred for review
        }

        return (
            <ActionResultModal
                isOpen={isOpen}
                resultType={getResultType()}
                references={{
                    [t('common.quotationId', 'Quotation ID')]:
                        submitQuoteResponse?.quotationid,
                }}
                countdownDelay={redirectDelay}
                onClose={onReferralComplete ?? handleAutoClose}
                redirectTo={onReferralComplete ? null : redirectPath}
            />
        )
    }

    // Get action title and description
    const getActionTitle = (action: AggregatedAction): string => {
        const config = getActionConfig(action.actioncode)
        // Prefer API-provided name, fallback to i18n key
        return action.actionname || t(config.titleKey, action.actioncode)
    }

    const getActionDescription = (action: AggregatedAction): string => {
        const config = getActionConfig(action.actioncode)
        // Prefer API-provided description, fallback to i18n key
        return action.actiondescription || t(config.descKey, '')
    }

    const getActionIconElement = (actionCode: string): React.ReactNode => {
        const config = getActionConfig(actionCode)
        const IconComponent = config.icon
        return <IconComponent className="w-6 h-6" />
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={handleClose}
            title={t('quoteActions.title', 'Select Action')}
            size="md"
            closable={!processingAction}
        >
            <div className="space-y-4">
                {/* Header description */}
                <div className="flex items-start gap-3 p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200/60 dark:border-slate-700/40">
                    <Send className="w-5 h-5 text-slate-500 dark:text-slate-400 shrink-0 mt-0.5" />
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                        {t(
                            'quoteActions.description',
                            'Choose how to proceed with this quote submission.'
                        )}
                    </p>
                </div>

                {/* STP Messages - collapsible reasons for referral */}
                {stpMessages.length > 0 && (
                    <div className="bg-amber-50 dark:bg-slate-800 rounded-xl border border-amber-200/60 dark:border-amber-800/40 overflow-hidden">
                        {/* Collapsible Header */}
                        <button
                            type="button"
                            onClick={() =>
                                setStpMessagesExpanded(!stpMessagesExpanded)
                            }
                            className="w-full flex items-center justify-between p-4 hover:bg-amber-100/50 dark:hover:bg-amber-900/20 transition-colors"
                        >
                            <div className="flex items-center gap-2">
                                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                                <h4 className="font-medium text-amber-900 dark:text-amber-100">
                                    {t(
                                        'quoteActions.stpMessages',
                                        'Review Required'
                                    )}
                                </h4>
                                <span className="px-2 py-0.5 text-xs font-medium bg-amber-200 dark:bg-amber-800 text-amber-800 dark:text-amber-200 rounded-full">
                                    {stpMessages.length}
                                </span>
                            </div>
                            {stpMessagesExpanded ? (
                                <ChevronUp className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                            ) : (
                                <ChevronDown className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                            )}
                        </button>

                        {/* Collapsible Content */}
                        <div
                            className={clsx(
                                'overflow-hidden transition-all duration-300',
                                stpMessagesExpanded
                                    ? 'max-h-60 opacity-100'
                                    : 'max-h-0 opacity-0'
                            )}
                        >
                            <ul className="px-4 pb-4 space-y-2 overflow-y-auto max-h-52">
                                {stpMessages.map((msg, index) => (
                                    <li
                                        key={index}
                                        className="flex items-start gap-2 text-sm"
                                    >
                                        {msg.severity === 'error' ? (
                                            <XCircle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                                        ) : msg.severity === 'warning' ? (
                                            <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                                        ) : (
                                            <Info className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" />
                                        )}
                                        <span className="text-amber-800 dark:text-amber-200">
                                            {msg.message}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                )}

                {/* Dynamic action cards */}
                {hasActions ? (
                    <div className="space-y-4">
                        {Array.from(actionsByWorkflow.entries()).map(
                            ([workflowType, actions]) => {
                                const workflowConfig =
                                    WORKFLOW_LABELS[workflowType] ||
                                    WORKFLOW_LABELS.DEFAULT
                                const WorkflowIcon = workflowConfig.icon

                                return (
                                    <div
                                        key={workflowType}
                                        className="space-y-3"
                                    >
                                        {/* Workflow header (only if multiple workflows) */}
                                        {hasMultipleWorkflows && (
                                            <div className="flex items-center gap-2 px-1">
                                                <WorkflowIcon className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                                                <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                                                    {t(
                                                        workflowConfig.labelKey,
                                                        workflowConfig.label
                                                    )}
                                                </span>
                                            </div>
                                        )}

                                        {/* Actions for this workflow */}
                                        {actions.map((action) => {
                                            const config = getActionConfig(
                                                action.actioncode
                                            )
                                            return (
                                                <ActionCard
                                                    key={`${action.wfRequestId}-${action.actioncode}`}
                                                    icon={getActionIconElement(
                                                        action.actioncode
                                                    )}
                                                    title={getActionTitle(
                                                        action
                                                    )}
                                                    description={getActionDescription(
                                                        action
                                                    )}
                                                    onClick={() =>
                                                        handleAction(
                                                            action.actioncode,
                                                            action.wfRequestId
                                                        )
                                                    }
                                                    disabled={
                                                        !!processingAction
                                                    }
                                                    isProcessing={
                                                        processingAction ===
                                                        action.actioncode
                                                    }
                                                    variant={config.cardVariant}
                                                />
                                            )
                                        })}
                                    </div>
                                )
                            }
                        )}
                    </div>
                ) : (
                    /* No actions available */
                    <div className="flex flex-col items-center justify-center py-6 text-center">
                        <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4">
                            <AlertCircle className="w-6 h-6 text-slate-400 dark:text-slate-500" />
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                            {t(
                                'quoteActions.noActionsAvailable',
                                'No actions available at this stage.'
                            )}
                        </p>
                    </div>
                )}

                {/* Comment textarea - below action buttons */}
                {hasActions && (
                    <div className="space-y-2">
                        <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                            <MessageSquare className="w-4 h-4" />
                            {t('quoteActions.addComment', 'Add Comment')}
                            <span className="text-gray-400 dark:text-gray-500 font-normal">
                                ({t('common.optional', 'Optional')})
                            </span>
                        </label>
                        <textarea
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            placeholder={t(
                                'quoteActions.commentPlaceholder',
                                'Enter any notes or comments...'
                            )}
                            rows={3}
                            disabled={!!processingAction}
                            className={clsx(
                                'w-full px-4 py-3 rounded-xl border resize-none',
                                'bg-white dark:bg-slate-800',
                                'border-gray-200 dark:border-slate-700',
                                'text-gray-900 dark:text-gray-100',
                                'placeholder:text-gray-400 dark:placeholder:text-gray-500',
                                'focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:border-transparent',
                                'disabled:opacity-50 disabled:cursor-not-allowed'
                            )}
                        />
                    </div>
                )}

                {/* Error message */}
                {error && (
                    <div className="flex items-start gap-2 p-3 bg-red-50 dark:bg-slate-800 rounded-lg border border-red-200/60 dark:border-red-800/40">
                        <AlertCircle className="w-5 h-5 text-red-500 dark:text-red-400 shrink-0" />
                        <p className="text-sm text-red-700 dark:text-red-300">
                            {error}
                        </p>
                    </div>
                )}
            </div>
        </Modal>
    )
}

QuoteActionsModal.displayName = 'QuoteActionsModal'
