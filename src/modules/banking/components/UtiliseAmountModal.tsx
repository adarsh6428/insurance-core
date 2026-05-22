/**
 * UtiliseAmountModal Component
 * Premium modal for utilising receipt mapping amount (test mode)
 * Allows admin to mark a portion of mapped amount as utilized against a reference
 */
import React, { useEffect, useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    X,
    Zap,
    Loader2,
    AlertCircle,
    CheckCircle,
    Plus,
    Trash2,
    Info,
} from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { formatCurrency } from '@/constants/currency'
import type { MappingEntry } from '@/modules/banking/components/MappingsTab'
import { useForm, useFieldArray, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
    utiliseAmountSchema,
    type UtiliseAmountFormData,
} from './schemas/utiliseAmount.schema'
import { RHFTextInput, RHFCurrencyInput } from '@/components/ui/form-inputs/rhf'

interface UtiliseAmountModalProps {
    isOpen: boolean
    onClose: () => void
    mapping: MappingEntry | null
    receiptId: string
    onConfirm: (
        referenceId: Record<string, string>,
        amount: number
    ) => Promise<void>
}

export const UtiliseAmountModal: React.FC<UtiliseAmountModalProps> = ({
    isOpen,
    onClose,
    mapping,
    receiptId: _receiptId,
    onConfirm,
}) => {
    const { t } = useTranslation()
    const [submitSuccess, setSubmitSuccess] = useState(false)

    const form = useForm<UtiliseAmountFormData>({
        resolver: zodResolver(utiliseAmountSchema),
        defaultValues: {
            referenceItems: [{ key: 'policyid', value: '' }],
            amount: '',
        },
        mode: 'onSubmit',
    })

    const {
        control,
        handleSubmit,
        reset,
        setError,
        formState: { isSubmitting, errors },
    } = form

    const { fields, append, remove } = useFieldArray({
        control,
        name: 'referenceItems',
    })

    // Reset form when modal opens with new mapping
    useEffect(() => {
        if (isOpen && mapping) {
            reset({
                referenceItems: [{ key: 'policyid', value: '' }],
                amount: String(mapping.balanceamount || 0),
            })
            setSubmitSuccess(false)
        }
    }, [isOpen, mapping, reset])

    const maxAmount = mapping?.balanceamount || 0

    const onValid = async (data: UtiliseAmountFormData) => {
        // Cross-field validation: amount cannot exceed balance
        const amountNum = parseFloat(data.amount || '0')
        if (mapping && amountNum > (mapping.balanceamount || 0)) {
            setError('amount', {
                message: t(
                    'finance.amountExceedsBalance',
                    'Amount cannot exceed available balance'
                ),
            })
            return
        }

        try {
            const referenceId: Record<string, string> = {}
            data.referenceItems
                .filter((item) => item.key.trim() && item.value.trim())
                .forEach((item) => {
                    referenceId[item.key.trim()] = item.value.trim()
                })

            await onConfirm(referenceId, amountNum)
            setSubmitSuccess(true)

            setTimeout(() => {
                onClose()
            }, 500)
        } catch {
            setError('root', {
                message: t('finance.utiliseError', 'Failed to utilise amount'),
            })
        }
    }

    const onInvalid = () => {
        // Zod errors are already set by the resolver
    }

    if (!mapping) return null

    // Custom gradient header
    const customHeader = (
        <div className="relative overflow-hidden rounded-xl p-4 bg-linear-to-r from-emerald-500 to-emerald-600">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
            <div className="relative flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center shadow-lg">
                        <Zap className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h4 className="font-display text-lg font-semibold text-white">
                            {t('finance.utiliseAmount', 'Utilise Amount')}
                        </h4>
                        <p className="text-sm text-white/80 font-body">
                            {mapping.purpose}
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors shrink-0"
                >
                    <X className="w-4 h-4 text-white" />
                </button>
            </div>
        </div>
    )

    // Footer content
    const footerContent = (
        <div className="flex items-center justify-end gap-3 pt-4">
            <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-5 py-2 border border-slate-300 dark:border-slate-600 rounded-full text-gray-700 dark:text-gray-300 font-medium hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
            >
                {t('common.cancel', 'Cancel')}
            </button>
            <button
                type="button"
                onClick={handleSubmit(onValid, onInvalid)}
                disabled={isSubmitting || submitSuccess}
                className="px-5 py-2 bg-linear-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-full font-medium transition-all duration-200 hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 text-sm"
            >
                {isSubmitting ? (
                    <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        {t('common.processing', 'Processing...')}
                    </>
                ) : submitSuccess ? (
                    <>
                        <CheckCircle className="w-4 h-4" />
                        {t('common.done', 'Done')}
                    </>
                ) : (
                    <>
                        <Zap className="w-4 h-4" />
                        {t('finance.utilise', 'Utilise')}
                    </>
                )}
            </button>
        </div>
    )

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="md"
            bordered
            rawFooter
            customHeader={customHeader}
            footer={footerContent}
            showCloseButton={false}
        >
            <FormProvider {...form}>
                <div className="space-y-6">
                    {/* General Error */}
                    {errors.root && (
                        <div className="flex items-start gap-3 p-4 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 rounded-xl">
                            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                            <p className="text-sm text-rose-700 dark:text-rose-400">
                                {errors.root.message}
                            </p>
                        </div>
                    )}

                    {/* Success Message */}
                    {submitSuccess && (
                        <div className="flex items-start gap-3 p-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl">
                            <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                            <p className="text-sm text-emerald-700 dark:text-emerald-400">
                                {t(
                                    'finance.utiliseSuccess',
                                    'Amount utilised successfully'
                                )}
                            </p>
                        </div>
                    )}

                    {/* Mapping Info Card */}
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                    {t(
                                        'finance.availableBalance',
                                        'Available Balance'
                                    )}
                                </span>
                                <p className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums mt-1">
                                    {formatCurrency(maxAmount)}
                                </p>
                            </div>
                            <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                                <Zap className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                            </div>
                        </div>
                    </div>

                    {/* Reference ID - Repeater */}
                    <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                                {t('finance.referenceId', 'Reference ID')}
                                <span className="text-rose-500 ml-1">*</span>
                            </h3>
                            <button
                                type="button"
                                onClick={() => append({ key: '', value: '' })}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-lg transition-colors"
                            >
                                <Plus className="w-4 h-4" />
                                {t('common.add', 'Add')}
                            </button>
                        </div>

                        <div className="space-y-2">
                            {fields.map((field, index) => (
                                <div
                                    key={field.id}
                                    className="flex items-center gap-2"
                                >
                                    <div className="flex-1 grid grid-cols-2 gap-2">
                                        <RHFTextInput
                                            name={`referenceItems.${index}.key`}
                                            placeholder={t(
                                                'finance.key',
                                                'Key (e.g., policyid)'
                                            )}
                                            size="sm"
                                            spellCheck={false}
                                        />
                                        <RHFTextInput
                                            name={`referenceItems.${index}.value`}
                                            placeholder={t(
                                                'finance.value',
                                                'Value'
                                            )}
                                            size="sm"
                                            spellCheck={false}
                                            autoFocus={index === 0}
                                        />
                                    </div>
                                    {fields.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={() => remove(index)}
                                            className="p-2 text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg transition-colors"
                                            title={t('common.remove', 'Remove')}
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>

                        {errors.referenceItems?.root && (
                            <p className="mt-2 text-sm text-rose-600 dark:text-rose-400 flex items-center gap-1">
                                <AlertCircle className="w-4 h-4" />
                                {errors.referenceItems.root.message}
                            </p>
                        )}
                        {errors.referenceItems?.message && (
                            <p className="mt-2 text-sm text-rose-600 dark:text-rose-400 flex items-center gap-1">
                                <AlertCircle className="w-4 h-4" />
                                {errors.referenceItems.message}
                            </p>
                        )}

                        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                            {t(
                                'finance.referenceIdHint',
                                'e.g., policyid: POL123, proposalid: PROP456'
                            )}
                        </p>
                    </div>

                    {/* Amount Input */}
                    <div>
                        <RHFCurrencyInput
                            name="amount"
                            label={`${t('finance.amount', 'Amount')} *`}
                            currency="INR"
                            min={0}
                            max={maxAmount}
                            placeholder={t(
                                'finance.enterAmount',
                                'Enter amount'
                            )}
                        />
                        {maxAmount > 0 && !errors.amount && (
                            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                                <Info className="w-3.5 h-3.5" />
                                {t('finance.maxAmount', 'Maximum')}:{' '}
                                <span className="font-semibold text-slate-700 dark:text-slate-300">
                                    {formatCurrency(maxAmount)}
                                </span>
                            </p>
                        )}
                    </div>
                </div>
            </FormProvider>
        </Modal>
    )
}
