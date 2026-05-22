/**
 * Payment Batch Detail Page
 * Displays batch info, summary cards, and payment records
 * Full dark mode, i18n, and responsive support
 */
import { clsx } from 'clsx'
import {
    Banknote,
    ArrowLeft,
    RefreshCw,
    Eye,
    Building2,
    CreditCard,
    Send,
    XCircle,
    PauseCircle,
    Calendar,
    Hash,
    User,
    FileText,
    RotateCcw,
    Wallet,
    ArrowUpRight,
    Ban,
    Play,
    ListFilter,
} from 'lucide-react'
import React, { useState, useCallback, useEffect, useMemo } from 'react'
import { useParams } from 'react-router-dom'

import { PageLoader } from '@/components/ui'
import { StatusBadge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { ExportDropdown } from '@/components/ui/ExportDropdown'
import { useFeedback } from '@/components/ui/feedback'
import { Table } from '@/components/ui/Table'
import type { Column } from '@/components/ui/Table'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import { useGoBack } from '@/hooks'
import { useListingExport } from '@/hooks/useListingExport'
import { logger } from '@/utils/logger'

import {
    getPaymentBatchById,
    getPaymentBatchStatus,
    getPaymentRecordStatus,
    getPaymentMethodLabel,
    getHouseBankName,
    getSourceLabel,
    performBatchAction,
    reinitiatePayments,
} from '@modules/banking/services/paymentBatchService'
import type {
    PaymentBatch,
    PaymentRecord,
    PaymentRecordStatus,
} from '@/types/paymentBatch.types'

import PaymentRecordDetail from './PaymentRecordDetail'

// Payment method icons
const methodIcons: Record<string, React.ReactNode> = {
    BANK_TRANSFER: <Building2 className="w-4 h-4" />,
    NEFT: <Send className="w-4 h-4" />,
    RTGS: <ArrowUpRight className="w-4 h-4" />,
    UPI: <Wallet className="w-4 h-4" />,
    CHEQUE: <CreditCard className="w-4 h-4" />,
    WIRE_TRANSFER: <ArrowUpRight className="w-4 h-4" />,
    CREDIT_CARD: <CreditCard className="w-4 h-4" />,
    DEBIT_CARD: <CreditCard className="w-4 h-4" />,
    DD: <CreditCard className="w-4 h-4" />,
    CASH: <Banknote className="w-4 h-4" />,
}

// Info row component
const InfoRow: React.FC<{
    label: string
    value: React.ReactNode
    icon?: React.ReactNode
}> = ({ label, value, icon }) => (
    <div className="flex items-start gap-3 py-3 border-b border-slate-100 dark:border-slate-700/50 last:border-0">
        {icon && (
            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 shrink-0">
                {icon}
            </div>
        )}
        <div className="flex-1 min-w-0">
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-0.5">
                {label}
            </p>
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200 break-words">
                {value || '-'}
            </p>
        </div>
    </div>
)

// Category filter button
const CategoryButton: React.FC<{
    active: boolean
    label: string
    count: number
    amount: number
    color: string
    onClick: () => void
}> = ({ active, label, count, amount, color, onClick }) => (
    <button
        onClick={onClick}
        className={clsx(
            'flex flex-col items-start p-3 rounded-xl border-2 transition-all min-w-[140px]',
            active
                ? `${color} shadow-xs`
                : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
        )}
    >
        <span
            className={clsx(
                'text-xs font-medium mb-1',
                active ? 'text-inherit' : 'text-slate-500 dark:text-slate-400'
            )}
        >
            {label}
        </span>
        <span
            className={clsx(
                'text-lg font-bold',
                active ? 'text-inherit' : 'text-slate-800 dark:text-slate-200'
            )}
        >
            {count}
        </span>
        <span
            className={clsx(
                'text-xs',
                active ? 'opacity-80' : 'text-slate-500 dark:text-slate-400'
            )}
        >
            {formatCurrency(amount)}
        </span>
    </button>
)

// Source badge colors
const sourceColors: Record<string, string> = {
    CLAIM: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    REFUND: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    SUSPENSE:
        'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
    CANCELLATION:
        'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400',
    ENDORSEMENT:
        'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400',
    COMMISSION:
        'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400',
    REINSURANCE:
        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
}

export const PaymentBatchDetail: React.FC = () => {
    const goBack = useGoBack('/banking/payment-batches')
    const { id } = useParams<{ id: string }>()
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedback()

    // State
    const [batch, setBatch] = useState<PaymentBatch | null>(null)
    const [records, setRecords] = useState<PaymentRecord[]>([])
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [actionLoading, setActionLoading] = useState(false)
    const [selectedRecords, setSelectedRecords] = useState<Set<string>>(
        new Set()
    )
    const [activeFilter, setActiveFilter] = useState<
        PaymentRecordStatus | 'ALL'
    >('ALL')
    const [selectedRecord, setSelectedRecord] = useState<PaymentRecord | null>(
        null
    )
    const [showRecordPanel, setShowRecordPanel] = useState(false)

    // Fetch batch data
    const fetchBatch = useCallback(
        async (refresh = false) => {
            if (!id) return
            if (refresh) {
                setRefreshing(true)
            } else {
                setLoading(true)
            }

            try {
                const response = await getPaymentBatchById(id)
                if (response) {
                    setBatch(response.batch)
                    setRecords(response.records)
                }
            } catch (error) {
                logger.error(
                    'PaymentBatchDetail',
                    'Failed to fetch batch:',
                    error
                )
                showError(t('common.fetchError', 'Failed to load data'))
            } finally {
                setLoading(false)
                setRefreshing(false)
            }
        },
        [id, showError, t]
    )

    useEffect(() => {
        fetchBatch()
    }, [fetchBatch])

    // Filter records by status
    const filteredRecords = useMemo(() => {
        if (activeFilter === 'ALL') return records
        return records.filter((r) => r.status === activeFilter)
    }, [records, activeFilter])

    // Category counts and amounts
    const categories = useMemo(() => {
        const cats: Record<
            PaymentRecordStatus | 'ALL',
            { count: number; amount: number }
        > = {
            ALL: {
                count: records.length,
                amount: records.reduce((sum, r) => sum + r.amount, 0),
            },
            PENDING: { count: 0, amount: 0 },
            SUCCESS: { count: 0, amount: 0 },
            FAILED: { count: 0, amount: 0 },
            SUSPENDED: { count: 0, amount: 0 },
            REFUNDED: { count: 0, amount: 0 },
            HOLD: { count: 0, amount: 0 },
        }
        records.forEach((r) => {
            cats[r.status].count++
            cats[r.status].amount += r.amount
        })
        return cats
    }, [records])

    // Handle batch actions
    const handleBatchAction = useCallback(
        async (action: 'HOLD' | 'RELEASE' | 'CANCEL' | 'RETRY_FAILED') => {
            if (!batch) return
            setActionLoading(true)
            try {
                const response = await performBatchAction({
                    batchId: batch.id,
                    action,
                })
                if (response.success) {
                    showSuccess(response.message)
                    fetchBatch(true)
                }
            } catch (error) {
                showError(t('common.actionError', 'Action failed'))
            } finally {
                setActionLoading(false)
            }
        },
        [batch, fetchBatch, showSuccess, showError, t]
    )

    // Handle reinitiate failed
    const handleReinitiateSelected = useCallback(async () => {
        if (selectedRecords.size === 0) return
        setActionLoading(true)
        try {
            const response = await reinitiatePayments({
                recordIds: Array.from(selectedRecords),
            })
            if (response.success) {
                showSuccess(response.message)
                setSelectedRecords(new Set())
                fetchBatch(true)
            }
        } catch (error) {
            showError(t('common.actionError', 'Action failed'))
        } finally {
            setActionLoading(false)
        }
    }, [selectedRecords, fetchBatch, showSuccess, showError, t])

    // Toggle record selection
    const toggleRecordSelection = useCallback((recordId: string) => {
        setSelectedRecords((prev) => {
            const next = new Set(prev)
            if (next.has(recordId)) {
                next.delete(recordId)
            } else {
                next.add(recordId)
            }
            return next
        })
    }, [])

    // Toggle all selection
    const toggleAllSelection = useCallback(() => {
        if (selectedRecords.size === filteredRecords.length) {
            setSelectedRecords(new Set())
        } else {
            setSelectedRecords(new Set(filteredRecords.map((r) => r.id)))
        }
    }, [filteredRecords, selectedRecords.size])

    // View record detail
    const handleViewRecord = useCallback((record: PaymentRecord) => {
        setSelectedRecord(record)
        setShowRecordPanel(true)
    }, [])

    // Table columns
    const columns: Column<PaymentRecord>[] = useMemo(
        () => [
            {
                key: 'select',
                header: '',
                render: (item) => (
                    <input
                        type="checkbox"
                        checked={selectedRecords.has(item.id)}
                        onChange={(e) => {
                            e.stopPropagation()
                            toggleRecordSelection(item.id)
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-primary-600 focus:ring-primary-500 dark:bg-slate-800"
                    />
                ),
                width: '40px',
            },
            {
                key: 'referenceNumber',
                header: t('paymentBatch.columns.reference', 'Reference'),
                export: { key: 'payoutid' },
                render: (item) => (
                    <div className="flex flex-col">
                        <span className="text-sm font-semibold text-primary-600 dark:text-primary-400">
                            {item.referenceNumber}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                            {item.payoutId}
                        </span>
                    </div>
                ),
            },
            {
                key: 'beneficiary',
                header: t('paymentBatch.columns.beneficiary', 'Beneficiary'),
                export: { exclude: true }, // Computed from beneficiary object
                render: (item) => (
                    <div className="flex flex-col">
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                            {item.beneficiary.name}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                            {item.beneficiary.accountNumber} •{' '}
                            {item.beneficiary.bankName}
                        </span>
                    </div>
                ),
            },
            {
                key: 'source',
                header: t('paymentBatch.columns.source', 'Source'),
                export: { key: 'sourcetype' },
                render: (item) => (
                    <span
                        className={clsx(
                            'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
                            sourceColors[item.source] ||
                                'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                        )}
                    >
                        {getSourceLabel(item.source)}
                    </span>
                ),
            },
            {
                key: 'amount',
                header: t('paymentBatch.columns.amount', 'Amount'),
                export: { key: 'payoutamount' },
                render: (item) => (
                    <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {formatCurrency(item.amount)}
                    </span>
                ),
            },
            {
                key: 'status',
                header: t('paymentBatch.columns.status', 'Status'),
                export: { key: 'payoutstatus' },
                render: (item) => (
                    <div className="flex items-center gap-1.5">
                        <StatusBadge
                            status={getPaymentRecordStatus(item.status)}
                        />
                        {item.status === 'FAILED' && item.retryCount > 0 && (
                            <span className="text-2xs text-slate-500 dark:text-slate-400">
                                ({item.retryCount}x)
                            </span>
                        )}
                    </div>
                ),
            },
            {
                key: 'utr',
                header: t('paymentBatch.columns.utr', 'UTR'),
                export: { key: 'utrnumber' },
                render: (item) => (
                    <span className="text-sm text-slate-600 dark:text-slate-400 font-mono">
                        {item.utrNumber || '-'}
                    </span>
                ),
            },
            {
                key: 'actions',
                header: '',
                render: (item) => (
                    <button
                        onClick={(e) => {
                            e.stopPropagation()
                            handleViewRecord(item)
                        }}
                        className={clsx(
                            'p-1.5 rounded-lg',
                            'text-slate-400 dark:text-slate-500',
                            'hover:text-primary-600 hover:bg-primary-50',
                            'dark:hover:text-primary-400 dark:hover:bg-slate-800',
                            'transition-colors duration-200'
                        )}
                        title={t('common.view', 'View')}
                    >
                        <Eye className="w-4 h-4" />
                    </button>
                ),
                width: '50px',
            },
        ],
        [
            t,
            selectedRecords,
            filteredRecords.length,
            toggleAllSelection,
            toggleRecordSelection,
            handleViewRecord,
        ]
    )

    // Export - supports both client-side and backend streaming
    const { exportState, toggleDropdown, closeDropdown, handleStreamExport } =
        useListingExport({
            filename: 'payment-batch-records',
            columns,
            sheetName: 'Payment Records',
            entity: 'payouts',
        })

    // Build filters for streaming export
    const streamExportFilters = useMemo(
        () => ({
            batchId: batch?.id,
            status: activeFilter !== 'ALL' ? activeFilter : undefined,
        }),
        [batch?.id, activeFilter]
    )

    // Loading state
    if (loading) {
        return (
            <div className="max-w-7xl mx-auto">
                <PageLoader minHeight="content" showMessage={false} />
            </div>
        )
    }

    // Not found
    if (!batch) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
                <XCircle className="w-12 h-12 text-slate-400" />
                <p className="text-slate-500 dark:text-slate-400">
                    {t('common.notFound', 'Record not found')}
                </p>
                <button
                    onClick={goBack}
                    className="text-primary-600 dark:text-primary-400 hover:underline text-sm"
                >
                    {t('common.backToList', 'Back to list')}
                </button>
            </div>
        )
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="mb-6">
                <button
                    onClick={goBack}
                    className="inline-flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors mb-4"
                >
                    <ArrowLeft className="w-4 h-4" />
                    {t('common.back', 'Back')}
                </button>

                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                            <Banknote className="w-7 h-7 text-white" />
                        </div>
                        <div>
                            <div className="flex items-center gap-3 flex-wrap">
                                <h1 className="text-2xl font-bold text-slate-800 dark:text-white font-display">
                                    {batch.batchId}
                                </h1>
                                <StatusBadge
                                    status={getPaymentBatchStatus(batch.status)}
                                />
                            </div>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2">
                                {methodIcons[batch.paymentMethod]}
                                {getPaymentMethodLabel(
                                    batch.paymentMethod
                                )} • {getHouseBankName(batch.houseBank)}
                            </p>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 flex-wrap">
                        <button
                            onClick={() => fetchBatch(true)}
                            disabled={refreshing}
                            className={clsx(
                                'inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium',
                                'border border-slate-200 dark:border-slate-700',
                                'text-slate-600 dark:text-slate-400',
                                'hover:bg-slate-50 dark:hover:bg-slate-800',
                                'transition-colors disabled:opacity-50'
                            )}
                        >
                            <RefreshCw
                                className={clsx(
                                    'w-4 h-4',
                                    refreshing && 'animate-spin'
                                )}
                            />
                            {t('common.refresh', 'Refresh')}
                        </button>

                        {batch.status === 'SUBMITTED' && (
                            <button
                                onClick={() => handleBatchAction('HOLD')}
                                disabled={actionLoading}
                                className={clsx(
                                    'inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium',
                                    'bg-amber-50 border border-amber-200 text-amber-700',
                                    'dark:bg-amber-900/20 dark:border-amber-800 dark:text-amber-400',
                                    'hover:bg-amber-100 dark:hover:bg-amber-900/30',
                                    'transition-colors disabled:opacity-50'
                                )}
                            >
                                <PauseCircle className="w-4 h-4" />
                                {t('paymentBatch.actions.hold', 'Hold')}
                            </button>
                        )}

                        {batch.status === 'HOLD' && (
                            <button
                                onClick={() => handleBatchAction('RELEASE')}
                                disabled={actionLoading}
                                className={clsx(
                                    'inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium',
                                    'bg-emerald-50 border border-emerald-200 text-emerald-700',
                                    'dark:bg-emerald-900/20 dark:border-emerald-800 dark:text-emerald-400',
                                    'hover:bg-emerald-100 dark:hover:bg-emerald-900/30',
                                    'transition-colors disabled:opacity-50'
                                )}
                            >
                                <Play className="w-4 h-4" />
                                {t('paymentBatch.actions.release', 'Release')}
                            </button>
                        )}

                        {['SUBMITTED', 'HOLD'].includes(batch.status) && (
                            <button
                                onClick={() => handleBatchAction('CANCEL')}
                                disabled={actionLoading}
                                className={clsx(
                                    'inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium',
                                    'bg-rose-50 border border-rose-200 text-rose-700',
                                    'dark:bg-rose-900/20 dark:border-rose-800 dark:text-rose-400',
                                    'hover:bg-rose-100 dark:hover:bg-rose-900/30',
                                    'transition-colors disabled:opacity-50'
                                )}
                            >
                                <Ban className="w-4 h-4" />
                                {t('paymentBatch.actions.cancel', 'Cancel')}
                            </button>
                        )}

                        <ExportDropdown
                            isOpen={exportState.isOpen}
                            onToggle={toggleDropdown}
                            onClose={closeDropdown}
                            onExport={(format) =>
                                handleStreamExport(format, streamExportFilters)
                            }
                            isExporting={exportState.isExporting}
                        />
                    </div>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <Card className="bg-linear-to-br from-emerald-50 to-emerald-100 dark:from-emerald-900/30 dark:to-emerald-800/30 border-emerald-200 dark:border-emerald-700">
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mb-1">
                        {t('paymentBatch.summary.totalAmount', 'Total Amount')}
                    </p>
                    <p className="text-xl font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                        {formatCurrency(batch.totalAmount)}
                    </p>
                </Card>
                <Card className="bg-linear-to-br from-primary-50 to-primary-100 dark:from-slate-800 dark:to-slate-700 border-primary-200 dark:border-primary-700">
                    <p className="text-xs text-primary-600 dark:text-primary-400 font-medium mb-1">
                        {t(
                            'paymentBatch.summary.successAmount',
                            'Success Amount'
                        )}
                    </p>
                    <p className="text-xl font-bold text-primary-700 dark:text-primary-300 tabular-nums">
                        {formatCurrency(batch.successAmount ?? 0)}
                    </p>
                </Card>
                <Card className="bg-linear-to-br from-rose-50 to-rose-100 dark:from-rose-900/30 dark:to-rose-800/30 border-rose-200 dark:border-rose-700">
                    <p className="text-xs text-rose-600 dark:text-rose-400 font-medium mb-1">
                        {t(
                            'paymentBatch.summary.failedAmount',
                            'Failed Amount'
                        )}
                    </p>
                    <p className="text-xl font-bold text-rose-700 dark:text-rose-300 tabular-nums">
                        {formatCurrency(batch.failedAmount ?? 0)}
                    </p>
                </Card>
                <Card className="bg-linear-to-br from-slate-50 to-slate-100 dark:from-slate-800/50 dark:to-slate-800/30 border-slate-200 dark:border-slate-700">
                    <p className="text-xs text-slate-600 dark:text-slate-400 font-medium mb-1">
                        {t(
                            'paymentBatch.summary.totalRecords',
                            'Total Records'
                        )}
                    </p>
                    <p className="text-xl font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                        {batch.totalRecords}
                    </p>
                </Card>
            </div>

            {/* Batch Details Card */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-1">
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-4">
                        <FileText className="w-5 h-5 text-primary-500" />
                        {t('paymentBatch.batchDetails', 'Batch Details')}
                    </h3>
                    <InfoRow
                        label={t('paymentBatch.fields.batchId', 'Batch ID')}
                        value={batch.batchId}
                        icon={<Hash className="w-4 h-4" />}
                    />
                    <InfoRow
                        label={t(
                            'paymentBatch.fields.paymentMethod',
                            'Payment Method'
                        )}
                        value={
                            <span className="flex items-center gap-2">
                                {methodIcons[batch.paymentMethod]}
                                {getPaymentMethodLabel(batch.paymentMethod)}
                            </span>
                        }
                        icon={<CreditCard className="w-4 h-4" />}
                    />
                    <InfoRow
                        label={t('paymentBatch.fields.houseBank', 'House Bank')}
                        value={
                            <div>
                                <span className="block">
                                    {getHouseBankName(batch.houseBank)}
                                </span>
                                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                                    #{batch.houseBankAccount}
                                </span>
                            </div>
                        }
                        icon={<Building2 className="w-4 h-4" />}
                    />
                    <InfoRow
                        label={t('paymentBatch.fields.createdBy', 'Created By')}
                        value={batch.createdByName || batch.createdBy}
                        icon={<User className="w-4 h-4" />}
                    />
                    <InfoRow
                        label={t(
                            'paymentBatch.fields.createdDate',
                            'Created Date'
                        )}
                        value={new Date(batch.createdDate).toLocaleDateString(
                            'en-IN',
                            {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                            }
                        )}
                        icon={<Calendar className="w-4 h-4" />}
                    />
                    {batch.submittedDate && (
                        <InfoRow
                            label={t(
                                'paymentBatch.fields.submittedDate',
                                'Submitted Date'
                            )}
                            value={new Date(
                                batch.submittedDate
                            ).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                            })}
                            icon={<Send className="w-4 h-4" />}
                        />
                    )}
                    {batch.bankReferenceId && (
                        <InfoRow
                            label={t(
                                'paymentBatch.fields.bankReference',
                                'Bank Reference'
                            )}
                            value={batch.bankReferenceId}
                            icon={<Hash className="w-4 h-4" />}
                        />
                    )}
                </Card>

                {/* Payment Records Section */}
                <Card className="lg:col-span-2" padding="none">
                    {/* Category Filters */}
                    <div className="p-4 border-b border-slate-200 dark:border-slate-700">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                                <ListFilter className="w-5 h-5 text-primary-500" />
                                {t(
                                    'paymentBatch.paymentRecords',
                                    'Payment Records'
                                )}
                            </h3>
                            {selectedRecords.size > 0 &&
                                categories.FAILED.count > 0 && (
                                    <button
                                        onClick={handleReinitiateSelected}
                                        disabled={actionLoading}
                                        className={clsx(
                                            'inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium',
                                            'bg-primary-600 text-white',
                                            'hover:bg-primary-700',
                                            'transition-colors disabled:opacity-50'
                                        )}
                                    >
                                        <RotateCcw className="w-4 h-4" />
                                        {t(
                                            'paymentBatch.actions.reinitiateSelected',
                                            'Reinitiate Selected'
                                        )}{' '}
                                        ({selectedRecords.size})
                                    </button>
                                )}
                        </div>

                        <div className="flex gap-2 overflow-x-auto pb-2">
                            <CategoryButton
                                active={activeFilter === 'ALL'}
                                label={t('paymentBatch.categories.all', 'All')}
                                count={categories.ALL.count}
                                amount={categories.ALL.amount}
                                color="border-primary-500 bg-primary-50 dark:bg-slate-700 text-primary-700 dark:text-primary-400"
                                onClick={() => setActiveFilter('ALL')}
                            />
                            {categories.PENDING.count > 0 && (
                                <CategoryButton
                                    active={activeFilter === 'PENDING'}
                                    label={t(
                                        'paymentBatch.categories.pending',
                                        'Pending'
                                    )}
                                    count={categories.PENDING.count}
                                    amount={categories.PENDING.amount}
                                    color="border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400"
                                    onClick={() => setActiveFilter('PENDING')}
                                />
                            )}
                            {categories.SUCCESS.count > 0 && (
                                <CategoryButton
                                    active={activeFilter === 'SUCCESS'}
                                    label={t(
                                        'paymentBatch.categories.success',
                                        'Success'
                                    )}
                                    count={categories.SUCCESS.count}
                                    amount={categories.SUCCESS.amount}
                                    color="border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400"
                                    onClick={() => setActiveFilter('SUCCESS')}
                                />
                            )}
                            {categories.FAILED.count > 0 && (
                                <CategoryButton
                                    active={activeFilter === 'FAILED'}
                                    label={t(
                                        'paymentBatch.categories.failed',
                                        'Failed'
                                    )}
                                    count={categories.FAILED.count}
                                    amount={categories.FAILED.amount}
                                    color="border-rose-500 bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-400"
                                    onClick={() => setActiveFilter('FAILED')}
                                />
                            )}
                            {categories.SUSPENDED.count > 0 && (
                                <CategoryButton
                                    active={activeFilter === 'SUSPENDED'}
                                    label={t(
                                        'paymentBatch.categories.suspended',
                                        'Suspended'
                                    )}
                                    count={categories.SUSPENDED.count}
                                    amount={categories.SUSPENDED.amount}
                                    color="border-amber-500 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400"
                                    onClick={() => setActiveFilter('SUSPENDED')}
                                />
                            )}
                        </div>
                    </div>

                    {/* Records Table */}
                    <Table
                        columns={columns}
                        data={filteredRecords.map((record) => ({
                            ...record,
                            _rowKey: record.id,
                        }))}
                        keyField="_rowKey"
                        onRowClick={handleViewRecord}
                        emptyMessage={t(
                            'paymentBatch.noRecords',
                            'No payment records found'
                        )}
                        className="[&_tr]:cursor-pointer [&_tr:hover]:bg-slate-50 dark:[&_tr:hover]:bg-slate-800/50"
                    />
                </Card>
            </div>

            {/* Payment Record Detail Panel */}
            <PaymentRecordDetail
                record={selectedRecord}
                isOpen={showRecordPanel}
                onClose={() => {
                    setShowRecordPanel(false)
                    setSelectedRecord(null)
                }}
                onUpdate={() => fetchBatch(true)}
            />
        </div>
    )
}

export default PaymentBatchDetail
