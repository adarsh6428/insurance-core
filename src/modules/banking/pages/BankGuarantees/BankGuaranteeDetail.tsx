/**
 * Bank Guarantee Detail Page - View and manage bank guarantee
 * Tabs: Info, Statement, Limits, Claims, Status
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
    Download,
    FileText,
    FileWarning,
    Hash,
    Lock,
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
    ReferenceCell,
    ServiceRequestsTab,
    StatementTab,
    StatusManagementTab,
} from '@/modules/banking/components'
import { FinancialAccountActions } from '@/modules/banking/components/FinancialAccountActions'
import { useCanEditLimit } from '@/store/templateAccessStore'
import {
    TERMINAL_STATUSES,
    type BankGuarantee,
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
    getBankGuaranteeById,
    getInstrumentStatusColor,
    getInstrumentStatusLabel,
    updateBankGuaranteeStatus,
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
    | 'claims'
    | 'accounting'
    | 'servicerequests'
    | 'status'

// DEMO: Claim entry interface - Update when API is available
interface ClaimEntry {
    id: string
    claimDate: string
    amount: number
    reason: string
    reference: string
    status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SETTLED'
    settledDate?: string
    settledAmount?: number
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

export const BankGuaranteeDetail: React.FC = () => {
    const goBack = useGoBack('/banking/bank-guarantees')
    const { navigateSecure } = useSecureNavigate()
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedback()

    // Decrypt the URL parameter using secure decryption
    const { id: decodedId, isLoading: isDecrypting } = useSecureParam('id')
    const guaranteeId = decodedId !== null ? String(decodedId) : null

    // ALL HOOKS MUST BE DECLARED BEFORE ANY CONDITIONAL RETURNS
    const [bankGuarantee, setBankGuarantee] = useState<BankGuarantee | null>(
        null
    )
    const [loading, setLoading] = useState(true)
    const [activeTab, setActiveTab] = useState<TabType>('details')
    const canEditLimit = useCanEditLimit()
    // Limit modal state
    const [isLimitModalOpen, setIsLimitModalOpen] = useState(false)
    const [editingLimit, setEditingLimit] = useState<any | undefined>()
    // Block modal state
    const [isBlockModalOpen, setIsBlockModalOpen] = useState(false)
    // Close account modal state
    const [isCloseModalOpen, setIsCloseModalOpen] = useState(false)
    // Utilise modal state
    const [isUtiliseModalOpen, setIsUtiliseModalOpen] = useState(false)

    // Statement is now fetched directly from the API and stored in the guarantee object.
    // We can remove the local state for transactions.

    // DEMO: Placeholder claims - Replace with API integration when available
    const [claims] = useState<ClaimEntry[]>([
        {
            id: 'CLM001',
            claimDate: '2024-12-25',
            amount: 150000,
            reason: 'Policy Default',
            reference: 'POL-2024-001',
            status: 'PENDING',
        },
        {
            id: 'CLM002',
            claimDate: '2024-11-15',
            amount: 75000,
            reason: 'Premium Non-Payment',
            reference: 'POL-2024-005',
            status: 'SETTLED',
            settledDate: '2024-11-30',
            settledAmount: 75000,
        },
    ])

    const pendingClaims = useMemo(
        () => claims.filter((c) => c.status === 'PENDING').length,
        [claims]
    )

    // Compute total blocked amount from blocks array (only BLKD status)
    const totalBlockedAmount = useMemo(
        () =>
            calculateTotalBlockedAmount(
                (bankGuarantee?.blocks || []) as FinancialAccountBlock[]
            ),
        [bankGuarantee?.blocks]
    )

    // Fetch guarantee data
    const fetchBankGuarantee = useCallback(async () => {
        if (!guaranteeId) return
        setLoading(true)
        try {
            const data = await getBankGuaranteeById(guaranteeId, {
                ACCOUNTDETAILS: {},
                ACCOUNTHOLDERDETAILS: {},
                BANKDETAILS: {},
                RMDETAILS: {},
                INTERMEDIARYDETAILS: {},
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
            setBankGuarantee(data || null)
        } catch (error) {
            logger.error(
                'BankGuaranteeDetail',
                'Failed to fetch guarantee:',
                error
            )
            showError(t('common.fetchError', 'Failed to load data'))
        } finally {
            setLoading(false)
        }
    }, [guaranteeId, showError, t])

    useEffect(() => {
        fetchBankGuarantee()
    }, [fetchBankGuarantee])

    // Handle status update - used by StatusManagementTab
    const handleStatusUpdate = useCallback(
        async ({ status }: { status: string }) => {
            if (!bankGuarantee) return
            await updateBankGuaranteeStatus(
                bankGuarantee.bankguaranteeno,
                status as InstrumentStatus
            )
            await fetchBankGuarantee()
        },
        [bankGuarantee, fetchBankGuarantee]
    )

    // Show loading while decrypting URL parameter
    if (isDecrypting) {
        return (
            <div className="max-w-7xl mx-auto">
                <PageLoader minHeight="content" showMessage={false} />
            </div>
        )
    }

    // Handle invalid URL parameter
    if (!guaranteeId) {
        return (
            <div className="max-w-7xl mx-auto space-y-6 animate-fade-in-stable">
                <div className="flex items-center gap-4">
                    <button
                        onClick={goBack}
                        className="w-10 h-10 rounded-xl flex items-center justify-center bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all duration-200"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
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
                    <button
                        onClick={goBack}
                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-primary-600 hover:bg-primary-700 text-white transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        {t('bankGuarantees.goToList', 'Go to Bank Guarantees')}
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

    if (!bankGuarantee) {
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
    const isTerminalStatus = TERMINAL_STATUSES.includes(bankGuarantee.status)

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
                                    <Shield className="w-6 h-6" />
                                </div>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-3">
                                        <h1 className="text-2xl font-bold text-slate-800 dark:text-white font-display">
                                            {bankGuarantee.bankguaranteeno}
                                        </h1>
                                        <StatusBadge
                                            status={bankGuarantee.status}
                                        />
                                    </div>
                                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                        {bankGuarantee.bankdetails?.bankname} -{' '}
                                        {
                                            bankGuarantee.accountholderdetails
                                                ?.customername
                                        }
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <button className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                                    <Download className="w-4 h-4" />
                                    {t('common.downloadBG', 'Download BG')}
                                </button>
                                <button
                                    onClick={fetchBankGuarantee}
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
                {bankGuarantee.enddate && (
                    <ExpiryWarning expiryDate={bankGuarantee.enddate} />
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
                                            bankGuarantee.statement?.entries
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
                                        badge={bankGuarantee.limits?.length}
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
                                            bankGuarantee.blocks?.filter(
                                                (b: FinancialAccountBlock) =>
                                                    b.status === 'BLKD'
                                            )?.length
                                        }
                                    />
                                    <TabButton
                                        active={activeTab === 'claims'}
                                        icon={
                                            <FileWarning className="w-4 h-4" />
                                        }
                                        label={t(
                                            'finance.tabs.claims',
                                            'Claims'
                                        )}
                                        onClick={() => setActiveTab('claims')}
                                        badge={pendingClaims}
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
                                            bankGuarantee.accountsentryids
                                                ?.length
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
                                            bankGuarantee.servicerequests
                                                ?.length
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
                                                                'bankGuarantees.customerDetails',
                                                                'Customer Details'
                                                            )}
                                                        </h3>
                                                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                                            {t(
                                                                'bankGuarantees.customerDetailsSubtitle',
                                                                'Customer information for this guarantee'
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
                                                            'bankGuarantees.customerId',
                                                            'Customer ID'
                                                        )}
                                                        value={
                                                            bankGuarantee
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
                                                            'bankGuarantees.customerName',
                                                            'Customer Name'
                                                        )}
                                                        value={
                                                            bankGuarantee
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
                                                            'bankGuarantees.customerType',
                                                            'Customer Type'
                                                        )}
                                                        value={
                                                            bankGuarantee
                                                                .accountholderdetails
                                                                ?.customertype ===
                                                            'CORP'
                                                                ? t(
                                                                      'common.corporate',
                                                                      'Corporate'
                                                                  )
                                                                : bankGuarantee
                                                                        .accountholderdetails
                                                                        ?.customertype ===
                                                                    'INDI'
                                                                  ? t(
                                                                        'common.individual',
                                                                        'Individual'
                                                                    )
                                                                  : '—'
                                                        }
                                                        border={false}
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Bank Details Section */}
                                        <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                                            <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-secondary-400-40 to-transparent pointer-events-none" />
                                            <div className="p-5 sm:p-6">
                                                <div className="flex items-center gap-3.5 mb-5">
                                                    <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br from-secondary-50 to-secondary-100-50 dark:from-slate-700 dark:to-slate-800 border border-secondary-100-50 dark:border-slate-600/50 shadow-xs text-secondary-600 dark:text-secondary-400">
                                                        <Building2 className="w-5 h-5" />
                                                    </div>
                                                    <div>
                                                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                                            {t(
                                                                'bankGuarantees.bankDetails',
                                                                'Bank Details'
                                                            )}
                                                        </h3>
                                                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                                            {t(
                                                                'bankGuarantees.bankDetailsSubtitle',
                                                                'Issuing bank information'
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                                    <InfoRow
                                                        icon={
                                                            <Building2 className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'bankGuarantees.bankName',
                                                            'Bank Name'
                                                        )}
                                                        value={
                                                            bankGuarantee
                                                                .bankdetails
                                                                ?.bankname ||
                                                            '—'
                                                        }
                                                        border={false}
                                                    />
                                                    <InfoRow
                                                        icon={
                                                            <Building2 className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'bankGuarantees.branchName',
                                                            'Branch'
                                                        )}
                                                        value={
                                                            bankGuarantee
                                                                .bankdetails
                                                                ?.branchname ||
                                                            '—'
                                                        }
                                                        border={false}
                                                    />
                                                    <InfoRow
                                                        icon={
                                                            <Hash className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'bankGuarantees.ifscCode',
                                                            'IFSC Code'
                                                        )}
                                                        value={
                                                            bankGuarantee
                                                                .bankdetails
                                                                ?.ifsccode ||
                                                            '—'
                                                        }
                                                        border={false}
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Validity Details Section */}
                                        <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                                            <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-emerald-400/40 to-transparent pointer-events-none" />
                                            <div className="p-5 sm:p-6">
                                                <div className="flex items-center gap-3.5 mb-5">
                                                    <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br from-emerald-50 to-emerald-100/50 dark:from-slate-700 dark:to-slate-800 border border-emerald-100/50 dark:border-slate-600/50 shadow-xs text-emerald-600 dark:text-emerald-400">
                                                        <Calendar className="w-5 h-5" />
                                                    </div>
                                                    <div>
                                                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                                            {t(
                                                                'bankGuarantees.validityDetails',
                                                                'Validity Details'
                                                            )}
                                                        </h3>
                                                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                                            {t(
                                                                'bankGuarantees.validityDetailsSubtitle',
                                                                'Bank guarantee validity period and terms'
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                                    <InfoRow
                                                        icon={
                                                            <Calendar className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'bankGuarantees.startDate',
                                                            'Start Date'
                                                        )}
                                                        value={
                                                            bankGuarantee.startdate
                                                                ? new Date(
                                                                      bankGuarantee.startdate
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
                                                            'bankGuarantees.endDate',
                                                            'End Date'
                                                        )}
                                                        value={
                                                            bankGuarantee.enddate
                                                                ? new Date(
                                                                      bankGuarantee.enddate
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
                                                            <Banknote className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'bankGuarantees.currency',
                                                            'Currency'
                                                        )}
                                                        value={
                                                            bankGuarantee.currencycode ||
                                                            '—'
                                                        }
                                                        border={false}
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Channel Details Section - RM */}
                                        <ChannelDetailsSection
                                            intermediarydetails={
                                                bankGuarantee.intermediarydetails
                                            }
                                            rmdetails={bankGuarantee.rmdetails}
                                        />
                                    </div>
                                )}

                                {/* Statement Tab */}
                                {activeTab === 'statement' && (
                                    <Card variant="elevated" padding="md">
                                        <StatementTab
                                            statement={bankGuarantee.statement}
                                            accountNo={
                                                bankGuarantee.bankguaranteeno
                                            }
                                            instrumentType="bankguarantee"
                                        />
                                    </Card>
                                )}

                                {/* Limits Tab */}
                                {activeTab === 'limits' && (
                                    <div className="space-y-6">
                                        <Card>
                                            <LimitsTable
                                                limits={
                                                    (bankGuarantee.limits ||
                                                        []) as FinancialAccountLimit[]
                                                }
                                                accountType="BG"
                                                accountNo={
                                                    bankGuarantee.bankguaranteeno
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
                                                        'BankGuaranteeDetail',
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
                                                    (bankGuarantee.blocks ||
                                                        []) as FinancialAccountBlock[]
                                                }
                                                accountNo={
                                                    bankGuarantee.bankguaranteeno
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
                                                        fetchBankGuarantee()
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

                                {/* Claims Tab */}
                                {activeTab === 'claims' && (
                                    <Card>
                                        <div className="flex items-center justify-between mb-4">
                                            <div>
                                                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                                    {t(
                                                        'common.claimsAgainstBG',
                                                        'Claims Against BG'
                                                    )}
                                                </h3>
                                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                                    {t(
                                                        'common.pendingClaims',
                                                        'Pending Claims'
                                                    )}
                                                    :{' '}
                                                    <span className="font-semibold text-amber-600 dark:text-amber-400">
                                                        {pendingClaims}
                                                    </span>
                                                </p>
                                            </div>
                                        </div>
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-sm">
                                                <thead>
                                                    <tr className="border-b border-slate-200 dark:border-slate-700">
                                                        <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                                            {t(
                                                                'common.claimId',
                                                                'Claim ID'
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
                                                                'common.reference',
                                                                'Reference'
                                                            )}
                                                        </th>
                                                        <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                                            {t(
                                                                'common.reason',
                                                                'Reason'
                                                            )}
                                                        </th>
                                                        <th className="text-right py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                                            {t(
                                                                'common.claimAmount',
                                                                'Claim Amount'
                                                            )}
                                                        </th>
                                                        <th className="text-center py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                                            {t(
                                                                'common.status',
                                                                'Status'
                                                            )}
                                                        </th>
                                                        <th className="text-right py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                                            {t(
                                                                'common.settled',
                                                                'Settled'
                                                            )}
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {claims.map((claim) => (
                                                        <tr
                                                            key={claim.id}
                                                            className="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                                        >
                                                            <td className="py-3 px-4 font-mono text-xs text-slate-600 dark:text-slate-400">
                                                                {claim.id}
                                                            </td>
                                                            <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                                                                {new Date(
                                                                    claim.claimDate
                                                                ).toLocaleDateString(
                                                                    'en-IN',
                                                                    {
                                                                        day: '2-digit',
                                                                        month: 'short',
                                                                        year: 'numeric',
                                                                    }
                                                                )}
                                                            </td>
                                                            <td className="py-3 px-4">
                                                                <ReferenceCell
                                                                    referenceId={
                                                                        claim.reference ||
                                                                        ''
                                                                    }
                                                                    excludeReferences={
                                                                        bankGuarantee?.bankguaranteeno
                                                                            ? [
                                                                                  bankGuarantee.bankguaranteeno,
                                                                              ]
                                                                            : []
                                                                    }
                                                                />
                                                            </td>
                                                            <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                                                                {claim.reason}
                                                            </td>
                                                            <td className="py-3 px-4 text-right font-medium text-red-600 dark:text-red-400 tabular-nums">
                                                                {formatCurrency(
                                                                    claim.amount
                                                                )}
                                                            </td>
                                                            <td className="py-3 px-4 text-center">
                                                                <span
                                                                    className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                                                                        claim.status ===
                                                                        'PENDING'
                                                                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                                                            : claim.status ===
                                                                                'APPROVED'
                                                                              ? 'bg-primary-100 text-primary-700 dark:bg-primary-900-30 dark:text-primary-400'
                                                                              : claim.status ===
                                                                                  'SETTLED'
                                                                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                                                                : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                                                    }`}
                                                                >
                                                                    {
                                                                        claim.status
                                                                    }
                                                                </span>
                                                            </td>
                                                            <td className="py-3 px-4 text-right font-medium text-slate-600 dark:text-slate-400 tabular-nums">
                                                                {claim.settledAmount
                                                                    ? formatCurrency(
                                                                          claim.settledAmount
                                                                      )
                                                                    : '-'}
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
                                            entries={bankGuarantee.accounting}
                                            accountsentryids={
                                                bankGuarantee.accountsentryids
                                            }
                                        />
                                    </Card>
                                )}

                                {/* Service Requests Tab */}
                                {activeTab === 'servicerequests' && (
                                    <Card variant="elevated" padding="md">
                                        <ServiceRequestsTab
                                            serviceRequests={
                                                bankGuarantee.servicerequests
                                            }
                                        />
                                    </Card>
                                )}

                                {/* Status Tab */}
                                {activeTab === 'status' && (
                                    <StatusManagementTab
                                        currentStatus={bankGuarantee.status}
                                        statusDetails={
                                            bankGuarantee.statusdetails
                                        }
                                        startDate={bankGuarantee.startdate}
                                        instrumentType="bankguarantee"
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
                                    'bankGuarantees.financialSummary',
                                    'Financial Summary'
                                )}
                            </h3>

                            {/* Amount Rows */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                    <span className="text-sm text-slate-600 dark:text-slate-400">
                                        {t(
                                            'bankGuarantees.guaranteeAmount',
                                            'BG Amount'
                                        )}
                                    </span>
                                    <span className="text-base font-bold text-primary-700 dark:text-primary-300 tabular-nums">
                                        {formatCurrency(
                                            bankGuarantee.limitamount || 0
                                        )}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                    <span className="text-sm text-slate-600 dark:text-slate-400">
                                        {t(
                                            'bankGuarantees.availableBalance',
                                            'Available'
                                        )}
                                    </span>
                                    <span className="text-base font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                                        {formatCurrency(
                                            bankGuarantee.balanceamount
                                        )}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                    <span className="text-sm text-slate-600 dark:text-slate-400">
                                        {t(
                                            'bankGuarantees.utilizedAmount',
                                            'Utilized'
                                        )}
                                    </span>
                                    <span className="text-base font-bold text-secondary-700 dark:text-secondary-300 tabular-nums">
                                        {formatCurrency(
                                            bankGuarantee.utilizationamount || 0
                                        )}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                    <span className="text-sm text-slate-600 dark:text-slate-400">
                                        {t(
                                            'bankGuarantees.blockedAmount',
                                            'Blocked'
                                        )}
                                    </span>
                                    <span className="text-base font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                                        {formatCurrency(totalBlockedAmount)}
                                    </span>
                                </div>
                                {bankGuarantee.dueamount != null && (
                                    <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                        <span className="text-sm text-slate-600 dark:text-slate-400">
                                            {t(
                                                'bankGuarantees.dueAmount',
                                                'Due Amount'
                                            )}
                                        </span>
                                        <span className="text-base font-bold text-red-700 dark:text-red-300 tabular-nums">
                                            {formatCurrency(
                                                bankGuarantee.dueamount
                                            )}
                                        </span>
                                    </div>
                                )}
                                {bankGuarantee.paymentduedate && (
                                    <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                        <span className="text-sm text-slate-600 dark:text-slate-400">
                                            {t(
                                                'bankGuarantees.paymentDueDate',
                                                'Payment Due'
                                            )}
                                        </span>
                                        <span className="text-base font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                                            {new Date(
                                                bankGuarantee.paymentduedate
                                            ).toLocaleDateString('en-IN', {
                                                day: '2-digit',
                                                month: 'short',
                                                year: 'numeric',
                                            })}
                                        </span>
                                    </div>
                                )}
                                <div className="flex items-center justify-between py-2">
                                    <span className="text-sm text-slate-600 dark:text-slate-400">
                                        {t(
                                            'bankGuarantees.daysToExpiry',
                                            'Days to Expiry'
                                        )}
                                    </span>
                                    <span className="text-base font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                                        {bankGuarantee.enddate
                                            ? Math.max(
                                                  0,
                                                  Math.ceil(
                                                      (new Date(
                                                          bankGuarantee.enddate
                                                      ).getTime() -
                                                          Date.now()) /
                                                          (1000 * 60 * 60 * 24)
                                                  )
                                              )
                                            : '-'}
                                    </span>
                                </div>
                            </div>
                        </Card>

                        {/* Account Actions Card - Only show for ACTV status, component handles hiding if no actions */}
                        {bankGuarantee.status === 'ACTV' && (
                            <FinancialAccountActions
                                cardTitle={t(
                                    'finance.accountActions',
                                    'Account Actions'
                                )}
                                accountType="BG"
                                accountId={bankGuarantee.bankguaranteeno}
                                currentBalance={
                                    bankGuarantee.balanceamount ?? 0
                                }
                                currentLimit={bankGuarantee.limitamount ?? 0}
                                blockedAmount={totalBlockedAmount}
                                currencyCode={
                                    bankGuarantee.currencycode || 'INR'
                                }
                                onActionComplete={() => {
                                    fetchBankGuarantee()
                                    setActiveTab('blocks')
                                }}
                                showUtilise={
                                    (bankGuarantee.balanceamount ?? 0) >
                                    (bankGuarantee.limitamount ?? 0)
                                }
                                onUtiliseClick={() =>
                                    setIsUtiliseModalOpen(true)
                                }
                                showRefund={
                                    (bankGuarantee.balanceamount ?? 0) >
                                    (bankGuarantee.limitamount ?? 0)
                                }
                                onRefundClick={() => {
                                    const refundableAmount =
                                        (bankGuarantee.balanceamount ?? 0) -
                                        (bankGuarantee.limitamount ?? 0)
                                    navigateSecure(
                                        '/banking/refunds/new',
                                        bankGuarantee.bankguaranteeno,
                                        {
                                            queryParams: {
                                                source: 'BG',
                                                amount: String(
                                                    refundableAmount
                                                ),
                                                currency:
                                                    bankGuarantee.currencycode ||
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
                accountType="BG"
                accountNo={bankGuarantee.bankguaranteeno}
                editingLimit={editingLimit}
                currencyCode={bankGuarantee.currencycode}
                onClose={() => {
                    setIsLimitModalOpen(false)
                    setEditingLimit(undefined)
                }}
                onSave={async (limit) => {
                    // Single limit save (for edit mode)
                    if (editingLimit?.financialaccountlimitno) {
                        await updateLimit(
                            'BG',
                            editingLimit.financialaccountlimitno,
                            bankGuarantee.bankguaranteeno,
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
                        await fetchBankGuarantee()
                        setIsLimitModalOpen(false)
                        setEditingLimit(undefined)
                        setActiveTab('limits')
                    }
                }}
                onSaveAll={async (limits) => {
                    // Multiple limits save (for add mode)
                    for (const limit of limits) {
                        await createLimit({
                            accounttype: 'BG',
                            accountno: bankGuarantee.bankguaranteeno,
                            ...limit,
                        })
                    }
                    showSuccess(
                        t(
                            'finance.limits.addSuccess',
                            'Limit added successfully'
                        )
                    )
                    await fetchBankGuarantee()
                    setIsLimitModalOpen(false)
                    setEditingLimit(undefined)
                    setActiveTab('limits')
                }}
            />
            {/* Block Form Modal */}
            <BlockFormModal
                isOpen={isBlockModalOpen}
                accountType="BG"
                accountNo={bankGuarantee.bankguaranteeno}
                availableBalance={bankGuarantee.balanceamount ?? 0}
                onClose={() => setIsBlockModalOpen(false)}
                onSave={async () => {
                    showSuccess(
                        t(
                            'finance.blocks.addSuccess',
                            'Block added successfully'
                        )
                    )
                    await fetchBankGuarantee()
                    setIsBlockModalOpen(false)
                    setActiveTab('blocks')
                }}
            />
            {/* Close Account Modal */}
            <CloseAccountModal
                isOpen={isCloseModalOpen}
                onClose={() => setIsCloseModalOpen(false)}
                accountType="BG"
                accountNo={bankGuarantee.bankguaranteeno}
                accountLabel={bankGuarantee.bankguaranteeno}
                balanceAmount={bankGuarantee.balanceamount ?? 0}
                limitAmount={bankGuarantee.limitamount ?? 0}
                currencyCode={bankGuarantee.currencycode}
                onSuccess={() => {
                    fetchBankGuarantee()
                    setActiveTab('status')
                }}
            />
            {/* Utilise Modal - Create receipt using BG funds */}
            <SaveReceiptModal
                isOpen={isUtiliseModalOpen}
                onClose={() => setIsUtiliseModalOpen(false)}
                sourceInstrument={{
                    instrumentType: 'BKGT',
                    accountNo: bankGuarantee.bankguaranteeno,
                    accountLabel: `Bank Guarantee - ${bankGuarantee.accountholderdetails?.customername || bankGuarantee.bankguaranteeno}`,
                    ...extractPayerFromAccountHolder(
                        'BKGT',
                        bankGuarantee.accountholderdetails
                    ),
                    currencycode: bankGuarantee.currencycode || 'INR',
                    balanceAmount:
                        (bankGuarantee.balanceamount ?? 0) -
                        (bankGuarantee.limitamount ?? 0),
                }}
                onSuccess={fetchBankGuarantee}
            />
        </>
    )
}

export default BankGuaranteeDetail
