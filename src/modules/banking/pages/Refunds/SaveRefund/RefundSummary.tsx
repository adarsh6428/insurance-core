/**
 * RefundSummary - Sidebar showing form completion progress and summary
 * Uses dynamic progress from FormProgressContext
 */
import React from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import { RefreshCcw, Save, Loader2 } from 'lucide-react'
import { useFormProgress } from '@/context/FormProgressContext'
import { Card } from '@/components/ui/Card'
import { formatCurrency, convertNumberToWords } from '@/constants/currency'
import { PAYMENT_METHODS } from './constants'
import type { RefundFormData } from './schemas/refund.schema'
import type { RefundSourceConfig } from './types'

interface RefundSummaryProps {
    selectedSource?: RefundSourceConfig & { icon: React.ElementType }
    isSubmitting: boolean
    onSubmit: () => void
    onCancel: () => void
}

export const RefundSummary: React.FC<RefundSummaryProps> = ({
    selectedSource,
    isSubmitting,
    onSubmit,
    onCancel,
}) => {
    const { t } = useTranslation()
    const { progress } = useFormProgress()
    const { watch } = useFormContext<RefundFormData>()

    const [
        payeename,
        effectivedate,
        refundamount,
        currencycode,
        paymentmethod,
    ] = watch([
        'payeename',
        'effectivedate',
        'refundamount',
        'currencycode',
        'paymentmethod',
    ])

    const paymentMethodLabel =
        PAYMENT_METHODS.find((m) => m.value === paymentmethod)?.label || '—'

    return (
        <div className="space-y-4">
            {/* Summary Card with Progress */}
            <Card className="animate-fade-in overflow-hidden">
                {/* Progress Header */}
                <div className="relative pb-4 mb-4 border-b border-slate-100 dark:border-slate-700">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                            <RefreshCcw className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                            {t('refunds.summary', 'Refund Summary')}
                        </h3>
                        {/* Circular Progress */}
                        <div className="relative w-12 h-12">
                            <svg
                                className="w-12 h-12 -rotate-90"
                                viewBox="0 0 36 36"
                            >
                                <path
                                    d="M18 2.0845
                    a 15.9155 15.9155 0 0 1 0 31.831
                    a 15.9155 15.9155 0 0 1 0 -31.831"
                                    fill="none"
                                    stroke="currentColor"
                                    className="text-slate-200 dark:text-slate-700"
                                    strokeWidth="3"
                                />
                                <path
                                    d="M18 2.0845
                    a 15.9155 15.9155 0 0 1 0 31.831
                    a 15.9155 15.9155 0 0 1 0 -31.831"
                                    fill="none"
                                    stroke="currentColor"
                                    className={
                                        progress.percentage === 100
                                            ? 'text-emerald-500'
                                            : 'text-primary-500'
                                    }
                                    strokeWidth="3"
                                    strokeDasharray={`${progress.percentage}, 100`}
                                    strokeLinecap="round"
                                />
                            </svg>
                            <span
                                className={`absolute inset-0 flex items-center justify-center text-xs font-bold ${progress.percentage === 100 ? 'text-emerald-600 dark:text-emerald-400' : 'text-primary-600 dark:text-primary-400'}`}
                            >
                                {progress.percentage}%
                            </span>
                        </div>
                    </div>
                    {/* Progress Bar */}
                    <div className="h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div
                            className={`h-full rounded-full transition-all duration-500 ease-out ${progress.percentage === 100 ? 'bg-emerald-500' : 'bg-linear-to-r from-primary-500 to-primary-400'}`}
                            style={{ width: `${progress.percentage}%` }}
                        />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                        {progress.completed} of {progress.total}{' '}
                        {t('common.stepsComplete', 'steps complete')}
                    </p>
                </div>

                <div className="space-y-3">
                    {/* Source */}
                    <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                        <span className="text-sm text-slate-500 dark:text-slate-400">
                            {t('refunds.source', 'Source')}
                        </span>
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                            {selectedSource?.label || '—'}
                        </span>
                    </div>

                    {/* Payee */}
                    <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                        <span className="text-sm text-slate-500 dark:text-slate-400">
                            {t('refunds.payee', 'Payee')}
                        </span>
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate max-w-[150px]">
                            {payeename || '—'}
                        </span>
                    </div>

                    {/* Payment Method */}
                    <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                        <span className="text-sm text-slate-500 dark:text-slate-400">
                            {t('refunds.method', 'Method')}
                        </span>
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                            {paymentMethodLabel}
                        </span>
                    </div>

                    {/* Date */}
                    <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                        <span className="text-sm text-slate-500 dark:text-slate-400">
                            {t('refunds.date', 'Date')}
                        </span>
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                            {effectivedate
                                ? new Date(effectivedate).toLocaleDateString()
                                : '—'}
                        </span>
                    </div>

                    {/* Amount */}
                    <div className="pt-3">
                        <div className="flex flex-col items-end">
                            <div className="flex items-center justify-between w-full">
                                <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                                    {t('refunds.totalAmount', 'Refund Amount')}
                                </span>
                                <span className="text-2xl font-bold text-primary-600 dark:text-primary-400">
                                    {refundamount
                                        ? formatCurrency(
                                              parseFloat(refundamount)
                                          )
                                        : '₹0.00'}
                                </span>
                            </div>
                            {parseFloat(refundamount) > 0 && (
                                <p className="text-xs text-slate-500 dark:text-slate-400 italic mt-1">
                                    {convertNumberToWords(
                                        parseFloat(refundamount),
                                        currencycode
                                    )}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </Card>

            {/* Action Buttons */}
            <div className="space-y-3">
                <button
                    onClick={onSubmit}
                    disabled={isSubmitting}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-xl bg-primary-600 hover:bg-primary-700 text-white transition-all shadow-lg shadow-primary-500-20 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isSubmitting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                        <Save className="w-4 h-4" />
                    )}
                    {t('refunds.createRefund', 'Create Refund')}
                </button>

                <button
                    onClick={onCancel}
                    disabled={isSubmitting}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                    {t('common.cancel', 'Cancel')}
                </button>
            </div>

            {/* Help Text */}
            <div className="p-4 rounded-xl bg-primary-50 dark:bg-slate-700 border border-primary-200 dark:border-primary-700">
                <h4 className="text-sm font-medium text-primary-700 dark:text-primary-300 mb-2">
                    {t('refunds.noteTitle', 'Important')}
                </h4>
                <p className="text-xs text-primary-600 dark:text-primary-400">
                    {t(
                        'refunds.noteText',
                        'Refund amount must not exceed available balance. Bank details are required for NEFT/RTGS payments.'
                    )}
                </p>
            </div>
        </div>
    )
}

export default RefundSummary
