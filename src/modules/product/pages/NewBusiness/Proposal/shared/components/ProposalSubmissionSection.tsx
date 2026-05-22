/**
 * ProposalSubmissionSection - Premium fintech proposal submission
 * Design: Refined luxury fintech - Swiss banking meets modern tech
 *
 * Renders:
 * 1. InsuranceDeclaration card (hardcoded declaration paragraphs + acceptance checkbox)
 * 2. Submit Proposal card (submit button, disabled until declaration accepted)
 * 3. Success card (after submission)
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    CheckCircle,
    Loader2,
    FileSignature,
    ArrowRight,
    Award,
    Sparkles,
} from 'lucide-react'
import { clsx } from 'clsx'
import { InsuranceDeclaration } from '../../../Shared/components/ReviewComponents'

interface ProposalSubmissionSectionProps {
    /** Whether declaration checkbox is checked */
    declaration: boolean
    /** Handler for declaration checkbox change */
    onDeclarationChange: (checked: boolean) => void
    /** Name of the proposer for declaration */
    proposerName?: string
    /** Whether proposal is currently being submitted */
    isSubmitting: boolean
    /** Whether proposal has been submitted */
    proposalSubmitted: boolean
    /** Handler for proposal submission */
    onSubmitProposal: () => void
    /** Whether there was a premium calculation error (hides section if true) */
    premiumError?: boolean
    /** View mode - read-only display without action buttons */
    viewMode?: boolean
    /** Proposal ID to display as reference after submission */
    proposalId?: string
}

export const ProposalSubmissionSection: React.FC<
    ProposalSubmissionSectionProps
> = ({
    declaration,
    onDeclarationChange,
    proposerName,
    isSubmitting,
    proposalSubmitted,
    onSubmitProposal,
    premiumError = false,
    viewMode = false,
    proposalId,
}) => {
    const { t } = useTranslation()

    // Hide if there's a premium error
    if (premiumError) {
        return null
    }

    // Success state - proposal submitted
    if (proposalSubmitted) {
        return (
            <div className="space-y-4 animate-fade-in-stable">
                {/* Success Card */}
                <div
                    className={clsx(
                        'relative rounded-2xl overflow-hidden',
                        'bg-linear-to-br from-primary-50 to-white',
                        'dark:from-slate-800 dark:to-slate-900',
                        'border border-primary-200-40 dark:border-slate-700',
                        'shadow-lg shadow-primary-500-10 dark:shadow-none'
                    )}
                >
                    {/* Top accent bar */}
                    <div className="h-1 bg-linear-to-r from-primary-400 via-primary-500 to-primary-600" />

                    <div className="p-4 sm:p-6">
                        <div className="flex items-start gap-5">
                            {/* Success icon with refined styling */}
                            <div className="relative shrink-0">
                                <div
                                    className={clsx(
                                        'w-16 h-16 sm:w-18 sm:h-18 rounded-2xl',
                                        'flex items-center justify-center',
                                        'bg-primary-600 dark:bg-primary-500',
                                        'shadow-lg shadow-primary-600-25 dark:shadow-none'
                                    )}
                                >
                                    <Award
                                        className="w-8 h-8 text-white"
                                        strokeWidth={1.5}
                                    />
                                </div>
                                {/* Sparkle accents */}
                                <Sparkles className="absolute -top-1.5 -right-1.5 w-5 h-5 text-secondary-500 dark:text-secondary-400 animate-pulse" />
                                <div
                                    className="absolute -bottom-1 -left-1 w-3 h-3 rounded-full bg-primary-400 dark:bg-primary-300 animate-ping opacity-75"
                                    style={{ animationDuration: '2s' }}
                                />
                            </div>

                            {/* Content */}
                            <div className="flex-1 min-w-0 pt-0.5">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-primary-900 dark:text-primary-50 font-display">
                                        {t(
                                            'steps.review.proposalSubmitted',
                                            'Proposal Submitted!'
                                        )}
                                    </h3>
                                    {proposalId && (
                                        <span className="px-2.5 py-1 text-xs font-semibold bg-primary-200 dark:bg-primary-800 text-primary-800 dark:text-primary-200 rounded-full">
                                            {proposalId}
                                        </span>
                                    )}
                                </div>
                                <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                                    {t(
                                        'steps.review.proposalSubmittedHint',
                                        'Your proposal has been successfully submitted. You will receive a confirmation shortly.'
                                    )}
                                </p>

                                {/* Completion badges */}
                                <div className="mt-5 flex flex-wrap items-center gap-2">
                                    {[
                                        {
                                            label: t(
                                                'steps.review.quoteComplete',
                                                'Quote Complete'
                                            ),
                                            delay: '0ms',
                                        },
                                        {
                                            label: t(
                                                'steps.review.declarationComplete',
                                                'Declaration Complete'
                                            ),
                                            delay: '100ms',
                                        },
                                        {
                                            label: t(
                                                'steps.review.proposalComplete',
                                                'Proposal Submitted'
                                            ),
                                            highlight: true,
                                            delay: '200ms',
                                        },
                                    ].map((badge, idx) => (
                                        <div
                                            key={idx}
                                            className={clsx(
                                                'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium',
                                                'animate-fade-in-stable',
                                                badge.highlight
                                                    ? 'bg-primary-100 dark:bg-primary-900-40 text-primary-700 dark:text-primary-300 ring-1 ring-primary-200 dark:ring-primary-700'
                                                    : 'bg-slate-100 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300'
                                            )}
                                            style={{
                                                animationDelay: badge.delay,
                                            }}
                                        >
                                            <CheckCircle
                                                className={clsx(
                                                    'w-3.5 h-3.5',
                                                    badge.highlight
                                                        ? 'text-primary-600 dark:text-primary-400'
                                                        : 'text-emerald-500'
                                                )}
                                            />
                                            {badge.label}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        )
    }

    // View mode — show declaration (disabled) without submit button
    if (viewMode) {
        return (
            <InsuranceDeclaration
                checked={declaration}
                onChange={onDeclarationChange}
                proposerName={proposerName}
                disabled
            />
        )
    }

    // Normal state — InsuranceDeclaration card + submit button card
    return (
        <div className="space-y-4 animate-fade-in-stable">
            {/* Hardcoded Declaration Card */}
            <InsuranceDeclaration
                checked={declaration}
                onChange={onDeclarationChange}
                proposerName={proposerName}
            />

            {/* Submit Card */}
            <div
                className={clsx(
                    'relative rounded-2xl overflow-hidden',
                    'bg-white dark:bg-slate-800',
                    'border border-slate-200/60 dark:border-slate-700/60',
                    'shadow-lg shadow-slate-200/50 dark:shadow-slate-900/50',
                    'transition-shadow duration-300',
                    declaration &&
                        'hover:shadow-xl hover:shadow-primary-500-10 dark:hover:shadow-primary-500-5'
                )}
            >
                {/* Top accent - subtle gradient */}
                <div className="h-1 bg-linear-to-r from-primary-500 via-primary-600 to-primary-500" />

                <div className="p-4 sm:p-6">
                    {/* Submit section */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
                        {/* Left content */}
                        <div className="flex items-start gap-4">
                            {/* Icon container */}
                            <div
                                className={clsx(
                                    'shrink-0 w-14 h-14 rounded-xl',
                                    'flex items-center justify-center',
                                    'bg-primary-50 dark:bg-slate-700',
                                    'border border-primary-100 dark:border-slate-600',
                                    'transition-colors duration-200',
                                    declaration &&
                                        'bg-primary-100 dark:bg-primary-900-30'
                                )}
                            >
                                <FileSignature
                                    className={clsx(
                                        'w-6 h-6 transition-colors duration-200',
                                        declaration
                                            ? 'text-primary-600 dark:text-primary-400'
                                            : 'text-slate-400 dark:text-slate-500'
                                    )}
                                />
                            </div>

                            {/* Text content */}
                            <div>
                                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 tracking-tight font-display">
                                    {t(
                                        'steps.review.submitProposal',
                                        'Submit Proposal'
                                    )}
                                </h3>
                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-sm">
                                    {t(
                                        'steps.review.submitProposalHint',
                                        'Complete your application by submitting the proposal'
                                    )}
                                </p>
                            </div>
                        </div>

                        {/* Submit button */}
                        <button
                            type="button"
                            onClick={onSubmitProposal}
                            disabled={!declaration || isSubmitting}
                            className={clsx(
                                'group relative w-full sm:w-auto',
                                'flex items-center justify-center gap-2.5',
                                'px-8 py-3.5 rounded-xl',
                                'font-semibold text-base',
                                'transition-all duration-200',
                                'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2',
                                'dark:focus-visible:ring-offset-slate-800',
                                !declaration
                                    ? 'bg-slate-100 dark:bg-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                                    : isSubmitting
                                      ? 'bg-primary-500 dark:bg-primary-600 text-white cursor-wait'
                                      : [
                                            'bg-primary-600 hover:bg-primary-700',
                                            'dark:bg-primary-500 dark:hover:bg-primary-400',
                                            'text-white',
                                            'shadow-md shadow-primary-600-20 dark:shadow-primary-500-20',
                                            'hover:shadow-lg hover:shadow-primary-600-30',
                                            'active:scale-[0.98]',
                                        ]
                            )}
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                    <span>
                                        {t(
                                            'steps.review.submitting',
                                            'Submitting...'
                                        )}
                                    </span>
                                </>
                            ) : (
                                <>
                                    <CheckCircle className="w-5 h-5" />
                                    <span>
                                        {t(
                                            'steps.review.submitProposal',
                                            'Submit Proposal'
                                        )}
                                    </span>
                                    <ArrowRight
                                        className={clsx(
                                            'w-4 h-4 transition-all duration-200',
                                            declaration
                                                ? 'opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5'
                                                : 'opacity-0'
                                        )}
                                    />
                                </>
                            )}
                        </button>
                    </div>

                    {/* Helper text when declaration not checked */}
                    {!declaration && (
                        <div className="mt-4 flex items-center gap-2 text-sm text-secondary-600 dark:text-secondary-400">
                            <Sparkles className="w-4 h-4" />
                            <span>
                                {t(
                                    'steps.review.acceptDeclarationFirst',
                                    'Please accept the declaration above to submit'
                                )}
                            </span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

ProposalSubmissionSection.displayName = 'ProposalSubmissionSection'
