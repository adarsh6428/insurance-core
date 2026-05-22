import React from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import {
    Receipt,
    Loader2,
    Save,
    CheckCircle2,
    Circle,
    Sparkles,
} from 'lucide-react'
import { useFormProgress } from '@/context/FormProgressContext'
import { formatCurrency, convertNumberToWords } from '@/constants/currency'
import { PAYMENT_METHODS } from './constants'
import type { PayoutFormData } from './schema'
import type { KeywordOption } from '@/services/masterKeywordService'

interface PayoutSummaryProps {
    splitTotal: number
    showAmountBreakdown: boolean
    isSubmitting: boolean
    onSubmit: () => void
    onCancel: () => void
    /** Source detail options (Direct, IM, Bank, etc.) for resolving formData.source label */
    sourceOptions?: KeywordOption[]
}

export const PayoutSummary: React.FC<PayoutSummaryProps> = ({
    splitTotal,
    showAmountBreakdown,
    isSubmitting,
    onSubmit,
    onCancel,
    sourceOptions = [],
}) => {
    const { t } = useTranslation()
    const { control } = useFormContext<PayoutFormData>()

    // Watch only the fields needed for display
    const payoutamount = useWatch({ control, name: 'payoutamount' })
    const currencycode = useWatch({ control, name: 'currencycode' })
    const payeename = useWatch({ control, name: 'payeename' })
    const paymentmethod = useWatch({ control, name: 'paymentmethod' })
    const source = useWatch({ control, name: 'source' })

    const selectedSourceDetail = sourceOptions.find((s) => s.value === source)

    // Get dynamic progress from FormProgressContext
    const { progress } = useFormProgress()

    // Convert to the format expected by the UI
    const formCompletion = {
        steps: progress.sections.map((section) => ({
            label: section.label,
            completed: section.isComplete,
        })),
        completedSteps: progress.completed,
        percentage: progress.percentage,
    }

    // Circular progress component
    const CircularProgress = ({ percentage }: { percentage: number }) => {
        const radius = 40
        const circumference = 2 * Math.PI * radius
        const strokeDashoffset =
            circumference - (percentage / 100) * circumference

        return (
            <div className="relative w-24 h-24">
                <svg className="w-24 h-24 -rotate-90">
                    <circle
                        cx="48"
                        cy="48"
                        r={radius}
                        stroke="currentColor"
                        strokeWidth="6"
                        fill="none"
                        className="text-slate-200 dark:text-slate-700"
                    />
                    <circle
                        cx="48"
                        cy="48"
                        r={radius}
                        stroke="currentColor"
                        strokeWidth="6"
                        fill="none"
                        strokeLinecap="round"
                        className={
                            percentage === 100
                                ? 'text-emerald-500'
                                : 'text-primary-500'
                        }
                        style={{
                            strokeDasharray: circumference,
                            strokeDashoffset,
                            transition: 'stroke-dashoffset 0.5s ease-in-out',
                        }}
                    />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                    <span
                        className={`text-xl font-bold ${percentage === 100 ? 'text-emerald-600 dark:text-emerald-400' : 'text-primary-600 dark:text-primary-400'}`}
                    >
                        {percentage}%
                    </span>
                </div>
            </div>
        )
    }

    return (
        <div className="sticky top-24 space-y-4">
            {/* Summary Card with Glassmorphism */}
            <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xs border border-slate-200/60 dark:border-slate-700/60 shadow-xl">
                {/* Decorative gradient orbs */}
                <div className="absolute -top-12 -right-12 w-32 h-32 bg-linear-to-br from-primary-400-20 to-cyan-400/10 rounded-full blur-2xl" />
                <div className="absolute -bottom-8 -left-8 w-24 h-24 bg-linear-to-tr from-emerald-400/15 to-primary-400-5 rounded-full blur-xl" />

                <div className="relative p-5">
                    {/* Header with progress */}
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 font-display flex items-center gap-2">
                            <Receipt className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                            {t('payouts.summary', 'Payout Summary')}
                        </h3>
                    </div>

                    {/* Hero Amount Display */}
                    <div className="relative mb-5 p-4 rounded-xl bg-linear-to-br from-primary-500 to-primary-600 overflow-hidden">
                        <div className="absolute inset-0 bg-linear-to-r from-transparent via-white/10 to-transparent -translate-x-full animate-shimmer" />
                        <div className="relative text-center">
                            <p className="text-sm text-white/80 font-body mb-1">
                                {t('payouts.totalAmount', 'Total Amount')}
                            </p>
                            <p className="text-3xl font-bold text-white font-display tracking-tight">
                                {payoutamount
                                    ? formatCurrency(parseFloat(payoutamount))
                                    : '₹0.00'}
                            </p>
                            {parseFloat(payoutamount) > 0 && (
                                <p className="text-xs text-white/70 mt-1 italic">
                                    {convertNumberToWords(
                                        parseFloat(payoutamount),
                                        currencycode
                                    )}
                                </p>
                            )}
                            {showAmountBreakdown && splitTotal > 0 && (
                                <p className="text-sm text-white/80 mt-1">
                                    {t('payouts.splitTotal', 'Split Total')}:{' '}
                                    {formatCurrency(splitTotal)}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Progress Section */}
                    <div className="flex items-center gap-4 mb-5 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50">
                        <CircularProgress
                            percentage={formCompletion.percentage}
                        />
                        <div className="flex-1">
                            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                {formCompletion.percentage === 100
                                    ? t(
                                          'common.readyToSubmit',
                                          'Ready to submit!'
                                      )
                                    : t('common.formProgress', 'Form Progress')}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {formCompletion.completedSteps} /{' '}
                                {formCompletion.steps.length}{' '}
                                {t('common.stepsCompleted', 'steps completed')}
                            </p>
                        </div>
                    </div>

                    {/* Progress Steps */}
                    <div className="space-y-2 mb-5">
                        {formCompletion.steps.map((step) => (
                            <div
                                key={step.label}
                                className="flex items-center gap-2"
                            >
                                {step.completed ? (
                                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                                ) : (
                                    <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                                )}
                                <span
                                    className={`text-sm ${step.completed ? 'text-slate-700 dark:text-slate-300' : 'text-slate-400 dark:text-slate-500'}`}
                                >
                                    {step.label}
                                </span>
                            </div>
                        ))}
                    </div>

                    {/* Summary Details */}
                    <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-700">
                        <div className="flex items-center justify-between py-1">
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                {t('payouts.source', 'Source')}
                            </span>
                            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                {selectedSourceDetail?.label || '—'}
                            </span>
                        </div>
                        <div className="flex items-center justify-between py-1">
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                {t('payouts.payee', 'Payee')}
                            </span>
                            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                {payeename || '—'}
                            </span>
                        </div>
                        <div className="flex items-center justify-between py-1">
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                {t('payouts.method', 'Method')}
                            </span>
                            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                {PAYMENT_METHODS.find(
                                    (m) => m.value === paymentmethod
                                )?.label || '—'}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
                <button
                    onClick={onSubmit}
                    disabled={isSubmitting || formCompletion.percentage < 100}
                    className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-xl transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed ${
                        formCompletion.percentage === 100
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-500/20'
                            : 'bg-primary-600 hover:bg-primary-700 text-white shadow-primary-500-20'
                    }`}
                >
                    {isSubmitting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                    ) : formCompletion.percentage === 100 ? (
                        <Sparkles className="w-4 h-4" />
                    ) : (
                        <Save className="w-4 h-4" />
                    )}
                    {formCompletion.percentage === 100
                        ? t('payouts.createPayout', 'Create Payout')
                        : t('common.completeForm', 'Complete Form First')}
                </button>

                <button
                    onClick={onCancel}
                    disabled={isSubmitting}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                    {t('common.cancel', 'Cancel')}
                </button>
            </div>
        </div>
    )
}
