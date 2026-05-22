/**
 * QuoteSubmissionSection - Premium fintech quote submission
 * Design: Refined luxury fintech - clean, purposeful, theme-connected
 *
 * States:
 * 1. No workflow: Show "Submit Quote" button (first submission)
 * 2. Workflow exists with actions: Show action buttons (PRCD, REFUW, etc.)
 * 3. Quote submitted/workflow complete: Show success message
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    Send,
    Loader2,
    CheckCircle,
    Sparkles,
    ArrowRight,
    FileCheck,
    RotateCcw,
} from 'lucide-react'
import { clsx } from 'clsx'

/** Workflow action for display */
export interface WorkflowAction {
    actioncode: string
    actionname: string
}

interface QuoteSubmissionSectionProps {
    /** Whether quote has been submitted (via SUBMITQUOTE API or workflow complete) */
    quoteSubmitted: boolean
    /** Whether quote is currently being submitted */
    quoteSubmitting: boolean
    /** Error message if submission failed */
    quoteError: string | null
    /** Handler for quote submission (first time - calls SUBMITQUOTE API) */
    onSubmitQuote: () => void
    /** Whether to show the success message (after submission) */
    showSuccess?: boolean
    /** Quotation ID to display as reference */
    quotationId?: string
    /** Workflow allowed actions (if workflow exists) */
    workflowActions?: WorkflowAction[]
    /** Handler for taking a workflow action */
    onWorkflowAction?: (action: WorkflowAction) => void
    /** Whether a workflow action is being executed */
    isExecutingAction?: boolean
    /** Handler to navigate to proposal wizard (shown in success state) */
    onProceedToProposal?: () => void
}

export const QuoteSubmissionSection: React.FC<QuoteSubmissionSectionProps> = ({
    quoteSubmitted,
    quoteSubmitting,
    quoteError,
    onSubmitQuote,
    showSuccess = true,
    quotationId,
    workflowActions = [],
    onWorkflowAction,
    isExecutingAction = false,
    onProceedToProposal,
}) => {
    const { t } = useTranslation()

    // Check if we have workflow actions to show
    const hasWorkflowActions = workflowActions.length > 0

    // If quote is already submitted but we don't want to show success (e.g., proposal submitted),
    // don't render anything - prevents submit button from reappearing
    if (quoteSubmitted && !showSuccess) {
        return null
    }

    // Helper to get button style based on action code
    const getActionButtonStyle = (actioncode: string) => {
        if (actioncode === 'PRCD') {
            return {
                variant: 'primary' as const,
                icon: <FileCheck className="w-4 h-4" />,
                className:
                    'bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white',
            }
        }
        if (actioncode.startsWith('REF')) {
            return {
                variant: 'outline' as const,
                icon: <RotateCcw className="w-4 h-4" />,
                className:
                    'border-amber-300 dark:border-amber-600 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-900/20',
            }
        }
        return {
            variant: 'outline' as const,
            icon: <ArrowRight className="w-4 h-4" />,
            className: 'border-slate-300 dark:border-slate-600',
        }
    }

    // Success state - compact confirmation (quote finalized, ready for proposal)
    if (quoteSubmitted) {
        return (
            <div className="animate-fade-in-stable">
                <div
                    className={clsx(
                        'relative rounded-xl overflow-hidden',
                        'bg-emerald-50 dark:bg-slate-800',
                        'border border-emerald-200/60 dark:border-emerald-700/40'
                    )}
                >
                    {/* Top accent bar */}
                    <div className="h-0.5 bg-linear-to-r from-emerald-400 via-emerald-500 to-emerald-600" />

                    <div className="px-4 py-3.5 sm:px-5 sm:py-4">
                        <div className="flex items-center gap-3.5">
                            {/* Success icon — compact */}
                            <div
                                className={clsx(
                                    'shrink-0 w-10 h-10 rounded-lg',
                                    'flex items-center justify-center',
                                    'bg-emerald-600 dark:bg-emerald-500'
                                )}
                            >
                                <CheckCircle
                                    className="w-5 h-5 text-white"
                                    strokeWidth={2.5}
                                />
                            </div>

                            {/* Content — inline layout */}
                            <div className="flex-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="text-sm font-semibold text-emerald-900 dark:text-emerald-100">
                                        {t(
                                            'steps.review.quoteSubmitted',
                                            'Quote Submitted'
                                        )}
                                    </h3>
                                    {quotationId && (
                                        <span className="px-2 py-0.5 text-[11px] font-semibold bg-emerald-200 dark:bg-emerald-800 text-emerald-800 dark:text-emerald-200 rounded-full">
                                            {quotationId}
                                        </span>
                                    )}
                                </div>
                                <p className="mt-0.5 text-xs text-emerald-700 dark:text-emerald-300/80">
                                    {t(
                                        'steps.review.quoteSubmittedHint',
                                        'Your quote has been finalized. Proceed to the proposal to complete the application.'
                                    )}
                                </p>
                            </div>

                            {/* Proceed to Proposal — right-aligned CTA */}
                            {onProceedToProposal && (
                                <button
                                    type="button"
                                    onClick={onProceedToProposal}
                                    className={clsx(
                                        'shrink-0 group inline-flex items-center gap-2.5',
                                        'px-5 py-2.5 rounded-xl',
                                        'font-semibold text-sm',
                                        'bg-emerald-600 hover:bg-emerald-700',
                                        'dark:bg-emerald-500 dark:hover:bg-emerald-400',
                                        'text-white',
                                        'shadow-md shadow-emerald-600/20 hover:shadow-lg hover:shadow-emerald-600/30',
                                        'active:scale-[0.98]',
                                        'transition-all duration-200',
                                        'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2'
                                    )}
                                >
                                    <span>
                                        {t(
                                            'steps.review.proceedToProposal',
                                            'Proceed to Proposal'
                                        )}
                                    </span>
                                    <ArrowRight className="w-4 h-4 opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all duration-200" />
                                </button>
                            )}

                            {/* Progress indicator (when no proposal navigation) */}
                            {!onProceedToProposal && (
                                <div className="shrink-0 flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                                    <CheckCircle className="w-3.5 h-3.5" />
                                    <span className="font-medium">
                                        {t(
                                            'steps.review.quoteComplete',
                                            'Quote Complete'
                                        )}
                                    </span>
                                    <ArrowRight className="w-3.5 h-3.5 opacity-60" />
                                    <span className="text-emerald-500/80 dark:text-emerald-400/70">
                                        {t(
                                            'steps.review.proposalNext',
                                            'Proposal'
                                        )}
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        )
    }

    // Workflow actions state - show action buttons when workflow exists
    if (hasWorkflowActions && onWorkflowAction) {
        return (
            <div className="animate-fade-in-stable">
                <div
                    className={clsx(
                        'relative rounded-2xl overflow-hidden',
                        'bg-white dark:bg-slate-800',
                        'border border-primary-200-60 dark:border-slate-700',
                        'shadow-lg shadow-primary-100-50 dark:shadow-slate-900/20'
                    )}
                >
                    {/* Top accent bar */}
                    <div className="h-1 bg-linear-to-r from-primary-400 via-primary-500 to-primary-600" />

                    <div className="p-4 sm:p-6">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
                            {/* Left content */}
                            <div className="flex items-start gap-4">
                                {/* Icon container */}
                                <div
                                    className={clsx(
                                        'shrink-0 w-14 h-14 rounded-xl',
                                        'flex items-center justify-center',
                                        'bg-primary-100 dark:bg-slate-700',
                                        'border border-primary-200-50 dark:border-primary-700-50'
                                    )}
                                >
                                    <FileCheck className="w-6 h-6 text-primary-600 dark:text-primary-400" />
                                </div>

                                {/* Text content */}
                                <div className="pt-0.5">
                                    <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 tracking-tight font-display">
                                        {t(
                                            'steps.review.takeAction',
                                            'Take Action'
                                        )}
                                    </h3>
                                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-sm">
                                        {t(
                                            'steps.review.takeActionHint',
                                            'Review the quote and choose your next step'
                                        )}
                                    </p>
                                </div>
                            </div>

                            {/* Action buttons */}
                            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                                {workflowActions.map((action) => {
                                    const style = getActionButtonStyle(
                                        action.actioncode
                                    )
                                    return (
                                        <button
                                            key={action.actioncode}
                                            type="button"
                                            onClick={() =>
                                                onWorkflowAction(action)
                                            }
                                            disabled={isExecutingAction}
                                            className={clsx(
                                                'flex items-center justify-center gap-2',
                                                'px-5 py-2.5 rounded-xl',
                                                'font-semibold text-sm',
                                                'transition-all duration-200',
                                                'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2',
                                                'disabled:opacity-60 disabled:cursor-not-allowed',
                                                action.actioncode === 'PRCD'
                                                    ? style.className
                                                    : 'border ' +
                                                          style.className
                                            )}
                                        >
                                            {isExecutingAction ? (
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                            ) : (
                                                style.icon
                                            )}
                                            <span>{action.actionname}</span>
                                        </button>
                                    )
                                })}
                            </div>
                        </div>

                        {/* Error message */}
                        {quoteError && (
                            <div
                                className={clsx(
                                    'mt-5 p-4 rounded-xl',
                                    'bg-red-50 dark:bg-red-900/20',
                                    'border border-red-200/60 dark:border-red-800/40',
                                    'animate-fade-in-stable'
                                )}
                            >
                                <p className="text-sm text-red-700 dark:text-red-300 flex items-start gap-2">
                                    <span className="shrink-0 w-5 h-5 rounded-full bg-red-100 dark:bg-red-900/50 flex items-center justify-center mt-0.5">
                                        <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                                    </span>
                                    {quoteError}
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        )
    }

    // Submit state - call to action
    return (
        <div className="animate-fade-in-stable">
            <div
                className={clsx(
                    'relative rounded-2xl overflow-hidden',
                    'bg-white dark:bg-slate-800',
                    'border border-slate-200/60 dark:border-slate-700/60',
                    'shadow-lg shadow-slate-200/50 dark:shadow-slate-900/50'
                )}
            >
                {/* Accent line at top */}
                <div className="h-1 bg-linear-to-r from-secondary-400 via-secondary-500 to-secondary-600" />

                <div className="relative p-4 sm:p-6">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
                        {/* Left content */}
                        <div className="flex items-start gap-4">
                            {/* Icon container */}
                            <div
                                className={clsx(
                                    'shrink-0 w-14 h-14 rounded-xl',
                                    'flex items-center justify-center',
                                    'bg-secondary-100 dark:bg-slate-700',
                                    'border border-secondary-200-50 dark:border-secondary-700-50'
                                )}
                            >
                                <Send className="w-6 h-6 text-secondary-600 dark:text-secondary-400" />
                            </div>

                            {/* Text content */}
                            <div className="pt-0.5">
                                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 tracking-tight font-display">
                                    {t(
                                        'steps.review.submitQuote',
                                        'Submit Quote'
                                    )}
                                </h3>
                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-sm">
                                    {t(
                                        'steps.review.submitQuoteHint',
                                        'Finalize your quote to lock in rates and proceed with the proposal'
                                    )}
                                </p>
                            </div>
                        </div>

                        {/* Submit button */}
                        <button
                            type="button"
                            onClick={onSubmitQuote}
                            disabled={quoteSubmitting}
                            className={clsx(
                                'group relative w-full sm:w-auto',
                                'flex items-center justify-center gap-2.5',
                                'px-7 py-3.5 rounded-xl',
                                'font-semibold text-base',
                                'transition-all duration-200',
                                'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-secondary-500 focus-visible:ring-offset-2',
                                'dark:focus-visible:ring-offset-slate-800',
                                quoteSubmitting
                                    ? 'bg-secondary-500 dark:bg-secondary-600 text-white cursor-wait'
                                    : [
                                          'bg-secondary-600 hover:bg-secondary-700',
                                          'dark:bg-secondary-500 dark:hover:bg-secondary-400',
                                          'text-white',
                                          'shadow-md shadow-secondary-600-20 dark:shadow-secondary-500-20',
                                          'hover:shadow-lg hover:shadow-secondary-600-30',
                                          'active:scale-[0.98]',
                                      ],
                                'disabled:opacity-60 disabled:cursor-not-allowed'
                            )}
                        >
                            {quoteSubmitting ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                    <span>
                                        {t(
                                            'steps.review.submittingQuote',
                                            'Submitting...'
                                        )}
                                    </span>
                                </>
                            ) : (
                                <>
                                    <Send className="w-5 h-5" />
                                    <span>
                                        {t(
                                            'steps.review.submitQuote',
                                            'Submit Quote'
                                        )}
                                    </span>
                                    <ArrowRight className="w-4 h-4 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all duration-200" />
                                </>
                            )}
                        </button>
                    </div>

                    {/* Error message */}
                    {quoteError && (
                        <div
                            className={clsx(
                                'mt-5 p-4 rounded-xl',
                                'bg-red-50 dark:bg-red-900/20',
                                'border border-red-200/60 dark:border-red-800/40',
                                'animate-fade-in-stable'
                            )}
                        >
                            <p className="text-sm text-red-700 dark:text-red-300 flex items-start gap-2">
                                <span className="shrink-0 w-5 h-5 rounded-full bg-red-100 dark:bg-red-900/50 flex items-center justify-center mt-0.5">
                                    <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                                </span>
                                {quoteError}
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

QuoteSubmissionSection.displayName = 'QuoteSubmissionSection'
