/**
 * ReceiptSummary - Sidebar showing form completion progress and summary
 * Uses FormCompletionTracker with dynamic progress from FormProgressContext
 */
import React, { useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    Receipt,
    User,
    MapPin,
    CreditCard,
    Save,
    Sparkles,
    type LucideIcon,
} from 'lucide-react'
import {
    FormCompletionTracker,
    type CompletionStep,
} from '@/modules/banking/components/shared'
import { useFormProgress } from '@/context/FormProgressContext'
import { formatCurrency, convertNumberToWords } from '@/constants/currency'
import type { FormData } from './types'
import type { KeywordOption } from '@/services/masterKeywordService'

interface MappingProgress {
    total: number
    allocated: number
    remaining: number
}

interface ReceiptSummaryProps {
    formData: Pick<
        FormData,
        | 'payertype'
        | 'payerid'
        | 'payername'
        | 'effectivedate'
        | 'receivedamount'
        | 'source'
        | 'instrument'
        | 'currencycode'
    >
    payerTypeOptions: KeywordOption[]
    sourceOptions: KeywordOption[]
    instrumentOptions: KeywordOption[]
    isSubmitting: boolean
    isEditMode?: boolean
    /** Number of mappings selected in embedded section */
    mappingCount?: number
    /** Whether mapping is mandatory for the selected instrument */
    isMappingMandatory?: boolean
    /** Mapping progress for sidebar display */
    mappingProgress?: MappingProgress
    onSubmit: (e?: React.FormEvent) => void | Promise<void>
    onCancel: () => void
}

export const ReceiptSummary: React.FC<ReceiptSummaryProps> = ({
    formData,
    payerTypeOptions,
    sourceOptions,
    instrumentOptions,
    isSubmitting,
    isEditMode = false,
    mappingCount = 0,
    isMappingMandatory = false,
    mappingProgress,
    onSubmit,
    onCancel,
}) => {
    const { t } = useTranslation()

    // Get dynamic progress from context (populated by TrackedFormSections)
    const { progress } = useFormProgress()

    // Map section IDs to icons for display
    const sectionIcons: Record<string, LucideIcon> = {
        'payer-details': User,
        'receipt-details': Receipt,
        'source-details': MapPin,
        'instrument-details': CreditCard,
    }

    // Convert dynamic progress to CompletionStep format
    const steps: CompletionStep[] = useMemo(() => {
        return progress.sections.map((section) => ({
            key: section.id,
            label: section.label,
            completed: section.isComplete,
            icon: sectionIcons[section.id] || Receipt,
        }))
    }, [progress.sections])
    const isComplete = progress.percentage === 100

    // Check if mapping requirement is satisfied
    const mappingSatisfied = !isMappingMandatory || mappingCount > 0

    // Get submit button text based on state
    const getSubmitText = () => {
        if (!isComplete) {
            return t('receipts.completeForm', 'Complete all fields')
        }
        if (isMappingMandatory && mappingCount === 0) {
            return t('receipts.mappingRequired', 'Mapping Required')
        }
        return isEditMode
            ? t('receipts.updateReceipt', 'Update Receipt')
            : t('receipts.saveReceipt', 'Save Receipt')
    }

    // Get submit button icon
    const getSubmitIcon = () => {
        if (!isComplete) return undefined
        return Save
    }

    const SubmitIcon = getSubmitIcon()

    return (
        <div className="relative overflow-hidden rounded-2xl border border-white/20 dark:border-slate-700/50 bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl shadow-[0_8px_32px_rgba(15,23,42,0.08)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
            {/* Decorative gradient orbs */}
            <div className="absolute -top-12 -right-12 w-32 h-32 bg-linear-to-br from-primary-400-20 to-secondary-400-20 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute -bottom-8 -left-8 w-24 h-24 bg-linear-to-br from-emerald-400/15 to-cyan-400/15 rounded-full blur-2xl pointer-events-none" />

            <div className="relative p-5">
                <FormCompletionTracker
                    title={t('receipts.receiptSummary', 'Receipt Summary')}
                    icon={Receipt}
                    theme="primary"
                    steps={steps}
                    isSubmitting={isSubmitting}
                    className="bg-transparent! border-0! shadow-none! p-0!"
                >
                    {/* Amount Display - Hero Style */}
                    <div className="relative p-5 rounded-xl bg-linear-to-br from-primary-500 via-primary-600 to-primary-700 overflow-hidden mb-5">
                        {/* Shine effect */}
                        <div className="absolute inset-0 bg-linear-to-r from-transparent via-white/10 to-transparent -skew-x-12 translate-x-[-200%] animate-[shimmer_3s_infinite]" />
                        <div className="relative">
                            <div className="flex items-center gap-2 mb-2">
                                <Sparkles className="w-4 h-4 text-white/70" />
                                <p className="text-xs text-white/80 font-medium uppercase tracking-wider">
                                    {t(
                                        'receipts.amountReceived',
                                        'Amount Received'
                                    )}
                                </p>
                            </div>
                            <p className="text-3xl font-bold text-white tabular-nums tracking-tight">
                                {formatCurrency(
                                    parseFloat(formData.receivedamount) || 0
                                )}
                            </p>
                            {parseFloat(formData.receivedamount) > 0 && (
                                <p className="text-xs text-white/70 mt-1 italic">
                                    {convertNumberToWords(
                                        parseFloat(formData.receivedamount),
                                        formData.currencycode
                                    )}
                                </p>
                            )}
                            {formData.currencycode &&
                                formData.currencycode !== 'INR' && (
                                    <p className="text-xs text-white/60 mt-1">
                                        {formData.currencycode}
                                    </p>
                                )}
                        </div>
                    </div>

                    {/* Quick Info */}
                    <div className="space-y-2 py-3 border-t border-slate-200/50 dark:border-slate-700/50 mb-4">
                        {formData.payertype && (
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-slate-500 dark:text-slate-400">
                                    {t('receipts.payerType', 'Payer')}
                                </span>
                                <span className="font-medium text-slate-700 dark:text-slate-300">
                                    {
                                        payerTypeOptions.find(
                                            (p) =>
                                                p.value === formData.payertype
                                        )?.label
                                    }
                                </span>
                            </div>
                        )}
                        {formData.instrument && (
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-slate-500 dark:text-slate-400">
                                    {t('receipts.instrument', 'Method')}
                                </span>
                                <span className="font-medium text-slate-700 dark:text-slate-300">
                                    {
                                        instrumentOptions.find(
                                            (i) =>
                                                i.value === formData.instrument
                                        )?.label
                                    }
                                </span>
                            </div>
                        )}
                        {formData.source && (
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-slate-500 dark:text-slate-400">
                                    {t('receipts.source', 'Source')}
                                </span>
                                <span className="font-medium text-slate-700 dark:text-slate-300">
                                    {
                                        sourceOptions.find(
                                            (s) => s.value === formData.source
                                        )?.label
                                    }
                                </span>
                            </div>
                        )}
                        {/* Mapping status */}
                        {(mappingCount > 0 || isMappingMandatory) && (
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-slate-500 dark:text-slate-400">
                                    {t('receipts.mappings', 'Mappings')}
                                </span>
                                <span
                                    className={`font-medium ${
                                        mappingCount > 0
                                            ? 'text-emerald-600 dark:text-emerald-400'
                                            : isMappingMandatory
                                              ? 'text-amber-600 dark:text-amber-400'
                                              : 'text-slate-700 dark:text-slate-300'
                                    }`}
                                >
                                    {mappingCount > 0
                                        ? t(
                                              'receipts.mappingCountSelected',
                                              '{{count}} selected',
                                              { count: mappingCount }
                                          )
                                        : isMappingMandatory
                                          ? t('receipts.required', 'Required')
                                          : t('receipts.none', 'None')}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Mapping Progress - Shows when mapping is active */}
                    {mappingProgress && mappingProgress.total > 0 && (
                        <div className="py-3 border-t border-slate-200/50 dark:border-slate-700/50 space-y-3">
                            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                {t(
                                    'receipts.allocationSummary',
                                    'Allocation Summary'
                                )}
                            </p>
                            <div className="space-y-2">
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-slate-500 dark:text-slate-400">
                                        {t(
                                            'receipts.totalFunds',
                                            'Total Funds'
                                        )}
                                    </span>
                                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                                        {formatCurrency(mappingProgress.total)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-slate-500 dark:text-slate-400">
                                        {t('receipts.allocated', 'Allocated')}
                                    </span>
                                    <span
                                        className={`font-semibold ${
                                            mappingProgress.allocated > 0
                                                ? 'text-emerald-600 dark:text-emerald-400'
                                                : 'text-slate-400 dark:text-slate-500'
                                        }`}
                                    >
                                        +
                                        {formatCurrency(
                                            mappingProgress.allocated
                                        )}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-slate-500 dark:text-slate-400">
                                        {t(
                                            'receipts.availableBalance',
                                            'Available'
                                        )}
                                    </span>
                                    <span
                                        className={`font-semibold ${
                                            mappingProgress.remaining > 0
                                                ? 'text-amber-600 dark:text-amber-400'
                                                : mappingProgress.remaining < 0
                                                  ? 'text-red-600 dark:text-red-400'
                                                  : 'text-emerald-600 dark:text-emerald-400'
                                        }`}
                                    >
                                        {formatCurrency(
                                            mappingProgress.remaining
                                        )}
                                    </span>
                                </div>
                                {/* Progress bar */}
                                <div className="h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full transition-all duration-300 rounded-full ${
                                            mappingProgress.allocated >
                                            mappingProgress.total
                                                ? 'bg-red-500'
                                                : 'bg-emerald-500'
                                        }`}
                                        style={{
                                            width: `${Math.min((mappingProgress.allocated / mappingProgress.total) * 100, 100)}%`,
                                        }}
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </FormCompletionTracker>

                {/* Custom Submit Button with special icon handling */}
                <div className="pt-4 border-t border-slate-200/50 dark:border-slate-700/50 space-y-3">
                    <button
                        type="button"
                        onClick={onSubmit}
                        disabled={
                            isSubmitting || !isComplete || !mappingSatisfied
                        }
                        className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold rounded-xl transition-all duration-300 ${
                            isComplete && mappingSatisfied
                                ? 'bg-linear-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white shadow-lg shadow-primary-500-25 hover:shadow-xl hover:shadow-primary-500-30 hover:scale-[1.02]'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                        } disabled:opacity-50 disabled:hover:scale-100`}
                    >
                        {isSubmitting ? (
                            <>
                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                {t('common.saving', 'Saving...')}
                            </>
                        ) : (
                            <>
                                {SubmitIcon && (
                                    <SubmitIcon className="w-4 h-4" />
                                )}
                                {getSubmitText()}
                            </>
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={isSubmitting}
                        className="w-full px-5 py-2.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-all disabled:opacity-50"
                    >
                        {t('common.cancel', 'Cancel')}
                    </button>
                </div>
            </div>
        </div>
    )
}

export default ReceiptSummary
