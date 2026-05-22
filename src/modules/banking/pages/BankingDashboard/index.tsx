/**
 * BankingDashboard - Premium financial operations dashboard
 * Displays key metrics, recent transactions, and quick actions for the banking module
 */
import React, { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import {
    Landmark,
    Receipt,
    Wallet,
    Shield,
    CreditCard,
    ArrowUpRight,
    ArrowDownRight,
    TrendingUp,
    RefreshCw,
    Plus,
    Clock,
    CheckCircle2,
    FileText,
    ArrowRight,
    Building2,
    Send,
    AlertTriangle,
} from 'lucide-react'
import { Card, StatCard, ActionCard } from '@/components/ui/Card'
import { TabButton } from '@/components/ui/TabButton'
import { Table, TableBadge, type Column } from '@/components/ui/Table'
import { PageHeader } from '@/components/ui/PageHeader'
import { DateCell } from '@/components/ui/TableCells'
import { formatCurrency } from '@/constants/currency'
import { useSecureNavigate } from '@/hooks/useSecureUrl'
import {
    useBankingDashboard,
    type RecentTransaction,
} from './useBankingDashboard'
import { useTemplateAccessStore } from '@/store/templateAccessStore'
import { METRIC_COLORS } from '@/modules/banking/config'
import { PERMISSIONS } from '@/constants/permissions'

// Map quick action keys to template access IDs
const ACTION_ACCESS_MAP: Record<string, string> = {
    newReceipt: PERMISSIONS.BANKING.RECEIPTS.LIST,
    newDeposit: PERMISSIONS.BANKING.CASH_DEPOSITS.LIST,
    newGuarantee: PERMISSIONS.BANKING.BANK_GUARANTEES.LIST,
    viewPayouts: PERMISSIONS.BANKING.PAYOUTS.LIST,
    ledger: PERMISSIONS.BANKING.GENERAL_LEDGER,
}

// Metric icon mapping - icons scale with container
const METRIC_ICONS: Record<string, React.ReactNode> = {
    collections: <Receipt className="w-4 h-4 sm:w-5 sm:h-5" />,
    deposits: <Wallet className="w-4 h-4 sm:w-5 sm:h-5" />,
    guarantees: <Shield className="w-4 h-4 sm:w-5 sm:h-5" />,
    creditlines: <CreditCard className="w-4 h-4 sm:w-5 sm:h-5" />,
    payouts: <Send className="w-4 h-4 sm:w-5 sm:h-5" />,
    transactions: <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5" />,
}

// Transaction tab type
type TransactionTab = 'receipts' | 'deposits' | 'payouts'

// Quick action configuration
const QUICK_ACTIONS = [
    {
        key: 'newReceipt',
        titleKey: 'banking.dashboard.actions.newReceipt',
        descKey: 'banking.dashboard.actions.newReceiptDesc',
        icon: <Receipt className="w-5 h-5" />,
        href: '/banking/receipts/new',
        accent: 'emerald' as const,
    },
    {
        key: 'newDeposit',
        titleKey: 'banking.dashboard.actions.newDeposit',
        descKey: 'banking.dashboard.actions.newDepositDesc',
        icon: <Wallet className="w-5 h-5" />,
        href: '/banking/cash-deposits/new',
        accent: 'teal' as const,
    },
    {
        key: 'newGuarantee',
        titleKey: 'banking.dashboard.actions.newGuarantee',
        descKey: 'banking.dashboard.actions.newGuaranteeDesc',
        icon: <Shield className="w-5 h-5" />,
        href: '/banking/bank-guarantees/new',
        accent: 'amber' as const,
    },
    {
        key: 'viewPayouts',
        titleKey: 'banking.dashboard.actions.viewPayouts',
        descKey: 'banking.dashboard.actions.viewPayoutsDesc',
        icon: <Send className="w-5 h-5" />,
        href: '/banking/payouts',
        accent: 'rose' as const,
    },
    {
        key: 'ledger',
        titleKey: 'banking.dashboard.actions.viewLedger',
        descKey: 'banking.dashboard.actions.viewLedgerDesc',
        icon: <FileText className="w-5 h-5" />,
        href: '/banking/ledger',
        accent: 'slate' as const,
    },
]

export const BankingDashboard: React.FC = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { navigateSecure } = useSecureNavigate()
    const hasAccess = useTemplateAccessStore((s) => s.hasAccess)
    const [activeTab, setActiveTab] = useState<TransactionTab>('receipts')

    // Fetch dashboard data
    const {
        metrics,
        recentReceipts,
        recentDeposits,
        recentPayouts,
        isLoading,
        error,
        refetch,
    } = useBankingDashboard()

    // Filter quick actions based on template access
    const filteredActions = useMemo(() => {
        return QUICK_ACTIONS.filter((action) => {
            const accessKey = ACTION_ACCESS_MAP[action.key]
            return !accessKey || hasAccess(accessKey)
        })
    }, [hasAccess])

    // Get available tabs based on template access
    const availableTabs = useMemo(() => {
        const tabs: TransactionTab[] = []
        if (hasAccess(PERMISSIONS.BANKING.RECEIPTS.LIST)) tabs.push('receipts')
        if (hasAccess(PERMISSIONS.BANKING.CASH_DEPOSITS.LIST))
            tabs.push('deposits')
        if (hasAccess(PERMISSIONS.BANKING.PAYOUTS.LIST)) tabs.push('payouts')
        return tabs
    }, [hasAccess])

    // Set active tab to first available if current is disabled
    React.useEffect(() => {
        if (availableTabs.length > 0 && !availableTabs.includes(activeTab)) {
            setActiveTab(availableTabs[0])
        }
    }, [availableTabs, activeTab])

    // Get transactions based on active tab
    const activeTransactions = useMemo(() => {
        switch (activeTab) {
            case 'receipts':
                return recentReceipts
            case 'deposits':
                return recentDeposits
            case 'payouts':
                return recentPayouts
            default:
                return recentReceipts
        }
    }, [activeTab, recentReceipts, recentDeposits, recentPayouts])

    // Handle transaction row click
    const handleTransactionClick = (transaction: RecentTransaction) => {
        switch (transaction.type) {
            case 'receipt':
                navigateSecure('/banking/receipts', transaction.id)
                break
            case 'cashdeposit':
                navigateSecure('/banking/cash-deposits', transaction.id, {
                    queryParams: transaction.accounttype
                        ? { accounttype: transaction.accounttype }
                        : undefined,
                })
                break
            case 'payout':
                navigate('/banking/payouts')
                break
        }
    }

    // Get status badge variant
    const getStatusVariant = (
        status: string
    ):
        | 'success'
        | 'warning'
        | 'danger'
        | 'primary'
        | 'info'
        | 'default'
        | 'amber'
        | 'purple' => {
        const variants: Record<
            string,
            | 'success'
            | 'warning'
            | 'danger'
            | 'primary'
            | 'info'
            | 'default'
            | 'amber'
            | 'purple'
        > = {
            // Success states
            RLSD: 'success',
            ACPT: 'success',
            ACTV: 'success',
            APPR: 'success',
            PAID: 'success',
            // Info/Processing states
            SUBM: 'info',
            DEPS: 'info',
            REIS: 'info',
            INIT: 'info',
            PROC: 'primary',
            // Warning states
            PEND: 'warning',
            HOLD: 'warning',
            DRFT: 'warning',
            ESCL: 'warning',
            INACTV: 'warning',
            // Danger/Error states
            CNCL: 'danger',
            RJCT: 'danger',
            REJT: 'danger',
            BNCD: 'danger',
            CLSD: 'danger',
            EXPR: 'danger',
            REVR: 'danger',
        }
        return variants[status] || 'default'
    }

    // Table columns for transactions - balanced widths, date before amount
    const transactionColumns: Column<RecentTransaction>[] = useMemo(
        () => [
            {
                key: 'reference',
                header: t('common.reference', 'Reference'),
                width: '22%',
                render: (item) => (
                    <span className="text-sm font-semibold text-primary-600 dark:text-primary-400">
                        {item.reference}
                    </span>
                ),
            },
            {
                key: 'party',
                header: t('common.party', 'Party'),
                width: '25%',
                hideOnMobile: true,
                render: (item) => (
                    <span className="text-sm text-slate-600 dark:text-slate-400 truncate block max-w-[180px]">
                        {item.party}
                    </span>
                ),
            },
            {
                key: 'date',
                header: t('common.date', 'Date'),
                width: '15%',
                hideOnMobile: true,
                render: (item) => (
                    <DateCell date={item.date} format="relative" />
                ),
            },
            {
                key: 'amount',
                header: t('common.amount', 'Amount'),
                align: 'right',
                width: '20%',
                render: (item) => (
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                        {formatCurrency(item.amount)}
                    </span>
                ),
            },
            {
                key: 'status',
                header: t('common.status', 'Status'),
                align: 'center',
                width: '18%',
                render: (item) => (
                    <TableBadge variant={getStatusVariant(item.status)}>
                        {t(`banking.status.${item.status}`, item.status)}
                    </TableBadge>
                ),
            },
        ],
        [t]
    )

    return (
        <div className="space-y-6 sm:space-y-8 animate-fade-in">
            {/* Welcome Header */}
            <PageHeader
                title={t('banking.dashboard.title', 'Banking Dashboard')}
                subtitle={t(
                    'banking.dashboard.description',
                    'Manage receipts, deposits, payouts and financial instruments'
                )}
                label={t(
                    'banking.dashboard.subtitle',
                    'Financial operations overview'
                )}
                icon={Landmark}
                gradient="primary"
                actions={
                    <button
                        onClick={() => refetch()}
                        disabled={isLoading}
                        className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-xl bg-white/20 backdrop-blur-xs border border-white/30 text-white hover:bg-white/30 transition-all shadow-lg disabled:opacity-50"
                    >
                        <RefreshCw
                            className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`}
                        />
                        {t('common.refresh', 'Refresh')}
                    </button>
                }
            />

            {/* Error State */}
            {error && (
                <Card className="border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-900/20">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-rose-100 dark:bg-rose-900/30 flex items-center justify-center">
                            <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                        </div>
                        <div className="flex-1">
                            <p className="text-sm font-medium text-rose-800 dark:text-rose-300">
                                {t(
                                    'banking.dashboard.errorLoading',
                                    'Unable to load dashboard data'
                                )}
                            </p>
                            <p className="text-xs text-rose-600 dark:text-rose-400 mt-0.5">
                                {t(
                                    'banking.dashboard.errorTryAgain',
                                    'Please try refreshing the page'
                                )}
                            </p>
                        </div>
                        <button
                            onClick={() => refetch()}
                            className="px-3 py-1.5 text-sm font-medium rounded-lg bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 hover:bg-rose-200 dark:hover:bg-rose-900/50 transition-colors"
                        >
                            {t('common.retry', 'Retry')}
                        </button>
                    </div>
                </Card>
            )}

            {/* Financial Metrics Grid */}
            {metrics.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                    {metrics.map((metric, index) => (
                        <div
                            key={metric.key}
                            className="animate-fade-in"
                            style={{ animationDelay: `${index * 50}ms` }}
                        >
                            <StatCard
                                label={t(
                                    `banking.dashboard.metrics.${metric.key}`,
                                    metric.label
                                )}
                                value={metric.formattedValue}
                                icon={METRIC_ICONS[metric.key]}
                                iconBgColor={METRIC_COLORS[metric.key]?.iconBg}
                                iconColor={METRIC_COLORS[metric.key]?.iconColor}
                                trend={
                                    metric.trend
                                        ? `${metric.trend}%`
                                        : undefined
                                }
                                trendDirection={metric.trendDirection}
                            />
                        </div>
                    ))}
                </div>
            ) : (
                !isLoading &&
                !error && (
                    <Card className="text-center py-8">
                        <FileText className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t(
                                'banking.dashboard.noMetrics',
                                'No metrics available. Enable features to see data.'
                            )}
                        </p>
                    </Card>
                )
            )}

            {/* Main Content Grid - Only show if there's content to display */}
            {(availableTabs.length > 0 || filteredActions.length > 0) && (
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                    {/* Recent Transactions - Takes 2 columns, only show if tabs available */}
                    {availableTabs.length > 0 && (
                        <div className="xl:col-span-2">
                            <Card padding="none" className="overflow-hidden">
                                {/* Card Header with Tabs */}
                                <div className="px-5 pt-5 pb-0 border-b border-slate-100 dark:border-slate-700/50">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl bg-linear-to-br from-primary-100 to-primary-50 dark:from-slate-700 dark:to-slate-800 flex items-center justify-center">
                                                <Clock className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                                            </div>
                                            <div>
                                                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 font-display">
                                                    {t(
                                                        'banking.dashboard.recentTransactions',
                                                        'Recent Transactions'
                                                    )}
                                                </h3>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    {t(
                                                        'banking.dashboard.recentTransactionsDesc',
                                                        'Latest financial activities'
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Tabs */}
                                    <div className="flex gap-1 -mb-px">
                                        {availableTabs.includes('receipts') && (
                                            <TabButton
                                                active={
                                                    activeTab === 'receipts'
                                                }
                                                icon={
                                                    <Receipt className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'banking.dashboard.tabs.receipts',
                                                    'Receipts'
                                                )}
                                                onClick={() =>
                                                    setActiveTab('receipts')
                                                }
                                                badge={recentReceipts.length}
                                                size="sm"
                                            />
                                        )}
                                        {availableTabs.includes('deposits') && (
                                            <TabButton
                                                active={
                                                    activeTab === 'deposits'
                                                }
                                                icon={
                                                    <Wallet className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'banking.dashboard.tabs.deposits',
                                                    'Deposits'
                                                )}
                                                onClick={() =>
                                                    setActiveTab('deposits')
                                                }
                                                badge={recentDeposits.length}
                                                size="sm"
                                            />
                                        )}
                                        {availableTabs.includes('payouts') && (
                                            <TabButton
                                                active={activeTab === 'payouts'}
                                                icon={
                                                    <Send className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'banking.dashboard.tabs.payouts',
                                                    'Payouts'
                                                )}
                                                onClick={() =>
                                                    setActiveTab('payouts')
                                                }
                                                badge={recentPayouts.length}
                                                size="sm"
                                            />
                                        )}
                                    </div>
                                </div>

                                {/* Transactions Table */}
                                <Table
                                    columns={transactionColumns}
                                    data={activeTransactions}
                                    keyField="id"
                                    onRowClick={handleTransactionClick}
                                    loading={isLoading}
                                    emptyMessage={t(
                                        'common.noData',
                                        'No transactions found'
                                    )}
                                    size="sm"
                                    showRowArrow
                                    className="border-0 shadow-none rounded-none"
                                />

                                {/* View All Link */}
                                {activeTransactions.length > 0 && (
                                    <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-700/50 bg-slate-50/50 dark:bg-slate-800/30">
                                        <button
                                            onClick={() => {
                                                const routes: Record<
                                                    TransactionTab,
                                                    string
                                                > = {
                                                    receipts:
                                                        '/banking/receipts',
                                                    deposits:
                                                        '/banking/cash-deposits',
                                                    payouts: '/banking/payouts',
                                                }
                                                navigate(routes[activeTab])
                                            }}
                                            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 transition-colors"
                                        >
                                            {t('common.viewAll', 'View all')}
                                            <ArrowRight className="w-4 h-4" />
                                        </button>
                                    </div>
                                )}
                            </Card>
                        </div>
                    )}

                    {/* Quick Actions - Takes 1 column */}
                    {filteredActions.length > 0 && (
                        <div
                            className={
                                availableTabs.length > 0
                                    ? 'xl:col-span-1 space-y-6'
                                    : 'xl:col-span-3 space-y-6'
                            }
                        >
                            {/* Quick Actions Card */}
                            <Card>
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="w-10 h-10 rounded-xl bg-linear-to-br from-secondary-100 to-secondary-50 dark:from-slate-700 dark:to-slate-800 flex items-center justify-center">
                                        <Plus className="w-5 h-5 text-secondary-600 dark:text-secondary-400" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 font-display">
                                            {t(
                                                'banking.dashboard.quickActions',
                                                'Quick Actions'
                                            )}
                                        </h3>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {t(
                                                'banking.dashboard.quickActionsDesc',
                                                'Common operations'
                                            )}
                                        </p>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    {filteredActions.map((action, index) => (
                                        <div
                                            key={action.key}
                                            className="animate-fade-in"
                                            style={{
                                                animationDelay: `${index * 50}ms`,
                                            }}
                                        >
                                            <ActionCard
                                                title={t(
                                                    action.titleKey,
                                                    action.key
                                                )}
                                                description={t(
                                                    action.descKey,
                                                    ''
                                                )}
                                                icon={action.icon}
                                                href={action.href}
                                                accentColor={action.accent}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </Card>

                            {/* Account Summary Card */}
                            <Card className="bg-linear-to-br from-primary-50 via-white to-secondary-50 dark:from-slate-800 dark:via-slate-800 dark:to-slate-800">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="w-10 h-10 rounded-xl bg-linear-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500-20">
                                        <Building2 className="w-5 h-5 text-white" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 font-display">
                                            {t(
                                                'banking.dashboard.summary',
                                                'Summary'
                                            )}
                                        </h3>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {t(
                                                'banking.dashboard.summaryDesc',
                                                'Key balances'
                                            )}
                                        </p>
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    {/* Total Inflows - only show if receipts enabled */}
                                    {hasAccess(
                                        PERMISSIONS.BANKING.RECEIPTS.LIST
                                    ) && (
                                        <div className="flex items-center justify-between py-2 border-b border-slate-200/60 dark:border-slate-700/60">
                                            <div className="flex items-center gap-2">
                                                <ArrowDownRight className="w-4 h-4 text-emerald-500" />
                                                <span className="text-sm text-slate-600 dark:text-slate-400">
                                                    {t(
                                                        'banking.dashboard.totalInflows',
                                                        'Total Inflows'
                                                    )}
                                                </span>
                                            </div>
                                            <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                                                {metrics.find(
                                                    (m) =>
                                                        m.key === 'collections'
                                                )?.formattedValue || '₹0'}
                                            </span>
                                        </div>
                                    )}

                                    {/* Total Outflows - only show if payouts enabled */}
                                    {hasAccess(
                                        PERMISSIONS.BANKING.PAYOUTS.LIST
                                    ) && (
                                        <div className="flex items-center justify-between py-2 border-b border-slate-200/60 dark:border-slate-700/60">
                                            <div className="flex items-center gap-2">
                                                <ArrowUpRight className="w-4 h-4 text-rose-500" />
                                                <span className="text-sm text-slate-600 dark:text-slate-400">
                                                    {t(
                                                        'banking.dashboard.totalOutflows',
                                                        'Total Outflows'
                                                    )}
                                                </span>
                                            </div>
                                            <span className="text-sm font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                                                {metrics.find(
                                                    (m) => m.key === 'payouts'
                                                )?.formattedValue || '₹0'}
                                            </span>
                                        </div>
                                    )}

                                    {/* Active Accounts - only count enabled features */}
                                    <div className="flex items-center justify-between py-2">
                                        <div className="flex items-center gap-2">
                                            <CheckCircle2 className="w-4 h-4 text-primary-500" />
                                            <span className="text-sm text-slate-600 dark:text-slate-400">
                                                {t(
                                                    'banking.dashboard.activeAccounts',
                                                    'Active Accounts'
                                                )}
                                            </span>
                                        </div>
                                        <span className="text-sm font-semibold text-primary-600 dark:text-primary-400 tabular-nums">
                                            {(hasAccess(
                                                PERMISSIONS.BANKING
                                                    .CASH_DEPOSITS.LIST
                                            )
                                                ? metrics.find(
                                                      (m) =>
                                                          m.key === 'deposits'
                                                  )?.count || 0
                                                : 0) +
                                                (hasAccess(
                                                    PERMISSIONS.BANKING
                                                        .BANK_GUARANTEES.LIST
                                                )
                                                    ? metrics.find(
                                                          (m) =>
                                                              m.key ===
                                                              'guarantees'
                                                      )?.count || 0
                                                    : 0) +
                                                (hasAccess(
                                                    PERMISSIONS.BANKING
                                                        .CREDIT_LINES.LIST
                                                )
                                                    ? metrics.find(
                                                          (m) =>
                                                              m.key ===
                                                              'creditlines'
                                                      )?.count || 0
                                                    : 0)}
                                        </span>
                                    </div>
                                </div>
                            </Card>
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}

export default BankingDashboard
