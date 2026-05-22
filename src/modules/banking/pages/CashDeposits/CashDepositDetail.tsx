/**
 * Cash Deposit Detail Page - View and manage cash deposit
 * Tabs: Info, Statement, Limits, Blocks, Status
 */
import {
    Wallet,
    ArrowLeft,
    FileText,
    TrendingUp,
    Lock,
    Settings,
    Calendar,
    User,
    Hash,
    Banknote,
    CheckCircle2,
    ClipboardList,
    XCircle,
    Clock,
    AlertTriangle,
    RefreshCw,
    BookOpen,
    Building2,
    Pencil,
    Receipt,
} from 'lucide-react'
import React, { useState, useCallback, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'

import {
    TabButton,
    ScrollableTabBar,
    PageLoader,
    InfoRow,
} from '@/components/ui'
import { Card } from '@/components/ui/Card'
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal'
import { useFeedback } from '@/components/ui/feedback'
import { formatCurrency } from '@/constants/currency'
import { PERMISSIONS } from '@/constants/permissions'
import { useTranslation, type TFunction } from '@/context/LanguageContext'
import { useGoBack } from '@/hooks'
import {
    useSecureParamWithContext,
    encryptForUrl,
    useSecureNavigate,
} from '@/hooks/useSecureUrl'
import {
    AccountingEntriesTab,
    BlockFormModal,
    BlocksTable,
    CashDepositReceiptsTab,
    ChannelDetailsSection,
    LimitModal,
    LimitsTable,
    ServiceRequestsTab,
    StatementTab,
    StatusManagementTab,
} from '@/modules/banking/components'
import { FinancialAccountActions } from '@/modules/banking/components/FinancialAccountActions'
import { useConfigSettings } from '@/services/configService'
import {
    useCanEditLimit,
    useHasModuleAccess,
} from '@/store/templateAccessStore'
import {
    TERMINAL_STATUSES,
    type CashDeposit,
    type InstrumentStatus,
    type FinancialAccountLimit,
    type FinancialAccountBlock,
    type AccountType,
} from '@/types/financialInstruments.types'
import { getSelectedConfig } from '@/utils/apiClient'
import {
    calculateTotalBlockedAmount,
    extractPayerFromAccountHolder,
} from '@/utils/financeUtils'
import { logger } from '@/utils/logger'
import { unblockFinancialAccountAmount } from '@modules/banking/services/blockService'
import {
    getCashDepositById,
    updateCashDepositStatus,
    getInstrumentStatusLabel,
    getInstrumentStatusColor,
} from '@modules/banking/services/financialInstrumentsService'
import {
    createLimit,
    updateLimit,
    deleteLimit,
} from '@modules/banking/services/limitService'

import { SaveReceiptModal } from '../../components/SaveReceiptModal'

import { CloseCashDepositModal } from './CloseCashDepositModal'

// Tab types
type TabType =
    | 'details'
    | 'statement'
    | 'limits'
    | 'blocks'
    | 'accounting'
    | 'servicerequests'
    | 'status'
    | 'cdreceipts'
    | 'runningbalance'

//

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

// Helper to get deposit ID
const getDepositIdFromData = (cashdeposit: CashDeposit): string => {
    return cashdeposit.cashdepositaccountno
}

// Helper to get account type label
const getAccountTypeLabel = (
    type: string,
    t: (key: string, options?: Record<string, unknown>) => string
): string => {
    return t(`finance.accountTypes.${type}`, { defaultValue: type })
}

// Helper to get account holder name based on account type
const getAccountHolderName = (cashdeposit: CashDeposit): string => {
    const details = cashdeposit.accountholderdetails
    if (!details) return '-'

    switch (cashdeposit.accounttype) {
        case 'ACD':
            return details.agentname || '-'
        case 'CCD':
            return details.customername || '-'
        case 'FCD':
            return details.financiername || '-'
        default:
            return '-'
    }
}

// Helper to get account holder ID based on account type
const getAccountHolderId = (cashdeposit: CashDeposit): string => {
    const details = cashdeposit.accountholderdetails
    if (!details) return ''

    switch (cashdeposit.accounttype) {
        case 'ACD':
            return details.agentid || ''
        case 'CCD':
            return details.customerid || ''
        case 'FCD':
            return details.financierid || ''
        default:
            return ''
    }
}

// Helper to get PAN value based on account type
const getAccountHolderPan = (cashdeposit: CashDeposit): string => {
    const details = cashdeposit.accountholderdetails
    if (!details) return ''
    switch (cashdeposit.accounttype) {
        case 'ACD':
            return details.agentpan || ''
        case 'CCD':
            return details.customerpan || ''
        case 'FCD':
            return details.financierpan || ''
        default:
            return ''
    }
}

// Helper to get labels based on account type
const getHolderLabels = (
    accountType: string,
    t: TFunction
): {
    sectionTitle: string
    sectionSubtitle: string
    idLabel: string
    nameLabel: string
    panLabel: string
} => {
    switch (accountType) {
        case 'ACD':
            return {
                sectionTitle: t('cashDeposits.agentDetails', 'Agent Details'),
                sectionSubtitle: t(
                    'cashDeposits.agentDetailsSubtitle',
                    'Agent information for this deposit'
                ),
                idLabel: t('cashDeposits.agentId', 'Agent ID'),
                nameLabel: t('cashDeposits.agentName', 'Agent Name'),
                panLabel: t('cashDeposits.agentPan', 'Agent PAN'),
            }
        case 'CCD':
            return {
                sectionTitle: t(
                    'cashDeposits.customerDetails',
                    'Customer Details'
                ),
                sectionSubtitle: t(
                    'cashDeposits.customerDetailsSubtitle',
                    'Customer information for this deposit'
                ),
                idLabel: t('cashDeposits.customerId', 'Customer ID'),
                nameLabel: t('cashDeposits.customerName', 'Customer Name'),
                panLabel: t('cashDeposits.customerPan', 'Customer PAN'),
            }
        case 'FCD':
            return {
                sectionTitle: t(
                    'cashDeposits.financierDetails',
                    'Financier Details'
                ),
                sectionSubtitle: t(
                    'cashDeposits.financierDetailsSubtitle',
                    'Financier information for this deposit'
                ),
                idLabel: t('cashDeposits.financierId', 'Financier ID'),
                nameLabel: t('cashDeposits.financierName', 'Financier Name'),
                panLabel: t('cashDeposits.financierPan', 'Financier PAN'),
            }
        default:
            return {
                sectionTitle: t(
                    'cashDeposits.holderDetails',
                    'Account Holder Details'
                ),
                sectionSubtitle: t(
                    'cashDeposits.holderDetailsSubtitle',
                    'Account holder information'
                ),
                idLabel: t('cashDeposits.holderId', 'Account Holder ID'),
                nameLabel: t('cashDeposits.holderName', 'Account Holder Name'),
                panLabel: t('cashDeposits.pan', 'PAN'),
            }
    }
}

export const CashDepositDetail: React.FC = () => {
    const goBack = useGoBack('/banking/cash-deposits')
    const navigate = useNavigate()
    const { navigateSecure } = useSecureNavigate()
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedback()

    // Decrypt the URL parameter using secure decryption (includes accounttype from context)
    const {
        id: decodedId,
        context,
        isLoading: isDecrypting,
    } = useSecureParamWithContext('id')
    const cashdepositaccountno = decodedId !== null ? String(decodedId) : null
    const accountType = context?.accounttype as AccountType | undefined

    // ALL HOOKS MUST BE DECLARED BEFORE ANY CONDITIONAL RETURNS
    const [cashdeposit, setCashdeposit] = useState<CashDeposit | null>(null)
    const [loading, setLoading] = useState(true)
    const [activeTab, setActiveTab] = useState<TabType>('details')
    const canEditLimit = useCanEditLimit()
    const hasModuleAccess = useHasModuleAccess()
    const showVanDetails = hasModuleAccess(
        PERMISSIONS.BANKING.CASH_DEPOSITS.VAN_DETAILS
    )
    // Limit modal state
    const [isLimitModalOpen, setIsLimitModalOpen] = useState(false)
    const [editingLimit, setEditingLimit] = useState<any | undefined>()
    // Limit delete confirmation state
    const [limitToDelete, setLimitToDelete] = useState<string | null>(null)
    const [isDeletingLimit, setIsDeletingLimit] = useState(false)
    // Block modal state
    const [isBlockModalOpen, setIsBlockModalOpen] = useState(false)
    // Close account modal state
    const [isCloseModalOpen, setIsCloseModalOpen] = useState(false)
    // Utilise modal state
    const [isUtiliseModalOpen, setIsUtiliseModalOpen] = useState(false)

    // Fetch CDAccountConfig for ReceiptAllocationMethod
    const { data: cdAccountConfig } = useConfigSettings('CDAccountConfig')
    const receiptAllocationMethod = cdAccountConfig?.getValue(
        'ReceiptAllocationMethod'
    )

    // Build receipt options from cash deposit receipts (RECEIPTS inforequired)
    const receiptOptions = useMemo(() => {
        if (!cashdeposit?.receipts) return []
        return cashdeposit.receipts.map((r) => ({
            receiptid: r.receiptid,
            totalBalance: (r.cashdepositreceipts || []).reduce(
                (sum, cdr) => sum + (cdr.balanceamount || 0),
                0
            ),
            currencycode: r.cashdepositreceipts?.[0]?.currencycode,
        }))
    }, [cashdeposit?.receipts])

    // Handle edit navigation with encrypted ID as query param
    const handleEdit = useCallback(async () => {
        if (!cashdepositaccountno || !cashdeposit?.accounttype) return
        const encryptedId = await encryptForUrl(cashdepositaccountno)
        navigate(
            `/banking/cash-deposits/new?edit=${encodeURIComponent(encryptedId)}&type=${cashdeposit.accounttype}`
        )
    }, [cashdepositaccountno, cashdeposit?.accounttype, navigate])

    // Blocks and Statement are now fetched directly from the API and stored in the deposit object.
    // We can remove the local state for transactions and blocks.

    //

    // Fetch deposit data
    const fetchDeposit = useCallback(async () => {
        if (!cashdepositaccountno || !accountType) return
        setLoading(true)
        try {
            const data = await getCashDepositById(
                cashdepositaccountno,
                accountType,
                {
                    ACCOUNTDETAILS: {},
                    ACCOUNTHOLDERDETAILS: showVanDetails
                        ? {
                              vanifsc: {},
                              vanname: {},
                              vanbankname: {},
                              vanaccountnumber: {},
                          }
                        : {},
                    INTERMEDIARYDETAILS: {},
                    RMDETAILS: {},
                    RECEIPTS: {},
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
                },
                {
                    STATEMENTSTARTFROM: '1',
                    STATEMENTNOOFRECORD: '10',
                }
            )
            setCashdeposit(data || null)
        } catch (error) {
            logger.error('CashDepositDetail', 'Failed to fetch deposit:', error)
            showError(t('common.fetchError', 'Failed to load data'))
        } finally {
            setLoading(false)
        }
    }, [cashdepositaccountno, accountType, showVanDetails, showError, t])

    useEffect(() => {
        fetchDeposit()
    }, [fetchDeposit])

    // Handle status update - used by StatusManagementTab
    const handleStatusUpdate = useCallback(
        async ({ status }: { status: string }) => {
            if (!cashdeposit) return
            await updateCashDepositStatus(
                getDepositIdFromData(cashdeposit),
                cashdeposit.accounttype,
                status as InstrumentStatus
            )
            await fetchDeposit()
        },
        [cashdeposit, fetchDeposit]
    )

    const totalBlockedAmount = useMemo(
        () =>
            calculateTotalBlockedAmount(
                (cashdeposit?.blocks || []) as FinancialAccountBlock[]
            ),
        [cashdeposit?.blocks]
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
    if (!cashdepositaccountno) {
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
                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        {t('cashDeposits.goToList', 'Go to Cash Deposits')}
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

    if (!cashdeposit) {
        return (
            <div className="max-w-7xl mx-auto">
                <div className="flex flex-col items-center justify-center gap-4 py-16">
                    <XCircle className="w-12 h-12 text-slate-400" />
                    <p className="text-slate-500 dark:text-slate-400">
                        {t('common.notFound', 'Record not found')}
                    </p>
                    <button
                        onClick={goBack}
                        className="text-emerald-600 dark:text-emerald-400 hover:underline text-sm"
                    >
                        {t('common.backToList', 'Back to list')}
                    </button>
                </div>
            </div>
        )
    }

    // Terminal statuses - view-only mode, no actions allowed
    const isTerminalStatus = TERMINAL_STATUSES.includes(cashdeposit.status)

    return (
        <>
            <div className="max-w-7xl mx-auto space-y-6 animate-fade-in-stable">
                {/* Premium Header Card */}
                <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-white via-slate-50/50 to-white dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                    {/* Top gradient line */}
                    <div className="absolute top-0 inset-x-0 h-1 bg-linear-to-r from-emerald-400 via-secondary-400 to-emerald-500 pointer-events-none" />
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
                        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
                            {/* Left side - Title and info */}
                            <div className="flex items-start gap-4">
                                <button
                                    onClick={goBack}
                                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 hover:border-slate-300 dark:hover:border-slate-500 shadow-xs hover:shadow-md transition-all duration-200"
                                >
                                    <ArrowLeft className="w-5 h-5" />
                                </button>
                                <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 bg-linear-to-br from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-500/30">
                                    <Wallet className="w-6 h-6" />
                                </div>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-3 flex-wrap">
                                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                            {getDepositIdFromData(cashdeposit)}
                                        </h1>
                                        <StatusBadge
                                            status={cashdeposit.status}
                                        />
                                    </div>
                                    <div className="flex items-center gap-3 mt-2 flex-wrap">
                                        <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                                            <User className="w-4 h-4" />
                                            <span className="text-sm font-medium">
                                                {getAccountHolderName(
                                                    cashdeposit
                                                )}
                                            </span>
                                        </div>
                                        <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                        <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                            <Building2 className="w-4 h-4" />
                                            <span className="text-sm">
                                                {getAccountTypeLabel(
                                                    cashdeposit.accounttype,
                                                    t
                                                )}
                                            </span>
                                        </div>
                                        <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                        <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                            <Calendar className="w-4 h-4" />
                                            <span className="text-sm">
                                                {cashdeposit.startdate
                                                    ? new Date(
                                                          cashdeposit.startdate
                                                      ).toLocaleDateString(
                                                          'en-IN',
                                                          {
                                                              day: '2-digit',
                                                              month: 'short',
                                                              year: 'numeric',
                                                          }
                                                      )
                                                    : '-'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Right side - Quick stats and actions */}
                            <div className="flex flex-col gap-3">
                                {/* Quick Stats Row */}
                                <div className="flex items-center gap-4">
                                    <div className="text-right">
                                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                            {t(
                                                'cashDeposits.accountLimit',
                                                'Account Limit'
                                            )}
                                        </p>
                                        <p className="text-lg font-bold text-primary-700 dark:text-primary-300 tabular-nums">
                                            {formatCurrency(
                                                cashdeposit.limitamount ?? 0
                                            )}
                                        </p>
                                    </div>
                                    <div className="w-px h-10 bg-slate-200 dark:bg-slate-700" />
                                    <div className="text-right">
                                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                            {t(
                                                'cashDeposits.balance',
                                                'Balance'
                                            )}
                                        </p>
                                        <p className="text-lg font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                                            {formatCurrency(
                                                cashdeposit.balanceamount ?? 0
                                            )}
                                        </p>
                                    </div>
                                </div>
                                {/* Actions Row */}
                                <div className="flex items-center justify-end gap-2">
                                    {!isTerminalStatus && (
                                        <button
                                            onClick={handleEdit}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg bg-primary-600 hover:bg-primary-700 text-white transition-colors"
                                        >
                                            <Pencil className="w-4 h-4" />
                                            {t('common.edit', 'Edit')}
                                        </button>
                                    )}
                                    <button
                                        onClick={fetchDeposit}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                                    >
                                        <RefreshCw className="w-4 h-4" />
                                        {t('common.refresh', 'Refresh')}
                                    </button>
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
                            <div className="p-4 border-b border-slate-200\60 dark:border-slate-700/60">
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
                                            cashdeposit.statement
                                                ?.statementtotalcount ??
                                            cashdeposit.statement?.entries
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
                                        badge={cashdeposit.limits?.length}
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
                                            cashdeposit.blocks?.filter(
                                                (b: FinancialAccountBlock) =>
                                                    b.status === 'BLKD'
                                            )?.length
                                        }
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
                                            cashdeposit.accountsentryids?.length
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
                                            cashdeposit.servicerequests?.length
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
                                    <TabButton
                                        active={activeTab === 'cdreceipts'}
                                        icon={<Receipt className="w-4 h-4" />}
                                        label={t(
                                            'finance.tabs.cdReceipts',
                                            'CD Receipts'
                                        )}
                                        onClick={() =>
                                            setActiveTab('cdreceipts')
                                        }
                                        badge={cashdeposit.receipts?.length}
                                    />
                                    {cashdeposit.cdreceiptsrunningbalance &&
                                        cashdeposit.cdreceiptsrunningbalance
                                            .length > 0 && (
                                            <TabButton
                                                active={
                                                    activeTab ===
                                                    'runningbalance'
                                                }
                                                icon={
                                                    <TrendingUp className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'finance.tabs.balanceHistory',
                                                    'Balance History'
                                                )}
                                                onClick={() =>
                                                    setActiveTab(
                                                        'runningbalance'
                                                    )
                                                }
                                            />
                                        )}
                                </ScrollableTabBar>
                            </div>

                            {/* Tab Content */}
                            <div className="p-6 animate-fade-in">
                                {/* Details Tab */}
                                {activeTab === 'details' &&
                                    (() => {
                                        const holderLabels = getHolderLabels(
                                            cashdeposit.accounttype,
                                            t
                                        )
                                        return (
                                            <div className="space-y-6">
                                                {/* Account Holder Details Section */}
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
                                                                        'cashDeposits.customerDetails',
                                                                        'Account Holder Details'
                                                                    )}
                                                                </h3>
                                                                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                                                    {t(
                                                                        'cashDeposits.customerDetailsSubtitle',
                                                                        'Account holder information'
                                                                    )}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                                            {/* Customer Type - only for CCD accounts */}
                                                            {cashdeposit.accounttype ===
                                                                'CCD' && (
                                                                <InfoRow
                                                                    icon={
                                                                        <User className="w-4 h-4" />
                                                                    }
                                                                    label={t(
                                                                        'cashDeposits.customerType',
                                                                        'Customer Type'
                                                                    )}
                                                                    value={
                                                                        cashdeposit
                                                                            .accountholderdetails
                                                                            ?.customertype ===
                                                                        'INDI'
                                                                            ? t(
                                                                                  'finance.customerTypes.individual',
                                                                                  'Individual'
                                                                              )
                                                                            : cashdeposit
                                                                                    .accountholderdetails
                                                                                    ?.customertype ===
                                                                                'CORP'
                                                                              ? t(
                                                                                    'finance.customerTypes.corporate',
                                                                                    'Corporate'
                                                                                )
                                                                              : cashdeposit
                                                                                    .accountholderdetails
                                                                                    ?.customertype ||
                                                                                '—'
                                                                    }
                                                                    border={
                                                                        false
                                                                    }
                                                                />
                                                            )}
                                                            <InfoRow
                                                                icon={
                                                                    <Hash className="w-4 h-4" />
                                                                }
                                                                label={
                                                                    holderLabels.idLabel
                                                                }
                                                                value={
                                                                    getAccountHolderId(
                                                                        cashdeposit
                                                                    ) || '—'
                                                                }
                                                                border={false}
                                                            />
                                                            <InfoRow
                                                                icon={
                                                                    <User className="w-4 h-4" />
                                                                }
                                                                label={
                                                                    holderLabels.nameLabel
                                                                }
                                                                value={
                                                                    getAccountHolderName(
                                                                        cashdeposit
                                                                    ) || '—'
                                                                }
                                                                border={false}
                                                            />
                                                            {getAccountHolderPan(
                                                                cashdeposit
                                                            ) && (
                                                                <InfoRow
                                                                    icon={
                                                                        <FileText className="w-4 h-4" />
                                                                    }
                                                                    label={
                                                                        holderLabels.panLabel
                                                                    }
                                                                    value={
                                                                        getAccountHolderPan(
                                                                            cashdeposit
                                                                        ) || '—'
                                                                    }
                                                                    border={
                                                                        false
                                                                    }
                                                                />
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Account Details Section */}
                                                <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                                                    <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-secondary-400-40 to-transparent pointer-events-none" />
                                                    <div className="p-5 sm:p-6">
                                                        <div className="flex items-center gap-3.5 mb-5">
                                                            <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br from-secondary-50 to-secondary-100-50 dark:from-slate-700 dark:to-slate-800 border border-secondary-100-50 dark:border-slate-600/50 shadow-xs text-secondary-600 dark:text-secondary-400">
                                                                <Banknote className="w-5 h-5" />
                                                            </div>
                                                            <div>
                                                                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                                                    {t(
                                                                        'cashDeposits.accountDetails',
                                                                        'Account Details'
                                                                    )}
                                                                </h3>
                                                                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                                                    {t(
                                                                        'cashDeposits.accountDetailsSubtitle',
                                                                        'Account configuration and validity'
                                                                    )}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                                            <InfoRow
                                                                icon={
                                                                    <Wallet className="w-4 h-4" />
                                                                }
                                                                label={t(
                                                                    'cashDeposits.accountType',
                                                                    'Account Type'
                                                                )}
                                                                value={getAccountTypeLabel(
                                                                    cashdeposit.accounttype,
                                                                    t
                                                                )}
                                                                border={false}
                                                            />
                                                            <InfoRow
                                                                icon={
                                                                    <Calendar className="w-4 h-4" />
                                                                }
                                                                label={t(
                                                                    'cashDeposits.startDate',
                                                                    'Start Date'
                                                                )}
                                                                value={
                                                                    cashdeposit.startdate
                                                                        ? new Date(
                                                                              cashdeposit.startdate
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
                                                                    'cashDeposits.endDate',
                                                                    'End Date'
                                                                )}
                                                                value={
                                                                    cashdeposit.enddate
                                                                        ? new Date(
                                                                              cashdeposit.enddate
                                                                          ).toLocaleDateString(
                                                                              'en-IN',
                                                                              {
                                                                                  day: '2-digit',
                                                                                  month: 'short',
                                                                                  year: 'numeric',
                                                                              }
                                                                          )
                                                                        : t(
                                                                              'common.noEndDate',
                                                                              'No End Date'
                                                                          )
                                                                }
                                                                border={false}
                                                            />
                                                            <InfoRow
                                                                icon={
                                                                    <Banknote className="w-4 h-4" />
                                                                }
                                                                label={t(
                                                                    'cashDeposits.currency',
                                                                    'Currency'
                                                                )}
                                                                value={
                                                                    cashdeposit.currencycode ||
                                                                    '—'
                                                                }
                                                                border={false}
                                                            />
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Channel Details Section - Intermediary & RM */}
                                                <ChannelDetailsSection
                                                    intermediarydetails={
                                                        cashdeposit.intermediarydetails
                                                    }
                                                    rmdetails={
                                                        cashdeposit.rmdetails
                                                    }
                                                />

                                                {/* VAN Details Section */}
                                                {showVanDetails && (
                                                    <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                                                        <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-violet-400/40 to-transparent pointer-events-none" />
                                                        <div className="p-5 sm:p-6">
                                                            <div className="flex items-center gap-3.5 mb-5">
                                                                <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br from-violet-50 to-violet-100/50 dark:from-slate-700 dark:to-slate-800 border border-violet-100/50 dark:border-slate-600/50 shadow-xs text-violet-600 dark:text-violet-400">
                                                                    <Building2 className="w-5 h-5" />
                                                                </div>
                                                                <div>
                                                                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                                                        {t(
                                                                            'cashDeposits.vanDetails',
                                                                            'VAN Details'
                                                                        )}
                                                                    </h3>
                                                                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                                                        {t(
                                                                            'cashDeposits.vanDetailsSubtitle',
                                                                            'Virtual Account Number information'
                                                                        )}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                                                <InfoRow
                                                                    icon={
                                                                        <Hash className="w-4 h-4" />
                                                                    }
                                                                    label={t(
                                                                        'cashDeposits.vanAccountNumber',
                                                                        'VAN Account Number'
                                                                    )}
                                                                    value={
                                                                        cashdeposit
                                                                            .accountholderdetails
                                                                            ?.vanaccountnumber ||
                                                                        '—'
                                                                    }
                                                                    border={
                                                                        false
                                                                    }
                                                                />
                                                                <InfoRow
                                                                    icon={
                                                                        <Banknote className="w-4 h-4" />
                                                                    }
                                                                    label={t(
                                                                        'cashDeposits.vanBankName',
                                                                        'VAN Bank Name'
                                                                    )}
                                                                    value={
                                                                        cashdeposit
                                                                            .accountholderdetails
                                                                            ?.vanbankname ||
                                                                        '—'
                                                                    }
                                                                    border={
                                                                        false
                                                                    }
                                                                />
                                                                <InfoRow
                                                                    icon={
                                                                        <Building2 className="w-4 h-4" />
                                                                    }
                                                                    label={t(
                                                                        'cashDeposits.vanIfsc',
                                                                        'VAN IFSC'
                                                                    )}
                                                                    value={
                                                                        cashdeposit
                                                                            .accountholderdetails
                                                                            ?.vanifsc ||
                                                                        '—'
                                                                    }
                                                                    border={
                                                                        false
                                                                    }
                                                                />
                                                                <InfoRow
                                                                    icon={
                                                                        <User className="w-4 h-4" />
                                                                    }
                                                                    label={t(
                                                                        'cashDeposits.vanName',
                                                                        'VAN Name'
                                                                    )}
                                                                    value={
                                                                        cashdeposit
                                                                            .accountholderdetails
                                                                            ?.vanname ||
                                                                        '—'
                                                                    }
                                                                    border={
                                                                        false
                                                                    }
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )
                                    })()}

                                {/* Statement Tab */}
                                {activeTab === 'statement' && (
                                    <Card variant="elevated" padding="md">
                                        <StatementTab
                                            statement={cashdeposit.statement}
                                            accountNo={
                                                cashdepositaccountno ||
                                                undefined
                                            }
                                            accountType={accountType}
                                            instrumentType="cashdeposit"
                                            hideBalance={
                                                receiptAllocationMethod ===
                                                    'FIFO' ||
                                                receiptAllocationMethod ===
                                                    'LIFO'
                                            }
                                        />
                                    </Card>
                                )}

                                {/* Limits Tab */}
                                {activeTab === 'limits' && (
                                    <div className="space-y-6">
                                        <Card>
                                            <LimitsTable
                                                limits={
                                                    (cashdeposit.limits ||
                                                        []) as FinancialAccountLimit[]
                                                }
                                                accountType={
                                                    cashdeposit.accounttype
                                                }
                                                accountNo={
                                                    cashdeposit.cashdepositaccountno
                                                }
                                                onEdit={
                                                    canEditLimit &&
                                                    !isTerminalStatus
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
                                                onDelete={
                                                    isTerminalStatus
                                                        ? undefined
                                                        : (limitNo: string) => {
                                                              setLimitToDelete(
                                                                  limitNo
                                                              )
                                                          }
                                                }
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
                                                    (cashdeposit.blocks ||
                                                        []) as FinancialAccountBlock[]
                                                }
                                                accountNo={
                                                    cashdeposit.cashdepositaccountno
                                                }
                                                onRelease={
                                                    isTerminalStatus
                                                        ? undefined
                                                        : async (
                                                              blockNo: string
                                                          ) => {
                                                              try {
                                                                  const {
                                                                      companycode,
                                                                  } =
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
                                                                  fetchDeposit()
                                                              } catch (error) {
                                                                  showError(
                                                                      t(
                                                                          'finance.blocks.releaseError',
                                                                          'Failed to release block'
                                                                      )
                                                                  )
                                                              }
                                                          }
                                                }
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

                                {/* Accounting Tab */}
                                {activeTab === 'accounting' && (
                                    <Card variant="elevated" padding="md">
                                        <AccountingEntriesTab
                                            entries={cashdeposit.accounting}
                                            accountsentryids={
                                                cashdeposit.accountsentryids
                                            }
                                        />
                                    </Card>
                                )}

                                {/* Service Requests Tab */}
                                {activeTab === 'servicerequests' && (
                                    <Card variant="elevated" padding="md">
                                        <ServiceRequestsTab
                                            serviceRequests={
                                                cashdeposit.servicerequests
                                            }
                                        />
                                    </Card>
                                )}

                                {/* Status Tab */}
                                {activeTab === 'status' && (
                                    <StatusManagementTab
                                        currentStatus={cashdeposit.status}
                                        statusDetails={
                                            cashdeposit.statusdetails
                                        }
                                        startDate={cashdeposit.startdate}
                                        instrumentType="cashdeposit"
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
                                        excludeStatuses={['CLSD']}
                                        showCloseAccount={
                                            cashdeposit.status === 'ACTV'
                                        }
                                        onCloseAccountClick={() =>
                                            setIsCloseModalOpen(true)
                                        }
                                    />
                                )}

                                {/* CD Receipts Tab */}
                                {activeTab === 'cdreceipts' && (
                                    <Card variant="elevated" padding="md">
                                        <CashDepositReceiptsTab
                                            receipts={cashdeposit.receipts}
                                        />
                                    </Card>
                                )}

                                {/* Daily Balance Tab */}
                                {activeTab === 'runningbalance' &&
                                    cashdeposit.cdreceiptsrunningbalance &&
                                    cashdeposit.cdreceiptsrunningbalance
                                        .length > 0 && (
                                        <Card variant="elevated" padding="md">
                                            <div className="space-y-4">
                                                <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                                                    <TrendingUp className="w-5 h-5 text-primary-500" />
                                                    {t(
                                                        'cashDeposits.balanceHistory',
                                                        'Balance History'
                                                    )}
                                                </h3>
                                                <div className="overflow-x-auto">
                                                    <table className="w-full text-sm">
                                                        <thead>
                                                            <tr className="border-b border-slate-200 dark:border-slate-700">
                                                                <th className="text-left py-3 px-4 font-semibold text-slate-600 dark:text-slate-300">
                                                                    {t(
                                                                        'common.date',
                                                                        'Date'
                                                                    )}
                                                                </th>
                                                                <th className="text-right py-3 px-4 font-semibold text-slate-600 dark:text-slate-300">
                                                                    {t(
                                                                        'finance.balance',
                                                                        'Balance'
                                                                    )}
                                                                </th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {cashdeposit.cdreceiptsrunningbalance.map(
                                                                (
                                                                    entry,
                                                                    idx
                                                                ) => (
                                                                    <tr
                                                                        key={
                                                                            entry.Date
                                                                        }
                                                                        className={`border-b border-slate-100 dark:border-slate-700/50 ${idx % 2 === 0 ? 'bg-slate-50/50 dark:bg-slate-800/30' : ''}`}
                                                                    >
                                                                        <td className="py-3 px-4 text-slate-800 dark:text-slate-100 font-medium">
                                                                            {new Date(
                                                                                entry.Date
                                                                            ).toLocaleDateString(
                                                                                'en-IN',
                                                                                {
                                                                                    day: '2-digit',
                                                                                    month: 'short',
                                                                                    year: 'numeric',
                                                                                }
                                                                            )}
                                                                        </td>
                                                                        <td className="py-3 px-4 text-right font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                                                                            {formatCurrency(
                                                                                entry.Balance
                                                                            )}
                                                                        </td>
                                                                    </tr>
                                                                )
                                                            )}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        </Card>
                                    )}
                            </div>
                        </Card>
                    </div>

                    {/* Sidebar - Right Column - Sticky */}
                    <div className="xl:sticky xl:top-20 xl:self-start space-y-4">
                        {/* Financial Summary Card */}
                        <Card variant="elevated" padding="lg">
                            <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-4">
                                <TrendingUp className="w-5 h-5 text-emerald-500" />
                                {t(
                                    'cashDeposits.financialSummary',
                                    'Financial Summary'
                                )}
                            </h3>

                            {/* Amount Rows */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                    <span className="text-sm text-slate-600 dark:text-slate-400">
                                        {t(
                                            'cashDeposits.accountLimit',
                                            'Account Limit'
                                        )}
                                    </span>
                                    <span className="text-base font-bold text-primary-700 dark:text-primary-300 tabular-nums">
                                        {formatCurrency(
                                            cashdeposit.limitamount ?? 0
                                        )}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                    <span className="text-sm text-slate-600 dark:text-slate-400">
                                        {t(
                                            'cashDeposits.balanceAmount',
                                            'Balance'
                                        )}
                                    </span>
                                    <span className="text-base font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                                        {formatCurrency(
                                            cashdeposit.balanceamount ?? 0
                                        )}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                    <span className="text-sm text-slate-600 dark:text-slate-400">
                                        {t(
                                            'cashDeposits.blockedAmount',
                                            'Blocked'
                                        )}
                                    </span>
                                    <span className="text-base font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                                        {formatCurrency(totalBlockedAmount)}
                                    </span>
                                </div>
                                {cashdeposit.thresholdamount != null && (
                                    <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                        <span className="text-sm text-slate-600 dark:text-slate-400">
                                            {t(
                                                'cashDeposits.thresholdAmount',
                                                'Threshold'
                                            )}
                                        </span>
                                        <span className="text-base font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                                            {formatCurrency(
                                                cashdeposit.thresholdamount
                                            )}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </Card>

                        {/* Account Actions Card - Only show for ACTV status, component handles hiding if no actions */}
                        {cashdeposit.status === 'ACTV' && (
                            <FinancialAccountActions
                                cardTitle={t(
                                    'finance.accountActions',
                                    'Account Actions'
                                )}
                                accountType={cashdeposit.accounttype}
                                accountId={getDepositIdFromData(cashdeposit)}
                                currentBalance={cashdeposit.balanceamount ?? 0}
                                currentLimit={cashdeposit.limitamount ?? 0}
                                blockedAmount={totalBlockedAmount}
                                currencyCode={cashdeposit.currencycode || 'INR'}
                                onActionComplete={() => {
                                    fetchDeposit()
                                    setActiveTab('blocks')
                                }}
                                showUtilise={
                                    (cashdeposit.balanceamount ?? 0) > 0
                                }
                                onUtiliseClick={() =>
                                    setIsUtiliseModalOpen(true)
                                }
                                showRefund={
                                    (cashdeposit.balanceamount ?? 0) > 0
                                }
                                onRefundClick={() => {
                                    navigateSecure(
                                        '/banking/refunds/new',
                                        getDepositIdFromData(cashdeposit),
                                        {
                                            queryParams: {
                                                source: 'CD',
                                                amount: String(
                                                    cashdeposit.balanceamount ??
                                                        0
                                                ),
                                                currency:
                                                    cashdeposit.currencycode ||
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
                                showCloseAccount={true}
                                onCloseAccountClick={() =>
                                    setIsCloseModalOpen(true)
                                }
                            />
                        )}
                    </div>
                </div>
            </div>

            {/* Limit Modal */}
            <LimitModal
                mode="modal"
                isOpen={isLimitModalOpen}
                accountType="CD"
                accountNo={cashdeposit.cashdepositaccountno}
                editingLimit={editingLimit}
                currencyCode={cashdeposit.currencycode}
                onClose={() => {
                    setIsLimitModalOpen(false)
                    setEditingLimit(undefined)
                }}
                onSave={async (limit) => {
                    // Single limit save (for edit mode)
                    if (editingLimit?.financialaccountlimitno) {
                        await updateLimit(
                            'CD',
                            editingLimit.financialaccountlimitno,
                            cashdeposit.cashdepositaccountno,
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
                        await fetchDeposit()
                        setIsLimitModalOpen(false)
                        setEditingLimit(undefined)
                        setActiveTab('limits')
                    }
                }}
                onSaveAll={async (limits) => {
                    // Multiple limits save (for add mode)
                    for (const limit of limits) {
                        await createLimit({
                            accounttype: 'CD',
                            accountno: cashdeposit.cashdepositaccountno,
                            ...limit,
                        })
                    }
                    showSuccess(
                        t(
                            'finance.limits.addSuccess',
                            'Limit added successfully'
                        )
                    )
                    await fetchDeposit()
                    setIsLimitModalOpen(false)
                    setEditingLimit(undefined)
                    setActiveTab('limits')
                }}
            />
            {/* Block Form Modal */}
            <BlockFormModal
                isOpen={isBlockModalOpen}
                accountType="CD"
                accountNo={cashdeposit.cashdepositaccountno}
                availableBalance={cashdeposit.balanceamount ?? 0}
                onClose={() => setIsBlockModalOpen(false)}
                onSave={async () => {
                    showSuccess(
                        t(
                            'finance.blocks.addSuccess',
                            'Block added successfully'
                        )
                    )
                    await fetchDeposit()
                    setIsBlockModalOpen(false)
                    setActiveTab('blocks')
                }}
                receiptAllocationMethod={receiptAllocationMethod}
                receipts={receiptOptions}
            />
            {/* Close Cash Deposit Modal */}
            <CloseCashDepositModal
                isOpen={isCloseModalOpen}
                onClose={() => setIsCloseModalOpen(false)}
                accountType={cashdeposit.accounttype}
                accountNo={cashdeposit.cashdepositaccountno}
                balanceAmount={cashdeposit.balanceamount ?? 0}
                currencyCode={cashdeposit.currencycode}
                onSuccess={() => {
                    fetchDeposit()
                    setActiveTab('status')
                }}
            />
            {/* Utilise Modal - Create receipt using CD funds */}
            <SaveReceiptModal
                isOpen={isUtiliseModalOpen}
                onClose={() => setIsUtiliseModalOpen(false)}
                sourceInstrument={{
                    instrumentType: 'CHDP',
                    accountNo: cashdeposit.cashdepositaccountno,
                    accountLabel: `${getAccountTypeLabel(cashdeposit.accounttype, t)} - ${getAccountHolderName(cashdeposit)}`,
                    ...extractPayerFromAccountHolder(
                        cashdeposit.accounttype,
                        cashdeposit.accountholderdetails
                    ),
                    currencycode: cashdeposit.currencycode || 'INR',
                    balanceAmount: cashdeposit.balanceamount ?? 0,
                }}
                onSuccess={fetchDeposit}
            />
            {/* Delete Limit Confirmation Modal */}
            <DeleteConfirmModal
                isOpen={limitToDelete !== null}
                onClose={() => setLimitToDelete(null)}
                isDeleting={isDeletingLimit}
                title={t('finance.limits.deleteTitle', 'Delete Limit')}
                message={t(
                    'finance.limits.deleteConfirm',
                    'Are you sure you want to delete this limit? This action cannot be undone.'
                )}
                details={
                    <span className="text-xs font-mono text-rose-700 dark:text-rose-400">
                        {t('finance.limits.limitId', 'Limit ID')}:{' '}
                        {limitToDelete}
                    </span>
                }
                onConfirm={async () => {
                    if (!limitToDelete) return
                    setIsDeletingLimit(true)
                    try {
                        const success = await deleteLimit(limitToDelete)
                        if (!success) throw new Error('Delete failed')
                        showSuccess(
                            t(
                                'finance.limits.deleteSuccess',
                                'Limit deleted successfully'
                            )
                        )
                        setLimitToDelete(null)
                        fetchDeposit()
                    } catch {
                        showError(
                            t(
                                'finance.limits.deleteError',
                                'Failed to delete limit'
                            )
                        )
                    } finally {
                        setIsDeletingLimit(false)
                    }
                }}
            />
        </>
    )
}

export default CashDepositDetail
