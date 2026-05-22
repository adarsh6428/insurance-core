import React, { useEffect, useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    Check,
    AlertTriangle,
    RefreshCw,
    CreditCard,
    Hash,
    Clock,
    Calendar,
    Loader2,
    CheckCircle,
    Sparkles,
    FileText,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { formatCurrency } from '@/constants/currency'
import type { PaymentDetails, ReceiptInfo } from './types'

// ============ INSTRUMENT DISPLAY MAP ============

const INSTRUMENT_LABELS: Record<string, string> = {
    CASH: 'Cash',
    CHEQ: 'Cheque',
    DD: 'Demand Draft',
    NEFT: 'NEFT',
    EFTP: 'Electronic Transfer',
    PYGT: 'Payment Gateway',
    CHDP: 'Cash Deposit',
}

interface PaymentSuccessCardProps {
    premiumAmount: number
    payment?: PaymentDetails
    /** Server-confirmed receipt data from getProposalInfo */
    receiptInfo?: ReceiptInfo
    /** Show retry policy issuance action */
    showRetry?: boolean
    /** Retry callback */
    onRetry?: () => void
    /** Whether retry is in progress */
    isRetrying?: boolean
}

// ============ CONFETTI ============

const CONFETTI_COLORS = [
    'var(--color-primary-400)',
    'var(--color-primary-500)',
    '#22c55e',
    '#fbbf24',
    '#f97316',
    '#06b6d4',
]

const ConfettiParticle: React.FC<{
    delay: number
    left: number
    color: string
}> = ({ delay, left, color }) => (
    <div
        className="absolute w-2 h-2 rounded-full opacity-0"
        style={{
            left: `${left}%`,
            top: '-10px',
            backgroundColor: color,
            animation: `confetti-fall 3s ease-out ${delay}s forwards`,
        }}
    />
)

// ============ INFO ROW ============

const InfoRow: React.FC<{
    icon: React.ReactNode
    label: string
    value: React.ReactNode
}> = ({ icon, label, value }) => (
    <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-slate-700/60 last:border-0">
        <div className="flex items-center gap-2.5 text-gray-500 dark:text-gray-400">
            {icon}
            <span className="text-xs font-medium uppercase tracking-wider">
                {label}
            </span>
        </div>
        <div className="text-sm font-semibold text-gray-900 dark:text-white">
            {value}
        </div>
    </div>
)

// ============ COMPONENT ============

export const PaymentSuccessCard: React.FC<PaymentSuccessCardProps> = ({
    premiumAmount,
    payment,
    receiptInfo,
    showRetry,
    onRetry,
    isRetrying,
}) => {
    const { t } = useTranslation()
    const [showContent, setShowContent] = useState(false)

    useEffect(() => {
        const timer = setTimeout(() => setShowContent(true), 400)
        return () => clearTimeout(timer)
    }, [])

    // Prefer server-confirmed receipt data, fallback to client-side payment data
    const displayAmount =
        (receiptInfo?.amount ?? 0) > 0 ? receiptInfo!.amount : premiumAmount

    // e.g. "Cheque — State Bank of India" or just "NEFT"
    const instrumentLabel = receiptInfo?.instrument
        ? INSTRUMENT_LABELS[receiptInfo.instrument] || receiptInfo.instrument
        : payment?.paymentMethod
          ? t(`payment.methods.${payment.paymentMethod}.label`)
          : null
    const displayInstrument =
        instrumentLabel && receiptInfo?.bankName
            ? `${instrumentLabel} — ${receiptInfo.bankName}`
            : instrumentLabel

    const formatDate = (dateStr: string) => {
        const d = new Date(dateStr)
        return isNaN(d.getTime())
            ? dateStr
            : d.toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
              })
    }
    const displayDate = receiptInfo?.effectiveDate
        ? formatDate(receiptInfo.effectiveDate)
        : formatDate(new Date().toISOString())

    const displayTransactionId =
        receiptInfo?.instrumentNo || payment?.transactionId

    const displayReceiptId = receiptInfo?.receiptId

    return (
        <div className="relative max-w-lg mx-auto">
            {/* Confetti — only on clean success (no pending retry) */}
            {!showRetry && (
                <div className="absolute inset-0 pointer-events-none overflow-hidden">
                    {Array.from({ length: 14 }).map((_, i) => (
                        <ConfettiParticle
                            key={i}
                            delay={Math.random() * 0.4}
                            left={Math.random() * 100}
                            color={CONFETTI_COLORS[i % CONFETTI_COLORS.length]}
                        />
                    ))}
                </div>
            )}

            {/* ── Main Card ── */}
            <div
                className={`relative transition-all duration-500 ${
                    showContent
                        ? 'opacity-100 translate-y-0'
                        : 'opacity-0 translate-y-4'
                }`}
            >
                {/* Subtle gradient border */}
                <div className="absolute -inset-px bg-gradient-to-b from-emerald-400/60 via-emerald-300/20 to-transparent rounded-2xl dark:from-emerald-500/40 dark:via-emerald-400/10" />

                <div className="relative bg-white dark:bg-slate-800 rounded-2xl overflow-hidden shadow-sm">
                    {/* ── Header: Success + Amount ── */}
                    <div className="relative bg-gradient-to-br from-emerald-500 via-green-500 to-teal-600 dark:from-emerald-600 dark:via-green-600 dark:to-teal-700 px-6 pt-5 pb-5 text-white overflow-hidden">
                        {/* Decorative circles */}
                        <div className="absolute -top-10 -right-10 w-28 h-28 rounded-full bg-white/8" />
                        <div className="absolute -bottom-8 -left-8 w-24 h-24 rounded-full bg-white/5" />

                        <div className="relative">
                            {/* Success indicator row */}
                            <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                    <div className="w-7 h-7 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm animate-check">
                                        <Check
                                            className="w-4 h-4"
                                            strokeWidth={3}
                                        />
                                    </div>
                                    <p className="text-sm font-bold tracking-tight ">
                                        {t(
                                            'payment.paymentSuccess',
                                            'Payment Successful'
                                        )}
                                    </p>
                                    <Sparkles className="w-3.5 h-3.5 text-yellow-300/80" />
                                </div>
                                <div className="px-2.5 py-1 bg-white/20 rounded-full backdrop-blur-sm">
                                    <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider">
                                        <CheckCircle className="w-3 h-3" />
                                        {t('payment.paid', 'Paid')}
                                    </span>
                                </div>
                            </div>

                            {/* Amount — the hero number */}
                            <p className="text-3xl sm:text-4xl font-bold tracking-tight ">
                                {formatCurrency(displayAmount)}
                            </p>
                            <p className="text-emerald-100 text-xs mt-1">
                                {t(
                                    'payment.premiumPaid',
                                    'Premium paid successfully'
                                )}
                            </p>
                        </div>
                    </div>

                    {/* ── Detail Rows — server-confirmed data ── */}
                    <div className="px-6 py-1">
                        {/* Receipt ID — server confirmed */}
                        {displayReceiptId && (
                            <InfoRow
                                icon={<FileText className="w-3.5 h-3.5" />}
                                label={t('payment.receiptId', 'Receipt ID')}
                                value={displayReceiptId}
                            />
                        )}

                        {/* Payment Method / Instrument */}
                        {displayInstrument && (
                            <InfoRow
                                icon={<CreditCard className="w-3.5 h-3.5" />}
                                label={t(
                                    'payment.paymentMethod',
                                    'Payment Method'
                                )}
                                value={displayInstrument}
                            />
                        )}

                        {/* Transaction / Instrument No */}
                        {displayTransactionId && (
                            <InfoRow
                                icon={<Hash className="w-3.5 h-3.5" />}
                                label={t(
                                    'payment.referenceNo',
                                    'Reference No.'
                                )}
                                value={displayTransactionId}
                            />
                        )}

                        {/* Payment Date */}
                        <InfoRow
                            icon={<Calendar className="w-3.5 h-3.5" />}
                            label={t('payment.paymentDate', 'Payment Date')}
                            value={displayDate}
                        />
                    </div>
                </div>
            </div>

            {/* ── Policy Issuance Pending ── */}
            {showRetry && (
                <div
                    className={`mt-3 transition-all duration-500 delay-200 ${
                        showContent
                            ? 'opacity-100 translate-y-0'
                            : 'opacity-0 translate-y-3'
                    }`}
                >
                    <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50 rounded-xl overflow-hidden">
                        <div className="h-0.5 bg-gradient-to-r from-amber-400 via-orange-400 to-amber-400" />
                        <div className="px-5 py-4">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                                <div className="flex items-start gap-3 flex-1 min-w-0">
                                    <div className="shrink-0 mt-0.5 p-1.5 rounded-lg bg-amber-100 dark:bg-amber-900/40">
                                        <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-1.5">
                                            <p className="text-sm font-semibold text-amber-800 dark:text-amber-200">
                                                {t(
                                                    'payment.policyPendingTitle',
                                                    'Policy Issuance Pending'
                                                )}
                                            </p>
                                            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                                        </div>
                                        <p className="text-xs text-amber-700/70 dark:text-amber-300/60 mt-0.5">
                                            {t(
                                                'payment.policyPendingDescription',
                                                'Payment recorded successfully. Click retry to complete policy issuance.'
                                            )}
                                        </p>
                                    </div>
                                </div>
                                <Button
                                    variant="warning"
                                    size="sm"
                                    onClick={onRetry}
                                    loading={isRetrying}
                                    disabled={isRetrying}
                                    className="shrink-0 sm:self-center !text-white"
                                >
                                    <span className="inline-flex items-center gap-1.5">
                                        {t(
                                            'payment.retryPolicyIssuance',
                                            'Retry Policy Issuance'
                                        )}
                                        {!isRetrying && (
                                            <RefreshCw className="w-3.5 h-3.5" />
                                        )}
                                    </span>
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
