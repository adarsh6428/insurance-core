import { CreditCard, CheckCircle, Clock, AlertCircle } from 'lucide-react'
import React from 'react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface IPaymentPanelProps {
    premiumAmount: number
    paymentStatus: 'PENDING' | 'PARTIAL' | 'COMPLETED' | 'FAILED'
    paymentDate?: string
    onInitiatePayment?: () => void
    isReadOnly?: boolean
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const PAYMENT_STATUS_CONFIG: Record<
    string,
    {
        label: string
        icon: React.ElementType
        colorClasses: string
    }
> = {
    PENDING: {
        label: 'Pending',
        icon: Clock,
        colorClasses:
            'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20',
    },
    PARTIAL: {
        label: 'Partial',
        icon: AlertCircle,
        colorClasses:
            'text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-900/20',
    },
    COMPLETED: {
        label: 'Completed',
        icon: CheckCircle,
        colorClasses:
            'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20',
    },
    FAILED: {
        label: 'Failed',
        icon: AlertCircle,
        colorClasses:
            'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20',
    },
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export const PaymentPanel: React.FC<IPaymentPanelProps> = ({
    premiumAmount,
    paymentStatus,
    paymentDate,
    onInitiatePayment,
    isReadOnly = false,
}) => {
    const { t } = useTranslation()
    const config =
        PAYMENT_STATUS_CONFIG[paymentStatus] || PAYMENT_STATUS_CONFIG.PENDING
    const StatusIcon = config.icon

    return (
        <div className="rounded-lg border bg-card dark:bg-slate-800/50 p-5">
            <div className="flex items-center gap-2 mb-4">
                <CreditCard className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {t('gtl.detail.payment.title', 'Payment')}
                </h3>
            </div>

            <div className="space-y-3">
                {/* Premium Amount */}
                <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                        {t('gtl.detail.payment.premium', 'Premium Amount')}
                    </span>
                    <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {formatAmount(premiumAmount)}
                    </span>
                </div>

                {/* Payment Status */}
                <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                        {t('gtl.detail.payment.status', 'Payment Status')}
                    </span>
                    <span
                        className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${config.colorClasses}`}
                    >
                        <StatusIcon className="w-3.5 h-3.5" />
                        {t(
                            `gtl.detail.payment.${paymentStatus.toLowerCase()}`,
                            config.label
                        )}
                    </span>
                </div>

                {/* Payment Date */}
                {paymentDate && (
                    <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-500 dark:text-slate-400">
                            {t('gtl.detail.payment.date', 'Payment Date')}
                        </span>
                        <span className="text-sm text-gray-700 dark:text-gray-300">
                            {paymentDate}
                        </span>
                    </div>
                )}
            </div>

            {/* Action Button */}
            {!isReadOnly &&
                paymentStatus !== 'COMPLETED' &&
                onInitiatePayment && (
                    <Button
                        variant="primary"
                        icon={<CreditCard />}
                        onClick={onInitiatePayment}
                        className="mt-4 w-full!"
                    >
                        {paymentStatus === 'FAILED'
                            ? t('gtl.detail.payment.retry', 'Retry Payment')
                            : t(
                                  'gtl.detail.payment.initiate',
                                  'Record Payment'
                              )}
                    </Button>
                )}
        </div>
    )
}
