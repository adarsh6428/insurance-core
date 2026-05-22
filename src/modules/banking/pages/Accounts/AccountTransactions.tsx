/**
 * AccountTransactions - Detailed transaction view for a specific account
 * Uses ListingHeader with filter sidebar for consistency
 */
import { clsx } from 'clsx'
import {
    ArrowLeft,
    BookOpen,
    RefreshCw,
    Search,
    Filter,
    ArrowUpRight,
    ArrowDownRight,
} from 'lucide-react'
import React, { useState, useEffect, useMemo, useCallback } from 'react'

import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { ExportDropdown } from '@/components/ui/ExportDropdown'
import { Input } from '@/components/ui/form-inputs'
import { ListingHeader } from '@/components/ui/ListingHeader'
import type { FilterField, TabOption } from '@/components/ui/ListingHeader'
import { useTranslation } from '@/context/LanguageContext'
import { useGoBack } from '@/hooks'
import { useListingExport } from '@/hooks/useListingExport'
import { useDecryptedParam } from '@/hooks/useSecureUrl'
import {
    RefreshingOverlay,
    ListingLoadingState,
} from '@/modules/banking/components'
import type {
    GeneralLedgerEntry,
    AccountTransaction,
} from '@/types/accounts.types'
import { logger } from '@/utils/logger'
import {
    getAllAccountingEntries,
    computeAccountTransactions,
    formatAmount,
    getUniqueAccounts,
} from '@modules/banking/services/accountsService'

// ===== Utility Functions =====
function formatDate(dateStr: string): string {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

// ===== Transaction Row Component =====
interface TransactionRowProps {
    transaction: AccountTransaction
    index: number
}

const TransactionRow: React.FC<TransactionRowProps> = ({
    transaction,
    index,
}) => {
    const { t } = useTranslation()

    return (
        <div
            className={clsx(
                'grid gap-4 px-6 py-3 items-center',
                'border-b border-slate-200/60 dark:border-slate-700/40 last:border-b-0',
                'hover:bg-slate-50 dark:hover:bg-slate-800/30',
                'transition-colors duration-150',
                'animate-fade-in'
            )}
            style={{
                gridTemplateColumns:
                    '90px 1fr 100px 120px 120px 100px 100px 120px',
                animationDelay: `${index * 20}ms`,
            }}
        >
            {/* Date */}
            <div className="text-sm text-slate-600 dark:text-slate-400 tabular-nums">
                {formatDate(transaction.transactiondate)}
            </div>

            {/* Transaction Details */}
            <div className="flex items-center gap-2 min-w-0">
                <div
                    className={clsx(
                        'w-6 h-6 rounded-md flex items-center justify-center shrink-0',
                        transaction.transactiontype === 'DR'
                            ? 'bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400'
                            : 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'
                    )}
                >
                    {transaction.transactiontype === 'DR' ? (
                        <ArrowUpRight className="w-3 h-3" />
                    ) : (
                        <ArrowDownRight className="w-3 h-3" />
                    )}
                </div>
                <span className="font-medium text-sm text-slate-800 dark:text-slate-100 truncate">
                    {transaction.transactiondetails}
                </span>
            </div>

            {/* Transaction Type */}
            <div>
                <span
                    className={clsx(
                        'inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold',
                        transaction.transactiontype === 'DR'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
                            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                    )}
                >
                    {transaction.transactiontype === 'DR'
                        ? t('accounts.expense', 'Expense')
                        : t('accounts.income', 'Income')}
                </span>
            </div>

            {/* Account */}
            <div className="text-sm text-slate-500 dark:text-slate-400 truncate">
                {transaction.accountname}
            </div>

            {/* Reference */}
            <div className="font-mono text-xs text-slate-500 dark:text-slate-400 truncate">
                {transaction.transactionreference}
            </div>

            {/* Debit */}
            <div
                className={clsx(
                    'text-right tabular-nums text-sm font-semibold',
                    transaction.debitamount > 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-slate-300 dark:text-slate-600'
                )}
            >
                {transaction.debitamount > 0
                    ? formatAmount(transaction.debitamount)
                    : '—'}
            </div>

            {/* Credit */}
            <div
                className={clsx(
                    'text-right tabular-nums text-sm font-semibold',
                    transaction.creditamount > 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-300 dark:text-slate-600'
                )}
            >
                {transaction.creditamount > 0
                    ? formatAmount(transaction.creditamount)
                    : '—'}
            </div>

            {/* Running Balance */}
            <div
                className={clsx(
                    'text-right tabular-nums text-sm font-bold',
                    transaction.runningbalance >= 0
                        ? 'text-slate-800 dark:text-slate-100'
                        : 'text-rose-600 dark:text-rose-400'
                )}
            >
                {formatAmount(transaction.runningbalance)}
            </div>
        </div>
    )
}

// ===== Main Component =====
export const AccountTransactions: React.FC = () => {
    const { t } = useTranslation()
    const goBack = useGoBack('/banking/accounts/ledger')
    const { id: accountCode, isLoading: isDecrypting } =
        useDecryptedParam('accountCode')

    // State
    const [entries, setEntries] = useState<GeneralLedgerEntry[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isFetching, setIsFetching] = useState(false)
    const [searchTerm, setSearchTerm] = useState('')
    const [debouncedSearch, setDebouncedSearch] = useState('')
    const [filters, setFilters] = useState<Record<string, string>>({})
    const [activeTab, setActiveTab] = useState('all')
    const [isFilterOpen, setIsFilterOpen] = useState(false)

    // Count active filters
    const activeFilterCount = Object.values(filters).filter(Boolean).length

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm)
        }, 300)
        return () => clearTimeout(timer)
    }, [searchTerm])

    // Get account info
    const accountInfo = useMemo(() => {
        const code = String(accountCode || '')
        const accounts = getUniqueAccounts(entries)
        return (
            accounts.find((a) => a.code === code) || {
                code,
                name: 'Unknown Account',
            }
        )
    }, [entries, accountCode])

    // Fetch data
    useEffect(() => {
        if (isDecrypting || !accountCode) return

        const fetchData = async () => {
            setIsLoading(true)
            try {
                const data = await getAllAccountingEntries({
                    fromdate: filters.dateFrom,
                    todate: filters.dateTo,
                    accountcode: String(accountCode),
                })
                setEntries(data)
            } catch (error) {
                logger.error(
                    'AccountTransactions',
                    'Failed to fetch accounting entries:',
                    error
                )
            } finally {
                setIsLoading(false)
            }
        }

        fetchData()
    }, [filters.dateFrom, filters.dateTo, accountCode, isDecrypting])

    // Compute transactions with running balance
    const transactions = useMemo(() => {
        if (!accountCode) return []
        return computeAccountTransactions(entries, String(accountCode), 0)
    }, [entries, accountCode])

    // Filter transactions
    const filteredTransactions = useMemo(() => {
        let filtered = transactions

        // Type filter from tab
        if (activeTab !== 'all') {
            filtered = filtered.filter((t) => t.transactiontype === activeTab)
        }

        // Search filter
        if (debouncedSearch) {
            const query = debouncedSearch.toLowerCase()
            filtered = filtered.filter(
                (t) =>
                    t.transactiondetails?.toLowerCase().includes(query) ||
                    t.transactionreference?.toLowerCase().includes(query) ||
                    t.accountname?.toLowerCase().includes(query)
            )
        }

        return filtered
    }, [transactions, activeTab, debouncedSearch])

    // Export - supports both client-side and backend streaming
    const { exportState, toggleDropdown, closeDropdown, handleStreamExport } =
        useListingExport<AccountTransaction>({
            filename: 'account-transactions',
            columns: [],
            exportColumns: [
                { key: 'transactiondate', header: 'Date' },
                { key: 'transactiondetails', header: 'Details' },
                { key: 'transactiontype', header: 'Type' },
                { key: 'transactionreference', header: 'Reference' },
                { key: 'debitamount', header: 'Debit' },
                { key: 'creditamount', header: 'Credit' },
                { key: 'runningbalance', header: 'Balance' },
            ],
            sheetName: 'Account Transactions',
            entity: 'accountingentries',
        })

    // Build filters for streaming export
    const streamExportFilters = useMemo(
        () => ({
            fromDate: filters.dateFrom || undefined,
            toDate: filters.dateTo || undefined,
            accountCode: accountCode ? String(accountCode) : undefined,
        }),
        [filters, accountCode]
    )

    // Summary stats
    const stats = useMemo(() => {
        const totalDebit = transactions.reduce(
            (sum, t) => sum + t.debitamount,
            0
        )
        const totalCredit = transactions.reduce(
            (sum, t) => sum + t.creditamount,
            0
        )
        const closingBalance =
            transactions.length > 0
                ? transactions[transactions.length - 1].runningbalance
                : 0

        return {
            totalDebit,
            totalCredit,
            netChange: totalCredit - totalDebit,
            closingBalance,
            transactionCount: transactions.length,
        }
    }, [transactions])

    // Handlers
    const handleRefresh = useCallback(async () => {
        if (!accountCode) return
        setIsFetching(true)
        try {
            const data = await getAllAccountingEntries({
                fromdate: filters.dateFrom,
                todate: filters.dateTo,
                accountcode: String(accountCode),
            })
            setEntries(data)
        } finally {
            setIsFetching(false)
        }
    }, [filters, accountCode])

    const handleFilterChange = useCallback((id: string, value: string) => {
        setFilters((prev) => ({ ...prev, [id]: value }))
    }, [])

    const handleFilterClear = useCallback(() => {
        setFilters({})
    }, [])

    const handleTabChange = useCallback((tab: string) => {
        setActiveTab(tab)
    }, [])

    // Tab options
    const tabOptions = useMemo<TabOption[]>(
        () => [
            { id: 'all', label: t('common.all', 'All') },
            { id: 'DR', label: t('accounts.debits', 'Debits') },
            { id: 'CR', label: t('accounts.credits', 'Credits') },
        ],
        [t]
    )

    // Filter fields
    const filterFields = useMemo<FilterField[]>(
        () => [
            {
                id: 'date',
                label: t('common.dateRange', 'Date Range'),
                type: 'dateRange',
                fromLabel: t('common.from', 'From'),
                toLabel: t('common.to', 'To'),
            },
        ],
        [t]
    )

    if (isLoading || isDecrypting) {
        return (
            <div className="space-y-4">
                {/* Account Header */}
                <div
                    className={clsx(
                        'relative overflow-hidden rounded-xl',
                        'bg-linear-to-br from-primary-600 via-primary-700 to-primary-800',
                        'dark:from-primary-800 dark:via-primary-900 dark:to-slate-900',
                        'border border-primary-500-20 dark:border-slate-700/60'
                    )}
                >
                    <div className="relative px-5 py-4">
                        <div className="flex items-center gap-3">
                            <button
                                onClick={goBack}
                                className={clsx(
                                    'w-9 h-9 rounded-lg flex items-center justify-center',
                                    'bg-white/10 hover:bg-white/20',
                                    'text-white transition-all duration-200'
                                )}
                            >
                                <ArrowLeft className="w-4 h-4" />
                            </button>
                            <div
                                className={clsx(
                                    'w-10 h-10 rounded-lg flex items-center justify-center',
                                    'bg-white/10 backdrop-blur-xs'
                                )}
                            >
                                <BookOpen className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold text-white font-display">
                                    {t(
                                        'accounts.accountTransactions',
                                        'Account Transactions'
                                    )}
                                </h1>
                                <p className="text-sm text-primary-200">
                                    {t('common.loading', 'Loading...')}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
                <Card>
                    <ListingLoadingState />
                </Card>
            </div>
        )
    }

    return (
        <div className="space-y-4 animate-fade-in">
            {/* Account Header with Search & Actions */}
            <div
                className={clsx(
                    'relative overflow-hidden rounded-xl',
                    'bg-linear-to-br from-primary-600 via-primary-700 to-primary-800',
                    'dark:from-primary-800 dark:via-primary-900 dark:to-slate-900',
                    'border border-primary-500-20 dark:border-slate-700/60'
                )}
            >
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-white/5" />
                    <div className="absolute -bottom-24 -left-24 w-56 h-56 rounded-full bg-black/5" />
                </div>

                <div className="relative px-5 py-4">
                    <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                        {/* Left: Back + Account Info */}
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                            <button
                                onClick={goBack}
                                className={clsx(
                                    'w-9 h-9 rounded-lg flex items-center justify-center shrink-0',
                                    'bg-white/10 hover:bg-white/20',
                                    'text-white transition-all duration-200'
                                )}
                            >
                                <ArrowLeft className="w-4 h-4" />
                            </button>
                            <div
                                className={clsx(
                                    'w-10 h-10 rounded-lg flex items-center justify-center shrink-0',
                                    'bg-white/10 backdrop-blur-xs'
                                )}
                            >
                                <BookOpen className="w-5 h-5 text-white" />
                            </div>
                            <div className="min-w-0">
                                <h1 className="text-lg font-bold text-white font-display truncate">
                                    {accountInfo.name}
                                </h1>
                                <div className="flex items-center gap-2 mt-0.5">
                                    <span className="font-mono text-primary-200 text-sm">
                                        {accountInfo.code}
                                    </span>
                                    <Badge className="bg-white/20 text-white border-0 text-xs">
                                        {stats.transactionCount}{' '}
                                        {t(
                                            'accounts.transactions',
                                            'transactions'
                                        )}
                                    </Badge>
                                </div>
                            </div>
                        </div>

                        {/* Right: Search + Actions */}
                        <div className="flex items-center gap-2">
                            {/* Search */}
                            <Input
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder={t(
                                    'accounts.searchTransactions',
                                    'Search...'
                                )}
                                leftIcon={<Search className="text-white/50" />}
                                inputClassName="bg-white/10 hover:bg-white/15 focus:bg-white/20 text-white placeholder-white/50 border-white/10 focus:border-white/30"
                                wrapperClassName="w-48 lg:w-56"
                                size="sm"
                            />

                            {/* Refresh */}
                            <button
                                onClick={handleRefresh}
                                disabled={isFetching}
                                className={clsx(
                                    'p-2 rounded-lg',
                                    'bg-white/10 hover:bg-white/20',
                                    'text-white transition-all duration-200',
                                    'disabled:opacity-50'
                                )}
                            >
                                <RefreshCw
                                    className={clsx(
                                        'w-4 h-4',
                                        isFetching && 'animate-spin'
                                    )}
                                />
                            </button>

                            {/* Export */}
                            <ExportDropdown
                                isOpen={exportState.isOpen}
                                onToggle={toggleDropdown}
                                onClose={closeDropdown}
                                onExport={(format) =>
                                    handleStreamExport(
                                        format,
                                        streamExportFilters
                                    )
                                }
                                isExporting={exportState.isExporting}
                            />

                            {/* Filter */}
                            <button
                                onClick={() => setIsFilterOpen(true)}
                                className={clsx(
                                    'p-2 rounded-lg relative',
                                    'bg-white/10 hover:bg-white/20',
                                    'text-white transition-all duration-200'
                                )}
                            >
                                <Filter className="w-4 h-4" />
                                {activeFilterCount > 0 && (
                                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-secondary-500 text-2xs font-bold flex items-center justify-center">
                                        {activeFilterCount}
                                    </span>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Summary Cards - Compact */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <Card className="p-3">
                    <p className="text-2xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-0.5">
                        {t('accounts.openingBalance', 'Opening Balance')}
                    </p>
                    <p className="text-lg font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                        {formatAmount(0)}
                    </p>
                </Card>
                <Card className="p-3">
                    <p className="text-2xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-0.5">
                        {t('accounts.totalDebit', 'Total Debit')}
                    </p>
                    <p className="text-lg font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                        {formatAmount(stats.totalDebit)}
                    </p>
                </Card>
                <Card className="p-3">
                    <p className="text-2xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-0.5">
                        {t('accounts.totalCredit', 'Total Credit')}
                    </p>
                    <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {formatAmount(stats.totalCredit)}
                    </p>
                </Card>
                <Card className="p-3">
                    <p className="text-2xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-0.5">
                        {t('accounts.closingBalance', 'Closing Balance')}
                    </p>
                    <p
                        className={clsx(
                            'text-lg font-bold tabular-nums',
                            stats.closingBalance >= 0
                                ? 'text-slate-800 dark:text-slate-100'
                                : 'text-rose-600 dark:text-rose-400'
                        )}
                    >
                        {formatAmount(stats.closingBalance)}
                    </p>
                </Card>
            </div>

            {/* Filter Tabs & Sidebar */}
            <ListingHeader
                title=""
                filters={filterFields}
                filterValues={filters}
                onFilterChange={handleFilterChange}
                onFilterClear={handleFilterClear}
                filterMode="sidebar"
                filterOpen={isFilterOpen}
                onFilterOpenChange={setIsFilterOpen}
                hiddenControls={['filter']}
                tabGroups={[
                    {
                        key: 'status',
                        tabs: tabOptions,
                        activeTab,
                        onTabChange: handleTabChange,
                    },
                ]}
            />

            {/* Transactions Table */}
            <Card padding="none" className="overflow-hidden relative">
                <RefreshingOverlay show={isFetching && !isLoading} />

                {/* Table Header */}
                <div
                    className={clsx(
                        'grid gap-4 px-6 py-3 items-center',
                        'bg-slate-50 dark:bg-slate-800/50',
                        'border-b border-slate-200 dark:border-slate-700',
                        'text-2xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400'
                    )}
                    style={{
                        gridTemplateColumns:
                            '90px 1fr 100px 120px 120px 100px 100px 120px',
                    }}
                >
                    <div>{t('accounts.date', 'Date')}</div>
                    <div>
                        {t(
                            'accounts.transactionDetails',
                            'Transaction Details'
                        )}
                    </div>
                    <div>{t('accounts.type', 'Type')}</div>
                    <div>{t('accounts.account', 'Account')}</div>
                    <div>{t('accounts.reference', 'Reference')}</div>
                    <div className="text-right">
                        {t('accounts.debit', 'Debit')}
                    </div>
                    <div className="text-right">
                        {t('accounts.credit', 'Credit')}
                    </div>
                    <div className="text-right">
                        {t('accounts.balance', 'Balance')}
                    </div>
                </div>

                {/* Empty State */}
                {filteredTransactions.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-12">
                        <div
                            className={clsx(
                                'w-14 h-14 rounded-2xl flex items-center justify-center mb-3',
                                'bg-slate-100 dark:bg-slate-800'
                            )}
                        >
                            <BookOpen className="w-7 h-7 text-slate-400 dark:text-slate-500" />
                        </div>
                        <h3 className="font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            {t(
                                'accounts.noTransactions',
                                'No transactions found'
                            )}
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t(
                                'accounts.noTransactionsDesc',
                                'Try adjusting your filters or date range'
                            )}
                        </p>
                    </div>
                )}

                {/* Transaction Rows */}
                {filteredTransactions.length > 0 && (
                    <div className="overflow-x-auto">
                        {filteredTransactions.map((transaction, index) => (
                            <TransactionRow
                                key={transaction.accountid}
                                transaction={transaction}
                                index={index}
                            />
                        ))}
                    </div>
                )}
            </Card>
        </div>
    )
}

export default AccountTransactions
