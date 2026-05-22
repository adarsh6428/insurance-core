/**
 * CashDepositSummary - Sidebar summary with progress and actions
 * Uses dynamic progress from FormProgressContext
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Wallet, Save, Loader2 } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { useFormProgress } from '@/context/FormProgressContext'
import { formatCurrency } from '@/constants/currency'
import { overridable } from '@/lib/overridable'

interface CashDepositSummaryProps {
    accountTypeLabel: string
    accountHolderName: string
    parsedLimit: number
    effectiveDate: string
    isEditMode: boolean
    isSubmitting: boolean
    onSubmit: () => void
    onCancel: () => void
}

const CashDepositSummaryBase: React.FC<CashDepositSummaryProps> = ({
    accountTypeLabel,
    accountHolderName,
    parsedLimit,
    effectiveDate,
    isEditMode,
    isSubmitting,
    onSubmit,
    onCancel,
}) => {
    const { t } = useTranslation()

    // Get dynamic progress from FormProgressContext
    const { progress } = useFormProgress()

    return (
        <div className="sticky top-20 space-y-6">
            <Card className="bg-linear-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 border-slate-200 dark:border-slate-700 overflow-hidden animate-fade-in">
                {/* Progress Header */}
                <div className="relative pb-4 mb-4 border-b border-slate-200 dark:border-slate-700">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                            <Wallet className="w-5 h-5 text-primary-500" />
                            {t('cashDeposits.summary', 'Account Summary')}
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
                    <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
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

                <div className="space-y-4">
                    {/* Account Type */}
                    <div className="flex justify-between items-center py-2 border-b border-slate-200 dark:border-slate-700">
                        <span className="text-sm text-slate-500 dark:text-slate-400">
                            {t('cashDeposits.type', 'Account Type')}
                        </span>
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                            {accountTypeLabel}
                        </span>
                    </div>

                    {/* Account Holder */}
                    <div className="flex justify-between items-center py-2 border-b border-slate-200 dark:border-slate-700">
                        <span className="text-sm text-slate-500 dark:text-slate-400">
                            {t('cashDeposits.accountHolder', 'Account Holder')}
                        </span>
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate max-w-[150px]">
                            {accountHolderName || '-'}
                        </span>
                    </div>

                    {/* Limit Amount */}
                    <div className="flex justify-between items-center py-2 border-b border-slate-200 dark:border-slate-700">
                        <span className="text-sm text-slate-500 dark:text-slate-400">
                            {t('cashDeposits.limit', 'Limit')}
                        </span>
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                            {parsedLimit > 0
                                ? formatCurrency(parsedLimit)
                                : t('common.noLimit', 'No Limit')}
                        </span>
                    </div>

                    {/* Effective Date */}
                    <div className="flex justify-between items-center py-2">
                        <span className="text-sm text-slate-500 dark:text-slate-400">
                            {t('cashDeposits.startDate', 'Start Date')}
                        </span>
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                            {effectiveDate || '-'}
                        </span>
                    </div>
                </div>
            </Card>

            {/* Action Buttons */}
            <div className="space-y-3">
                <button
                    onClick={onSubmit}
                    disabled={isSubmitting}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-xl bg-primary-600 hover:bg-primary-700 text-white transition-all shadow-lg shadow-primary-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isSubmitting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                        <Save className="w-4 h-4" />
                    )}
                    {isEditMode
                        ? t('common.updateAccount', 'Update Account')
                        : t('common.createAccount', 'Create Account')}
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

// Make component overridable by client apps
export const CashDepositSummary = overridable(
    'CashDepositSummary',
    CashDepositSummaryBase
)

// Also export props interface for client overrides
export type { CashDepositSummaryProps }

export default CashDepositSummary
