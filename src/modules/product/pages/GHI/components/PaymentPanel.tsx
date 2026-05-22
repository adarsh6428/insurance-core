/**
 * PaymentPanel - Panel for GHI payment processing and confirmation.
 *
 * Displays the premium amount, allows selection of payment method
 * (Bank Transfer or Online), entry of payment reference and date,
 * and confirmation of payment. The actual API call will be wired later.
 */
import React, { useCallback, useMemo, useState } from 'react'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { FormProvider, useForm } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import { CreditCard, CheckCircle2 } from 'lucide-react'
import { formatCurrency } from '@/constants/currency'
import { getTodayApiFormat } from '@/constants/date'
import { logger } from '@/utils/logger'
import { Button } from '@/components/ui/Button'
import {
    RHFDateInput,
    RHFRadio,
    RHFTextInput,
} from '@/components/ui/form-inputs/rhf'

// =============================================================================
// Types
// =============================================================================

interface PaymentPanelProps {
    quotationid: string
    premium: number
    onPaymentComplete: () => void
    readOnly?: boolean
}

type PaymentMethod = 'BANK_TRANSFER' | 'ONLINE'
type PaymentStatus = 'PENDING' | 'COMPLETED'

// =============================================================================
// Constants
// =============================================================================

const paymentPanelSchema = z.object({
    method: z.enum(['BANK_TRANSFER', 'ONLINE']),
    reference: z.string().trim().min(1, 'Reference is required'),
    paymentDate: z.string().min(1, 'Payment date is required'),
})

type PaymentPanelFormData = z.infer<typeof paymentPanelSchema>

const PAYMENT_METHODS: {
    id: PaymentMethod
    labelKey: string
    fallback: string
}[] = [
    {
        id: 'BANK_TRANSFER',
        labelKey: 'ghi.payment.bankTransfer',
        fallback: 'Bank Transfer',
    },
    { id: 'ONLINE', labelKey: 'ghi.payment.online', fallback: 'Online' },
]

// =============================================================================
// Component
// =============================================================================

export const PaymentPanel: React.FC<PaymentPanelProps> = ({
    quotationid,
    premium,
    onPaymentComplete,
    readOnly = false,
}) => {
    const { t } = useTranslation()

    const [status, setStatus] = useState<PaymentStatus>('PENDING')
    const [isSubmitting, setIsSubmitting] = useState(false)

    const form = useForm<PaymentPanelFormData>({
        resolver: zodResolver(paymentPanelSchema),
        defaultValues: {
            method: 'BANK_TRANSFER',
            reference: '',
            paymentDate: getTodayApiFormat(),
        },
        mode: 'onChange',
    })

    // --- Derived ---------------------------------------------------------------
    const isCompleted = status === 'COMPLETED'
    const isFormDisabled = readOnly || isCompleted || isSubmitting

    const methodOptions = useMemo(
        () =>
            PAYMENT_METHODS.map((pm) => ({
                value: pm.id,
                label: t(pm.labelKey, pm.fallback),
            })),
        [t]
    )

    // --- Handlers --------------------------------------------------------------
    const onValid = useCallback(
        async (data: PaymentPanelFormData) => {
            if (isSubmitting || isCompleted) return
            setIsSubmitting(true)
            try {
                // Placeholder -- actual API call will be wired later
                logger.info('PaymentPanel', 'Confirm payment', {
                    quotationid,
                    method: data.method,
                    reference: data.reference,
                    paymentDate: data.paymentDate,
                    premium,
                })

                setStatus('COMPLETED')
                onPaymentComplete()
            } finally {
                setIsSubmitting(false)
            }
        },
        [isSubmitting, isCompleted, quotationid, premium, onPaymentComplete]
    )

    // --- Render ----------------------------------------------------------------
    return (
        <div className="rounded-xl border bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 shadow-sm">
            {/* Header */}
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-primary-50 dark:bg-slate-700 flex items-center justify-center flex-shrink-0">
                        <CreditCard className="w-4.5 h-4.5 text-primary-600 dark:text-primary-400" />
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {t('ghi.payment.title', 'Payment')}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {t(
                                'ghi.payment.subtitle',
                                'Process payment for this quotation'
                            )}
                        </p>
                    </div>
                </div>

                {/* Status badge */}
                <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                        isCompleted
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-slate-700 dark:text-emerald-400'
                            : 'bg-secondary-50 text-secondary-700 dark:bg-slate-700 dark:text-secondary-400'
                    }`}
                >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {isCompleted
                        ? t('ghi.payment.statusCompleted', 'Completed')
                        : t('ghi.payment.statusPending', 'Pending')}
                </span>
            </div>

            {/* Premium Display */}
            <div className="px-5 py-5 border-b border-slate-200 dark:border-slate-700 text-center">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    {t('ghi.payment.totalPremium', 'Total Premium')}
                </p>
                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                    {formatCurrency(premium)}
                </p>
            </div>

            {/* Payment Form */}
            <FormProvider {...form}>
                <div className="px-5 py-4 space-y-4">
                    <div>
                        <RHFRadio
                            name="method"
                            label={t(
                                'ghi.payment.methodLabel',
                                'Payment Method'
                            )}
                            options={methodOptions}
                            orientation="horizontal"
                            disabled={isFormDisabled}
                        />
                    </div>

                    <div>
                        <RHFTextInput
                            name="reference"
                            label={t(
                                'ghi.payment.referenceLabel',
                                'Payment Reference Number'
                            )}
                            placeholder={t(
                                'ghi.payment.referencePlaceholder',
                                'Enter reference number...'
                            )}
                            required
                            disabled={isFormDisabled}
                        />
                    </div>

                    <div>
                        <RHFDateInput
                            name="paymentDate"
                            label={t('ghi.payment.dateLabel', 'Payment Date')}
                            storeAsString
                            required
                            disabled={isFormDisabled}
                        />
                    </div>
                </div>
            </FormProvider>

            {/* Confirm Button */}
            {!readOnly && (
                <div className="px-5 pb-4">
                    <Button
                        variant="primary"
                        onClick={form.handleSubmit(onValid)}
                        disabled={
                            !form.formState.isValid ||
                            isSubmitting ||
                            isCompleted
                        }
                        loading={isSubmitting}
                        className="w-full"
                    >
                        {!isSubmitting && <CheckCircle2 className="w-4 h-4" />}
                        {isSubmitting
                            ? t('ghi.payment.processing', 'Processing...')
                            : isCompleted
                              ? t('ghi.payment.completed', 'Payment Confirmed')
                              : t(
                                    'ghi.payment.confirmButton',
                                    'Confirm Payment'
                                )}
                    </Button>
                </div>
            )}

            {/* Read-only completed state */}
            {readOnly && isCompleted && (
                <div className="px-5 pb-4">
                    <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-emerald-50 dark:bg-slate-700 border border-emerald-200 dark:border-slate-600">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400 flex-shrink-0" />
                        <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                            {t(
                                'ghi.payment.readOnlyCompleted',
                                'Payment has been confirmed'
                            )}
                        </span>
                    </div>
                </div>
            )}
        </div>
    )
}
