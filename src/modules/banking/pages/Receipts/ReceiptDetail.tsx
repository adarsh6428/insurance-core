/**
 * Receipt Detail Page - View and manage receipt
 * Tabs: Info, Mappings, Statement, Status
 */
import { overridable } from '@/lib/overridable'
import {
    AlertCircle,
    AlertTriangle,
    ArrowLeft,
    Banknote,
    BookOpen,
    Building2,
    Calendar,
    CheckCircle2,
    ClipboardList,
    Clock,
    CreditCard,
    FileText,
    Hash,
    Lock,
    Pencil,
    Receipt as ReceiptIcon,
    RefreshCw,
    Settings,
    Shield,
    TrendingUp,
    User,
    Users,
    Waypoints,
    XCircle,
} from 'lucide-react'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
    TabButton,
    ScrollableTabBar,
    PageLoader,
    InfoRow,
    Tooltip,
} from '@/components/ui'
import { Button, IconButton } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useFeedback } from '@/components/ui/feedback'
import { formatCurrency, convertNumberToWords } from '@/constants/currency'
import { getTodayApiFormat } from '@/constants/date'
import { PERMISSIONS } from '@/constants/permissions'
import { useTranslation } from '@/context/LanguageContext'
import { useGoBack } from '@/hooks'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import {
    encryptForUrl,
    useDecryptedParam,
    useSecureNavigate,
} from '@/hooks/useSecureUrl'
import {
    AccountingEntriesTab,
    BlockFormModal,
    BlocksTable,
    LimitModal,
    LimitsTable,
    MappingsTab,
    type MappingEntry,
    ServiceRequestsTab,
    StatementTab,
    StatusManagementTab,
    StatusTransitionMatrix,
    UtiliseAmountModal,
} from '@/modules/banking/components'
import { FinancialAccountActions } from '@/modules/banking/components/FinancialAccountActions'
import {
    normalizeStatusDetails,
    type StatusDetailsMap,
} from '@/modules/banking/components/StatusManagementTab'
import { parseJsonString } from '@/modules/banking/components/utils/referenceUtils'
import { useConfigSettings } from '@/services/configService'
import { useAuthStore } from '@/store/authStore'
import {
    useHasTemplateAccess,
    useCanEditLimit,
} from '@/store/templateAccessStore'
import {
    TERMINAL_RECEIPT_STATUSES,
    type FinancialAccountBlock,
    type FinancialAccountLimit,
    type Receipt,
    type ReceiptStatus,
    type StampDutyTransaction,
} from '@/types/financialInstruments.types'
import type { Receipt as MappingReceipt } from '@/types/receipt.types'
import { getSelectedConfig } from '@/utils/apiClient'
import { useFormatDate } from '@/utils/formatters'
import { logger } from '@/utils/logger'
import { unblockFinancialAccountAmount } from '@modules/banking/services/blockService'
import {
    cancelReceiptFromReferences,
    getReceiptById,
    getReceiptStatusColor,
    unmapReceiptMapping,
    updateReceiptStatus,
    utiliseReceiptMappingAmount,
} from '@modules/banking/services/financialInstrumentsService'
import {
    createLimit,
    updateLimit,
} from '@modules/banking/services/limitService'

import { ReceiptMappingModal } from './components/ReceiptMappingModal'

// Tab types
type TabType =
    | 'details'
    | 'mappings'
    | 'statement'
    | 'limits'
    | 'blocks'
    | 'accounting'
    | 'servicerequests'
    | 'stampdutytransactions'
    | 'status'

// Status badge component
const StatusBadge: React.FC<{ status: ReceiptStatus }> = ({ status }) => {
    const { t } = useTranslation()
    const colors = getReceiptStatusColor(status)
    return (
        <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${colors.bg} ${colors.text} ${colors.darkBg} ${colors.darkText}`}
        >
            {status === 'RLSD' && <CheckCircle2 className="w-3.5 h-3.5" />}
            {status === 'SUBM' && <Clock className="w-3.5 h-3.5" />}
            {status === 'ACPT' && <CheckCircle2 className="w-3.5 h-3.5" />}
            {status === 'DEPS' && <Banknote className="w-3.5 h-3.5" />}
            {status === 'BNCD' && <XCircle className="w-3.5 h-3.5" />}
            {status === 'CNCL' && <XCircle className="w-3.5 h-3.5" />}
            {status === 'REJT' && <XCircle className="w-3.5 h-3.5" />}
            {status === 'REIS' && <RefreshCw className="w-3.5 h-3.5" />}
            {status === 'REVR' && <RefreshCw className="w-3.5 h-3.5" />}
            {t(`finance.receiptStatuses.${status}`, status)}
        </span>
    )
}

// TabButton and InfoRow are now imported from @/components/ui

export interface ReceiptDetailProps {
    /** Hide instrument date fields (cheque date, DD date, transfer date) */
    hideInstrumentDate?: boolean
}

const ReceiptDetailContent: React.FC<ReceiptDetailProps> = ({
    hideInstrumentDate,
}) => {
    const goBack = useGoBack('/banking/receipts')
    const navigate = useNavigate()
    const { navigateSecure } = useSecureNavigate()
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedback()
    const formatDatePref = useFormatDate()

    // Fetch receipt config for status transitions and non-policy purposes
    const { data: receiptConfig } = useConfigSettings('ReceiptConfig')
    const statusTransitionMatrix =
        receiptConfig?.getValueAsJson<StatusTransitionMatrix>(
            'StatusTransitionMatrix'
        )
    const nonPolicyPurposes =
        receiptConfig?.getValueAsJson<string[]>('NonPolicyPurposes') || []
    const policyPurposes =
        receiptConfig?.getValueAsJson<string[]>('PolicyPurposes') || []
    const allowedStatusesForUtilisation = receiptConfig?.getValueAsJson<
        Record<string, Record<string, string[]>>
    >('AllowedStatusesForUtilisation')

    // Check if user is admin (can unmap/cancel policy mappings)
    const { user } = useAuthStore()
    const hasAccess = useHasTemplateAccess()
    const isAdmin = user?.role === 'ADMIN'
    const canEditLimit = useCanEditLimit()

    // Fetch reason options for negative status updates
    const { getOptions } = useMasterKeywordOptions([
        'RECEIPTSTATUSUPDATEREASON',
        'RECONPROCESSSTATUS',
    ])
    const reasonOptions = getOptions('RECEIPTSTATUSUPDATEREASON')
    const reconProcessStatusOptions = getOptions('RECONPROCESSSTATUS')

    // Statuses that require a reason from dropdown
    const negativeStatuses: ReceiptStatus[] = ['BNCD', 'CNCL', 'REJT']

    // Decrypt the URL parameter
    const { id: decodedId, isLoading: isDecrypting } = useDecryptedParam('id')
    const receiptId = decodedId !== null ? String(decodedId) : null

    // Handle edit navigation with encrypted ID in path
    const handleEdit = useCallback(async () => {
        if (!receiptId) return
        const encryptedId = await encryptForUrl(receiptId)
        navigate(`/banking/receipts/edit/${encodeURIComponent(encryptedId)}`)
    }, [receiptId, navigate])

    // State hooks - must be called before any conditional returns
    const [receipt, setReceipt] = useState<Receipt | null>(null)
    const [loading, setLoading] = useState(true)
    const [activeTab, setActiveTab] = useState<TabType>('details')

    // Set default tab to first accessible tab
    useEffect(() => {
        const P = PERMISSIONS.BANKING.RECEIPTS
        const tabAccessMap: { tab: TabType; accessId: string }[] = [
            { tab: 'details', accessId: P.DETAILS },
            { tab: 'mappings', accessId: P.MAPPINGS },
            { tab: 'statement', accessId: P.STATEMENT },
            { tab: 'limits', accessId: P.LIMITS },
            { tab: 'blocks', accessId: P.BLOCKS },
            { tab: 'accounting', accessId: P.ACCOUNTING },
            { tab: 'status', accessId: P.STATUS },
        ]
        const firstAccessible = tabAccessMap.find((t) => hasAccess(t.accessId))
        const currentTabAccessId = tabAccessMap.find(
            (t) => t.tab === activeTab
        )?.accessId
        if (
            firstAccessible &&
            currentTabAccessId &&
            !hasAccess(currentTabAccessId)
        ) {
            setActiveTab(firstAccessible.tab)
        }
    }, [hasAccess, activeTab])

    // Block modal state
    const [isBlockModalOpen, setIsBlockModalOpen] = useState(false)

    // Limit modal state
    const [isLimitModalOpen, setIsLimitModalOpen] = useState(false)
    const [editingLimit, setEditingLimit] = useState<
        FinancialAccountLimit | undefined
    >()

    // Mapping modal state
    const [isMappingModalOpen, setIsMappingModalOpen] = useState(false)

    // Utilise modal state (test mode)
    const [isUtiliseModalOpen, setIsUtiliseModalOpen] = useState(false)
    const [utiliseMapping, setUtiliseMapping] = useState<MappingEntry | null>(
        null
    )

    // Fetch receipt data
    const fetchReceipt = useCallback(async () => {
        if (!receiptId) return
        setLoading(true)
        try {
            const data = await getReceiptById(receiptId, {
                RECEIPTDETAILS: {},
                INSTRUMENTDETAILS: {},
                PAYERDETAILS: {},
                CUSTOMERDETAILS: {},
                HOUSEBANKDETAILS: {},
                SOURCEDETAILS: {},
                APPROVALDETAILS: {},
                RECEIPTMAPPING: { CUSTOMERDETAILS: {} },
                STATEMENT: {},
                LIMIT: { LIMITDETAILS: {} },
                BLOCK: { BLOCKDETAILS: {} },
                ACCOUNTING: {},
                STATUSDETAILS: {},
                RECONSTATUSDETAILS: {},
                SERVICEREQUEST: {
                    SERVICEDETAILS: {},
                    WORKFLOWDETAILS: {
                        WFREQUESTMASTER: {},
                        ALLOWEDACTIONS: {},
                    },
                },
                STAMPDUTYTRANSACTION: {},
            })
            setReceipt(data || null)
        } catch (error) {
            logger.error('ReceiptDetail', 'Failed to fetch receipt:', error)
            showError(t('common.fetchError', 'Failed to load data'))
        } finally {
            setLoading(false)
        }
    }, [receiptId, showError, t])

    useEffect(() => {
        fetchReceipt()
    }, [fetchReceipt])

    // Handle status update - used by StatusManagementTab
    const handleStatusUpdate = useCallback(
        async ({
            status,
            effectiveDate,
            reason,
        }: {
            status: string
            effectiveDate?: string
            reason?: string
        }) => {
            if (!receipt || !effectiveDate) return
            await updateReceiptStatus(
                receipt.receiptid,
                status as ReceiptStatus,
                effectiveDate,
                {
                    reason: reason,
                }
            )
            await fetchReceipt()
        },
        [receipt, fetchReceipt]
    )

    const isExecutionInProgress = useMemo(() => {
        if (!receipt?.statusdetails) return false
        const sorted = normalizeStatusDetails(
            receipt.statusdetails as StatusDetailsMap
        )
        const last = sorted[sorted.length - 1]
        return (
            !!last?.detail?.executionstatus &&
            last.detail.executionstatus !== 'CMPL'
        )
    }, [receipt?.statusdetails])

    // Show loading while decrypting URL parameter
    if (isDecrypting) {
        return (
            <div className="max-w-7xl mx-auto">
                <PageLoader minHeight="content" showMessage={false} />
            </div>
        )
    }

    // Handle invalid URL parameter - must be after all hooks
    if (!receiptId) {
        return (
            <div className="max-w-7xl mx-auto space-y-6 animate-fade-in-stable">
                <div className="flex items-center gap-4">
                    <IconButton
                        variant="outline"
                        size="md"
                        onClick={goBack}
                        icon={<ArrowLeft />}
                        aria-label={t('common.back', 'Back')}
                    />
                    <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 font-display">
                        {t('common.invalidUrl', 'Invalid or Expired Link')}
                    </h1>
                </div>
                <div className="relative overflow-hidden rounded-2xl p-12 text-center bg-linear-to-br from-amber-50 via-white to-slate-50 dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border border-amber-200/60 dark:border-amber-800/40">
                    <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-linear-to-br from-amber-500 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/30">
                        <AlertTriangle className="w-10 h-10 text-white" />
                    </div>
                    <h3 className="text-xl font-semibold text-amber-900 dark:text-amber-100 mb-2">
                        {t(
                            'common.invalidUrlMessage',
                            'The link is invalid or has expired.'
                        )}
                    </h3>
                    <p className="text-amber-600 dark:text-amber-400 text-sm mb-6 max-w-md mx-auto">
                        {t(
                            'common.navigateFromList',
                            'Please navigate from the list.'
                        )}
                    </p>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={goBack}
                        icon={<ArrowLeft />}
                    >
                        {t('receipts.goToList', 'Go to Receipts')}
                    </Button>
                </div>
            </div>
        )
    }

    if (loading) {
        return (
            <div className="max-w-7xl mx-auto">
                <PageLoader minHeight="content" showMessage={false} />
            </div>
        )
    }

    if (!receipt) {
        return (
            <div className="max-w-7xl mx-auto">
                <div className="flex flex-col items-center justify-center gap-4 py-16">
                    <XCircle className="w-12 h-12 text-slate-400" />
                    <p className="text-slate-500 dark:text-slate-400">
                        {t('common.notFound', 'Record not found')}
                    </p>
                    <Button variant="ghost" size="sm" onClick={goBack}>
                        {t('common.backToList', 'Back to list')}
                    </Button>
                </div>
            </div>
        )
    }

    const isTerminalStatus = TERMINAL_RECEIPT_STATUSES.includes(
        receipt.receiptstatus
    )

    return (
        <>
            <div className="max-w-7xl mx-auto space-y-6 animate-fade-in-stable">
                {/* Premium Header Card */}
                <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-white via-slate-50/50 to-white dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                    {/* Top gradient line */}
                    <div className="absolute top-0 inset-x-0 h-1 bg-linear-to-r from-primary-400 via-secondary-400 to-primary-500 pointer-events-none" />
                    {/* Subtle dot pattern */}
                    <div className="absolute inset-0 opacity-[0.015] dark:opacity-[0.03] pointer-events-none">
                        <div
                            className="absolute inset-0"
                            style={{
                                backgroundImage:
                                    'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
                                backgroundSize: '32px 32px',
                            }}
                        />
                    </div>
                    {/* Decorative blur */}
                    <div className="absolute -top-20 -right-20 w-40 h-40 bg-linear-to-br from-secondary-400-10 to-transparent rounded-full blur-2xl pointer-events-none" />

                    <div className="relative p-6">
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 sm:gap-6">
                            {/* Left side - Title and info */}
                            <div className="flex items-start gap-4">
                                <IconButton
                                    variant="outline"
                                    size="md"
                                    onClick={goBack}
                                    icon={<ArrowLeft />}
                                    aria-label={t('common.back', 'Back')}
                                    className="shrink-0"
                                />
                                <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 bg-linear-to-br from-primary-500 to-primary-600 text-white shadow-lg shadow-primary-500-30">
                                    <ReceiptIcon className="w-6 h-6" />
                                </div>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-3 flex-wrap">
                                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                            {receipt.receiptid}
                                        </h1>
                                        <StatusBadge
                                            status={receipt.receiptstatus}
                                        />
                                        {isExecutionInProgress && (
                                            <Tooltip
                                                content={t(
                                                    'finance.processingTooltip',
                                                    'There might be some pending operations for the receipt'
                                                )}
                                                position="bottom"
                                            >
                                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400">
                                                    <Clock className="w-3.5 h-3.5" />
                                                    {t(
                                                        'finance.executionInProgress',
                                                        'Processing'
                                                    )}
                                                </span>
                                            </Tooltip>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-3 mt-2 flex-wrap">
                                        <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                                            <User className="w-4 h-4" />
                                            <span className="text-sm font-medium">
                                                {receipt.payerdetails
                                                    ?.payername || '-'}
                                            </span>
                                        </div>
                                        <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                        <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                            <CreditCard className="w-4 h-4" />
                                            <span className="text-sm">
                                                {t(
                                                    `finance.paymentInstruments.${receipt.instrument || 'CASH'}`
                                                )}
                                            </span>
                                        </div>
                                        <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                        <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                            <Calendar className="w-4 h-4" />
                                            <span className="text-sm">
                                                {formatDatePref(
                                                    receipt.effectivedate
                                                )}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Right side - Quick stats and actions */}
                            <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-3">
                                {/* Quick Stats */}
                                <div className="flex items-center gap-4">
                                    <div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                            {t('receipts.received', 'Received')}
                                        </p>
                                        <p className="text-lg font-bold text-primary-700 dark:text-primary-300 tabular-nums">
                                            {formatCurrency(
                                                receipt.receivedamount ?? 0
                                            )}
                                        </p>
                                    </div>
                                    <div className="w-px h-10 bg-slate-200 dark:bg-slate-700" />
                                    <div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                            {t('receipts.balance', 'Balance')}
                                        </p>
                                        <p className="text-lg font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                                            {formatCurrency(
                                                receipt.balanceamount ?? 0
                                            )}
                                        </p>
                                    </div>
                                </div>
                                {/* Actions */}
                                <div className="flex items-center gap-2">
                                    {!isTerminalStatus && (
                                        <Button
                                            variant="primary"
                                            size="sm"
                                            onClick={handleEdit}
                                            icon={<Pencil />}
                                        >
                                            {t('common.edit', 'Edit')}
                                        </Button>
                                    )}
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={fetchReceipt}
                                        icon={<RefreshCw />}
                                    >
                                        {t('common.refresh', 'Refresh')}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main Content Grid - Two Column Layout */}
                <div className="grid xl:grid-cols-3 gap-6">
                    {/* Main Content - Left Column */}
                    <div className="xl:col-span-2 space-y-6 min-w-0">
                        {/* Tabs Card */}
                        <Card padding="none" variant="default">
                            <div className="p-4 border-b border-slate-200/60 dark:border-slate-700/60">
                                <ScrollableTabBar>
                                    <TabButton
                                        accessId={
                                            PERMISSIONS.BANKING.RECEIPTS.DETAILS
                                        }
                                        active={activeTab === 'details'}
                                        icon={<FileText className="w-4 h-4" />}
                                        label={t(
                                            'finance.tabs.details',
                                            'Details'
                                        )}
                                        onClick={() => setActiveTab('details')}
                                    />
                                    <TabButton
                                        accessId={
                                            PERMISSIONS.BANKING.RECEIPTS
                                                .MAPPINGS
                                        }
                                        active={activeTab === 'mappings'}
                                        icon={<Waypoints className="w-4 h-4" />}
                                        label={t(
                                            'finance.tabs.mappings',
                                            'Mappings'
                                        )}
                                        onClick={() => setActiveTab('mappings')}
                                        badge={receipt.receiptmappings?.length}
                                    />
                                    <TabButton
                                        accessId={
                                            PERMISSIONS.BANKING.RECEIPTS
                                                .STATEMENT
                                        }
                                        active={activeTab === 'statement'}
                                        icon={
                                            <TrendingUp className="w-4 h-4" />
                                        }
                                        label={t(
                                            'finance.tabs.statement',
                                            'Statement'
                                        )}
                                        onClick={() =>
                                            setActiveTab('statement')
                                        }
                                        badge={
                                            receipt.statement?.entries?.length
                                        }
                                    />
                                    <TabButton
                                        accessId={
                                            PERMISSIONS.BANKING.RECEIPTS.LIMITS
                                        }
                                        active={activeTab === 'limits'}
                                        icon={<Shield className="w-4 h-4" />}
                                        label={t(
                                            'finance.tabs.limits',
                                            'Limits'
                                        )}
                                        onClick={() => setActiveTab('limits')}
                                        badge={receipt.limits?.length}
                                    />
                                    <TabButton
                                        accessId={
                                            PERMISSIONS.BANKING.RECEIPTS.BLOCKS
                                        }
                                        active={activeTab === 'blocks'}
                                        icon={<Lock className="w-4 h-4" />}
                                        label={t(
                                            'finance.tabs.blocks',
                                            'Blocks'
                                        )}
                                        onClick={() => setActiveTab('blocks')}
                                        badge={
                                            receipt.blocks?.filter(
                                                (b: FinancialAccountBlock) =>
                                                    b.status === 'BLKD'
                                            )?.length
                                        }
                                    />
                                    <TabButton
                                        accessId={
                                            PERMISSIONS.BANKING.RECEIPTS
                                                .ACCOUNTING
                                        }
                                        active={activeTab === 'accounting'}
                                        icon={<BookOpen className="w-4 h-4" />}
                                        label={t(
                                            'finance.tabs.accounting',
                                            'Accounting'
                                        )}
                                        onClick={() =>
                                            setActiveTab('accounting')
                                        }
                                        badge={receipt.accountsentryids?.length}
                                    />
                                    <TabButton
                                        active={activeTab === 'servicerequests'}
                                        icon={
                                            <ClipboardList className="w-4 h-4" />
                                        }
                                        label={t(
                                            'finance.tabs.serviceRequests',
                                            'Service Requests'
                                        )}
                                        onClick={() =>
                                            setActiveTab('servicerequests')
                                        }
                                        badge={receipt.servicerequests?.length}
                                    />
                                    {!!receipt.stampdutytransactions
                                        ?.length && (
                                        <TabButton
                                            active={
                                                activeTab ===
                                                'stampdutytransactions'
                                            }
                                            icon={
                                                <FileText className="w-4 h-4" />
                                            }
                                            label={t(
                                                'finance.tabs.stampDutyTransactions',
                                                'Stamp Duty Transactions'
                                            )}
                                            onClick={() =>
                                                setActiveTab(
                                                    'stampdutytransactions'
                                                )
                                            }
                                            badge={
                                                receipt.stampdutytransactions
                                                    ?.length
                                            }
                                        />
                                    )}
                                    <TabButton
                                        accessId={
                                            PERMISSIONS.BANKING.RECEIPTS.STATUS
                                        }
                                        active={activeTab === 'status'}
                                        icon={<Settings className="w-4 h-4" />}
                                        label={t(
                                            'finance.tabs.status',
                                            'Status'
                                        )}
                                        onClick={() => setActiveTab('status')}
                                    />
                                </ScrollableTabBar>
                            </div>

                            {/* Tab Content */}
                            <div className="p-6 animate-fade-in">
                                {/* Details Tab */}
                                {activeTab === 'details' && (
                                    <div className="space-y-6">
                                        {/* Payer Details Section */}
                                        <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                                            <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-primary-400-40 to-transparent pointer-events-none" />
                                            <div className="p-5 sm:p-6">
                                                <div className="flex items-center gap-3.5 mb-5">
                                                    <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br from-primary-50 to-primary-100 dark:from-slate-700 dark:to-slate-800 border border-primary-100 dark:border-slate-600 shadow-xs text-primary-600 dark:text-primary-400">
                                                        <User className="w-5 h-5" />
                                                    </div>
                                                    <div>
                                                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                                            {t(
                                                                'receipts.payerDetails',
                                                                'Payer Details'
                                                            )}
                                                        </h3>
                                                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                                            {t(
                                                                'receipts.payerDetailsSubtitle',
                                                                'Payment source information'
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                                    <InfoRow
                                                        icon={
                                                            <User className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'receipts.payerType',
                                                            'Payer Type'
                                                        )}
                                                        value={
                                                            receipt.payerdetails
                                                                ?.payertype
                                                                ? t(
                                                                      `finance.payerTypes.${receipt.payerdetails.payertype}`
                                                                  )
                                                                : '—'
                                                        }
                                                        border={false}
                                                    />
                                                    <InfoRow
                                                        icon={
                                                            <User className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'receipts.payerName',
                                                            'Payer Name'
                                                        )}
                                                        value={
                                                            receipt.payerdetails
                                                                ?.payername ||
                                                            '—'
                                                        }
                                                        border={false}
                                                    />
                                                    <InfoRow
                                                        icon={
                                                            <Hash className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'receipts.payerId',
                                                            'Payer ID'
                                                        )}
                                                        value={
                                                            receipt.payerdetails
                                                                ?.payerid || '—'
                                                        }
                                                        border={false}
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Customer Details Section - shown when payer type is Agent */}
                                        {receipt.payerdetails?.payertype ===
                                            'AGNT' &&
                                            receipt.customerdetails
                                                ?.customerid && (
                                                <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                                                    <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-primary-400-40 to-transparent pointer-events-none" />
                                                    <div className="p-5 sm:p-6">
                                                        <div className="flex items-center gap-3.5 mb-5">
                                                            <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br from-primary-50 to-primary-100 dark:from-slate-700 dark:to-slate-800 border border-primary-100 dark:border-slate-600 shadow-xs text-primary-600 dark:text-primary-400">
                                                                <Users className="w-5 h-5" />
                                                            </div>
                                                            <div>
                                                                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                                                    {t(
                                                                        'receipts.customerDetails',
                                                                        'Customer Details'
                                                                    )}
                                                                </h3>
                                                            </div>
                                                        </div>
                                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                            <InfoRow
                                                                icon={
                                                                    <Hash className="w-4 h-4" />
                                                                }
                                                                label={t(
                                                                    'receipts.customerId',
                                                                    'Customer ID'
                                                                )}
                                                                value={
                                                                    receipt
                                                                        .customerdetails
                                                                        ?.customerid ||
                                                                    '—'
                                                                }
                                                                border={false}
                                                            />
                                                            <InfoRow
                                                                icon={
                                                                    <User className="w-4 h-4" />
                                                                }
                                                                label={t(
                                                                    'receipts.customerName',
                                                                    'Customer Name'
                                                                )}
                                                                value={
                                                                    receipt
                                                                        .customerdetails
                                                                        ?.customername ||
                                                                    '—'
                                                                }
                                                                border={false}
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                        {/* Receipt & Instrument Details Section */}
                                        <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                                            <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-secondary-400-40 to-transparent pointer-events-none" />
                                            <div className="p-5 sm:p-6">
                                                <div className="flex items-center gap-3.5 mb-5">
                                                    <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br from-secondary-50 to-secondary-100-50 dark:from-slate-700 dark:to-slate-800 border border-secondary-100-50 dark:border-slate-600/50 shadow-xs text-secondary-600 dark:text-secondary-400">
                                                        <ReceiptIcon className="w-5 h-5" />
                                                    </div>
                                                    <div>
                                                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                                            {t(
                                                                'receipts.receiptDetails',
                                                                'Receipt Details'
                                                            )}
                                                        </h3>
                                                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                                            {t(
                                                                'receipts.receiptDetailsSubtitle',
                                                                'Payment and instrument information'
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                                    <InfoRow
                                                        icon={
                                                            <Calendar className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'receipts.effectiveDate',
                                                            'Effective Date'
                                                        )}
                                                        value={
                                                            formatDatePref(
                                                                receipt.effectivedate
                                                            ) || '—'
                                                        }
                                                        border={false}
                                                    />
                                                    <InfoRow
                                                        icon={
                                                            <CreditCard className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'receipts.instrument',
                                                            'Payment Instrument'
                                                        )}
                                                        value={t(
                                                            `finance.paymentInstruments.${receipt.instrument || 'CASH'}`
                                                        )}
                                                        border={false}
                                                    />
                                                    <InfoRow
                                                        icon={
                                                            <Banknote className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'receipts.currency',
                                                            'Currency'
                                                        )}
                                                        value={
                                                            receipt.currencycode ||
                                                            '—'
                                                        }
                                                        border={false}
                                                    />
                                                    {receipt.sourcedetails
                                                        ?.source && (
                                                        <InfoRow
                                                            icon={
                                                                <Shield className="w-4 h-4" />
                                                            }
                                                            label={t(
                                                                'receipts.source',
                                                                'Source'
                                                            )}
                                                            value={t(
                                                                `finance.receiptSources.${receipt.sourcedetails.source}`,
                                                                receipt
                                                                    .sourcedetails
                                                                    .source
                                                            )}
                                                            border={false}
                                                        />
                                                    )}
                                                    <InfoRow
                                                        icon={
                                                            <FileText className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'receipts.registrationType',
                                                            'Registration Type'
                                                        )}
                                                        value={
                                                            receipt.isorphan ===
                                                            undefined
                                                                ? '—'
                                                                : receipt.isorphan
                                                                  ? t(
                                                                        'receipts.orphan',
                                                                        'Orphan'
                                                                    )
                                                                  : t(
                                                                        'receipts.tagged',
                                                                        'Tagged'
                                                                    )
                                                        }
                                                        border={false}
                                                    />
                                                    {receipt.reconstatusdetails
                                                        ?.reconprocessstatus && (
                                                        <InfoRow
                                                            icon={
                                                                <RefreshCw className="w-4 h-4" />
                                                            }
                                                            label={t(
                                                                'receipts.reconProcessStatus',
                                                                'Recon Status'
                                                            )}
                                                            value={
                                                                reconProcessStatusOptions.find(
                                                                    (o) =>
                                                                        o.value ===
                                                                        receipt
                                                                            .reconstatusdetails
                                                                            ?.reconprocessstatus
                                                                )?.label ||
                                                                receipt
                                                                    .reconstatusdetails
                                                                    ?.reconprocessstatus
                                                            }
                                                            border={false}
                                                        />
                                                    )}
                                                </div>

                                                {/* Instrument Specific Details */}
                                                {receipt.instrumentdetails &&
                                                    (receipt.instrumentdetails
                                                        .instrumentno ||
                                                        receipt
                                                            .instrumentdetails
                                                            .chequedetails ||
                                                        receipt
                                                            .instrumentdetails
                                                            .demanddraftdetails ||
                                                        receipt
                                                            .instrumentdetails
                                                            .neftdetails ||
                                                        receipt
                                                            .instrumentdetails
                                                            .eftdetails ||
                                                        receipt
                                                            .instrumentdetails
                                                            .paymentgatewaydetails ||
                                                        receipt
                                                            .instrumentdetails
                                                            .cashdepositdetails ||
                                                        receipt
                                                            .instrumentdetails
                                                            .bankguaranteedetails ||
                                                        receipt
                                                            .instrumentdetails
                                                            .creditlinedetails) && (
                                                        <>
                                                            <div className="border-t border-slate-100 dark:border-slate-700/50 my-5" />
                                                            <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
                                                                <CreditCard className="w-4 h-4 text-primary-500" />
                                                                {t(
                                                                    'receipts.instrumentDetails',
                                                                    'Instrument Details'
                                                                )}
                                                            </h4>
                                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                                                {receipt
                                                                    .instrumentdetails
                                                                    .instrumentno && (
                                                                    <InfoRow
                                                                        icon={
                                                                            <Hash className="w-4 h-4" />
                                                                        }
                                                                        label={t(
                                                                            'receipts.instrumentNo',
                                                                            'Instrument No'
                                                                        )}
                                                                        value={
                                                                            receipt
                                                                                .instrumentdetails
                                                                                .instrumentno
                                                                        }
                                                                        border={
                                                                            false
                                                                        }
                                                                        truncate
                                                                    />
                                                                )}
                                                                {receipt
                                                                    .instrumentdetails
                                                                    .chequedetails && (
                                                                    <>
                                                                        {!hideInstrumentDate && (
                                                                            <InfoRow
                                                                                icon={
                                                                                    <Calendar className="w-4 h-4" />
                                                                                }
                                                                                label={t(
                                                                                    'receipts.chequeDate',
                                                                                    'Cheque Date'
                                                                                )}
                                                                                value={
                                                                                    formatDatePref(
                                                                                        receipt
                                                                                            .instrumentdetails
                                                                                            .chequedetails
                                                                                            .chequedate
                                                                                    ) ||
                                                                                    '—'
                                                                                }
                                                                                border={
                                                                                    false
                                                                                }
                                                                            />
                                                                        )}
                                                                        <InfoRow
                                                                            icon={
                                                                                <Building2 className="w-4 h-4" />
                                                                            }
                                                                            label={t(
                                                                                'receipts.bankName',
                                                                                'Bank'
                                                                            )}
                                                                            value={
                                                                                receipt
                                                                                    .instrumentdetails
                                                                                    .chequedetails
                                                                                    .bankdetails
                                                                                    ?.bankname ||
                                                                                '—'
                                                                            }
                                                                            border={
                                                                                false
                                                                            }
                                                                        />
                                                                        {receipt
                                                                            .instrumentdetails
                                                                            .chequedetails
                                                                            .bankdetails
                                                                            ?.ifsccode && (
                                                                            <InfoRow
                                                                                icon={
                                                                                    <Hash className="w-4 h-4" />
                                                                                }
                                                                                label={t(
                                                                                    'receipts.ifscCode',
                                                                                    'IFSC'
                                                                                )}
                                                                                value={
                                                                                    receipt
                                                                                        .instrumentdetails
                                                                                        .chequedetails
                                                                                        .bankdetails
                                                                                        .ifsccode
                                                                                }
                                                                                border={
                                                                                    false
                                                                                }
                                                                            />
                                                                        )}
                                                                    </>
                                                                )}
                                                                {receipt
                                                                    .instrumentdetails
                                                                    .demanddraftdetails && (
                                                                    <>
                                                                        {!hideInstrumentDate && (
                                                                            <InfoRow
                                                                                icon={
                                                                                    <Calendar className="w-4 h-4" />
                                                                                }
                                                                                label={t(
                                                                                    'receipts.ddDate',
                                                                                    'DD Date'
                                                                                )}
                                                                                value={
                                                                                    formatDatePref(
                                                                                        receipt
                                                                                            .instrumentdetails
                                                                                            .demanddraftdetails
                                                                                            .demanddraftdate
                                                                                    ) ||
                                                                                    '—'
                                                                                }
                                                                                border={
                                                                                    false
                                                                                }
                                                                            />
                                                                        )}
                                                                        <InfoRow
                                                                            icon={
                                                                                <Building2 className="w-4 h-4" />
                                                                            }
                                                                            label={t(
                                                                                'receipts.bankName',
                                                                                'Bank'
                                                                            )}
                                                                            value={
                                                                                receipt
                                                                                    .instrumentdetails
                                                                                    .demanddraftdetails
                                                                                    .bankdetails
                                                                                    ?.bankname ||
                                                                                '—'
                                                                            }
                                                                            border={
                                                                                false
                                                                            }
                                                                        />
                                                                    </>
                                                                )}
                                                                {receipt
                                                                    .instrumentdetails
                                                                    .paymentgatewaydetails && (
                                                                    <>
                                                                        <InfoRow
                                                                            icon={
                                                                                <CreditCard className="w-4 h-4" />
                                                                            }
                                                                            label={t(
                                                                                'receipts.paymentMethod',
                                                                                'Method'
                                                                            )}
                                                                            value={
                                                                                receipt
                                                                                    .instrumentdetails
                                                                                    .paymentgatewaydetails
                                                                                    .pygtmethod ||
                                                                                receipt
                                                                                    .instrumentdetails
                                                                                    .paymentgatewaydetails
                                                                                    .method
                                                                                    ? t(
                                                                                          `finance.paymentMethods.${receipt.instrumentdetails.paymentgatewaydetails.pygtmethod || receipt.instrumentdetails.paymentgatewaydetails.method}`
                                                                                      )
                                                                                    : '-'
                                                                            }
                                                                            border={
                                                                                false
                                                                            }
                                                                        />
                                                                        <InfoRow
                                                                            icon={
                                                                                <Hash className="w-4 h-4" />
                                                                            }
                                                                            label={t(
                                                                                'receipts.merchantId',
                                                                                'Merchant ID'
                                                                            )}
                                                                            value={
                                                                                receipt
                                                                                    .instrumentdetails
                                                                                    .paymentgatewaydetails
                                                                                    .mid
                                                                            }
                                                                            border={
                                                                                false
                                                                            }
                                                                        />
                                                                    </>
                                                                )}
                                                                {/* NEFT Details */}
                                                                {receipt
                                                                    .instrumentdetails
                                                                    .neftdetails && (
                                                                    <InfoRow
                                                                        icon={
                                                                            <Calendar className="w-4 h-4" />
                                                                        }
                                                                        label={t(
                                                                            'receipts.remittanceDate',
                                                                            'Remittance Date'
                                                                        )}
                                                                        value={
                                                                            formatDatePref(
                                                                                receipt
                                                                                    .instrumentdetails
                                                                                    .neftdetails
                                                                                    .remittancedate
                                                                            ) ||
                                                                            '—'
                                                                        }
                                                                        border={
                                                                            false
                                                                        }
                                                                    />
                                                                )}
                                                                {/* EFT Details */}
                                                                {receipt
                                                                    .instrumentdetails
                                                                    .eftdetails && (
                                                                    <>
                                                                        {receipt
                                                                            .instrumentdetails
                                                                            .eftdetails
                                                                            .eftmethod && (
                                                                            <InfoRow
                                                                                icon={
                                                                                    <CreditCard className="w-4 h-4" />
                                                                                }
                                                                                label={t(
                                                                                    'receipts.eftMethod',
                                                                                    'EFT Method'
                                                                                )}
                                                                                value={
                                                                                    receipt
                                                                                        .instrumentdetails
                                                                                        .eftdetails
                                                                                        .eftmethod
                                                                                }
                                                                                border={
                                                                                    false
                                                                                }
                                                                            />
                                                                        )}
                                                                        {!hideInstrumentDate &&
                                                                            receipt
                                                                                .instrumentdetails
                                                                                .eftdetails
                                                                                .transferdate && (
                                                                                <InfoRow
                                                                                    icon={
                                                                                        <Calendar className="w-4 h-4" />
                                                                                    }
                                                                                    label={t(
                                                                                        'receipts.transferDate',
                                                                                        'Transfer Date'
                                                                                    )}
                                                                                    value={
                                                                                        formatDatePref(
                                                                                            receipt
                                                                                                .instrumentdetails
                                                                                                .eftdetails
                                                                                                .transferdate
                                                                                        ) ||
                                                                                        '—'
                                                                                    }
                                                                                    border={
                                                                                        false
                                                                                    }
                                                                                />
                                                                            )}
                                                                        {receipt
                                                                            .instrumentdetails
                                                                            .eftdetails
                                                                            .bankdetails
                                                                            ?.bankname && (
                                                                            <InfoRow
                                                                                icon={
                                                                                    <Building2 className="w-4 h-4" />
                                                                                }
                                                                                label={t(
                                                                                    'receipts.bankName',
                                                                                    'Bank'
                                                                                )}
                                                                                value={
                                                                                    receipt
                                                                                        .instrumentdetails
                                                                                        .eftdetails
                                                                                        .bankdetails
                                                                                        .bankname
                                                                                }
                                                                                border={
                                                                                    false
                                                                                }
                                                                            />
                                                                        )}
                                                                    </>
                                                                )}
                                                                {/* Cash Deposit Details */}
                                                                {receipt
                                                                    .instrumentdetails
                                                                    .cashdepositdetails && (
                                                                    <InfoRow
                                                                        icon={
                                                                            <Hash className="w-4 h-4" />
                                                                        }
                                                                        label={t(
                                                                            'receipts.cdAccountNo',
                                                                            'CD Account No'
                                                                        )}
                                                                        value={
                                                                            receipt
                                                                                .instrumentdetails
                                                                                .cashdepositdetails
                                                                                .cashdepositaccountno ||
                                                                            '—'
                                                                        }
                                                                        border={
                                                                            false
                                                                        }
                                                                    />
                                                                )}
                                                                {/* Bank Guarantee Details */}
                                                                {receipt
                                                                    .instrumentdetails
                                                                    .bankguaranteedetails && (
                                                                    <InfoRow
                                                                        icon={
                                                                            <Hash className="w-4 h-4" />
                                                                        }
                                                                        label={t(
                                                                            'receipts.bgAccountNo',
                                                                            'BG Account No'
                                                                        )}
                                                                        value={
                                                                            receipt
                                                                                .instrumentdetails
                                                                                .bankguaranteedetails
                                                                                .bankguaranteeno ||
                                                                            '—'
                                                                        }
                                                                        border={
                                                                            false
                                                                        }
                                                                    />
                                                                )}
                                                                {/* Credit Line Details */}
                                                                {receipt
                                                                    .instrumentdetails
                                                                    .creditlinedetails && (
                                                                    <InfoRow
                                                                        icon={
                                                                            <Hash className="w-4 h-4" />
                                                                        }
                                                                        label={t(
                                                                            'receipts.clAccountNo',
                                                                            'Credit Line Account'
                                                                        )}
                                                                        value={
                                                                            receipt
                                                                                .instrumentdetails
                                                                                .creditlinedetails
                                                                                .creditlineaccountno ||
                                                                            '—'
                                                                        }
                                                                        border={
                                                                            false
                                                                        }
                                                                    />
                                                                )}
                                                            </div>
                                                        </>
                                                    )}

                                                {/* Source Details */}
                                                {receipt.sourcedetails &&
                                                    (receipt.sourcedetails
                                                        .branchcode ||
                                                        receipt.sourcedetails
                                                            .intermediaryid) && (
                                                        <>
                                                            <div className="border-t border-slate-100 dark:border-slate-700/50 my-5" />
                                                            <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
                                                                <Shield className="w-4 h-4 text-primary-500" />
                                                                {t(
                                                                    'receipts.sourceDetails',
                                                                    'Source Details'
                                                                )}
                                                            </h4>
                                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                                                {receipt
                                                                    .sourcedetails
                                                                    .branchcode && (
                                                                    <InfoRow
                                                                        icon={
                                                                            <Hash className="w-4 h-4" />
                                                                        }
                                                                        label={t(
                                                                            'receipts.branchCode',
                                                                            'Branch Code'
                                                                        )}
                                                                        value={
                                                                            receipt
                                                                                .sourcedetails
                                                                                .branchcode
                                                                        }
                                                                        border={
                                                                            false
                                                                        }
                                                                    />
                                                                )}
                                                                {receipt
                                                                    .sourcedetails
                                                                    .intermediaryid && (
                                                                    <InfoRow
                                                                        icon={
                                                                            <User className="w-4 h-4" />
                                                                        }
                                                                        label={t(
                                                                            'receipts.intermediaryId',
                                                                            'Intermediary ID'
                                                                        )}
                                                                        value={
                                                                            receipt
                                                                                .sourcedetails
                                                                                .intermediaryid
                                                                        }
                                                                        border={
                                                                            false
                                                                        }
                                                                    />
                                                                )}
                                                            </div>
                                                        </>
                                                    )}

                                                {/* House Bank Details */}
                                                {receipt.housebankdetails &&
                                                    (receipt.housebankdetails
                                                        .bankname ||
                                                        receipt.housebankdetails
                                                            .accountnumber) && (
                                                        <>
                                                            <div className="border-t border-slate-100 dark:border-slate-700/50 my-5" />
                                                            <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
                                                                <Building2 className="w-4 h-4 text-emerald-500" />
                                                                {t(
                                                                    'receipts.houseBankDetails',
                                                                    'Deposited To'
                                                                )}
                                                            </h4>
                                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                                                {receipt
                                                                    .housebankdetails
                                                                    .housebankcode && (
                                                                    <InfoRow
                                                                        icon={
                                                                            <Hash className="w-4 h-4" />
                                                                        }
                                                                        label={t(
                                                                            'receipts.houseBankCode',
                                                                            'Bank Code'
                                                                        )}
                                                                        value={
                                                                            receipt
                                                                                .housebankdetails
                                                                                .housebankcode
                                                                        }
                                                                        border={
                                                                            false
                                                                        }
                                                                    />
                                                                )}
                                                                {receipt
                                                                    .housebankdetails
                                                                    .bankname && (
                                                                    <InfoRow
                                                                        icon={
                                                                            <Building2 className="w-4 h-4" />
                                                                        }
                                                                        label={t(
                                                                            'receipts.bankName',
                                                                            'Bank Name'
                                                                        )}
                                                                        value={
                                                                            receipt
                                                                                .housebankdetails
                                                                                .bankname
                                                                        }
                                                                        border={
                                                                            false
                                                                        }
                                                                    />
                                                                )}
                                                                {receipt
                                                                    .housebankdetails
                                                                    .accountnumber && (
                                                                    <InfoRow
                                                                        icon={
                                                                            <Hash className="w-4 h-4" />
                                                                        }
                                                                        label={t(
                                                                            'receipts.accountNumber',
                                                                            'Account No'
                                                                        )}
                                                                        value={
                                                                            receipt
                                                                                .housebankdetails
                                                                                .accountnumber
                                                                        }
                                                                        border={
                                                                            false
                                                                        }
                                                                    />
                                                                )}
                                                            </div>
                                                        </>
                                                    )}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Blocks Tab */}
                                {activeTab === 'blocks' && (
                                    <div className="space-y-6">
                                        <Card>
                                            <BlocksTable
                                                blocks={
                                                    (receipt.blocks ||
                                                        []) as FinancialAccountBlock[]
                                                }
                                                accountNo={receipt.receiptid}
                                                onRelease={async (
                                                    blockNo: string
                                                ) => {
                                                    try {
                                                        const { companycode } =
                                                            getSelectedConfig()
                                                        await unblockFinancialAccountAmount(
                                                            blockNo,
                                                            companycode
                                                        )
                                                        showSuccess(
                                                            t(
                                                                'finance.blocks.releaseSuccess',
                                                                'Block released successfully'
                                                            )
                                                        )
                                                        fetchReceipt()
                                                    } catch (error) {
                                                        showError(
                                                            t(
                                                                'finance.blocks.releaseError',
                                                                'Failed to release block'
                                                            )
                                                        )
                                                    }
                                                }}
                                                onAdd={
                                                    isTerminalStatus
                                                        ? undefined
                                                        : () =>
                                                              setIsBlockModalOpen(
                                                                  true
                                                              )
                                                }
                                            />
                                        </Card>
                                    </div>
                                )}

                                {/* Mappings Tab */}
                                {activeTab === 'mappings' && (
                                    <Card variant="elevated" padding="md">
                                        <MappingsTab
                                            mappings={receipt.receiptmappings}
                                            receiptId={receipt.receiptid}
                                            receiptInstrument={
                                                receipt.instrument
                                            }
                                            receiptStatus={
                                                receipt.receiptstatus
                                            }
                                            nonPolicyPurposes={
                                                nonPolicyPurposes
                                            }
                                            policyPurposes={policyPurposes}
                                            allowedStatusesForUtilisation={
                                                allowedStatusesForUtilisation
                                            }
                                            isAdmin={isAdmin}
                                            onUnmap={async (
                                                mapping: MappingEntry
                                            ) => {
                                                try {
                                                    const refData =
                                                        parseJsonString(
                                                            mapping.referenceid
                                                        )
                                                    const effectiveDate =
                                                        getTodayApiFormat()
                                                    await unmapReceiptMapping(
                                                        receipt.receiptid,
                                                        [
                                                            {
                                                                referenceid:
                                                                    refData,
                                                            },
                                                        ],
                                                        effectiveDate
                                                    )
                                                    showSuccess(
                                                        t(
                                                            'finance.unmapSuccess',
                                                            'Mapping removed successfully'
                                                        )
                                                    )
                                                    fetchReceipt()
                                                } catch (error) {
                                                    logger.error(
                                                        'ReceiptDetail',
                                                        'Failed to unmap:',
                                                        error
                                                    )
                                                    showError(
                                                        t(
                                                            'finance.unmapError',
                                                            'Failed to remove mapping'
                                                        )
                                                    )
                                                }
                                            }}
                                            onCancel={async (
                                                mapping: MappingEntry
                                            ) => {
                                                try {
                                                    const refData =
                                                        parseJsonString(
                                                            mapping.referenceid
                                                        )
                                                    const effectiveDate =
                                                        getTodayApiFormat()
                                                    await cancelReceiptFromReferences(
                                                        receipt.receiptid,
                                                        [
                                                            {
                                                                referenceid:
                                                                    refData,
                                                            },
                                                        ],
                                                        effectiveDate
                                                    )
                                                    showSuccess(
                                                        t(
                                                            'finance.cancelMappingSuccess',
                                                            'Mapping cancelled successfully'
                                                        )
                                                    )
                                                    fetchReceipt()
                                                } catch (error) {
                                                    logger.error(
                                                        'ReceiptDetail',
                                                        'Failed to cancel mapping:',
                                                        error
                                                    )
                                                    showError(
                                                        t(
                                                            'finance.cancelMappingError',
                                                            'Failed to cancel mapping'
                                                        )
                                                    )
                                                }
                                            }}
                                            onUtilise={async (
                                                mapping: MappingEntry
                                            ) => {
                                                setUtiliseMapping(mapping)
                                                setIsUtiliseModalOpen(true)
                                            }}
                                        />
                                    </Card>
                                )}

                                {/* Statement Tab */}
                                {activeTab === 'statement' && (
                                    <Card variant="elevated" padding="md">
                                        <StatementTab
                                            statement={receipt.statement}
                                            accountNo={receiptId || undefined}
                                            instrumentType="receipt"
                                        />
                                    </Card>
                                )}

                                {/* Accounting Tab */}
                                {activeTab === 'accounting' && (
                                    <Card variant="elevated" padding="md">
                                        <AccountingEntriesTab
                                            entries={receipt.accounting}
                                            accountsentryids={
                                                receipt.accountsentryids
                                            }
                                        />
                                    </Card>
                                )}

                                {/* Service Requests Tab */}
                                {activeTab === 'servicerequests' && (
                                    <Card variant="elevated" padding="md">
                                        <ServiceRequestsTab
                                            serviceRequests={
                                                receipt.servicerequests
                                            }
                                        />
                                    </Card>
                                )}

                                {/* Stamp Duty Transactions Tab */}
                                {activeTab === 'stampdutytransactions' && (
                                    <div className="space-y-4">
                                        {!receipt.stampdutytransactions ||
                                        receipt.stampdutytransactions.length ===
                                            0 ? (
                                            <div className="flex flex-col items-center justify-center py-12 text-slate-400 dark:text-slate-500">
                                                <FileText className="w-10 h-10 mb-3 opacity-40" />
                                                <p className="text-sm">
                                                    {t(
                                                        'finance.stampDuty.noTransactions',
                                                        'No stamp duty transactions found'
                                                    )}
                                                </p>
                                            </div>
                                        ) : (
                                            <div className="overflow-x-auto rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                                                <table className="w-full text-sm">
                                                    <thead>
                                                        <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200/60 dark:border-slate-700/60">
                                                            <th className="text-left px-4 py-3 font-semibold text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider">
                                                                {t(
                                                                    'finance.stampDuty.stampId',
                                                                    'Stamp ID'
                                                                )}
                                                            </th>
                                                            <th className="text-left px-4 py-3 font-semibold text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider">
                                                                {t(
                                                                    'finance.stampDuty.transactionType',
                                                                    'Transaction Type'
                                                                )}
                                                            </th>
                                                            <th className="text-left px-4 py-3 font-semibold text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider">
                                                                {t(
                                                                    'finance.stampDuty.accountingType',
                                                                    'Accounting Type'
                                                                )}
                                                            </th>
                                                            <th className="text-right px-4 py-3 font-semibold text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider">
                                                                {t(
                                                                    'finance.stampDuty.transactionAmount',
                                                                    'Transaction Amount'
                                                                )}
                                                            </th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                                                        {receipt.stampdutytransactions.map(
                                                            (tx, idx) => (
                                                                <tr
                                                                    key={
                                                                        tx.stampid ??
                                                                        idx
                                                                    }
                                                                    className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors"
                                                                >
                                                                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300 font-mono text-xs">
                                                                        {tx.stampid ??
                                                                            '—'}
                                                                    </td>
                                                                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                                                                        {tx.transactiontype ??
                                                                            '—'}
                                                                    </td>
                                                                    <td className="px-4 py-3">
                                                                        {tx.accountingtype ? (
                                                                            <span
                                                                                className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                                                                                    tx.accountingtype ===
                                                                                    'CR'
                                                                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                                                                                        : 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
                                                                                }`}
                                                                            >
                                                                                {
                                                                                    tx.accountingtype
                                                                                }
                                                                            </span>
                                                                        ) : (
                                                                            <span className="text-slate-400 dark:text-slate-500">
                                                                                —
                                                                            </span>
                                                                        )}
                                                                    </td>
                                                                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-800 dark:text-slate-100">
                                                                        {formatCurrency(
                                                                            tx.transactionamount ??
                                                                                0
                                                                        )}
                                                                    </td>
                                                                </tr>
                                                            )
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Status Tab */}
                                {activeTab === 'status' && (
                                    <StatusManagementTab
                                        currentStatus={receipt.receiptstatus}
                                        statusDetails={receipt.statusdetails}
                                        startDate={receipt.effectivedate}
                                        instrumentType="receipt"
                                        transitionMatrix={
                                            statusTransitionMatrix
                                        }
                                        instrumentCode={
                                            receipt.instrument || ''
                                        }
                                        negativeStatuses={negativeStatuses}
                                        reasonOptions={reasonOptions}
                                        requiresEffectiveDate={true}
                                        onStatusUpdate={handleStatusUpdate}
                                        getStatusColor={(status) =>
                                            getReceiptStatusColor(
                                                status as ReceiptStatus
                                            )
                                        }
                                        getStatusLabel={(status) =>
                                            t(
                                                `finance.receiptStatuses.${status}`,
                                                status
                                            )
                                        }
                                    />
                                )}

                                {/* Limits Tab */}
                                {activeTab === 'limits' && (
                                    <div className="space-y-6">
                                        <Card>
                                            <LimitsTable
                                                limits={
                                                    (receipt.limits ||
                                                        []) as FinancialAccountLimit[]
                                                }
                                                accountType="RECEIPT"
                                                accountNo={receipt.receiptid}
                                                onEdit={
                                                    canEditLimit
                                                        ? (
                                                              limit: FinancialAccountLimit
                                                          ) => {
                                                              setEditingLimit(
                                                                  limit
                                                              )
                                                              setIsLimitModalOpen(
                                                                  true
                                                              )
                                                          }
                                                        : undefined
                                                }
                                                onDelete={async (
                                                    limitNo: string
                                                ) => {
                                                    // TODO: Implement delete confirmation
                                                    logger.debug(
                                                        'ReceiptDetail',
                                                        'Delete limit:',
                                                        limitNo
                                                    )
                                                }}
                                                onAdd={
                                                    isTerminalStatus
                                                        ? undefined
                                                        : () => {
                                                              setEditingLimit(
                                                                  undefined
                                                              )
                                                              setIsLimitModalOpen(
                                                                  true
                                                              )
                                                          }
                                                }
                                            />
                                        </Card>
                                    </div>
                                )}
                            </div>
                        </Card>
                    </div>

                    {/* Sidebar - Right Column - Sticky */}
                    <div className="xl:sticky xl:top-20 xl:self-start space-y-4">
                        {/* Financial Summary Card */}
                        <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-white via-slate-50/30 to-white dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                            <div className="absolute -top-16 -right-16 w-32 h-32 bg-linear-to-br from-primary-400-10 to-transparent rounded-full blur-xl pointer-events-none" />
                            <div className="relative p-5">
                                <div className="flex items-center gap-3 mb-5">
                                    <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-linear-to-br from-primary-100 to-primary-50 dark:from-slate-700 dark:to-slate-800 border border-primary-200 dark:border-slate-600">
                                        <TrendingUp className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                                    </div>
                                    <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100 font-display">
                                        {t(
                                            'receipts.financialSummary',
                                            'Financial Summary'
                                        )}
                                    </h3>
                                </div>

                                {/* Primary Amount - Received */}
                                <div className="mb-4 p-3 rounded-xl bg-linear-to-br from-primary-50 to-primary-100 dark:from-slate-700 dark:to-slate-700/50 border border-primary-100 dark:border-slate-600/50">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-medium uppercase tracking-wider text-primary-600 dark:text-primary-400">
                                            {t(
                                                'receipts.receivedAmount',
                                                'Received'
                                            )}
                                        </span>
                                        <span className="text-lg font-bold text-primary-700 dark:text-primary-300 tabular-nums">
                                            {formatCurrency(
                                                receipt.receivedamount ?? 0
                                            )}
                                        </span>
                                    </div>
                                    {(receipt.receivedamount ?? 0) > 0 && (
                                        <p className="mt-1.5 text-xs text-primary-600/70 dark:text-white/70 italic">
                                            {convertNumberToWords(
                                                receipt.receivedamount ?? 0,
                                                receipt.currencycode
                                            )}
                                        </p>
                                    )}
                                </div>

                                {/* Amount Breakdown */}
                                <div className="space-y-2.5">
                                    <div className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                                        <div className="flex items-center gap-2">
                                            <div className="w-2 h-2 rounded-full bg-emerald-500" />
                                            <span className="text-sm text-slate-600 dark:text-slate-400">
                                                {t(
                                                    'receipts.allotedAmount',
                                                    'Allotted'
                                                )}
                                            </span>
                                        </div>
                                        <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                                            {formatCurrency(
                                                receipt.allotedamount ?? 0
                                            )}
                                        </span>
                                    </div>

                                    {(receipt.refundedamount ?? 0) > 0 && (
                                        <div className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                                            <div className="flex items-center gap-2">
                                                <div className="w-2 h-2 rounded-full bg-amber-500" />
                                                <span className="text-sm text-slate-600 dark:text-slate-400">
                                                    {t(
                                                        'receipts.refundedAmount',
                                                        'Refunded'
                                                    )}
                                                </span>
                                            </div>
                                            <span className="text-sm font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                                                {formatCurrency(
                                                    receipt.refundedamount ?? 0
                                                )}
                                            </span>
                                        </div>
                                    )}

                                    {(receipt.blockedamount ?? 0) > 0 && (
                                        <div className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                                            <div className="flex items-center gap-2">
                                                <div className="w-2 h-2 rounded-full bg-rose-500" />
                                                <span className="text-sm text-slate-600 dark:text-slate-400">
                                                    {t(
                                                        'receipts.blockedAmount',
                                                        'Blocked'
                                                    )}
                                                </span>
                                            </div>
                                            <span className="text-sm font-semibold text-rose-700 dark:text-rose-300 tabular-nums">
                                                {formatCurrency(
                                                    receipt.blockedamount ?? 0
                                                )}
                                            </span>
                                        </div>
                                    )}
                                </div>

                                {/* Total Balance - Footer */}
                                <div className="mt-4 pt-4 border-t border-slate-200/60 dark:border-slate-700/60">
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                            {t(
                                                'receipts.totalBalance',
                                                'Balance'
                                            )}
                                        </span>
                                        <span className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                                            {formatCurrency(
                                                receipt.balanceamount ?? 0
                                            )}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Account Actions Card - Only show for active statuses, component handles hiding if no actions */}
                        {['ACPT', 'RLSD', 'SUBM', 'DEPS'].includes(
                            receipt.receiptstatus
                        ) && (
                            <FinancialAccountActions
                                cardTitle={t(
                                    'finance.accountActions',
                                    'Account Actions'
                                )}
                                accountType="RECEIPT"
                                accountId={receipt.receiptid}
                                currentBalance={receipt.balanceamount ?? 0}
                                currentLimit={receipt.receivedamount ?? 0}
                                blockedAmount={receipt.blockedamount ?? 0}
                                currencyCode={receipt.currencycode || 'INR'}
                                onActionComplete={() => {
                                    fetchReceipt()
                                    setActiveTab('blocks')
                                }}
                                showMapReceipt={
                                    (receipt.balanceamount ?? 0) > 0
                                }
                                onMapReceiptClick={() =>
                                    setIsMappingModalOpen(true)
                                }
                                showRefund={
                                    (receipt.balanceamount ?? 0) > 0 &&
                                    receipt.receiptstatus === 'RLSD'
                                }
                                onRefundClick={() => {
                                    navigateSecure(
                                        '/banking/refunds/new',
                                        receipt.receiptid,
                                        {
                                            queryParams: {
                                                source: 'RCPT',
                                                amount: String(
                                                    receipt.balanceamount ?? 0
                                                ),
                                                currency:
                                                    receipt.currencycode ||
                                                    'INR',
                                                returnTo:
                                                    window.location.pathname,
                                            },
                                        }
                                    )
                                }}
                                showSetLimit={hasAccess(
                                    PERMISSIONS.BANKING.RECEIPTS.LIMITS
                                )}
                                onSetLimitClick={() => {
                                    setEditingLimit(undefined)
                                    setIsLimitModalOpen(true)
                                }}
                                showBlock={hasAccess(
                                    PERMISSIONS.BANKING.RECEIPTS.BLOCKS
                                )}
                                onBlockClick={() => setIsBlockModalOpen(true)}
                            />
                        )}
                    </div>
                </div>
            </div>

            {/* Limit Modal */}
            <LimitModal
                mode="modal"
                isOpen={isLimitModalOpen}
                accountType="RECEIPT"
                accountNo={receipt.receiptid}
                editingLimit={editingLimit}
                currencyCode={receipt.currencycode}
                onClose={() => {
                    setIsLimitModalOpen(false)
                    setEditingLimit(undefined)
                }}
                onSave={async (limit) => {
                    if (editingLimit?.financialaccountlimitno) {
                        await updateLimit(
                            'RECEIPT',
                            editingLimit.financialaccountlimitno,
                            receipt.receiptid,
                            {
                                limitamount: limit.limitamount,
                                limitutilisationtype:
                                    limit.limitutilisationtype,
                                currencycode: limit.currencycode,
                                startdate: limit.startdate,
                                enddate: limit.enddate,
                                lob: limit.lob,
                                sublob: limit.sublob,
                                productid: limit.productid?.toString(),
                                policyid: limit.policyid,
                            }
                        )
                        showSuccess(
                            t(
                                'finance.limits.updateSuccess',
                                'Limit updated successfully'
                            )
                        )
                    } else {
                        await createLimit({
                            accounttype: 'RECEIPT',
                            accountno: receipt.receiptid,
                            ...limit,
                        })
                        showSuccess(
                            t(
                                'finance.limits.addSuccess',
                                'Limit added successfully'
                            )
                        )
                    }
                    await fetchReceipt()
                    setIsLimitModalOpen(false)
                    setEditingLimit(undefined)
                    setActiveTab('limits')
                }}
            />

            {/* Block Form Modal */}
            <BlockFormModal
                isOpen={isBlockModalOpen}
                accountType="RECEIPT"
                accountNo={receipt.receiptid}
                availableBalance={receipt.balanceamount ?? 0}
                onClose={() => setIsBlockModalOpen(false)}
                onSave={async () => {
                    showSuccess(
                        t(
                            'finance.blocks.addSuccess',
                            'Block added successfully'
                        )
                    )
                    await fetchReceipt()
                    setIsBlockModalOpen(false)
                    setActiveTab('blocks')
                }}
            />

            {/* Receipt Mapping Modal */}
            <ReceiptMappingModal
                isOpen={isMappingModalOpen}
                onClose={() => setIsMappingModalOpen(false)}
                receipt={receipt as unknown as MappingReceipt}
                onSuccess={() => {
                    fetchReceipt()
                    setIsMappingModalOpen(false)
                    setActiveTab('mappings')
                }}
            />

            {/* Utilise Amount Modal (Test Mode) */}
            <UtiliseAmountModal
                isOpen={isUtiliseModalOpen}
                onClose={() => {
                    setIsUtiliseModalOpen(false)
                    setUtiliseMapping(null)
                }}
                mapping={utiliseMapping}
                receiptId={receipt.receiptid}
                onConfirm={async (referenceId, amount) => {
                    try {
                        const effectiveDate = getTodayApiFormat()
                        const refData = parseJsonString(
                            utiliseMapping?.referenceid
                        )
                        await utiliseReceiptMappingAmount({
                            purpose: utiliseMapping?.purpose || '',
                            effectiveDate,
                            currencyCode: utiliseMapping?.currencycode || 'INR',
                            referenceId,
                            receiptId: receipt.receiptid,
                            amount,
                            filterParam: refData,
                        })
                        showSuccess(
                            t(
                                'finance.utiliseSuccess',
                                'Amount utilised successfully'
                            )
                        )
                        fetchReceipt()
                    } catch (error) {
                        logger.error(
                            'ReceiptDetail',
                            'Failed to utilise amount:',
                            error
                        )
                        showError(
                            t(
                                'finance.utiliseError',
                                'Failed to utilise amount'
                            )
                        )
                        throw error
                    }
                }}
            />
        </>
    )
}

/**
 * Base component (non-overridable).
 * Used by client overrides to avoid circular rendering.
 */
export const ReceiptDetailBase: React.FC<ReceiptDetailProps> = (props) => (
    <ReceiptDetailContent {...props} />
)

/**
 * Main component - overridable by clients
 */
export const ReceiptDetail = overridable('ReceiptDetail', ReceiptDetailBase)

export default ReceiptDetail
