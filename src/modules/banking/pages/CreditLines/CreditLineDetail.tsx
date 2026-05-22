/**
 * Credit Line Detail Page - View and manage credit line
 * Tabs: Info, Statement, Limits, Drawdowns, Status
 */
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
    DollarSign,
    FileText,
    Hash,
    Lock,
    Percent,
    Plus,
    RefreshCw,
    Settings,
    Shield,
    TrendingUp,
    User,
    XCircle,
} from 'lucide-react'
import React, { useCallback, useEffect, useMemo, useState } from 'react'

import {
    TabButton,
    ScrollableTabBar,
    PageLoader,
    InfoRow,
} from '@/components/ui'
import { Card } from '@/components/ui/Card'
import { useFeedback } from '@/components/ui/feedback'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import { useGoBack } from '@/hooks'
import { useSecureNavigate, useSecureParam } from '@/hooks/useSecureUrl'
import {
    AccountingEntriesTab,
    BlockFormModal,
    BlocksTable,
    ChannelDetailsSection,
    CloseAccountModal,
    LimitModal,
    LimitsTable,
    ServiceRequestsTab,
    StatementTab,
    StatusManagementTab,
} from '@/modules/banking/components'
import { FinancialAccountActions } from '@/modules/banking/components/FinancialAccountActions'
import { useCanEditLimit } from '@/store/templateAccessStore'
import {
    TERMINAL_STATUSES,
    type CreditLine,
    type FinancialAccountBlock,
    type FinancialAccountLimit,
    type InstrumentStatus,
} from '@/types/financialInstruments.types'
import { getSelectedConfig } from '@/utils/apiClient'
import {
    extractPayerFromAccountHolder,
    calculateTotalBlockedAmount,
} from '@/utils/financeUtils'
import { logger } from '@/utils/logger'
import { unblockFinancialAccountAmount } from '@modules/banking/services/blockService'
import {
    getCreditLineById,
    getInstrumentStatusColor,
    getInstrumentStatusLabel,
    updateCreditLineStatus,
} from '@modules/banking/services/financialInstrumentsService'
import {
    createLimit,
    updateLimit,
} from '@modules/banking/services/limitService'

import { SaveReceiptModal } from '../../components/SaveReceiptModal'

// Tab types
type TabType =
    | 'details'
    | 'statement'
    | 'limits'
    | 'blocks'
    | 'drawdowns'
    | 'accounting'
    | 'servicerequests'
    | 'status'

// DEMO: Drawdown entry interface - Update when API is available
interface DrawdownEntry {
    id: string
    drawdownDate: string
    amount: number
    purpose: string
    reference: string
    status: 'ACTIVE' | 'REPAID' | 'OVERDUE'
    dueDate: string
    outstandingAmount: number
    interestAccrued: number
}

// Status badge component
const StatusBadge: React.FC<{ status: InstrumentStatus }> = ({ status }) => {
    const { t } = useTranslation()
    const colors = getInstrumentStatusColor(status)
    return (
        <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${colors.bg} ${colors.text} ${colors.darkBg} ${colors.darkText}`}
        >
            {status === 'ACTV' && <CheckCircle2 className="w-3.5 h-3.5" />}
            {status === 'INACTV' && <Clock className="w-3.5 h-3.5" />}
            {status === 'CLSD' && <XCircle className="w-3.5 h-3.5" />}
            {t(`finance.instrumentStatuses.${status}`)}
        </span>
    )
}

// Expiry warning component
const ExpiryWarning: React.FC<{ expiryDate: string }> = ({ expiryDate }) => {
    const { t } = useTranslation()
    const daysToExpiry = Math.ceil(
        (new Date(expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    )

    if (daysToExpiry < 0) {
        return (
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                <XCircle className="w-5 h-5 text-red-500" />
                <span className="text-sm font-medium text-red-700 dark:text-red-400">
                    {t('finance.expiry.expired', {
                        count: Math.abs(daysToExpiry),
                    })}
                </span>
            </div>
        )
    }

    if (daysToExpiry <= 30) {
        return (
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                <AlertCircle className="w-5 h-5 text-amber-500" />
                <span className="text-sm font-medium text-amber-700 dark:text-amber-400">
                    {t('finance.expiry.expiring', { count: daysToExpiry })}
                </span>
            </div>
        )
    }

    return null
}

export const CreditLineDetail: React.FC = () => {
    const goBack = useGoBack('/banking/credit-lines')
    const { navigateSecure } = useSecureNavigate()
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedback()

    // Decrypt the URL parameter using secure decryption
    const { id: decodedId, isLoading: isDecrypting } = useSecureParam('id')
    const creditLineId = decodedId !== null ? String(decodedId) : null

    // ALL HOOKS MUST BE DECLARED BEFORE ANY CONDITIONAL RETURNS
    const [creditLine, setCreditLine] = useState<CreditLine | null>(null)
    const [loading, setLoading] = useState(true)
    const [activeTab, setActiveTab] = useState<TabType>('details')
    const canEditLimit = useCanEditLimit()
    // Limit modal state
    const [isLimitModalOpen, setIsLimitModalOpen] = useState(false)
    const [editingLimit, setEditingLimit] = useState<any | undefined>()

    // DEMO: Placeholder drawdowns - Replace with API integration when available
    const [drawdowns] = useState<DrawdownEntry[]>([
        {
            id: 'DRW001',
            drawdownDate: '2024-12-28',
            amount: 500000,
            purpose: 'Working Capital',
            reference: 'WC-2024-001',
            status: 'ACTIVE',
            dueDate: '2025-03-28',
            outstandingAmount: 500000,
            interestAccrued: 12500,
        },
        {
            id: 'DRW002',
            drawdownDate: '2024-12-15',
            amount: 300000,
            purpose: 'Premium Payment',
            reference: 'PP-2024-005',
            status: 'ACTIVE',
            dueDate: '2025-02-15',
            outstandingAmount: 300000,
            interestAccrued: 7500,
        },
        {
            id: 'DRW003',
            drawdownDate: '2024-11-01',
            amount: 200000,
            purpose: 'Claim Settlement',
            reference: 'CS-2024-010',
            status: 'REPAID',
            dueDate: '2024-12-01',
            outstandingAmount: 0,
            interestAccrued: 0,
        },
    ])

    const activeDrawdowns = useMemo(
        () =>
            drawdowns.filter(
                (d) => d.status === 'ACTIVE' || d.status === 'OVERDUE'
            ),
        [drawdowns]
    )

    // Fetch credit line data
    const fetchCreditLine = useCallback(async () => {
        if (!creditLineId) return
        setLoading(true)
        try {
            const data = await getCreditLineById(creditLineId, {
                ACCOUNTDETAILS: {},
                ACCOUNTHOLDERDETAILS: {},
                BANKDETAILS: {},
                RMDETAILS: {},
                INTERMEDIARYDETAILS: {},
                CREDITSCOREDETAILS: {},
                COLLATERALDETAILS: {},
                LIMIT: { LIMITDETAILS: {} },
                BLOCK: { BLOCKDETAILS: {} },
                STATEMENT: {},
                ACCOUNTING: {},
                STATUSDETAILS: {},
                SERVICEREQUEST: {
                    SERVICEDETAILS: {},
                    WORKFLOWDETAILS: {
                        WFREQUESTMASTER: {},
                        ALLOWEDACTIONS: {},
                    },
                },
            })
            setCreditLine(data || null)
        } catch (error) {
            logger.error(
                'CreditLineDetail',
                'Failed to fetch credit line:',
                error
            )
            showError(t('common.fetchError', 'Failed to load data'))
        } finally {
            setLoading(false)
        }
    }, [creditLineId, showError, t])

    useEffect(() => {
        fetchCreditLine()
    }, [fetchCreditLine])

    // Handle status update - used by StatusManagementTab
    const handleStatusUpdate = useCallback(
        async ({ status }: { status: string }) => {
            if (!creditLine) return
            await updateCreditLineStatus(
                creditLine.creditlineaccountno,
                status as InstrumentStatus
            )
            await fetchCreditLine()
        },
        [creditLine, fetchCreditLine]
    )

    // Compute total blocked amount from blocks array (only BLKD status)
    const totalBlockedAmount = useMemo(
        () =>
            calculateTotalBlockedAmount(
                (creditLine?.blocks || []) as FinancialAccountBlock[]
            ),
        [creditLine?.blocks]
    )

    // Calculate utilization percentage based on limitamount and balanceamount
    const utilizationPercent = useMemo(() => {
        const limit = creditLine?.limitamount ?? 0
        if (limit === 0) return 0
        const balance = creditLine?.balanceamount ?? 0
        const used = limit - balance
        return Math.round((used / limit) * 100)
    }, [creditLine?.limitamount, creditLine?.balanceamount])

    // Block modal state
    const [isBlockModalOpen, setIsBlockModalOpen] = useState(false)
    // Close account modal state
    const [isCloseModalOpen, setIsCloseModalOpen] = useState(false)
    // Utilise modal state
    const [isUtiliseModalOpen, setIsUtiliseModalOpen] = useState(false)

    // Show loading while decrypting URL parameter
    if (isDecrypting) {
        return (
            <div className="max-w-7xl mx-auto">
                <PageLoader minHeight="content" showMessage={false} />
            </div>
        )
    }

    // Handle invalid URL parameter
    if (!creditLineId) {
        return (
            <div className="max-w-7xl mx-auto">
                <div className="text-center py-16">
                    <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-linear-to-br from-amber-500 to-amber-600 flex items-center justify-center">
                        <AlertTriangle className="w-10 h-10 text-white" />
                    </div>
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-2">
                        {t('common.invalidUrl', 'Invalid or Expired Link')}
                    </h2>
                    <p className="text-slate-500 dark:text-slate-400 mb-6">
                        {t(
                            'common.invalidUrlMessage',
                            'The link is invalid or has expired. Please navigate from the list.'
                        )}
                    </p>
                    <button
                        onClick={goBack}
                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-primary-600 hover:bg-primary-700 text-white transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        {t('creditLines.goToList', 'Go to Credit Lines')}
                    </button>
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

    if (!creditLine) {
        return (
            <div className="max-w-7xl mx-auto">
                <div className="flex flex-col items-center justify-center gap-4 py-16">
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
            </div>
        )
    }

    // Terminal statuses - view-only mode, no actions allowed
    const isTerminalStatus = TERMINAL_STATUSES.includes(creditLine.status)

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
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <div className="flex items-start gap-4">
                                <button
                                    onClick={goBack}
                                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 hover:border-slate-300 dark:hover:border-slate-500 shadow-xs hover:shadow-md transition-all duration-200"
                                >
                                    <ArrowLeft className="w-5 h-5" />
                                </button>
                                <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 bg-linear-to-br from-primary-500 to-primary-600 text-white shadow-lg shadow-primary-500-30">
                                    <Banknote className="w-6 h-6" />
                                </div>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-3">
                                        <h1 className="text-2xl font-bold text-slate-800 dark:text-white font-display">
                                            {creditLine.creditlineaccountno}
                                        </h1>
                                        <StatusBadge
                                            status={creditLine.status}
                                        />
                                    </div>
                                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                        {creditLine.accountholderdetails
                                            ?.customername || '-'}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                {!isTerminalStatus && (
                                    <button className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-primary-600 hover:bg-primary-700 text-white transition-colors">
                                        <Plus className="w-4 h-4" />
                                        {t(
                                            'creditLines.newDrawdown',
                                            'New Drawdown'
                                        )}
                                    </button>
                                )}
                                <button
                                    onClick={fetchCreditLine}
                                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                                    title={t('common.refresh', 'Refresh')}
                                >
                                    <RefreshCw className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Expiry Warning */}
                {creditLine.enddate && (
                    <ExpiryWarning expiryDate={creditLine.enddate} />
                )}

                {/* Main Content Grid - Two Column Layout */}
                <div className="grid xl:grid-cols-3 gap-6">
                    {/* Main Content - Left Column */}
                    <div className="xl:col-span-2 space-y-6 min-w-0">
                        {/* Tabs Card */}
                        <Card padding="none" variant="default">
                            <div className="p-4 border-b border-slate-200/60 dark:border-slate-700/60">
                                <ScrollableTabBar>
                                    <TabButton
                                        active={activeTab === 'details'}
                                        icon={<FileText className="w-4 h-4" />}
                                        label={t(
                                            'finance.tabs.details',
                                            'Details'
                                        )}
                                        onClick={() => setActiveTab('details')}
                                    />
                                    <TabButton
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
                                            creditLine.statement?.entries
                                                ?.length
                                        }
                                    />
                                    <TabButton
                                        active={activeTab === 'limits'}
                                        icon={<Banknote className="w-4 h-4" />}
                                        label={t(
                                            'finance.tabs.limits',
                                            'Limits'
                                        )}
                                        onClick={() => setActiveTab('limits')}
                                        badge={creditLine.limits?.length}
                                    />
                                    <TabButton
                                        active={activeTab === 'blocks'}
                                        icon={<Lock className="w-4 h-4" />}
                                        label={t(
                                            'finance.tabs.blocks',
                                            'Blocks'
                                        )}
                                        onClick={() => setActiveTab('blocks')}
                                        badge={
                                            creditLine.blocks?.filter(
                                                (b: FinancialAccountBlock) =>
                                                    b.status === 'BLKD'
                                            )?.length
                                        }
                                    />
                                    <TabButton
                                        active={activeTab === 'drawdowns'}
                                        icon={
                                            <DollarSign className="w-4 h-4" />
                                        }
                                        label={t(
                                            'finance.tabs.drawdowns',
                                            'Drawdowns'
                                        )}
                                        onClick={() =>
                                            setActiveTab('drawdowns')
                                        }
                                        badge={activeDrawdowns.length}
                                    />
                                    <TabButton
                                        active={activeTab === 'accounting'}
                                        icon={<BookOpen className="w-4 h-4" />}
                                        label={t(
                                            'finance.tabs.accounting',
                                            'Accounting'
                                        )}
                                        onClick={() =>
                                            setActiveTab('accounting')
                                        }
                                        badge={
                                            creditLine.accountsentryids?.length
                                        }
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
                                        badge={
                                            creditLine.servicerequests?.length
                                        }
                                    />
                                    <TabButton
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
                                        {/* Customer Details Section */}
                                        <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                                            <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-primary-400-40 to-transparent pointer-events-none" />
                                            <div className="p-5 sm:p-6">
                                                <div className="flex items-center gap-3.5 mb-5">
                                                    <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br from-primary-50 to-primary-100-50 dark:from-slate-700 dark:to-slate-800 border border-primary-100-50 dark:border-slate-600/50 shadow-xs text-primary-600 dark:text-primary-400">
                                                        <User className="w-5 h-5" />
                                                    </div>
                                                    <div>
                                                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                                            {t(
                                                                'creditLines.customerDetails',
                                                                'Customer Details'
                                                            )}
                                                        </h3>
                                                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                                            {t(
                                                                'creditLines.customerDetailsSubtitle',
                                                                'Customer information for this credit line'
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                                    <InfoRow
                                                        icon={
                                                            <Hash className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'creditLines.customerId',
                                                            'Customer ID'
                                                        )}
                                                        value={
                                                            creditLine
                                                                .accountholderdetails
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
                                                            'creditLines.customerName',
                                                            'Customer Name'
                                                        )}
                                                        value={
                                                            creditLine
                                                                .accountholderdetails
                                                                ?.customername ||
                                                            '—'
                                                        }
                                                        border={false}
                                                    />
                                                    <InfoRow
                                                        icon={
                                                            <Building2 className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'creditLines.customerType',
                                                            'Customer Type'
                                                        )}
                                                        value={
                                                            creditLine
                                                                .accountholderdetails
                                                                ?.customertype ===
                                                            'CORP'
                                                                ? t(
                                                                      'common.corporate',
                                                                      'Corporate'
                                                                  )
                                                                : t(
                                                                      'common.individual',
                                                                      'Individual'
                                                                  )
                                                        }
                                                        border={false}
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Credit Terms Section */}
                                        <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                                            <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-secondary-400-40 to-transparent pointer-events-none" />
                                            <div className="p-5 sm:p-6">
                                                <div className="flex items-center gap-3.5 mb-5">
                                                    <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br from-secondary-50 to-secondary-100-50 dark:from-slate-700 dark:to-slate-800 border border-secondary-100-50 dark:border-slate-600/50 shadow-xs text-secondary-600 dark:text-secondary-400">
                                                        <Percent className="w-5 h-5" />
                                                    </div>
                                                    <div>
                                                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                                            {t(
                                                                'creditLines.creditTerms',
                                                                'Credit Terms'
                                                            )}
                                                        </h3>
                                                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                                            {t(
                                                                'creditLines.creditTermsSubtitle',
                                                                'Credit rating, validity and payment terms'
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                                                    <InfoRow
                                                        icon={
                                                            <Percent className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'creditLines.creditRating',
                                                            'Credit Rating'
                                                        )}
                                                        value={
                                                            creditLine
                                                                .creditscoredetails
                                                                ?.creditrating ||
                                                            '—'
                                                        }
                                                        border={false}
                                                    />
                                                    <InfoRow
                                                        icon={
                                                            <Building2 className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'creditLines.scoringAgency',
                                                            'Scoring Agency'
                                                        )}
                                                        value={
                                                            creditLine
                                                                .creditscoredetails
                                                                ?.scoringagency ||
                                                            '—'
                                                        }
                                                        border={false}
                                                    />
                                                    <InfoRow
                                                        icon={
                                                            <Calendar className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'creditLines.startDate',
                                                            'Start Date'
                                                        )}
                                                        value={
                                                            creditLine.startdate
                                                                ? new Date(
                                                                      creditLine.startdate
                                                                  ).toLocaleDateString(
                                                                      'en-IN',
                                                                      {
                                                                          day: '2-digit',
                                                                          month: 'short',
                                                                          year: 'numeric',
                                                                      }
                                                                  )
                                                                : '—'
                                                        }
                                                        border={false}
                                                    />
                                                    <InfoRow
                                                        icon={
                                                            <Calendar className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'creditLines.endDate',
                                                            'End Date'
                                                        )}
                                                        value={
                                                            creditLine.enddate
                                                                ? new Date(
                                                                      creditLine.enddate
                                                                  ).toLocaleDateString(
                                                                      'en-IN',
                                                                      {
                                                                          day: '2-digit',
                                                                          month: 'short',
                                                                          year: 'numeric',
                                                                      }
                                                                  )
                                                                : '—'
                                                        }
                                                        border={false}
                                                    />
                                                    <InfoRow
                                                        icon={
                                                            <Calendar className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'creditLines.paymentDueDate',
                                                            'Payment Due Date'
                                                        )}
                                                        value={
                                                            creditLine.paymentduedate
                                                                ? new Date(
                                                                      creditLine.paymentduedate
                                                                  ).toLocaleDateString(
                                                                      'en-IN',
                                                                      {
                                                                          day: '2-digit',
                                                                          month: 'short',
                                                                          year: 'numeric',
                                                                      }
                                                                  )
                                                                : '—'
                                                        }
                                                        border={false}
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Collateral Details Section */}
                                        <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                                            <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-emerald-400/40 to-transparent pointer-events-none" />
                                            <div className="p-5 sm:p-6">
                                                <div className="flex items-center gap-3.5 mb-5">
                                                    <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br from-emerald-50 to-emerald-100/50 dark:from-slate-700 dark:to-slate-800 border border-emerald-100/50 dark:border-slate-600/50 shadow-xs text-emerald-600 dark:text-emerald-400">
                                                        <Shield className="w-5 h-5" />
                                                    </div>
                                                    <div>
                                                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                                            {t(
                                                                'creditLines.collateralDetails',
                                                                'Collateral & Security'
                                                            )}
                                                        </h3>
                                                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                                            {t(
                                                                'creditLines.collateralDetailsSubtitle',
                                                                'Security pledged for this credit line'
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                                {creditLine.collateraldetails ? (
                                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                                        <InfoRow
                                                            icon={
                                                                <Shield className="w-4 h-4" />
                                                            }
                                                            label={t(
                                                                'creditLines.collateralType',
                                                                'Collateral Type'
                                                            )}
                                                            value={
                                                                creditLine
                                                                    .collateraldetails
                                                                    .collateraltype ||
                                                                '—'
                                                            }
                                                            border={false}
                                                        />
                                                        <InfoRow
                                                            icon={
                                                                <DollarSign className="w-4 h-4" />
                                                            }
                                                            label={t(
                                                                'creditLines.collateralValue',
                                                                'Collateral Value'
                                                            )}
                                                            value={
                                                                creditLine
                                                                    .collateraldetails
                                                                    .collateralvalue
                                                                    ? formatCurrency(
                                                                          creditLine
                                                                              .collateraldetails
                                                                              .collateralvalue
                                                                      )
                                                                    : '—'
                                                            }
                                                            border={false}
                                                        />
                                                        {creditLine
                                                            .collateraldetails
                                                            .collateraldescription && (
                                                            <InfoRow
                                                                icon={
                                                                    <FileText className="w-4 h-4" />
                                                                }
                                                                label={t(
                                                                    'creditLines.collateralDescription',
                                                                    'Description'
                                                                )}
                                                                value={
                                                                    creditLine
                                                                        .collateraldetails
                                                                        .collateraldescription
                                                                }
                                                                border={false}
                                                            />
                                                        )}
                                                    </div>
                                                ) : (
                                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                                        {t(
                                                            'common.noCollateral',
                                                            'No collateral details available'
                                                        )}
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        {/* Approval Details Section */}
                                        {creditLine.approvaldetails && (
                                            <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                                                <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-violet-400/40 to-transparent pointer-events-none" />
                                                <div className="p-5 sm:p-6">
                                                    <div className="flex items-center gap-3.5 mb-5">
                                                        <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br from-violet-50 to-violet-100/50 dark:from-slate-700 dark:to-slate-800 border border-violet-100/50 dark:border-slate-600/50 shadow-xs text-violet-600 dark:text-violet-400">
                                                            <CheckCircle2 className="w-5 h-5" />
                                                        </div>
                                                        <div>
                                                            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                                                {t(
                                                                    'creditLines.approvalDetails',
                                                                    'Approval Details'
                                                                )}
                                                            </h3>
                                                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                                                {t(
                                                                    'creditLines.approvalDetailsSubtitle',
                                                                    'Credit line approval information'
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
                                                                'creditLines.approvedBy',
                                                                'Approved By'
                                                            )}
                                                            value={
                                                                creditLine
                                                                    .approvaldetails
                                                                    .approvedby ||
                                                                '—'
                                                            }
                                                            border={false}
                                                        />
                                                        <InfoRow
                                                            icon={
                                                                <Building2 className="w-4 h-4" />
                                                            }
                                                            label={t(
                                                                'creditLines.approvedByRole',
                                                                'Approved By Role'
                                                            )}
                                                            value={
                                                                creditLine
                                                                    .approvaldetails
                                                                    .approvedbyrole ||
                                                                '—'
                                                            }
                                                            border={false}
                                                        />
                                                        <InfoRow
                                                            icon={
                                                                <Calendar className="w-4 h-4" />
                                                            }
                                                            label={t(
                                                                'creditLines.approvalDate',
                                                                'Approval Date'
                                                            )}
                                                            value={
                                                                creditLine
                                                                    .approvaldetails
                                                                    .approvedondate
                                                                    ? new Date(
                                                                          creditLine
                                                                              .approvaldetails
                                                                              .approvedondate
                                                                      ).toLocaleDateString(
                                                                          'en-IN',
                                                                          {
                                                                              day: '2-digit',
                                                                              month: 'short',
                                                                              year: 'numeric',
                                                                          }
                                                                      )
                                                                    : '—'
                                                            }
                                                            border={false}
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {/* Channel Details Section - RM */}
                                        <ChannelDetailsSection
                                            intermediarydetails={
                                                creditLine.intermediarydetails
                                            }
                                            rmdetails={creditLine.rmdetails}
                                        />
                                    </div>
                                )}

                                {/* Statement Tab */}
                                {activeTab === 'statement' && (
                                    <Card variant="elevated" padding="md">
                                        <StatementTab
                                            statement={creditLine.statement}
                                            accountNo={
                                                creditLine.creditlineaccountno
                                            }
                                            instrumentType="creditline"
                                        />
                                    </Card>
                                )}

                                {/* Limits Tab */}
                                {activeTab === 'limits' && (
                                    <div className="space-y-6">
                                        <Card>
                                            <LimitsTable
                                                limits={
                                                    (creditLine.limits ||
                                                        []) as FinancialAccountLimit[]
                                                }
                                                accountType="CL"
                                                accountNo={
                                                    creditLine.creditlineaccountno
                                                }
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
                                                        'CreditLineDetail',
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

                                {/* Blocks Tab */}
                                {activeTab === 'blocks' && (
                                    <div className="space-y-6">
                                        <Card>
                                            <BlocksTable
                                                blocks={
                                                    (creditLine.blocks ||
                                                        []) as FinancialAccountBlock[]
                                                }
                                                accountNo={
                                                    creditLine.creditlineaccountno
                                                }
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
                                                        fetchCreditLine() // Refresh data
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

                                {/* Drawdowns Tab */}
                                {activeTab === 'drawdowns' && (
                                    <Card>
                                        <div className="flex items-center justify-between mb-4">
                                            <div>
                                                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                                    {t(
                                                        'common.activeDrawdowns',
                                                        'Drawdowns'
                                                    )}
                                                </h3>
                                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                                    {t(
                                                        'common.activeDrawdownsCount',
                                                        'Active'
                                                    )}
                                                    :{' '}
                                                    <span className="font-semibold text-amber-600 dark:text-amber-400">
                                                        {activeDrawdowns.length}
                                                    </span>
                                                </p>
                                            </div>
                                            <button className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-primary-100 dark:bg-primary-900-30 text-primary-700 dark:text-primary-400 hover:bg-primary-200 dark:hover:bg-primary-900-50 transition-colors">
                                                <Plus className="w-4 h-4" />
                                                {t(
                                                    'common.newDrawdown',
                                                    'New Drawdown'
                                                )}
                                            </button>
                                        </div>
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-sm">
                                                <thead>
                                                    <tr className="border-b border-slate-200 dark:border-slate-700">
                                                        <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                                            {t(
                                                                'common.drawdownId',
                                                                'Drawdown ID'
                                                            )}
                                                        </th>
                                                        <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                                            {t(
                                                                'common.date',
                                                                'Date'
                                                            )}
                                                        </th>
                                                        <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                                            {t(
                                                                'common.purpose',
                                                                'Purpose'
                                                            )}
                                                        </th>
                                                        <th className="text-right py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                                            {t(
                                                                'common.amount',
                                                                'Amount'
                                                            )}
                                                        </th>
                                                        <th className="text-right py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                                            {t(
                                                                'common.outstanding',
                                                                'Outstanding'
                                                            )}
                                                        </th>
                                                        <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                                            {t(
                                                                'common.dueDate',
                                                                'Due Date'
                                                            )}
                                                        </th>
                                                        <th className="text-center py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                                            {t(
                                                                'common.status',
                                                                'Status'
                                                            )}
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {drawdowns.map((dd) => (
                                                        <tr
                                                            key={dd.id}
                                                            className="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                                        >
                                                            <td className="py-3 px-4 font-mono text-xs text-slate-600 dark:text-slate-400">
                                                                {dd.id}
                                                            </td>
                                                            <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                                                                {new Date(
                                                                    dd.drawdownDate
                                                                ).toLocaleDateString(
                                                                    'en-IN',
                                                                    {
                                                                        day: '2-digit',
                                                                        month: 'short',
                                                                        year: 'numeric',
                                                                    }
                                                                )}
                                                            </td>
                                                            <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                                                                {dd.purpose}
                                                            </td>
                                                            <td className="py-3 px-4 text-right font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                                                                {formatCurrency(
                                                                    dd.amount
                                                                )}
                                                            </td>
                                                            <td className="py-3 px-4 text-right font-medium text-amber-600 dark:text-amber-400 tabular-nums">
                                                                {formatCurrency(
                                                                    dd.outstandingAmount
                                                                )}
                                                            </td>
                                                            <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                                                                {new Date(
                                                                    dd.dueDate
                                                                ).toLocaleDateString(
                                                                    'en-IN',
                                                                    {
                                                                        day: '2-digit',
                                                                        month: 'short',
                                                                        year: 'numeric',
                                                                    }
                                                                )}
                                                            </td>
                                                            <td className="py-3 px-4 text-center">
                                                                <span
                                                                    className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                                                                        dd.status ===
                                                                        'ACTIVE'
                                                                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                                                            : dd.status ===
                                                                                'REPAID'
                                                                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                                                              : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                                                    }`}
                                                                >
                                                                    {dd.status}
                                                                </span>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </Card>
                                )}

                                {/* Accounting Tab */}
                                {activeTab === 'accounting' && (
                                    <Card variant="elevated" padding="md">
                                        <AccountingEntriesTab
                                            entries={creditLine.accounting}
                                            accountsentryids={
                                                creditLine.accountsentryids
                                            }
                                        />
                                    </Card>
                                )}

                                {/* Service Requests Tab */}
                                {activeTab === 'servicerequests' && (
                                    <Card variant="elevated" padding="md">
                                        <ServiceRequestsTab
                                            serviceRequests={
                                                creditLine.servicerequests
                                            }
                                        />
                                    </Card>
                                )}

                                {/* Status Tab */}
                                {activeTab === 'status' && (
                                    <StatusManagementTab
                                        currentStatus={creditLine.status}
                                        statusDetails={creditLine.statusdetails}
                                        startDate={creditLine.startdate}
                                        instrumentType="creditline"
                                        onStatusUpdate={handleStatusUpdate}
                                        getStatusColor={(status) =>
                                            getInstrumentStatusColor(
                                                status as InstrumentStatus
                                            )
                                        }
                                        getStatusLabel={(status) =>
                                            getInstrumentStatusLabel(
                                                status as InstrumentStatus
                                            )
                                        }
                                    />
                                )}
                            </div>
                        </Card>
                    </div>

                    {/* Sidebar - Right Column - Sticky */}
                    <div className="xl:sticky xl:top-20 xl:self-start space-y-4">
                        {/* Financial Summary Card */}
                        <Card variant="elevated" padding="lg">
                            <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-4">
                                <TrendingUp className="w-5 h-5 text-primary-500" />
                                {t(
                                    'creditLines.financialSummary',
                                    'Financial Summary'
                                )}
                            </h3>

                            {/* Amount Rows */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                    <span className="text-sm text-slate-600 dark:text-slate-400">
                                        {t(
                                            'creditLines.sanctionedLimit',
                                            'Sanctioned'
                                        )}
                                    </span>
                                    <span className="text-base font-bold text-primary-700 dark:text-primary-300 tabular-nums">
                                        {formatCurrency(
                                            creditLine.limitamount || 0
                                        )}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                    <span className="text-sm text-slate-600 dark:text-slate-400">
                                        {t(
                                            'creditLines.availableLimit',
                                            'Available'
                                        )}
                                    </span>
                                    <span className="text-base font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                                        {formatCurrency(
                                            creditLine.balanceamount
                                        )}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                    <span className="text-sm text-slate-600 dark:text-slate-400">
                                        {t(
                                            'creditLines.utilizedAmount',
                                            'Utilized'
                                        )}
                                    </span>
                                    <span className="text-base font-bold text-secondary-700 dark:text-secondary-300 tabular-nums">
                                        {formatCurrency(
                                            creditLine.utilizationamount || 0
                                        )}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                    <span className="text-sm text-slate-600 dark:text-slate-400">
                                        {t(
                                            'creditLines.blockedAmount',
                                            'Blocked'
                                        )}
                                    </span>
                                    <span className="text-base font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                                        {formatCurrency(totalBlockedAmount)}
                                    </span>
                                </div>
                                {creditLine.dueamount != null && (
                                    <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                        <span className="text-sm text-slate-600 dark:text-slate-400">
                                            {t(
                                                'creditLines.dueAmount',
                                                'Due Amount'
                                            )}
                                        </span>
                                        <span className="text-base font-bold text-red-700 dark:text-red-300 tabular-nums">
                                            {formatCurrency(
                                                creditLine.dueamount
                                            )}
                                        </span>
                                    </div>
                                )}
                                <div className="flex items-center justify-between py-2">
                                    <span className="text-sm text-slate-600 dark:text-slate-400">
                                        {t(
                                            'creditLines.creditScore',
                                            'Credit Score'
                                        )}
                                    </span>
                                    <span className="text-base font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                                        {creditLine.creditscoredetails
                                            ?.creditscore || '-'}
                                    </span>
                                </div>
                            </div>

                            {/* Utilization Bar */}
                            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-sm text-slate-600 dark:text-slate-400">
                                        {t(
                                            'creditLines.utilization',
                                            'Utilization'
                                        )}
                                    </span>
                                    <span
                                        className={`text-sm font-bold ${utilizationPercent > 80 ? 'text-red-600 dark:text-red-400' : utilizationPercent > 60 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}
                                    >
                                        {utilizationPercent}%
                                    </span>
                                </div>
                                <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full rounded-full transition-all ${utilizationPercent > 80 ? 'bg-red-500' : utilizationPercent > 60 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                                        style={{
                                            width: `${utilizationPercent}%`,
                                        }}
                                    />
                                </div>
                            </div>
                        </Card>

                        {/* Account Actions Card - Only show for ACTV status, component handles hiding if no actions */}
                        {creditLine.status === 'ACTV' && (
                            <FinancialAccountActions
                                cardTitle={t(
                                    'finance.accountActions',
                                    'Account Actions'
                                )}
                                accountType="CL"
                                accountId={creditLine.creditlineaccountno}
                                currentBalance={creditLine.balanceamount ?? 0}
                                currentLimit={creditLine.limitamount ?? 0}
                                blockedAmount={totalBlockedAmount}
                                currencyCode={creditLine.currencycode || 'INR'}
                                onActionComplete={() => {
                                    fetchCreditLine()
                                    setActiveTab('blocks')
                                }}
                                showUtilise={
                                    (creditLine.balanceamount ?? 0) >
                                    (creditLine.limitamount ?? 0)
                                }
                                onUtiliseClick={() =>
                                    setIsUtiliseModalOpen(true)
                                }
                                showRefund={
                                    (creditLine.balanceamount ?? 0) >
                                    (creditLine.limitamount ?? 0)
                                }
                                onRefundClick={() => {
                                    const refundableAmount =
                                        (creditLine.balanceamount ?? 0) -
                                        (creditLine.limitamount ?? 0)
                                    navigateSecure(
                                        '/banking/refunds/new',
                                        creditLine.creditlineaccountno,
                                        {
                                            queryParams: {
                                                source: 'CL',
                                                amount: String(
                                                    refundableAmount
                                                ),
                                                currency:
                                                    creditLine.currencycode ||
                                                    'INR',
                                                returnTo:
                                                    window.location.pathname +
                                                    window.location.search,
                                            },
                                        }
                                    )
                                }}
                                showSetLimit={true}
                                onSetLimitClick={() => {
                                    setEditingLimit(undefined)
                                    setIsLimitModalOpen(true)
                                }}
                                onBlockClick={() => setIsBlockModalOpen(true)}
                            />
                        )}
                    </div>
                </div>
            </div>

            {/* Limit Form Modal - Rendered outside page container to avoid z-index/overflow issues */}
            <LimitModal
                mode="modal"
                isOpen={isLimitModalOpen}
                accountType="CL"
                accountNo={creditLine.creditlineaccountno}
                editingLimit={editingLimit}
                currencyCode={creditLine.currencycode}
                onClose={() => {
                    setIsLimitModalOpen(false)
                    setEditingLimit(undefined)
                }}
                onSave={async (limit) => {
                    // Single limit save (for edit mode)
                    if (editingLimit?.financialaccountlimitno) {
                        await updateLimit(
                            'CL',
                            editingLimit.financialaccountlimitno,
                            creditLine.creditlineaccountno,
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
                        await fetchCreditLine()
                        setIsLimitModalOpen(false)
                        setEditingLimit(undefined)
                        setActiveTab('limits')
                    }
                }}
                onSaveAll={async (limits) => {
                    // Multiple limits save (for add mode)
                    for (const limit of limits) {
                        await createLimit({
                            accounttype: 'CL',
                            accountno: creditLine.creditlineaccountno,
                            ...limit,
                        })
                    }
                    showSuccess(
                        t(
                            'finance.limits.addSuccess',
                            'Limit added successfully'
                        )
                    )
                    await fetchCreditLine()
                    setIsLimitModalOpen(false)
                    setEditingLimit(undefined)
                    setActiveTab('limits')
                }}
            />

            {/* Block Form Modal */}
            <BlockFormModal
                isOpen={isBlockModalOpen}
                accountType="CL"
                accountNo={creditLine.creditlineaccountno}
                availableBalance={creditLine.balanceamount ?? 0}
                onClose={() => setIsBlockModalOpen(false)}
                onSave={async () => {
                    showSuccess(
                        t(
                            'finance.blocks.addSuccess',
                            'Block added successfully'
                        )
                    )
                    await fetchCreditLine()
                    setIsBlockModalOpen(false)
                    setActiveTab('blocks')
                }}
            />
            {/* Close Account Modal */}
            <CloseAccountModal
                isOpen={isCloseModalOpen}
                onClose={() => setIsCloseModalOpen(false)}
                accountType="CL"
                accountNo={creditLine.creditlineaccountno}
                accountLabel={creditLine.creditlineaccountno}
                balanceAmount={creditLine.balanceamount ?? 0}
                limitAmount={creditLine.limitamount ?? 0}
                currencyCode={creditLine.currencycode}
                onSuccess={() => {
                    fetchCreditLine()
                    setActiveTab('status')
                }}
            />
            {/* Utilise Modal - Create receipt using CL funds */}
            <SaveReceiptModal
                isOpen={isUtiliseModalOpen}
                onClose={() => setIsUtiliseModalOpen(false)}
                sourceInstrument={{
                    instrumentType: 'CRLN',
                    accountNo: creditLine.creditlineaccountno,
                    accountLabel: `Credit Line - ${creditLine.accountholderdetails?.customername || creditLine.creditlineaccountno}`,
                    ...extractPayerFromAccountHolder(
                        'CRLN',
                        creditLine.accountholderdetails
                    ),
                    currencycode: creditLine.currencycode || 'INR',
                    balanceAmount:
                        (creditLine.balanceamount ?? 0) -
                        (creditLine.limitamount ?? 0),
                }}
                onSuccess={fetchCreditLine}
            />
        </>
    )
}

export default CreditLineDetail
