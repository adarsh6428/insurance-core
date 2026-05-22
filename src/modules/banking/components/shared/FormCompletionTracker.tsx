/**
 * FormCompletionTracker - Reusable form completion sidebar
 *
 * Features:
 * - Circular progress indicator
 * - Step list with completion status
 * - Hero amount display (optional)
 * - Submit/cancel action buttons
 *
 * Used in: SaveReceipt, SaveRefund, SavePayout summary sidebars
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    CheckCircle2,
    Circle,
    Loader2,
    Save,
    X,
    type LucideIcon,
} from 'lucide-react'
import { formatCurrencyByCode } from '@/constants/currency'

export interface CompletionStep {
    key: string
    label: string
    completed: boolean
    icon: LucideIcon
}

export interface FormCompletionTrackerProps {
    /** Title displayed in header */
    title: string
    /** Subtitle/description */
    subtitle?: string
    /** Header icon */
    icon: LucideIcon
    /** Theme color for the header gradient */
    theme?: 'primary' | 'emerald' | 'amber' | 'violet'
    /** Array of completion steps */
    steps: CompletionStep[]
    /** Amount to display in hero section (optional) */
    amount?: number | string
    /** Currency code for amount formatting */
    currencyCode?: string
    /** Amount label */
    amountLabel?: string
    /** Whether form is currently submitting */
    isSubmitting?: boolean
    /** Submit button handler */
    onSubmit?: () => void
    /** Cancel button handler */
    onCancel?: () => void
    /** Custom submit button text */
    submitText?: string
    /** Custom cancel button text */
    cancelText?: string
    /** Text shown when form is incomplete */
    incompleteText?: string
    /** Additional content to render before actions */
    children?: React.ReactNode
    /** Additional className */
    className?: string
}

const THEME_COLORS = {
    primary: {
        gradient: 'from-primary-500 to-primary-600',
        shadow: 'shadow-primary-500/25',
        ring: 'stroke-primary-500',
        text: 'text-primary-600 dark:text-primary-400',
    },
    emerald: {
        gradient: 'from-emerald-500 to-emerald-600',
        shadow: 'shadow-emerald-500/25',
        ring: 'stroke-emerald-500',
        text: 'text-emerald-600 dark:text-emerald-400',
    },
    amber: {
        gradient: 'from-amber-500 to-amber-600',
        shadow: 'shadow-amber-500/25',
        ring: 'stroke-amber-500',
        text: 'text-amber-600 dark:text-amber-400',
    },
    violet: {
        gradient: 'from-violet-500 to-violet-600',
        shadow: 'shadow-violet-500/25',
        ring: 'stroke-violet-500',
        text: 'text-violet-600 dark:text-violet-400',
    },
}

export const FormCompletionTracker: React.FC<FormCompletionTrackerProps> = ({
    title,
    subtitle,
    icon: HeaderIcon,
    theme = 'primary',
    steps,
    amount,
    currencyCode = 'INR',
    amountLabel,
    isSubmitting = false,
    onSubmit,
    onCancel,
    submitText,
    cancelText,
    incompleteText,
    children,
    className = '',
}) => {
    const { t } = useTranslation()
    const themeColors = THEME_COLORS[theme]

    // Calculate completion
    const completedCount = steps.filter((s) => s.completed).length
    const totalCount = steps.length
    const percentage =
        totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0
    const isComplete = percentage === 100

    // Format amount
    const formattedAmount =
        typeof amount === 'number'
            ? formatCurrencyByCode(amount, currencyCode)
            : amount || formatCurrencyByCode(0, currencyCode)

    return (
        <div
            className={`sticky top-6 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/60 dark:border-slate-700/60 shadow-lg overflow-hidden ${className}`}
        >
            {/* Top gradient line */}
            <div className={`h-1 bg-linear-to-r ${themeColors.gradient}`} />

            <div className="relative p-5">
                {/* Header with progress ring */}
                <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-3">
                        <div
                            className={`w-10 h-10 rounded-xl bg-linear-to-br ${themeColors.gradient} flex items-center justify-center shadow-lg ${themeColors.shadow}`}
                        >
                            <HeaderIcon className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                                {title}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {subtitle ||
                                    `${completedCount}/${totalCount} ${t('common.completed', 'completed')}`}
                            </p>
                        </div>
                    </div>

                    {/* Circular Progress */}
                    <div className="relative w-12 h-12">
                        <svg
                            className="w-12 h-12 -rotate-90"
                            viewBox="0 0 36 36"
                        >
                            <circle
                                cx="18"
                                cy="18"
                                r="15"
                                fill="none"
                                className="stroke-slate-200 dark:stroke-slate-700"
                                strokeWidth="3"
                            />
                            <circle
                                cx="18"
                                cy="18"
                                r="15"
                                fill="none"
                                className={themeColors.ring}
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeDasharray={`${percentage * 0.94} 100`}
                            />
                        </svg>
                        <span
                            className={`absolute inset-0 flex items-center justify-center text-xs font-bold ${themeColors.text}`}
                        >
                            {percentage}%
                        </span>
                    </div>
                </div>

                {/* Amount Display - Hero Style */}
                {amount !== undefined && (
                    <div className="mb-5 p-4 rounded-xl bg-linear-to-br from-slate-50 to-slate-100/50 dark:from-slate-700/50 dark:to-slate-800/50 border border-slate-200/60 dark:border-slate-600/30">
                        <p className="text-2xs uppercase tracking-wider font-bold text-slate-400 dark:text-slate-500 mb-1">
                            {amountLabel || t('common.amount', 'Amount')}
                        </p>
                        <p
                            className={`text-2xl font-black ${themeColors.text}`}
                        >
                            {formattedAmount}
                        </p>
                    </div>
                )}

                {/* Progress Steps */}
                <div className="space-y-2 mb-5">
                    {steps.map((step) => {
                        const StepIcon = step.icon
                        return (
                            <div
                                key={step.key}
                                className={`flex items-center gap-3 p-2.5 rounded-lg transition-all duration-300 ${
                                    step.completed
                                        ? 'bg-emerald-50 dark:bg-emerald-500/10'
                                        : 'bg-slate-50 dark:bg-slate-800/50'
                                }`}
                            >
                                <div
                                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all duration-300 ${
                                        step.completed
                                            ? 'bg-emerald-100 dark:bg-emerald-500/20'
                                            : 'bg-slate-200/60 dark:bg-slate-700/60'
                                    }`}
                                >
                                    <StepIcon
                                        className={`w-4 h-4 transition-colors ${
                                            step.completed
                                                ? 'text-emerald-600 dark:text-emerald-400'
                                                : 'text-slate-400 dark:text-slate-500'
                                        }`}
                                    />
                                </div>
                                <span
                                    className={`text-sm font-medium flex-1 ${
                                        step.completed
                                            ? 'text-emerald-700 dark:text-emerald-300'
                                            : 'text-slate-500 dark:text-slate-400'
                                    }`}
                                >
                                    {step.label}
                                </span>
                                {step.completed ? (
                                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                                ) : (
                                    <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                                )}
                            </div>
                        )
                    })}
                </div>

                {/* Custom content */}
                {children}

                {/* Action Buttons */}
                {(onSubmit || onCancel) && (
                    <div className="space-y-2 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                        {onSubmit && (
                            <button
                                type="button"
                                onClick={onSubmit}
                                disabled={isSubmitting || !isComplete}
                                className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold rounded-xl transition-all duration-300 ${
                                    isComplete
                                        ? `bg-linear-to-r ${themeColors.gradient} hover:opacity-90 text-white shadow-lg ${themeColors.shadow} hover:shadow-xl hover:scale-[1.02]`
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                                } disabled:opacity-50 disabled:hover:scale-100`}
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        {t('common.saving', 'Saving...')}
                                    </>
                                ) : !isComplete ? (
                                    <>
                                        <Circle className="w-4 h-4" />
                                        {incompleteText ||
                                            t(
                                                'common.completeForm',
                                                'Complete all fields'
                                            )}
                                    </>
                                ) : (
                                    <>
                                        <Save className="w-4 h-4" />
                                        {submitText || t('common.save', 'Save')}
                                    </>
                                )}
                            </button>
                        )}

                        {onCancel && (
                            <button
                                type="button"
                                onClick={onCancel}
                                disabled={isSubmitting}
                                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors disabled:opacity-50"
                            >
                                <X className="w-4 h-4" />
                                {cancelText || t('common.cancel', 'Cancel')}
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}

export default FormCompletionTracker
