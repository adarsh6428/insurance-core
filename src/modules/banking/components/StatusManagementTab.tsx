/**
 * StatusManagementTab - Unified status management component
 * Used across Receipt, Cash Deposit, Bank Guarantee, and Credit Line detail pages
 *
 * Supports two modes:
 * - Simple: Fixed statuses (ACTV, INACTV, CLSD) without transition matrix
 * - Complex: Dynamic statuses from transition matrix with reason/effective date
 */
import {
    Settings,
    Waypoints,
    Calendar,
    User,
    CheckCircle2,
    XCircle,
    Clock,
    AlertTriangle,
    Save,
    Loader2,
    Lock,
    TrendingUp,
} from 'lucide-react'
import React, { useState, useCallback, useMemo } from 'react'

import { Select, Input } from '@/components/ui'
import { useFeedback } from '@/components/ui/feedback'
import { useTranslation } from '@/context/LanguageContext'
import { feedbackModal } from '@/store/feedbackModalStore'
import { logger } from '@/utils/logger'

// Types
export type SimpleStatus = 'ACTV' | 'INACTV' | 'CLSD'

export interface StatusDetail {
    updateddate?: string
    reason?: string
    updatedby?: string | null
    executionstatus?: string
    sequence?: number
    status?: string
}

/** Array of status detail entries (each entry has a 'status' field) */
export type StatusDetailsArray = StatusDetail[]

/** Accepts both old dictionary format and new array format for backward compatibility */
export type StatusDetailsMap = StatusDetailsArray | Record<string, StatusDetail>

export type StatusTransitionMatrix = Record<
    string,
    Record<string, (string | null)[]>
>

/** Normalize statusDetails from either array or dictionary format into sorted entries */
export function normalizeStatusDetails(
    statusDetails: StatusDetailsMap | undefined
): { status: string; detail: StatusDetail }[] {
    if (!statusDetails) return []

    let entries: { status: string; detail: StatusDetail }[]

    if (Array.isArray(statusDetails)) {
        // New array format: [{ status: "APPR", sequence: 1, ... }]
        entries = statusDetails.map((entry) => ({
            status: entry.status || '',
            detail: entry,
        }))
    } else {
        // Legacy dictionary format: { "APPR": { sequence: 1, ... } }
        entries = Object.entries(statusDetails).map(([status, detail]) => ({
            status,
            detail,
        }))
    }

    return entries.sort((a, b) => {
        const seqA = a.detail?.sequence
        const seqB = b.detail?.sequence
        if (typeof seqA === 'number' && typeof seqB === 'number')
            return seqA - seqB
        const dateA = a.detail?.updateddate
        const dateB = b.detail?.updateddate
        if (dateA && dateB)
            return new Date(dateA).getTime() - new Date(dateB).getTime()
        return 0
    })
}

interface StatusOption {
    value: string
    label: string
}

/** Dual-status card configuration (for payout: approval + payment) */
export interface StatusCard {
    /** Title for this status card */
    title: string
    /** Subtitle for this status card */
    subtitle?: string
    /** Current status value */
    currentStatus: string
    /** Status details history */
    statusDetails?: StatusDetailsMap
    /** Custom status color getter */
    getStatusColor?: (status: string) => {
        bg: string
        text: string
        darkBg: string
        darkText: string
    }
    /** Custom status label getter */
    getStatusLabel?: (status: string) => string
    /** Terminal statuses for this card (endpoints - no further transitions) */
    terminalStatuses?: string[]
    /** Failure statuses for this card (shown in red/rose styling). If not provided, falls back to terminalStatuses */
    failureStatuses?: string[]
    /** Success statuses for this card (shown in green/emerald styling even when active) */
    successStatuses?: string[]
    /** Icon for the card header */
    icon?: React.ReactNode
}

interface StatusManagementTabProps {
    /** Current status of the instrument */
    currentStatus: string
    /** Status details history */
    statusDetails?: StatusDetailsMap
    /** Start date for "Since" display */
    startDate?: string
    /** Instrument type for display purposes */
    instrumentType:
        | 'receipt'
        | 'cashdeposit'
        | 'bankguarantee'
        | 'creditline'
        | 'payout'

    // Complex mode props (for Receipt)
    /** Status transition matrix - if provided, enables complex mode */
    transitionMatrix?: StatusTransitionMatrix
    /** Instrument code for looking up transitions (e.g., 'CASH', 'CHEQUE') */
    instrumentCode?: string
    /** Negative statuses that require a reason */
    negativeStatuses?: string[]
    /** Reason options for negative status updates */
    reasonOptions?: StatusOption[]
    /** Whether effective date is required */
    requiresEffectiveDate?: boolean

    // Callbacks
    /** Called when status update is submitted */
    onStatusUpdate?: (params: {
        status: string
        effectiveDate?: string
        reason?: string
    }) => Promise<void>

    /** Custom status color getter (optional) */
    getStatusColor?: (status: string) => {
        bg: string
        text: string
        darkBg: string
        darkText: string
    }

    /** Custom status label getter (optional) */
    getStatusLabel?: (status: string) => string

    /** Statuses to exclude from the transition buttons */
    excludeStatuses?: string[]
    /** Show Close Account section below Update Status */
    showCloseAccount?: boolean
    /** Callback when Close Account is clicked */
    onCloseAccountClick?: () => void

    // Multi-status mode (for payout: approval + payment cards, or any N status cards)
    /** If provided, renders read-only status timeline cards in a grid */
    statusCards?: StatusCard[]
}

// Default status colors
const defaultStatusColors: Record<
    string,
    { bg: string; text: string; darkBg: string; darkText: string }
> = {
    ACTV: {
        bg: 'bg-emerald-100',
        text: 'text-emerald-700',
        darkBg: 'dark:bg-emerald-900/30',
        darkText: 'dark:text-emerald-400',
    },
    INACTV: {
        bg: 'bg-amber-100',
        text: 'text-amber-700',
        darkBg: 'dark:bg-amber-900/30',
        darkText: 'dark:text-amber-400',
    },
    CLSD: {
        bg: 'bg-slate-100',
        text: 'text-slate-700',
        darkBg: 'dark:bg-slate-700',
        darkText: 'dark:text-slate-300',
    },
    // Receipt statuses
    RLSD: {
        bg: 'bg-emerald-100',
        text: 'text-emerald-700',
        darkBg: 'dark:bg-emerald-900/30',
        darkText: 'dark:text-emerald-400',
    },
    SUBM: {
        bg: 'bg-blue-100',
        text: 'text-blue-700',
        darkBg: 'dark:bg-blue-900/30',
        darkText: 'dark:text-blue-400',
    },
    ACPT: {
        bg: 'bg-emerald-100',
        text: 'text-emerald-700',
        darkBg: 'dark:bg-emerald-900/30',
        darkText: 'dark:text-emerald-400',
    },
    DEPS: {
        bg: 'bg-violet-100',
        text: 'text-violet-700',
        darkBg: 'dark:bg-violet-900/30',
        darkText: 'dark:text-violet-400',
    },
    BNCD: {
        bg: 'bg-rose-100',
        text: 'text-rose-700',
        darkBg: 'dark:bg-rose-900/30',
        darkText: 'dark:text-rose-400',
    },
    CNCL: {
        bg: 'bg-slate-100',
        text: 'text-slate-700',
        darkBg: 'dark:bg-slate-700',
        darkText: 'dark:text-slate-300',
    },
    REJT: {
        bg: 'bg-rose-100',
        text: 'text-rose-700',
        darkBg: 'dark:bg-rose-900/30',
        darkText: 'dark:text-rose-400',
    },
    REIS: {
        bg: 'bg-amber-100',
        text: 'text-amber-700',
        darkBg: 'dark:bg-amber-900/30',
        darkText: 'dark:text-amber-400',
    },
    REVR: {
        bg: 'bg-blue-100',
        text: 'text-blue-700',
        darkBg: 'dark:bg-blue-900/30',
        darkText: 'dark:text-blue-400',
    },
}

// Terminal/failure statuses for special styling
const terminalStatuses = ['CNCL', 'REJT', 'BNCD', 'REIS', 'CLSD']

// Simple mode fixed statuses
const simpleStatuses: SimpleStatus[] = ['ACTV', 'INACTV', 'CLSD']

// Status Badge Component
const StatusBadge: React.FC<{
    status: string
    getColor?: (status: string) => {
        bg: string
        text: string
        darkBg: string
        darkText: string
    }
    getLabel?: (status: string) => string
    instrumentType: string
}> = ({ status, getColor, getLabel, instrumentType }) => {
    const { t } = useTranslation()
    const colors =
        getColor?.(status) ||
        defaultStatusColors[status] ||
        defaultStatusColors.ACTV
    const label =
        getLabel?.(status) ||
        t(
            `finance.${instrumentType === 'receipt' ? 'receiptStatuses' : 'instrumentStatuses'}.${status}`,
            status
        )

    return (
        <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${colors.bg} ${colors.text} ${colors.darkBg} ${colors.darkText}`}
        >
            {status === 'ACTV' && <CheckCircle2 className="w-3.5 h-3.5" />}
            {status === 'INACTV' && <Clock className="w-3.5 h-3.5" />}
            {status === 'CLSD' && <XCircle className="w-3.5 h-3.5" />}
            {status === 'RLSD' && <CheckCircle2 className="w-3.5 h-3.5" />}
            {status === 'SUBM' && <Clock className="w-3.5 h-3.5" />}
            {status === 'ACPT' && <CheckCircle2 className="w-3.5 h-3.5" />}
            {(status === 'BNCD' || status === 'CNCL' || status === 'REJT') && (
                <XCircle className="w-3.5 h-3.5" />
            )}
            {(status === 'REIS' || status === 'REVR') && (
                <AlertTriangle className="w-3.5 h-3.5" />
            )}
            {label}
        </span>
    )
}

export const StatusManagementTab: React.FC<StatusManagementTabProps> = ({
    currentStatus,
    statusDetails,
    startDate,
    instrumentType,
    transitionMatrix,
    instrumentCode,
    negativeStatuses = [],
    reasonOptions = [],
    requiresEffectiveDate = false,
    onStatusUpdate,
    getStatusColor,
    getStatusLabel,
    excludeStatuses = [],
    showCloseAccount = false,
    onCloseAccountClick,
    statusCards,
}) => {
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedback()

    // Local state
    const [selectedStatus, setSelectedStatus] = useState<string>('')
    const [statusEffectiveDate, setStatusEffectiveDate] = useState<string>(
        () => new Date().toISOString().split('T')[0]
    )
    const [statusReason, setStatusReason] = useState<string>('')
    const [isUpdating, setIsUpdating] = useState(false)

    // Determine mode: complex (with transition matrix) or simple
    const isComplexMode = !!transitionMatrix && !!instrumentCode

    // Check if last status entry has incomplete execution (not CMPL) - disable status change
    const isExecutionInProgress = useMemo(() => {
        const sorted = normalizeStatusDetails(statusDetails)
        if (sorted.length === 0) return false
        const lastEntry = sorted[sorted.length - 1]
        return !!(
            lastEntry?.detail?.executionstatus &&
            lastEntry.detail.executionstatus !== 'CMPL'
        )
    }, [statusDetails])

    // Get available statuses
    const availableStatuses = useMemo(() => {
        if (isComplexMode && transitionMatrix && instrumentCode) {
            const transitions = transitionMatrix[instrumentCode]
            if (!transitions) return []
            const allowedStatuses = transitions[currentStatus] || []
            return allowedStatuses.filter(
                (s): s is string => s !== null && !excludeStatuses.includes(s)
            )
        }
        // Simple mode: return all statuses except current and excluded
        return simpleStatuses.filter(
            (s) => s !== currentStatus && !excludeStatuses.includes(s)
        )
    }, [
        isComplexMode,
        transitionMatrix,
        instrumentCode,
        currentStatus,
        excludeStatuses,
    ])

    // Check if selected status requires reason
    const requiresReason = useMemo(() => {
        return negativeStatuses.includes(selectedStatus)
    }, [negativeStatuses, selectedStatus])

    // Sort status entries for timeline
    const sortedStatusEntries = useMemo(() => {
        return normalizeStatusDetails(statusDetails)
    }, [statusDetails])

    // Handle status update
    const handleStatusUpdate = useCallback(async () => {
        if (!selectedStatus) return

        // Validate reason if required
        if (requiresReason && !statusReason) {
            showError(
                t(
                    'receipts.reasonRequired',
                    'Please select a reason for this status'
                )
            )
            return
        }

        // Validate effective date if required
        if (requiresEffectiveDate && !statusEffectiveDate) {
            showError(
                t('common.effectiveDateRequired', 'Effective date is required')
            )
            return
        }

        setIsUpdating(true)
        try {
            await onStatusUpdate?.({
                status: selectedStatus,
                effectiveDate: requiresEffectiveDate
                    ? statusEffectiveDate
                    : undefined,
                reason: requiresReason ? statusReason : undefined,
            })
            setSelectedStatus('')
            setStatusReason('')
            showSuccess(
                t('common.statusUpdated', 'Status updated successfully')
            )
        } catch (error) {
            logger.error(
                'StatusManagementTab',
                'Failed to update status:',
                error
            )
            feedbackModal.apiError(error, {
                title: t('common.statusError', 'Status Update Failed'),
                message: t(
                    'common.statusErrorDesc',
                    'Failed to update status. Please try again.'
                ),
            })
        } finally {
            setIsUpdating(false)
        }
    }, [
        selectedStatus,
        statusReason,
        statusEffectiveDate,
        requiresReason,
        requiresEffectiveDate,
        onStatusUpdate,
        showSuccess,
        showError,
        t,
    ])

    // Get translation key prefix based on instrument type
    const statusTranslationKey =
        instrumentType === 'receipt'
            ? 'finance.receiptStatuses'
            : 'finance.instrumentStatuses'

    // ===== Multi-status card mode (e.g., payout: approval + payment) =====
    if (statusCards && statusCards.length > 0) {
        return (
            <div
                className={`grid grid-cols-1 ${statusCards.length >= 2 ? 'lg:grid-cols-2' : ''} gap-6`}
            >
                {statusCards.map((card, cardIdx) => {
                    const cardFailureStatuses =
                        card.failureStatuses ||
                        card.terminalStatuses ||
                        terminalStatuses
                    const cardSuccessStatuses = card.successStatuses || []
                    const cardEntries = normalizeStatusDetails(
                        card.statusDetails
                    )

                    return (
                        <div
                            key={cardIdx}
                            className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]"
                        >
                            <div
                                className={`absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent ${cardIdx === 0 ? 'via-primary-400-40' : 'via-secondary-400-40'} to-transparent pointer-events-none`}
                            />
                            <div className="p-5 sm:p-6">
                                {/* Header with inline current status */}
                                <div className="flex items-center gap-3.5 mb-5">
                                    <div
                                        className={`w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br ${cardIdx === 0 ? 'from-primary-50 to-primary-100 dark:from-slate-700 dark:to-slate-800 border-primary-100 text-primary-600 dark:text-primary-400' : 'from-secondary-50 to-secondary-100-50 dark:from-slate-700 dark:to-slate-800 border-secondary-100-50 text-secondary-600 dark:text-secondary-400'} border dark:border-slate-600 shadow-xs`}
                                    >
                                        {card.icon ||
                                            (cardIdx === 0 ? (
                                                <Settings className="w-5 h-5" />
                                            ) : (
                                                <Waypoints className="w-5 h-5" />
                                            ))}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-3">
                                            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display truncate">
                                                {card.title}
                                            </h3>
                                            {card.currentStatus && (
                                                <StatusBadge
                                                    status={card.currentStatus}
                                                    getColor={
                                                        card.getStatusColor
                                                    }
                                                    getLabel={
                                                        card.getStatusLabel
                                                    }
                                                    instrumentType={
                                                        instrumentType
                                                    }
                                                />
                                            )}
                                        </div>
                                        {card.subtitle && (
                                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                                {card.subtitle}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* Timeline */}
                                <div className="space-y-0">
                                    {cardEntries.length === 0 ? (
                                        <div className="text-center py-12 rounded-xl bg-slate-50/50 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700">
                                            <Clock className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                                {t(
                                                    'finance.noStatusHistory',
                                                    'No status history available'
                                                )}
                                            </p>
                                        </div>
                                    ) : (
                                        cardEntries.map(
                                            (
                                                {
                                                    status: statusKey,
                                                    detail: statusDetail,
                                                },
                                                idx,
                                                arr
                                            ) => {
                                                const isCompleted =
                                                    statusDetail?.executionstatus ===
                                                    'CMPL'
                                                const isInProgress =
                                                    statusDetail?.executionstatus &&
                                                    statusDetail.executionstatus !==
                                                        'CMPL'
                                                const isActive =
                                                    card.currentStatus ===
                                                    statusKey
                                                const isFailure =
                                                    cardFailureStatuses.includes(
                                                        statusKey
                                                    )
                                                const isSuccess =
                                                    cardSuccessStatuses.includes(
                                                        statusKey
                                                    )
                                                const isLast =
                                                    idx === arr.length - 1
                                                const label =
                                                    card.getStatusLabel?.(
                                                        statusKey
                                                    ) || statusKey

                                                return (
                                                    <div
                                                        key={`${statusKey}-${idx}`}
                                                        className="relative flex gap-4"
                                                    >
                                                        <div className="flex flex-col items-center">
                                                            <div
                                                                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 z-10 transition-all duration-300 ${
                                                                    isActive
                                                                        ? isFailure
                                                                            ? 'bg-linear-to-br from-rose-500 to-rose-600 text-white shadow-lg shadow-rose-500/30 ring-4 ring-rose-500/20'
                                                                            : isSuccess
                                                                              ? 'bg-linear-to-br from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-500/30 ring-4 ring-emerald-500/20'
                                                                              : 'bg-linear-to-br from-primary-500 to-primary-600 text-white shadow-lg shadow-primary-500/30 ring-4 ring-primary-500/20'
                                                                        : isCompleted
                                                                          ? 'bg-linear-to-br from-emerald-500 to-emerald-600 text-white shadow-md shadow-emerald-500/20'
                                                                          : 'bg-slate-100 dark:bg-slate-700 text-slate-400 dark:text-slate-500'
                                                                }`}
                                                            >
                                                                {isCompleted ? (
                                                                    isFailure ? (
                                                                        <XCircle className="w-5 h-5" />
                                                                    ) : (
                                                                        <CheckCircle2 className="w-5 h-5" />
                                                                    )
                                                                ) : (
                                                                    <span className="text-sm font-bold">
                                                                        {idx +
                                                                            1}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            {!isLast && (
                                                                <div
                                                                    className={`w-0.5 flex-1 min-h-[24px] transition-colors ${isCompleted ? 'bg-emerald-400' : 'bg-slate-200 dark:bg-slate-700'}`}
                                                                />
                                                            )}
                                                        </div>
                                                        <div
                                                            className={`flex-1 pb-6 ${isLast ? 'pb-0' : ''}`}
                                                        >
                                                            <div
                                                                className={`p-4 rounded-xl transition-all duration-300 ${
                                                                    isActive
                                                                        ? isFailure
                                                                            ? 'bg-linear-to-br from-rose-50 to-rose-100/50 dark:from-rose-900/20 dark:to-slate-800 border border-rose-200 dark:border-rose-800/50'
                                                                            : isSuccess
                                                                              ? 'bg-linear-to-br from-emerald-50 to-emerald-100/50 dark:from-emerald-900/20 dark:to-slate-800 border border-emerald-200 dark:border-emerald-800/50'
                                                                              : 'bg-linear-to-br from-primary-50 to-primary-100/50 dark:from-primary-900/20 dark:to-slate-800 border border-primary-200 dark:border-primary-800/50'
                                                                        : 'bg-slate-50/80 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/50'
                                                                }`}
                                                            >
                                                                <div className="flex items-start justify-between flex-wrap gap-2 sm:gap-3">
                                                                    <p
                                                                        className={`text-sm font-semibold ${
                                                                            isActive
                                                                                ? isFailure
                                                                                    ? 'text-rose-700 dark:text-rose-400'
                                                                                    : isSuccess
                                                                                      ? 'text-emerald-700 dark:text-emerald-400'
                                                                                      : 'text-primary-700 dark:text-primary-400'
                                                                                : isCompleted
                                                                                  ? 'text-emerald-700 dark:text-emerald-400'
                                                                                  : 'text-slate-600 dark:text-slate-400'
                                                                        }`}
                                                                    >
                                                                        {label}
                                                                    </p>
                                                                    {statusDetail?.updateddate && (
                                                                        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/80 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-700/50">
                                                                            <Calendar className="w-3 h-3 text-slate-400" />
                                                                            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                                                                                {new Date(
                                                                                    statusDetail.updateddate
                                                                                ).toLocaleDateString(
                                                                                    'en-IN',
                                                                                    {
                                                                                        day: '2-digit',
                                                                                        month: 'short',
                                                                                        year: 'numeric',
                                                                                    }
                                                                                )}
                                                                            </span>
                                                                        </div>
                                                                    )}
                                                                </div>

                                                                {isInProgress && (
                                                                    <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                                                                        <Clock className="w-3 h-3" />
                                                                        {t(
                                                                            'finance.executionInProgress',
                                                                            'Processing'
                                                                        )}
                                                                    </div>
                                                                )}

                                                                {(statusDetail?.reason ||
                                                                    statusDetail?.updatedby) && (
                                                                    <div className="mt-3 pt-3 border-t border-slate-200/50 dark:border-slate-700/50 space-y-2">
                                                                        {statusDetail.reason && (
                                                                            <div className="flex items-start gap-2">
                                                                                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 mt-0.5 shrink-0" />
                                                                                <p className="text-xs text-slate-600 dark:text-slate-300">
                                                                                    {
                                                                                        statusDetail.reason
                                                                                    }
                                                                                </p>
                                                                            </div>
                                                                        )}
                                                                        {statusDetail.updatedby && (
                                                                            <div className="flex items-center gap-2">
                                                                                <User className="w-3.5 h-3.5 text-slate-400" />
                                                                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                                                                    {t(
                                                                                        'common.by',
                                                                                        'By'
                                                                                    )}{' '}
                                                                                    {
                                                                                        statusDetail.updatedby
                                                                                    }
                                                                                </span>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                )
                                            }
                                        )
                                    )}
                                </div>
                            </div>
                        </div>
                    )
                })}
            </div>
        )
    }

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Update Status Card */}
            <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-primary-400-40 to-transparent pointer-events-none" />
                <div className="p-5 sm:p-6">
                    {/* Header */}
                    <div className="flex items-center gap-3.5 mb-5">
                        <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br from-primary-50 to-primary-100 dark:from-slate-700 dark:to-slate-800 border border-primary-100 dark:border-slate-600 shadow-xs text-primary-600 dark:text-primary-400">
                            <Settings className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                {t('common.currentStatus', 'Current Status')}
                            </h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                {t(
                                    'finance.manageStatusSubtitle',
                                    'Manage instrument lifecycle'
                                )}
                            </p>
                        </div>
                    </div>

                    {/* Current Status Display */}
                    <div className="p-4 rounded-xl bg-linear-to-br from-slate-50 to-slate-100/50 dark:from-slate-800 dark:to-slate-900/50 border border-slate-200/80 dark:border-slate-700/80 mb-6">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                            <StatusBadge
                                status={currentStatus}
                                getColor={getStatusColor}
                                getLabel={getStatusLabel}
                                instrumentType={instrumentType}
                            />
                            {startDate && (
                                <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                                    <Calendar className="w-4 h-4" />
                                    <span className="text-sm font-medium">
                                        {t('common.since', 'Since')}{' '}
                                        {new Date(startDate).toLocaleDateString(
                                            'en-IN',
                                            {
                                                day: '2-digit',
                                                month: 'short',
                                                year: 'numeric',
                                            }
                                        )}
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Update Status Section */}
                    <div className="border-t border-slate-100 dark:border-slate-700/50 pt-5">
                        {terminalStatuses.includes(currentStatus) ? (
                            <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                                <Lock className="w-5 h-5 text-slate-400 dark:text-slate-500 shrink-0" />
                                <div>
                                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                        {t(
                                            'finance.statusClosed',
                                            'Account is closed'
                                        )}
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                        {t(
                                            'finance.statusClosedDesc',
                                            'This account has been closed. Status can no longer be changed.'
                                        )}
                                    </p>
                                </div>
                            </div>
                        ) : isExecutionInProgress ? (
                            <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50">
                                <Clock className="w-5 h-5 text-amber-500 dark:text-amber-400 shrink-0" />
                                <div>
                                    <p className="text-sm font-medium text-amber-700 dark:text-amber-300">
                                        {t(
                                            'finance.statusExecutionInProgress',
                                            'Status change in progress'
                                        )}
                                    </p>
                                    <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
                                        {t(
                                            'finance.statusExecutionInProgressDesc',
                                            'A status change is currently being processed. Please wait for it to complete.'
                                        )}
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <>
                                <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
                                    <TrendingUp className="w-4 h-4 text-primary-500" />
                                    {t('common.updateStatus', 'Update Status')}
                                </h4>

                                <div className="space-y-4">
                                    {availableStatuses.length === 0 ? (
                                        <div className="text-center py-8 rounded-xl bg-slate-50/50 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700">
                                            <Lock className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                                {t(
                                                    'finance.noStatusTransitions',
                                                    'No status transitions available'
                                                )}
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="flex flex-wrap gap-2">
                                            {availableStatuses.map((status) => {
                                                const isNegative =
                                                    negativeStatuses.includes(
                                                        status
                                                    )
                                                const isSelected =
                                                    selectedStatus === status
                                                const label =
                                                    getStatusLabel?.(status) ||
                                                    t(
                                                        `${statusTranslationKey}.${status}`,
                                                        status
                                                    )

                                                return (
                                                    <button
                                                        key={status}
                                                        onClick={() => {
                                                            setSelectedStatus(
                                                                status
                                                            )
                                                            setStatusReason('')
                                                        }}
                                                        className={`group relative px-5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                                                            isSelected
                                                                ? isNegative
                                                                    ? 'bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 border-2 border-rose-500 shadow-xs'
                                                                    : 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 border-2 border-primary-500 shadow-xs'
                                                                : 'bg-slate-50 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300 border-2 border-transparent hover:border-slate-300 dark:hover:border-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700'
                                                        }`}
                                                    >
                                                        {label}
                                                        {isNegative &&
                                                            isComplexMode && (
                                                                <span className="ml-1.5 text-2xs text-rose-500 dark:text-rose-400">
                                                                    *
                                                                </span>
                                                            )}
                                                        {isSelected && (
                                                            <span
                                                                className={`absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center ${isNegative ? 'bg-rose-500' : 'bg-primary-500'} text-white shadow-xs`}
                                                            >
                                                                <CheckCircle2 className="w-3 h-3" />
                                                            </span>
                                                        )}
                                                    </button>
                                                )
                                            })}
                                        </div>
                                    )}

                                    {/* Additional fields when status is selected */}
                                    {selectedStatus && (
                                        <div className="space-y-4 pt-2 animate-fade-in">
                                            {/* Effective Date - only in complex mode */}
                                            {requiresEffectiveDate && (
                                                <Input
                                                    type="date"
                                                    label={t(
                                                        'common.effectiveDate',
                                                        'Effective Date'
                                                    )}
                                                    required
                                                    value={statusEffectiveDate}
                                                    onChange={(e) =>
                                                        setStatusEffectiveDate(
                                                            e.target.value
                                                        )
                                                    }
                                                    leftIcon={<Calendar />}
                                                />
                                            )}

                                            {/* Reason dropdown - only for negative statuses */}
                                            {requiresReason &&
                                                reasonOptions.length > 0 && (
                                                    <div className="group">
                                                        <label className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                                                            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                                                            {t(
                                                                'common.reason',
                                                                'Reason'
                                                            )}{' '}
                                                            <span className="text-rose-500">
                                                                *
                                                            </span>
                                                        </label>
                                                        <Select
                                                            value={statusReason}
                                                            onChange={(val) =>
                                                                setStatusReason(
                                                                    val as string
                                                                )
                                                            }
                                                            options={
                                                                reasonOptions
                                                            }
                                                            placeholder={t(
                                                                'common.selectReason',
                                                                'Select reason...'
                                                            )}
                                                        />
                                                    </div>
                                                )}

                                            {/* Submit button */}
                                            <button
                                                onClick={handleStatusUpdate}
                                                disabled={
                                                    isUpdating ||
                                                    (requiresReason &&
                                                        !statusReason) ||
                                                    (requiresEffectiveDate &&
                                                        !statusEffectiveDate)
                                                }
                                                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold rounded-xl bg-linear-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white shadow-lg shadow-primary-500/25 transition-all duration-200 disabled:opacity-50 disabled:shadow-none"
                                            >
                                                {isUpdating ? (
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                ) : (
                                                    <Save className="w-4 h-4" />
                                                )}
                                                {t(
                                                    'common.updateStatus',
                                                    'Update Status'
                                                )}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </div>

                    {/* Close Account Section */}
                    {showCloseAccount && onCloseAccountClick && (
                        <div className="border-t border-slate-100 dark:border-slate-700/50 mt-6 pt-5">
                            <h4 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-2">
                                {t('common.closeAccount', 'Close Account')}
                            </h4>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                                {t(
                                    'finance.closeAccountDesc',
                                    'Close this account and initiate payout of remaining balance.'
                                )}
                            </p>
                            <button
                                onClick={onCloseAccountClick}
                                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border border-rose-300 dark:border-rose-700 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors"
                            >
                                <XCircle className="w-4 h-4" />
                                {t('common.closeAccount', 'Close Account')}
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Status History / Flow Card */}
            <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-secondary-400-40 to-transparent pointer-events-none" />
                <div className="p-5 sm:p-6">
                    {/* Header */}
                    <div className="flex items-center gap-3.5 mb-5">
                        <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br from-secondary-50 to-secondary-100-50 dark:from-slate-700 dark:to-slate-800 border border-secondary-100-50 dark:border-slate-600/50 shadow-xs text-secondary-600 dark:text-secondary-400">
                            <Waypoints className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                {t('finance.statusFlow', 'Status History')}
                            </h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                {t(
                                    'finance.statusFlowSubtitle',
                                    'Instrument lifecycle history'
                                )}
                            </p>
                        </div>
                    </div>

                    {/* Timeline */}
                    <div className="space-y-0">
                        {sortedStatusEntries.length === 0 ? (
                            <div className="text-center py-12 rounded-xl bg-slate-50/50 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700">
                                <Clock className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    {t(
                                        'finance.noStatusHistory',
                                        'No status history available'
                                    )}
                                </p>
                            </div>
                        ) : (
                            sortedStatusEntries.map(
                                (
                                    { status: statusKey, detail: statusDetail },
                                    idx,
                                    arr
                                ) => {
                                    const isCompleted =
                                        statusDetail?.executionstatus === 'CMPL'
                                    const isInProgress =
                                        statusDetail?.executionstatus &&
                                        statusDetail.executionstatus !== 'CMPL'
                                    const isActive = currentStatus === statusKey
                                    const isFailure =
                                        terminalStatuses.includes(statusKey)
                                    const isLast = idx === arr.length - 1
                                    const label =
                                        getStatusLabel?.(statusKey) ||
                                        t(
                                            `${statusTranslationKey}.${statusKey}`,
                                            statusKey
                                        )

                                    return (
                                        <div
                                            key={`${statusKey}-${idx}`}
                                            className="relative flex gap-4"
                                        >
                                            {/* Timeline connector */}
                                            <div className="flex flex-col items-center">
                                                <div
                                                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 z-10 transition-all duration-300 ${
                                                        isActive
                                                            ? isFailure
                                                                ? 'bg-linear-to-br from-rose-500 to-rose-600 text-white shadow-lg shadow-rose-500/30 ring-4 ring-rose-500/20'
                                                                : 'bg-linear-to-br from-primary-500 to-primary-600 text-white shadow-lg shadow-primary-500/30 ring-4 ring-primary-500/20'
                                                            : isCompleted
                                                              ? 'bg-linear-to-br from-emerald-500 to-emerald-600 text-white shadow-md shadow-emerald-500/20'
                                                              : 'bg-slate-100 dark:bg-slate-700 text-slate-400 dark:text-slate-500'
                                                    }`}
                                                >
                                                    {isCompleted ? (
                                                        isFailure ? (
                                                            <XCircle className="w-5 h-5" />
                                                        ) : (
                                                            <CheckCircle2 className="w-5 h-5" />
                                                        )
                                                    ) : (
                                                        <span className="text-sm font-bold">
                                                            {idx + 1}
                                                        </span>
                                                    )}
                                                </div>
                                                {!isLast && (
                                                    <div
                                                        className={`w-0.5 flex-1 min-h-[24px] transition-colors ${isCompleted ? 'bg-emerald-400' : 'bg-slate-200 dark:bg-slate-700'}`}
                                                    />
                                                )}
                                            </div>

                                            {/* Content */}
                                            <div
                                                className={`flex-1 pb-6 ${isLast ? 'pb-0' : ''}`}
                                            >
                                                <div
                                                    className={`p-4 rounded-xl transition-all duration-300 ${
                                                        isActive
                                                            ? isFailure
                                                                ? 'bg-linear-to-br from-rose-50 to-rose-100/50 dark:from-rose-900/20 dark:to-slate-800 border border-rose-200 dark:border-rose-800/50'
                                                                : 'bg-linear-to-br from-primary-50 to-primary-100/50 dark:from-primary-900/20 dark:to-slate-800 border border-primary-200 dark:border-primary-800/50'
                                                            : 'bg-slate-50/80 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/50'
                                                    }`}
                                                >
                                                    <div className="flex items-start justify-between flex-wrap gap-2 sm:gap-3">
                                                        <div className="min-w-0">
                                                            <p
                                                                className={`text-sm font-semibold ${
                                                                    isActive
                                                                        ? isFailure
                                                                            ? 'text-rose-700 dark:text-rose-400'
                                                                            : 'text-primary-700 dark:text-primary-400'
                                                                        : isCompleted
                                                                          ? 'text-emerald-700 dark:text-emerald-400'
                                                                          : 'text-slate-600 dark:text-slate-400'
                                                                }`}
                                                            >
                                                                {label}
                                                            </p>
                                                            {instrumentType ===
                                                                'receipt' && (
                                                                <p className="text-xs text-slate-500 dark:text-slate-500 mt-1">
                                                                    {t(
                                                                        `receipts.statusDesc.${statusKey}`,
                                                                        ''
                                                                    )}
                                                                </p>
                                                            )}
                                                        </div>
                                                        {statusDetail?.updateddate && (
                                                            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/80 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-700/50">
                                                                <Calendar className="w-3 h-3 text-slate-400" />
                                                                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                                                                    {new Date(
                                                                        statusDetail.updateddate
                                                                    ).toLocaleDateString(
                                                                        'en-IN',
                                                                        {
                                                                            day: '2-digit',
                                                                            month: 'short',
                                                                            year: 'numeric',
                                                                        }
                                                                    )}
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {isInProgress && (
                                                        <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                                                            <Clock className="w-3 h-3" />
                                                            {t(
                                                                'finance.executionInProgress',
                                                                'Processing'
                                                            )}
                                                        </div>
                                                    )}

                                                    {(statusDetail?.reason ||
                                                        statusDetail?.updatedby) && (
                                                        <div className="mt-3 pt-3 border-t border-slate-200/50 dark:border-slate-700/50 space-y-2">
                                                            {statusDetail.reason && (
                                                                <div className="flex items-start gap-2">
                                                                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500 mt-0.5 shrink-0" />
                                                                    <p className="text-xs text-slate-600 dark:text-slate-300">
                                                                        {instrumentType ===
                                                                        'receipt'
                                                                            ? t(
                                                                                  `receipts.reasons.${statusDetail.reason}`,
                                                                                  statusDetail.reason
                                                                              )
                                                                            : statusDetail.reason}
                                                                    </p>
                                                                </div>
                                                            )}
                                                            {statusDetail.updatedby && (
                                                                <div className="flex items-center gap-2">
                                                                    <User className="w-3.5 h-3.5 text-slate-400" />
                                                                    <span className="text-xs text-slate-500 dark:text-slate-400">
                                                                        {t(
                                                                            'common.by',
                                                                            'By'
                                                                        )}{' '}
                                                                        {
                                                                            statusDetail.updatedby
                                                                        }
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    )
                                }
                            )
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default StatusManagementTab
