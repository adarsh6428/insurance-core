/**
 * PayoutDetail - Payout Detail View
 * Design: Premium fintech aesthetic with refined typography and elegant card designs
 */
import { clsx } from 'clsx'
import {
    ArrowLeft,
    FileText,
    AlertTriangle,
    RefreshCw,
    User,
    Wallet,
    Building2,
    CreditCard,
    Banknote,
    Calendar,
    Hash,
    Loader2,
    CheckCircle,
    XCircle,
    PauseCircle,
    Send,
    ArrowUpRight,
    Landmark,
    ArrowLeftRight,
    ShieldCheck,
    ShieldX,
    ShieldQuestion,
    Clock,
    BadgeCheck,
    CircleDollarSign,
    Sparkles,
    MessageSquare,
} from 'lucide-react'
import { useState } from 'react'

import CommentSection from '@/components/CommentSection'
import { ActionResultModal } from '@/components/ui/ActionResultModal'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/form-inputs'
import InformationSidebar from '@/components/ui/InformationSidebar'
import { Modal } from '@/components/ui/Modal'
import { formatCurrency } from '@/constants/currency'
import { ReferenceDetailsCard } from '@/modules/banking/components'
import { PAYOUT_ACTION_CODES } from '@modules/banking/services/payoutService'

import {
    usePayoutDetail,
    type BankDetailsWithVerification,
} from './usePayoutDetail'

// Source type display config with refined colors
const SOURCE_TYPE_CONFIG: Record<
    string,
    {
        label: string
        labelKey: string
        icon: React.ReactNode
        gradient: string
        bgClass: string
    }
> = {
    RFND: {
        label: 'Refund',
        labelKey: 'payoutDetail.sourceType.refund',
        icon: <ArrowUpRight className="w-4 h-4" />,
        gradient: 'from-emerald-500 to-teal-600',
        bgClass:
            'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300',
    },
    SUSP: {
        label: 'Suspense',
        labelKey: 'payoutDetail.sourceType.suspense',
        icon: <PauseCircle className="w-4 h-4" />,
        gradient: 'from-amber-500 to-orange-600',
        bgClass:
            'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300',
    },
    CANC: {
        label: 'Cancellation',
        labelKey: 'payoutDetail.sourceType.cancellation',
        icon: <XCircle className="w-4 h-4" />,
        gradient: 'from-rose-500 to-pink-600',
        bgClass:
            'bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-300',
    },
    NGEN: {
        label: 'Negotiation',
        labelKey: 'payoutDetail.sourceType.negotiation',
        icon: <Banknote className="w-4 h-4" />,
        gradient: 'from-primary-500 to-primary-700',
        bgClass:
            'bg-primary-50 dark:bg-slate-700 text-primary-700 dark:text-primary-300',
    },
    CLAI: {
        label: 'Claim',
        labelKey: 'payoutDetail.sourceType.claim',
        icon: <FileText className="w-4 h-4" />,
        gradient: 'from-blue-500 to-indigo-600',
        bgClass:
            'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300',
    },
    COMM: {
        label: 'Commission',
        labelKey: 'payoutDetail.sourceType.commission',
        icon: <Wallet className="w-4 h-4" />,
        gradient: 'from-purple-500 to-violet-600',
        bgClass:
            'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300',
    },
    REIN: {
        label: 'Reinsurance',
        labelKey: 'payoutDetail.sourceType.reinsurance',
        icon: <Building2 className="w-4 h-4" />,
        gradient: 'from-indigo-500 to-blue-600',
        bgClass:
            'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-300',
    },
    ACLO: {
        label: 'Account Closure',
        labelKey: 'payoutDetail.sourceType.accountClosure',
        icon: <CreditCard className="w-4 h-4" />,
        gradient: 'from-slate-500 to-slate-700',
        bgClass:
            'bg-slate-100 dark:bg-slate-700/50 text-slate-700 dark:text-slate-300',
    },
}

// Payment method display config
const PAYMENT_METHOD_CONFIG: Record<
    string,
    {
        label: string
        labelKey: string
        icon: React.ReactNode
        description: string
        descriptionKey: string
        color: string
    }
> = {
    BTS: {
        label: 'Back to Source',
        labelKey: 'payoutDetail.paymentMethod.backToSource',
        icon: <ArrowLeftRight className="w-5 h-5" />,
        description: 'Payment will be returned to the original source',
        descriptionKey: 'payoutDetail.paymentMethod.backToSourceDesc',
        color: 'text-violet-600 dark:text-violet-400',
    },
    NEFT: {
        label: 'NEFT Transfer',
        labelKey: 'payoutDetail.paymentMethod.neft',
        icon: <Landmark className="w-5 h-5" />,
        description: 'National Electronic Funds Transfer',
        descriptionKey: 'payoutDetail.paymentMethod.neftDesc',
        color: 'text-primary-600 dark:text-primary-400',
    },
    RTGS: {
        label: 'RTGS Transfer',
        labelKey: 'payoutDetail.paymentMethod.rtgs',
        icon: <Landmark className="w-5 h-5" />,
        description: 'Real Time Gross Settlement',
        descriptionKey: 'payoutDetail.paymentMethod.rtgsDesc',
        color: 'text-primary-600 dark:text-primary-400',
    },
    IMPS: {
        label: 'IMPS Transfer',
        labelKey: 'payoutDetail.paymentMethod.imps',
        icon: <Landmark className="w-5 h-5" />,
        description: 'Immediate Payment Service',
        descriptionKey: 'payoutDetail.paymentMethod.impsDesc',
        color: 'text-primary-600 dark:text-primary-400',
    },
    DIRD: {
        label: 'Direct Debit',
        labelKey: 'payoutDetail.paymentMethod.directDebit',
        icon: <Landmark className="w-5 h-5" />,
        description: 'Direct bank debit transfer',
        descriptionKey: 'payoutDetail.paymentMethod.directDebitDesc',
        color: 'text-primary-600 dark:text-primary-400',
    },
    SWFT: {
        label: 'SWIFT Transfer',
        labelKey: 'payoutDetail.paymentMethod.swift',
        icon: <Landmark className="w-5 h-5" />,
        description: 'International wire transfer',
        descriptionKey: 'payoutDetail.paymentMethod.swiftDesc',
        color: 'text-cyan-600 dark:text-cyan-400',
    },
    CHEQ: {
        label: 'Cheque Payment',
        labelKey: 'payoutDetail.paymentMethod.cheque',
        icon: <CreditCard className="w-5 h-5" />,
        description: 'Physical cheque payment',
        descriptionKey: 'payoutDetail.paymentMethod.chequeDesc',
        color: 'text-slate-600 dark:text-slate-400',
    },
}

// Bank transfer methods that require bank details display
const BANK_TRANSFER_METHODS = ['NEFT', 'RTGS', 'IMPS', 'DIRD', 'SWFT', 'CHEQ']

// Verification status display config with refined styling
const VERIFICATION_STATUS_CONFIG: Record<
    string,
    {
        label: string
        labelKey: string
        icon: React.ReactNode
        variant: 'success' | 'danger' | 'warning' | 'default'
        ringClass: string
    }
> = {
    VERIFIED: {
        label: 'Verified',
        labelKey: 'payoutDetail.verificationStatus.verified',
        icon: <BadgeCheck className="w-4 h-4" />,
        variant: 'success',
        ringClass: 'ring-emerald-500/30',
    },
    FAILED: {
        label: 'Failed',
        labelKey: 'payoutDetail.verificationStatus.failed',
        icon: <ShieldX className="w-4 h-4" />,
        variant: 'danger',
        ringClass: 'ring-rose-500/30',
    },
    PENDING: {
        label: 'Pending',
        labelKey: 'payoutDetail.verificationStatus.pending',
        icon: <Clock className="w-4 h-4" />,
        variant: 'warning',
        ringClass: 'ring-amber-500/30',
    },
    NOT_VERIFIED: {
        label: 'Not Verified',
        labelKey: 'payoutDetail.verificationStatus.notVerified',
        icon: <ShieldQuestion className="w-4 h-4" />,
        variant: 'default',
        ringClass: 'ring-slate-500/30',
    },
}

// Get action button variant based on action code
const getActionButtonVariant = (actionCode: string) => {
    if (actionCode === PAYOUT_ACTION_CODES.APPROVE) return 'primary'
    if (actionCode === PAYOUT_ACTION_CODES.REJECT) return 'danger'
    if (actionCode === PAYOUT_ACTION_CODES.HOLD) return 'warning'
    return 'outline'
}

// Get action icon based on action code
const getActionIcon = (actionCode: string) => {
    if (actionCode === PAYOUT_ACTION_CODES.APPROVE)
        return <CheckCircle className="w-4 h-4" />
    if (actionCode === PAYOUT_ACTION_CODES.REJECT)
        return <XCircle className="w-4 h-4" />
    if (actionCode === PAYOUT_ACTION_CODES.HOLD)
        return <PauseCircle className="w-4 h-4" />
    if (actionCode.startsWith('REF')) return <Send className="w-4 h-4" />
    return <ArrowUpRight className="w-4 h-4" />
}

// Refined info item component with elegant typography
const InfoItem: React.FC<{
    icon?: React.ReactNode
    label: string
    value: React.ReactNode
    className?: string
    variant?: 'default' | 'highlight'
}> = ({ icon, label, value, className, variant = 'default' }) => (
    <div className={clsx('group', className)}>
        <div className="flex items-center gap-1.5 text-xs uppercase tracking-wider font-medium text-slate-400 dark:text-slate-500 mb-1">
            {icon && <span className="opacity-60">{icon}</span>}
            <span>{label}</span>
        </div>
        <div
            className={clsx(
                'text-sm font-semibold transition-colors',
                variant === 'highlight'
                    ? 'text-primary-700 dark:text-primary-300'
                    : 'text-slate-800 dark:text-slate-100'
            )}
        >
            {value || (
                <span className="text-slate-300 dark:text-slate-600">-</span>
            )}
        </div>
    </div>
)

// Premium section card component with refined glass effect
const SectionCard: React.FC<{
    icon: React.ReactNode
    title: string
    subtitle?: string
    children: React.ReactNode
    className?: string
    variant?: 'default' | 'highlight' | 'glass'
    headerAction?: React.ReactNode
}> = ({
    icon,
    title,
    subtitle,
    children,
    className,
    variant = 'default',
    headerAction,
}) => (
    <div
        className={clsx(
            'relative overflow-hidden rounded-2xl transition-all duration-300',
            variant === 'highlight' && [
                'bg-linear-to-br from-primary-50-80 via-white to-secondary-50-30',
                'dark:from-slate-800 dark:via-slate-800 dark:to-slate-800',
                'ring-1 ring-primary-200-50 dark:ring-slate-700',
            ],
            variant === 'glass' && [
                'bg-white/70 dark:bg-slate-800/70',
                'backdrop-blur-xl',
                'ring-1 ring-white/50 dark:ring-slate-700/50',
            ],
            variant === 'default' && [
                'bg-white dark:bg-slate-800',
                'ring-1 ring-slate-200/80 dark:ring-slate-700/50',
            ],
            'shadow-xs hover:shadow-md dark:shadow-none',
            className
        )}
    >
        {/* Subtle gradient overlay for depth */}
        <div className="absolute inset-0 bg-linear-to-br from-transparent via-transparent to-slate-50/50 dark:to-slate-900/30 pointer-events-none" />

        <div className="relative p-5 border-b border-slate-100/80 dark:border-slate-700/50">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                    <div
                        className={clsx(
                            'w-10 h-10 rounded-xl flex items-center justify-center',
                            'bg-linear-to-br shadow-xs',
                            variant === 'highlight'
                                ? 'from-primary-500 to-primary-600 text-white shadow-primary-500-25'
                                : 'from-slate-100 to-slate-200 dark:from-slate-700 dark:to-slate-600 text-slate-600 dark:text-slate-300'
                        )}
                    >
                        {icon}
                    </div>
                    <div>
                        <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100 font-display tracking-tight">
                            {title}
                        </h3>
                        {subtitle && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {subtitle}
                            </p>
                        )}
                    </div>
                </div>
                {headerAction}
            </div>
        </div>
        <div className="relative p-5">{children}</div>
    </div>
)

// Elegant loading skeleton with shimmer effect
const DetailSkeleton: React.FC = () => (
    <div className="space-y-6">
        {/* Header skeleton */}
        <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-slate-800 p-6 ring-1 ring-slate-200/80 dark:ring-slate-700/50">
            <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-slate-200 dark:bg-slate-700 animate-pulse" />
                <div className="flex-1 space-y-3">
                    <div className="h-8 w-48 bg-slate-200 dark:bg-slate-700 rounded-lg animate-pulse" />
                    <div className="h-4 w-64 bg-slate-100 dark:bg-slate-700/50 rounded animate-pulse" />
                </div>
            </div>
            {/* Shimmer effect */}
            <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-linear-to-r from-transparent via-white/20 to-transparent" />
        </div>

        {/* Content grid skeleton */}
        <div className="grid xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2 space-y-6 min-w-0">
                <div className="h-80 bg-white dark:bg-slate-800 rounded-2xl ring-1 ring-slate-200/80 dark:ring-slate-700/50 animate-pulse relative overflow-hidden">
                    <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-linear-to-r from-transparent via-white/20 to-transparent" />
                </div>
                <div className="h-48 bg-white dark:bg-slate-800 rounded-2xl ring-1 ring-slate-200/80 dark:ring-slate-700/50 animate-pulse relative overflow-hidden">
                    <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-linear-to-r from-transparent via-white/20 to-transparent" />
                </div>
            </div>
            <div className="space-y-6">
                <div className="h-64 bg-linear-to-br from-primary-600 to-primary-800 rounded-2xl animate-pulse" />
                <div className="h-40 bg-white dark:bg-slate-800 rounded-2xl ring-1 ring-slate-200/80 dark:ring-slate-700/50 animate-pulse" />
            </div>
        </div>
    </div>
)

// Bank account card with refined design
const BankAccountCard: React.FC<{
    bank: BankDetailsWithVerification
    index: number
    totalBanks: number
    isVerifying: boolean
    onVerify: () => void
    readOnly?: boolean
    t: (key: string, fallback: string) => string
}> = ({
    bank,
    index,
    totalBanks,
    isVerifying,
    onVerify,
    readOnly = false,
    t,
}) => {
    const pennyDrop = bank.pennydropdetails
    const verificationStatus = bank.verificationStatus || 'NOT_VERIFIED'
    const statusConfig =
        VERIFICATION_STATUS_CONFIG[verificationStatus] ||
        VERIFICATION_STATUS_CONFIG.NOT_VERIFIED
    const isVerified = verificationStatus === 'VERIFIED'
    const isFailed = verificationStatus === 'FAILED'

    return (
        <div
            className={clsx(
                'group relative p-5 rounded-xl transition-all duration-300 overflow-hidden',
                // Card background based on status
                isVerified &&
                    'bg-linear-to-br from-emerald-50/80 via-white to-emerald-50/40 dark:from-emerald-900/20 dark:via-slate-800 dark:to-emerald-900/10',
                isFailed &&
                    'bg-linear-to-br from-rose-50/60 via-white to-rose-50/30 dark:from-rose-900/15 dark:via-slate-800 dark:to-rose-900/10',
                !isVerified &&
                    !isFailed &&
                    'bg-linear-to-br from-white to-slate-50/50 dark:from-slate-800 dark:to-slate-800/50',
                // Ring styling based on status
                isVerified &&
                    'ring-2 ring-emerald-300/60 dark:ring-emerald-700/40',
                isFailed && 'ring-2 ring-rose-300/60 dark:ring-rose-700/40',
                !isVerified &&
                    !isFailed &&
                    'ring-1 ring-slate-200/60 dark:ring-slate-700/40',
                'hover:ring-primary-300-50 dark:hover:ring-slate-600',
                'hover:shadow-lg',
                isVerified && 'hover:shadow-emerald-500/10',
                isFailed && 'hover:shadow-rose-500/10',
                !isVerified && !isFailed && 'hover:shadow-primary-500-5'
            )}
        >
            {/* Decorative corner accent with optional sparkle */}
            <div
                className={clsx(
                    'absolute top-0 right-0 w-20 h-20 rounded-xl pointer-events-none',
                    isVerified &&
                        'bg-linear-to-bl from-emerald-400/15 to-transparent',
                    isFailed &&
                        'bg-linear-to-bl from-rose-400/15 to-transparent',
                    !isVerified &&
                        !isFailed &&
                        'bg-linear-to-bl from-primary-500-5 to-transparent'
                )}
            >
                {/* Verified sparkle - positioned in corner of gradient area */}
                {isVerified && (
                    <Sparkles className="absolute top-1.5 right-1.5 w-4 h-4 text-emerald-500/60 dark:text-emerald-400/60" />
                )}
            </div>

            {/* Header with bank name and verification status */}
            <div className="flex items-start justify-between gap-4 mb-5">
                <div className="flex items-center gap-3">
                    <div
                        className={clsx(
                            'w-10 h-10 rounded-xl flex items-center justify-center',
                            isVerified &&
                                'bg-linear-to-br from-emerald-200 to-emerald-100 dark:from-emerald-800/40 dark:to-emerald-900/30',
                            isFailed &&
                                'bg-linear-to-br from-rose-200 to-rose-100 dark:from-rose-800/40 dark:to-rose-900/30',
                            !isVerified &&
                                !isFailed &&
                                'bg-linear-to-br from-primary-100 to-primary-50 dark:from-slate-700 dark:to-slate-800'
                        )}
                    >
                        <Landmark
                            className={clsx(
                                'w-5 h-5',
                                isVerified &&
                                    'text-emerald-600 dark:text-emerald-400',
                                isFailed && 'text-rose-600 dark:text-rose-400',
                                !isVerified &&
                                    !isFailed &&
                                    'text-primary-600 dark:text-primary-400'
                            )}
                        />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                {bank.bankname ||
                                    t(
                                        'payoutDetail.bankAccount',
                                        'Bank Account'
                                    )}
                                {totalBanks > 1 && (
                                    <span className="text-slate-400 dark:text-slate-500 ml-1">
                                        #{index + 1}
                                    </span>
                                )}
                            </h4>
                            {bank.isprimary && (
                                <span className="px-1.5 py-0.5 text-2xs font-semibold uppercase tracking-wider bg-primary-100 dark:bg-slate-700 text-primary-700 dark:text-primary-300 rounded">
                                    {t('payoutDetail.primary', 'Primary')}
                                </span>
                            )}
                        </div>
                        {bank.branchname && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {bank.branchname}
                            </p>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {/* Verification badge */}
                    <div
                        className={clsx(
                            'flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ring-2',
                            statusConfig.ringClass,
                            verificationStatus === 'VERIFIED' &&
                                'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300',
                            verificationStatus === 'FAILED' &&
                                'bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300',
                            verificationStatus === 'PENDING' &&
                                'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300',
                            verificationStatus === 'NOT_VERIFIED' &&
                                'bg-slate-100 dark:bg-slate-700/50 text-slate-600 dark:text-slate-400'
                        )}
                    >
                        {statusConfig.icon}
                        <span>
                            {t(statusConfig.labelKey, statusConfig.label)}
                        </span>
                    </div>

                    {/* Verify button - hidden in view mode */}
                    {!readOnly && (
                        <Button
                            variant="ghost"
                            size="xs"
                            onClick={onVerify}
                            loading={isVerifying}
                            disabled={isVerifying}
                            className={clsx(
                                'text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-slate-700',
                                'opacity-0 group-hover:opacity-100 transition-opacity'
                            )}
                        >
                            <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                            {verificationStatus === 'VERIFIED'
                                ? t('payoutDetail.reverify', 'Re-verify')
                                : t('payoutDetail.verifyBank', 'Verify')}
                        </Button>
                    )}
                </div>
            </div>

            {/* Account details grid with refined styling */}
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
                <InfoItem
                    label={t('payoutDetail.accountNumber', 'Account Number')}
                    value={bank.accountnumber}
                    variant="highlight"
                />
                <InfoItem
                    label={t('payoutDetail.ifscCode', 'IFSC Code')}
                    value={bank.ifsccode?.toUpperCase()}
                />
                {bank.swiftcode && (
                    <InfoItem
                        label={t('payoutDetail.swiftCode', 'SWIFT Code')}
                        value={bank.swiftcode?.toUpperCase()}
                    />
                )}
                {bank.micrno && (
                    <InfoItem
                        label={t('payoutDetail.micrCode', 'MICR Code')}
                        value={bank.micrno}
                    />
                )}
                {bank.accounttype && (
                    <InfoItem
                        label={t('payoutDetail.accountType', 'Account Type')}
                        value={bank.accounttype}
                    />
                )}
            </div>

            {/* Penny drop verification details */}
            {pennyDrop &&
                (pennyDrop.accountholdername ||
                    pennyDrop.dateofexecution ||
                    pennyDrop.referenceid) && (
                    <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-700/50">
                        <div className="flex items-center gap-2 mb-4">
                            <div className="w-6 h-6 rounded-md bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                                <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            </div>
                            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                                {t(
                                    'payoutDetail.verificationDetails',
                                    'Verification Details'
                                )}
                            </span>
                        </div>
                        <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
                            {pennyDrop.accountholdername && (
                                <InfoItem
                                    label={t(
                                        'payoutDetail.accountHolderName',
                                        'Account Holder'
                                    )}
                                    value={pennyDrop.accountholdername}
                                />
                            )}
                            {pennyDrop.dateofexecution && (
                                <InfoItem
                                    label={t(
                                        'payoutDetail.verifiedOn',
                                        'Verified On'
                                    )}
                                    value={pennyDrop.dateofexecution}
                                />
                            )}
                            {pennyDrop.referenceid && (
                                <InfoItem
                                    label={t(
                                        'payoutDetail.referenceId',
                                        'Reference ID'
                                    )}
                                    value={pennyDrop.referenceid}
                                />
                            )}
                        </div>
                        {pennyDrop.remarks && (
                            <div className="mt-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-700/30">
                                <p className="text-xs text-slate-600 dark:text-slate-400">
                                    {pennyDrop.remarks}
                                </p>
                            </div>
                        )}
                    </div>
                )}
        </div>
    )
}

export const PayoutDetail: React.FC = () => {
    const [isCommentSidebarOpen, setIsCommentSidebarOpen] = useState(false)
    const {
        navigate,
        goBack,
        payoutId,
        payoutData,
        payeeDetails,
        amountSplit,
        approvalStatusInfo,
        paymentStatusInfo,
        allowedActions,
        isDecrypting,
        isLoading,
        isError,
        error,
        isFetching,
        refetch,
        isExecutingAction,
        showActionResult,
        actionResultType,
        showActionModal,
        selectedAction,
        actionRemarks,
        setActionRemarks,
        canTakeAction,
        openActionModal,
        closeActionModal,
        submitAction,
        handleActionResultClose,
        verifyBankAccount,
        verifyingBankIndex,
        isViewMode,
        t,
    } = usePayoutDetail()

    // Show loading while decrypting URL
    if (isDecrypting || isLoading) {
        return (
            <div className="max-w-7xl mx-auto">
                <DetailSkeleton />
            </div>
        )
    }

    // Handle invalid URL parameter
    if (!payoutId) {
        return (
            <div className="max-w-7xl mx-auto space-y-6 animate-fade-in-stable">
                <div className="flex items-center gap-4">
                    <button
                        onClick={goBack}
                        className={clsx(
                            'w-11 h-11 rounded-xl flex items-center justify-center',
                            'bg-white dark:bg-slate-800',
                            'ring-1 ring-slate-200 dark:ring-slate-700',
                            'text-slate-600 dark:text-slate-400',
                            'hover:bg-slate-50 dark:hover:bg-slate-700',
                            'transition-all duration-200'
                        )}
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 font-display">
                        {t('payoutDetail.invalidUrl', 'Invalid Payout URL')}
                    </h1>
                </div>

                <div
                    className={clsx(
                        'relative overflow-hidden rounded-2xl p-12 text-center',
                        'bg-linear-to-br from-amber-50 via-white to-orange-50/50',
                        'dark:from-slate-800 dark:via-slate-800 dark:to-amber-950/20',
                        'ring-1 ring-amber-200/60 dark:ring-amber-800/30'
                    )}
                >
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(251,191,36,0.1),transparent_50%)] dark:bg-[radial-gradient(circle_at_30%_20%,rgba(251,191,36,0.15),transparent_50%)] pointer-events-none" />
                    <div className="relative">
                        <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-linear-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-xl shadow-amber-500/30">
                            <AlertTriangle className="w-10 h-10 text-white" />
                        </div>
                        <h3 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-2 font-display">
                            {t(
                                'payoutDetail.invalidUrlTitle',
                                'Invalid or Expired Link'
                            )}
                        </h3>
                        <p className="text-slate-600 dark:text-slate-400 text-sm mb-8 max-w-md mx-auto">
                            {t(
                                'payoutDetail.invalidUrlMessage',
                                'The payout link is invalid or has expired.'
                            )}
                        </p>
                        <Button
                            onClick={() => navigate('/banking/payouts')}
                            icon={<ArrowLeft className="w-4 h-4" />}
                        >
                            {t('payoutDetail.goToPayouts', 'Go to Payouts')}
                        </Button>
                    </div>
                </div>
            </div>
        )
    }

    // Error state
    if (isError) {
        return (
            <div className="max-w-7xl mx-auto space-y-6 animate-fade-in-stable">
                <div className="flex items-center gap-4">
                    <button
                        onClick={goBack}
                        className={clsx(
                            'w-11 h-11 rounded-xl flex items-center justify-center',
                            'bg-white dark:bg-slate-800',
                            'ring-1 ring-slate-200 dark:ring-slate-700',
                            'text-slate-600 dark:text-slate-400',
                            'hover:bg-slate-50 dark:hover:bg-slate-700',
                            'transition-all duration-200'
                        )}
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 font-display">
                        {t('common.error', 'Error')}
                    </h1>
                </div>

                <div
                    className={clsx(
                        'relative overflow-hidden rounded-2xl p-12 text-center',
                        'bg-linear-to-br from-rose-50 via-white to-pink-50/50',
                        'dark:from-slate-800 dark:via-slate-800 dark:to-rose-950/20',
                        'ring-1 ring-rose-200/60 dark:ring-rose-800/30'
                    )}
                >
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(244,63,94,0.1),transparent_50%)] dark:bg-[radial-gradient(circle_at_70%_20%,rgba(244,63,94,0.15),transparent_50%)] pointer-events-none" />
                    <div className="relative">
                        <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-linear-to-br from-rose-400 to-pink-500 flex items-center justify-center shadow-xl shadow-rose-500/30">
                            <AlertTriangle className="w-10 h-10 text-white" />
                        </div>
                        <h3 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-2 font-display">
                            {t(
                                'payoutDetail.loadError',
                                'Failed to load payout details'
                            )}
                        </h3>
                        <p className="text-slate-600 dark:text-slate-400 text-sm mb-8 max-w-md mx-auto">
                            {error?.message ||
                                t('common.tryAgain', 'Please try again')}
                        </p>
                        <Button
                            onClick={() => refetch()}
                            icon={<RefreshCw className="w-4 h-4" />}
                        >
                            {t('common.retry', 'Retry')}
                        </Button>
                    </div>
                </div>
            </div>
        )
    }

    if (!payoutData) return null

    const sourceConfig = SOURCE_TYPE_CONFIG[payoutData.payoutsource || ''] || {
        label: payoutData.payoutsource,
        labelKey: '',
        icon: <Banknote className="w-4 h-4" />,
        gradient: 'from-slate-500 to-slate-700',
        bgClass:
            'bg-slate-100 dark:bg-slate-700/50 text-slate-700 dark:text-slate-300',
    }

    // Get payment method config
    const paymentMethodCode = payeeDetails?.paymentMethod || ''
    const paymentMethodConfig = PAYMENT_METHOD_CONFIG[paymentMethodCode] || {
        label: paymentMethodCode || 'Unknown',
        labelKey: '',
        icon: <CreditCard className="w-5 h-5" />,
        description: 'Payment method',
        descriptionKey: '',
        color: 'text-slate-600 dark:text-slate-400',
    }
    const isBankTransfer = BANK_TRANSFER_METHODS.includes(paymentMethodCode)

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-fade-in-stable">
            {/* Premium Header */}
            <div
                className={clsx(
                    'relative overflow-hidden rounded-2xl',
                    'bg-linear-to-br from-white via-slate-50/30 to-white',
                    'dark:from-slate-800 dark:via-slate-800/80 dark:to-slate-900',
                    'ring-1 ring-slate-200/60 dark:ring-slate-700/50',
                    'shadow-lg shadow-slate-200/50 dark:shadow-none'
                )}
            >
                {/* Decorative gradient accent line */}
                <div
                    className={clsx(
                        'absolute top-0 inset-x-0 h-1 bg-linear-to-r',
                        sourceConfig.gradient
                    )}
                />

                {/* Subtle background patterns */}
                <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute -top-24 -right-24 w-48 h-48 bg-linear-to-br from-secondary-400-10 to-transparent rounded-full blur-3xl" />
                    <div className="absolute -bottom-12 -left-12 w-32 h-32 bg-linear-to-tr from-primary-400-10 to-transparent rounded-full blur-2xl" />
                </div>

                <div className="relative p-6 lg:p-8">
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
                        <div className="flex items-start gap-4">
                            {/* Back button */}
                            <button
                                onClick={goBack}
                                className={clsx(
                                    'w-11 h-11 rounded-xl flex items-center justify-center shrink-0',
                                    'bg-white dark:bg-slate-700/80',
                                    'ring-1 ring-slate-200/80 dark:ring-slate-600/50',
                                    'text-slate-500 dark:text-slate-400',
                                    'hover:bg-slate-50 dark:hover:bg-slate-600',
                                    'hover:text-slate-700 dark:hover:text-slate-200',
                                    'shadow-xs hover:shadow-md',
                                    'transition-all duration-200'
                                )}
                            >
                                <ArrowLeft className="w-5 h-5" />
                            </button>

                            <div className="min-w-0 space-y-3">
                                {/* Title row */}
                                <div className="flex items-center gap-3 flex-wrap">
                                    <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                        {payoutData.payoutid}
                                    </h1>
                                    {approvalStatusInfo && (
                                        <Badge
                                            variant={
                                                approvalStatusInfo.variant as
                                                    | 'default'
                                                    | 'success'
                                                    | 'warning'
                                                    | 'danger'
                                                    | 'info'
                                            }
                                            size="md"
                                        >
                                            {approvalStatusInfo.label}
                                        </Badge>
                                    )}
                                    {paymentStatusInfo &&
                                        paymentStatusInfo.label !==
                                            'Not Applicable' && (
                                            <Badge
                                                variant={
                                                    paymentStatusInfo.variant as
                                                        | 'default'
                                                        | 'success'
                                                        | 'warning'
                                                        | 'danger'
                                                        | 'info'
                                                }
                                                size="md"
                                            >
                                                {paymentStatusInfo.label}
                                            </Badge>
                                        )}
                                    {/* Refresh indicator */}
                                    <div
                                        className={clsx(
                                            'flex items-center gap-2 transition-all duration-300',
                                            isFetching
                                                ? 'opacity-100 translate-x-0'
                                                : 'opacity-0 -translate-x-2 pointer-events-none'
                                        )}
                                    >
                                        <Loader2 className="w-4 h-4 animate-spin text-primary-500" />
                                        <span className="text-xs font-medium text-primary-600 dark:text-primary-400">
                                            {t(
                                                'common.refreshing',
                                                'Refreshing...'
                                            )}
                                        </span>
                                    </div>
                                </div>

                                {/* Metadata row */}
                                <div className="flex items-center gap-2 flex-wrap text-sm">
                                    {/* Source type badge */}
                                    <span
                                        className={clsx(
                                            'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium',
                                            sourceConfig.bgClass
                                        )}
                                    >
                                        {sourceConfig.icon}
                                        {t(
                                            sourceConfig.labelKey,
                                            sourceConfig.label
                                        )}
                                    </span>

                                    <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />

                                    <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                        <Calendar className="w-3.5 h-3.5" />
                                        {payoutData.effectivedate}
                                    </span>

                                    {payeeDetails && (
                                        <>
                                            <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                            <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                                <User className="w-3.5 h-3.5" />
                                                {payeeDetails.name}
                                            </span>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Action buttons - Two row layout */}
                        <div className="flex flex-col gap-3">
                            {/* Top row: Utility actions */}
                            <div className="flex items-center justify-end gap-2">
                                {/* Comment button */}
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    icon={<MessageSquare className="w-4 h-4" />}
                                    onClick={() =>
                                        setIsCommentSidebarOpen(true)
                                    }
                                >
                                    {isViewMode
                                        ? t(
                                              'payoutDetail.viewComments',
                                              'View Comments'
                                          )
                                        : t(
                                              'payoutDetail.addComment',
                                              'Add Comment'
                                          )}
                                </Button>
                            </div>

                            {/* Bottom row: Workflow actions - separated into subtle and prominent */}
                            {canTakeAction && allowedActions.length > 0 && (
                                <div className="flex items-center justify-end gap-2 flex-wrap">
                                    {/* Referral/Send back actions (ghost - subtle) */}
                                    {allowedActions
                                        .filter(
                                            (a) =>
                                                a.actioncode.startsWith(
                                                    'REF'
                                                ) ||
                                                a.actioncode === 'SNBK' ||
                                                a.actioncode === 'REAS'
                                        )
                                        .map((action) => (
                                            <Button
                                                key={action.actioncode}
                                                variant="ghost"
                                                size="sm"
                                                icon={getActionIcon(
                                                    action.actioncode
                                                )}
                                                onClick={() =>
                                                    openActionModal(action)
                                                }
                                                disabled={isExecutingAction}
                                                loading={isExecutingAction}
                                            >
                                                {action.actionname}
                                            </Button>
                                        ))}

                                    {/* Final actions (Hold, Reject, Approve - prominent) */}
                                    {allowedActions
                                        .filter(
                                            (a) =>
                                                !a.actioncode.startsWith(
                                                    'REF'
                                                ) &&
                                                a.actioncode !== 'SNBK' &&
                                                a.actioncode !== 'REAS'
                                        )
                                        .map((action) => (
                                            <Button
                                                key={action.actioncode}
                                                variant={getActionButtonVariant(
                                                    action.actioncode
                                                )}
                                                size="sm"
                                                icon={getActionIcon(
                                                    action.actioncode
                                                )}
                                                onClick={() =>
                                                    openActionModal(action)
                                                }
                                                disabled={isExecutingAction}
                                                loading={isExecutingAction}
                                            >
                                                {action.actionname}
                                            </Button>
                                        ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content Grid */}
            <div className="grid xl:grid-cols-3 gap-6">
                {/* Main Content - Left Column */}
                <div className="xl:col-span-2 space-y-6 min-w-0">
                    {/* Payment Destination Section */}
                    <SectionCard
                        icon={<Send className="w-5 h-5" />}
                        title={t(
                            'payoutDetail.paymentDestination',
                            'Payment Destination'
                        )}
                        subtitle={t(
                            paymentMethodConfig.descriptionKey,
                            paymentMethodConfig.description
                        )}
                        variant="highlight"
                        headerAction={
                            <div
                                className={clsx(
                                    'flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold',
                                    paymentMethodConfig.color,
                                    'bg-white/60 dark:bg-slate-700/60 ring-1 ring-current/20'
                                )}
                            >
                                {paymentMethodConfig.icon}
                                {t(
                                    paymentMethodConfig.labelKey,
                                    paymentMethodConfig.label
                                )}
                            </div>
                        }
                    >
                        <div className="space-y-4">
                            {/* Back to Source message */}
                            {paymentMethodCode === 'BTS' && (
                                <div className="flex items-start gap-3 p-4 rounded-xl bg-violet-50 dark:bg-violet-900/20 ring-1 ring-violet-200/50 dark:ring-violet-800/30">
                                    <div className="w-8 h-8 rounded-lg bg-violet-100 dark:bg-violet-800/40 flex items-center justify-center shrink-0">
                                        <ArrowLeftRight className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-violet-900 dark:text-violet-100">
                                            {t(
                                                'payoutDetail.backToSourceTitle',
                                                'Return to Original Source'
                                            )}
                                        </p>
                                        <p className="text-xs text-violet-600 dark:text-violet-400 mt-0.5">
                                            {t(
                                                'payoutDetail.backToSourceInfo',
                                                'Funds will be returned to the original payment source'
                                            )}
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* Bank Details for Bank Transfer Methods */}
                            {isBankTransfer &&
                                payeeDetails &&
                                payeeDetails.bankDetails.length > 0 && (
                                    <div className="space-y-4">
                                        {payeeDetails.bankDetails.map(
                                            (
                                                bank: BankDetailsWithVerification,
                                                idx: number
                                            ) => (
                                                <BankAccountCard
                                                    key={idx}
                                                    bank={bank}
                                                    index={idx}
                                                    totalBanks={
                                                        payeeDetails.bankDetails
                                                            .length
                                                    }
                                                    isVerifying={
                                                        verifyingBankIndex ===
                                                        idx
                                                    }
                                                    onVerify={() =>
                                                        verifyBankAccount(idx)
                                                    }
                                                    readOnly={isViewMode}
                                                    t={t}
                                                />
                                            )
                                        )}
                                    </div>
                                )}

                            {/* No bank details message */}
                            {isBankTransfer &&
                                (!payeeDetails ||
                                    payeeDetails.bankDetails.length === 0) && (
                                    <div className="text-center py-10">
                                        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-100 dark:bg-slate-700/50 flex items-center justify-center">
                                            <Landmark className="w-8 h-8 text-slate-300 dark:text-slate-600" />
                                        </div>
                                        <p className="text-sm text-slate-500 dark:text-slate-400">
                                            {t(
                                                'payoutDetail.noBankDetails',
                                                'No bank details available'
                                            )}
                                        </p>
                                    </div>
                                )}
                        </div>
                    </SectionCard>

                    {/* Payee Details */}
                    {payeeDetails && (
                        <SectionCard
                            icon={<User className="w-5 h-5" />}
                            title={t(
                                'payoutDetail.payeeDetails',
                                'Payee Details'
                            )}
                            subtitle={t(
                                'payoutDetail.payeeDetailsSubtitle',
                                'Beneficiary information'
                            )}
                        >
                            <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
                                <InfoItem
                                    icon={<User className="w-3.5 h-3.5" />}
                                    label={t(
                                        'payoutDetail.payeeName',
                                        'Payee Name'
                                    )}
                                    value={payeeDetails.name}
                                    variant="highlight"
                                />
                                <InfoItem
                                    icon={<Hash className="w-3.5 h-3.5" />}
                                    label={t(
                                        'payoutDetail.payeeId',
                                        'Payee ID'
                                    )}
                                    value={payeeDetails.id}
                                />
                                <InfoItem
                                    icon={
                                        <CreditCard className="w-3.5 h-3.5" />
                                    }
                                    label={t(
                                        'payoutDetail.payeeType',
                                        'Payee Type'
                                    )}
                                    value={payeeDetails.type}
                                />
                            </div>
                        </SectionCard>
                    )}
                </div>

                {/* Sidebar - Right Column */}
                <div className="xl:sticky xl:top-20 xl:self-start space-y-6">
                    {/* Premium Amount Summary Card */}
                    <div
                        className={clsx(
                            'relative overflow-hidden rounded-2xl',
                            'bg-linear-to-br from-primary-600 via-primary-700 to-primary-900',
                            'dark:from-primary-700 dark:via-primary-800 dark:to-primary-950',
                            'shadow-xl shadow-primary-500-25 dark:shadow-slate-900/50'
                        )}
                    >
                        {/* Decorative elements */}
                        <div className="absolute inset-0 pointer-events-none">
                            {/* Dot pattern */}
                            <div
                                className="absolute inset-0 opacity-[0.07]"
                                style={{
                                    backgroundImage:
                                        'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
                                    backgroundSize: '20px 20px',
                                }}
                            />
                            {/* Gradient orbs */}
                            <div className="absolute -top-12 -right-12 w-32 h-32 bg-secondary-400-20 rounded-full blur-2xl" />
                            <div className="absolute -bottom-8 -left-8 w-24 h-24 bg-white/10 rounded-full blur-xl" />
                        </div>

                        <div className="relative p-6">
                            {/* Header */}
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center ring-1 ring-white/30">
                                    <CircleDollarSign className="w-6 h-6 text-white" />
                                </div>
                                <div>
                                    <h3 className="text-base font-semibold text-white font-display">
                                        {t(
                                            'payoutDetail.amountSummary',
                                            'Amount Summary'
                                        )}
                                    </h3>
                                    <p className="text-xs text-white/60">
                                        {payoutData.currencycode || 'INR'}
                                    </p>
                                </div>
                            </div>

                            {/* Main amount */}
                            <div className="mb-6">
                                <div className="text-xs uppercase tracking-wider text-white/50 mb-2">
                                    {t(
                                        'payoutDetail.payoutAmount',
                                        'Payout Amount'
                                    )}
                                </div>
                                <div className="text-3xl sm:text-4xl font-bold text-white font-display tracking-tight">
                                    {formatCurrency(
                                        payoutData.payoutamount || 0
                                    )}
                                </div>
                            </div>

                            {/* Amount split breakdown (if available) */}
                            {amountSplit && (
                                <>
                                    <div className="space-y-3 py-4 border-y border-white/20">
                                        {amountSplit.entries.map(
                                            ({ key, amount }) => (
                                                <div
                                                    key={key}
                                                    className="flex justify-between items-center text-sm"
                                                >
                                                    <span className="text-white/70 capitalize">
                                                        {key}
                                                    </span>
                                                    <span className="text-white/90 font-medium">
                                                        {formatCurrency(amount)}
                                                    </span>
                                                </div>
                                            )
                                        )}
                                    </div>

                                    <div className="mt-4 flex justify-between items-center">
                                        <span className="text-white font-medium">
                                            {t(
                                                'payoutDetail.splitTotal',
                                                'Split Total'
                                            )}
                                        </span>
                                        <span className="text-2xl font-bold text-secondary-300 font-display">
                                            {formatCurrency(amountSplit.total)}
                                        </span>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Quick Info Card */}
                    <SectionCard
                        icon={<Sparkles className="w-5 h-5" />}
                        title={t('payoutDetail.quickInfo', 'Quick Info')}
                        variant="glass"
                    >
                        <div className="space-y-4">
                            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700/50">
                                <span className="text-sm text-slate-500 dark:text-slate-400">
                                    {t('payoutDetail.currency', 'Currency')}
                                </span>
                                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                    {payoutData.currencycode || 'INR'}
                                </span>
                            </div>
                            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700/50">
                                <span className="text-sm text-slate-500 dark:text-slate-400">
                                    {t(
                                        'payoutDetail.effectiveDate',
                                        'Effective Date'
                                    )}
                                </span>
                                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                    {payoutData.effectivedate}
                                </span>
                            </div>
                            {payoutData.lob && (
                                <div className="flex items-center justify-between py-2">
                                    <span className="text-sm text-slate-500 dark:text-slate-400">
                                        {t('payoutDetail.lob', 'LOB')}
                                    </span>
                                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                        {payoutData.lob}
                                    </span>
                                </div>
                            )}
                        </div>
                    </SectionCard>

                    {/* Reference Details */}
                    <ReferenceDetailsCard
                        referenceData={payoutData.referenceid}
                    />
                </div>
            </div>

            {/* Action Confirmation Modal */}
            <Modal
                isOpen={showActionModal}
                onClose={closeActionModal}
                title={
                    selectedAction?.actionname ||
                    t('payoutDetail.confirmAction', 'Confirm Action')
                }
                size="sm"
            >
                <div className="space-y-5">
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                        {t(
                            'payoutDetail.actionConfirmMessage',
                            'Are you sure you want to {{action}} this payout?',
                            {
                                action:
                                    selectedAction?.actionname?.toLowerCase() ||
                                    'process',
                            }
                        )}
                    </p>

                    <Textarea
                        label={`${t('payoutDetail.remarks', 'Remarks')} (${t('common.optional', 'Optional')})`}
                        value={actionRemarks}
                        onChange={(e) => setActionRemarks(e.target.value)}
                        placeholder={t(
                            'payoutDetail.remarksPlaceholder',
                            'Enter any remarks...'
                        )}
                        rows={4}
                        inputClassName="resize-none"
                    />

                    <div className="flex gap-3 pt-2">
                        <Button
                            variant="outline"
                            className="flex-1"
                            onClick={closeActionModal}
                            disabled={isExecutingAction}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant={getActionButtonVariant(
                                selectedAction?.actioncode || ''
                            )}
                            className="flex-1"
                            onClick={submitAction}
                            loading={isExecutingAction}
                            disabled={isExecutingAction}
                        >
                            {t('common.confirm', 'Confirm')}
                        </Button>
                    </div>
                </div>
            </Modal>

            {/* Action Result Modal */}
            <ActionResultModal
                isOpen={showActionResult}
                resultType={actionResultType}
                onClose={handleActionResultClose}
            />

            {/* Comments Sidebar */}
            <InformationSidebar
                isOpen={isCommentSidebarOpen}
                onClose={() => setIsCommentSidebarOpen(false)}
                title={t('payoutDetail.comments', 'Comments')}
                headerIcon={<MessageSquare className="w-4 h-4" />}
            >
                <CommentSection
                    filterParam={{ payoutid: payoutId || undefined }}
                    readOnly={isViewMode}
                />
            </InformationSidebar>
        </div>
    )
}

export default PayoutDetail
