/**
 * GeneralLedger - Account Ledger Listing Page
 * Uses common ListingHeader and Table components
 * Full dark mode, i18n, and responsive support
 */
import { clsx } from 'clsx'
import {
    BookOpen,
    Download,
    RefreshCw,
    ChevronDown,
    ChevronRight,
} from 'lucide-react'
import React, { useState, useCallback, useEffect, useMemo } from 'react'

import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { ExportDropdown } from '@/components/ui/ExportDropdown'
import { ListingHeader } from '@/components/ui/ListingHeader'
import type { FilterField, ListingAction } from '@/components/ui/ListingHeader'
import { Pagination } from '@/components/ui/Pagination'
import type { Column } from '@/components/ui/Table'
import { ViewButton } from '@/components/ui/TableCells'
import { useTranslation } from '@/context/LanguageContext'
import { useLedgers } from '@/hooks/queries/useAccountingConfig'
import { useListingExport } from '@/hooks/useListingExport'
import { useSecureNavigate } from '@/hooks/useSecureUrl'
import {
    RefreshingOverlay,
    ListingLoadingState,
} from '@/modules/banking/components'
import type { GeneralLedgerEntry, AccountSummary } from '@/types/accounts.types'
import { logger } from '@/utils/logger'
import {
    getAllAccountingEntries,
    computeAccountSummaries,
    formatAmount,
} from '@modules/banking/services/accountsService'

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]

// ===== Expandable Row Component =====
interface ExpandedContentProps {
    entries: GeneralLedgerEntry[]
}

const ExpandedContent: React.FC<ExpandedContentProps> = ({ entries }) => {
    const { t } = useTranslation()

    // Group entries by accountingid
    const groupedEntries = useMemo(() => {
        const groups = new Map<string, GeneralLedgerEntry[]>()
        entries.forEach((entry) => {
            const existing = groups.get(entry.accountingid) || []
            existing.push(entry)
            groups.set(entry.accountingid, existing)
        })
        return Array.from(groups.entries()).sort(
            (a, b) =>
                new Date(b[1][0].transactiondate).getTime() -
                new Date(a[1][0].transactiondate).getTime()
        )
    }, [entries])

    if (entries.length === 0) {
        return (
            <div className="px-6 py-8 text-center text-slate-400 dark:text-slate-500 text-sm">
                {t('accounts.noTransactions', 'No transactions found')}
            </div>
        )
    }

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr)
        return date.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        })
    }

    return (
        <tr>
            <td colSpan={8} className="p-0">
                <div className="bg-slate-50/50 dark:bg-slate-900/30 border-t border-slate-200/60 dark:border-slate-700/40">
                    {/* Sub-table header */}
                    <div
                        className={clsx(
                            'grid gap-4 px-6 py-3',
                            'text-2xs font-semibold uppercase tracking-wider',
                            'text-slate-400 dark:text-slate-500',
                            'border-b border-slate-200/60 dark:border-slate-700/40',
                            'bg-slate-100/50 dark:bg-slate-800/30'
                        )}
                        style={{
                            gridTemplateColumns:
                                '100px 1fr 120px 140px 110px 110px',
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
                        <div>{t('accounts.reference', 'Reference')}</div>
                        <div className="text-right">
                            {t('accounts.debit', 'Debit')}
                        </div>
                        <div className="text-right">
                            {t('accounts.credit', 'Credit')}
                        </div>
                    </div>

                    {/* Grouped entries */}
                    {groupedEntries.map(
                        ([accountingId, groupEntries], groupIndex) => (
                            <div
                                key={accountingId}
                                className={clsx(
                                    groupIndex > 0 &&
                                        'border-t border-dashed border-slate-200/80 dark:border-slate-700/50'
                                )}
                            >
                                {/* Group indicator */}
                                <div className="px-6 py-2 flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-primary-400 dark:bg-primary-500" />
                                    <span className="text-2xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                        {t(
                                            'accounts.entryGroup',
                                            'Entry Group'
                                        )}
                                        : {accountingId}
                                    </span>
                                </div>

                                {/* Entries in group */}
                                {groupEntries.map((entry, idx) => (
                                    <div
                                        key={entry.accountid}
                                        className={clsx(
                                            'grid gap-4 px-6 py-3',
                                            'text-sm',
                                            'hover:bg-slate-100/50 dark:hover:bg-slate-800/30',
                                            'transition-colors duration-150',
                                            idx < groupEntries.length - 1 &&
                                                'border-b border-slate-100 dark:border-slate-800/50'
                                        )}
                                        style={{
                                            gridTemplateColumns:
                                                '100px 1fr 120px 140px 110px 110px',
                                        }}
                                    >
                                        <div className="text-slate-600 dark:text-slate-400 tabular-nums">
                                            {formatDate(entry.transactiondate)}
                                        </div>
                                        <div className="text-slate-700 dark:text-slate-300 font-medium truncate">
                                            {entry.transactiondetails}
                                        </div>
                                        <div>
                                            <span
                                                className={clsx(
                                                    'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
                                                    entry.transactiontype ===
                                                        'DR'
                                                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400'
                                                        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                                )}
                                            >
                                                {entry.transactiontype === 'DR'
                                                    ? t(
                                                          'accounts.debit',
                                                          'Debit'
                                                      )
                                                    : t(
                                                          'accounts.credit',
                                                          'Credit'
                                                      )}
                                            </span>
                                        </div>
                                        <div className="text-slate-500 dark:text-slate-400 font-mono text-xs truncate">
                                            {entry.transactionreference}
                                        </div>
                                        <div
                                            className={clsx(
                                                'text-right tabular-nums font-medium',
                                                entry.debitamount > 0
                                                    ? 'text-rose-600 dark:text-rose-400'
                                                    : 'text-slate-300 dark:text-slate-600'
                                            )}
                                        >
                                            {entry.debitamount > 0
                                                ? formatAmount(
                                                      entry.debitamount
                                                  )
                                                : '—'}
                                        </div>
                                        <div
                                            className={clsx(
                                                'text-right tabular-nums font-medium',
                                                entry.creditamount > 0
                                                    ? 'text-emerald-600 dark:text-emerald-400'
                                                    : 'text-slate-300 dark:text-slate-600'
                                            )}
                                        >
                                            {entry.creditamount > 0
                                                ? formatAmount(
                                                      entry.creditamount
                                                  )
                                                : '—'}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )
                    )}
                </div>
            </td>
        </tr>
    )
}

// ===== Main Component =====
export const GeneralLedger: React.FC = () => {
    const { t } = useTranslation()
    const { navigateSecure } = useSecureNavigate()

    // Fetch ledgers for dropdown
    const { data: ledgers = [] } = useLedgers()

    // State
    const [entries, setEntries] = useState<GeneralLedgerEntry[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isFetching, setIsFetching] = useState(false)
    const [searchTerm, setSearchTerm] = useState('')
    const [debouncedSearch, setDebouncedSearch] = useState('')
    const [expandedAccounts, setExpandedAccounts] = useState<Set<string>>(
        new Set()
    )
    const [filters, setFilters] = useState<Record<string, string>>({})

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1)
    const [pageSize, setPageSize] = useState(25)

    // Debounce search term
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm)
            if (searchTerm !== debouncedSearch) {
                setCurrentPage(1)
            }
        }, 300)
        return () => clearTimeout(timer)
    }, [searchTerm])

    // Fetch data
    const fetchData = useCallback(async () => {
        setIsFetching(true)
        try {
            const data = await getAllAccountingEntries({
                fromdate: filters.dateFrom,
                todate: filters.dateTo,
                ledgercode: filters.ledgerCode,
            })
            setEntries(data)
        } catch (error) {
            logger.error(
                'GeneralLedger',
                'Failed to fetch accounting entries:',
                error
            )
        } finally {
            setIsFetching(false)
            setIsLoading(false)
        }
    }, [filters])

    useEffect(() => {
        fetchData()
    }, [fetchData])

    // Compute summaries
    const accountSummaries = useMemo(() => {
        return computeAccountSummaries(entries)
    }, [entries])

    // Filter by search
    const filteredSummaries = useMemo(() => {
        if (!debouncedSearch) return accountSummaries
        const query = debouncedSearch.toLowerCase()
        return accountSummaries.filter(
            (acc) =>
                acc.accountname.toLowerCase().includes(query) ||
                acc.accountcode.toLowerCase().includes(query)
        )
    }, [accountSummaries, debouncedSearch])

    // Paginated data
    const paginatedSummaries = useMemo(() => {
        const start = (currentPage - 1) * pageSize
        return filteredSummaries.slice(start, start + pageSize)
    }, [filteredSummaries, currentPage, pageSize])

    // Totals
    const totals = useMemo(() => {
        return filteredSummaries.reduce(
            (acc, summary) => ({
                openingbalance: acc.openingbalance + summary.openingbalance,
                totaldebit: acc.totaldebit + summary.totaldebit,
                totalcredit: acc.totalcredit + summary.totalcredit,
                closingbalance: acc.closingbalance + summary.closingbalance,
            }),
            {
                openingbalance: 0,
                totaldebit: 0,
                totalcredit: 0,
                closingbalance: 0,
            }
        )
    }, [filteredSummaries])

    // Handlers
    const toggleExpand = useCallback(
        (accountCode: string, e: React.MouseEvent) => {
            e.stopPropagation()
            setExpandedAccounts((prev) => {
                const next = new Set(prev)
                if (next.has(accountCode)) {
                    next.delete(accountCode)
                } else {
                    next.add(accountCode)
                }
                return next
            })
        },
        []
    )

    const handleViewAccount = useCallback(
        (account: AccountSummary) => {
            navigateSecure('/banking/transactions', account.accountcode)
        },
        [navigateSecure]
    )

    const handleFilterChange = useCallback((id: string, value: string) => {
        setFilters((prev) => ({ ...prev, [id]: value }))
        setCurrentPage(1)
    }, [])

    const handleFilterClear = useCallback(() => {
        setFilters({})
        setCurrentPage(1)
    }, [])

    const handleRefresh = useCallback(async () => {
        await fetchData()
    }, [fetchData])

    // Ledger code dropdown options
    const ledgerCodeOptions = useMemo(() => {
        return ledgers.map((l) => ({
            value: l.ledgercode,
            label: `${l.ledgercode} - ${l.ledgername}`,
        }))
    }, [ledgers])

    // Filter fields configuration
    const filterFields = useMemo<FilterField[]>(
        () => [
            {
                id: 'date',
                label: t('common.dateRange', 'Date Range'),
                type: 'dateRange',
                fromLabel: t('common.fromDate', 'From Date'),
                toLabel: t('common.toDate', 'To Date'),
            },
            {
                id: 'ledgerCode',
                label: t('accounts.ledgerCode', 'Ledger Code'),
                type: 'select',
                placeholder: t(
                    'accounts.selectLedgerCode',
                    'Select Ledger Code'
                ),
                options: ledgerCodeOptions,
            },
        ],
        [t, ledgerCodeOptions]
    )

    // Table columns
    // Note: UI shows AccountSummary (aggregated), but backend export returns raw accounting entries
    const columns: Column<AccountSummary>[] = useMemo(
        () => [
            {
                key: 'expand',
                header: '',
                width: '48px',
                export: { exclude: true },
                render: (item) => (
                    <button
                        onClick={(e) => toggleExpand(item.accountcode, e)}
                        className={clsx(
                            'w-7 h-7 rounded-lg flex items-center justify-center',
                            'text-slate-400 dark:text-slate-500',
                            'hover:bg-slate-100 dark:hover:bg-slate-700',
                            'hover:text-slate-600 dark:hover:text-slate-300',
                            'transition-all duration-200'
                        )}
                    >
                        {expandedAccounts.has(item.accountcode) ? (
                            <ChevronDown className="w-4 h-4" />
                        ) : (
                            <ChevronRight className="w-4 h-4" />
                        )}
                    </button>
                ),
            },
            {
                key: 'accountname',
                header: t('accounts.account', 'Account'),
                sortable: true,
                export: { exclude: true }, // Summary field
                render: (item) => (
                    <div className="flex items-center gap-3">
                        <div
                            className={clsx(
                                'w-9 h-9 rounded-lg flex items-center justify-center shrink-0',
                                'bg-linear-to-br from-primary-100 to-primary-50',
                                'dark:from-slate-700 dark:to-slate-800',
                                'text-primary-600 dark:text-primary-400'
                            )}
                        >
                            <BookOpen className="w-4 h-4" />
                        </div>
                        <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                            {item.accountname}
                        </span>
                    </div>
                ),
            },
            {
                key: 'accountcode',
                header: t('accounts.acCode', 'A/C Code'),
                sortable: true,
                export: { key: 'acccode' },
                render: (item) => (
                    <span className="font-mono text-sm text-slate-500 dark:text-slate-400">
                        {item.accountcode}
                    </span>
                ),
            },
            {
                key: 'openingbalance',
                header: t('accounts.openingBalance', 'Opening Balance'),
                align: 'right',
                sortable: true,
                export: { exclude: true }, // Summary/computed field
                render: (item) => (
                    <span className="tabular-nums font-medium text-slate-700 dark:text-slate-300">
                        {formatAmount(item.openingbalance)}
                    </span>
                ),
            },
            {
                key: 'totaldebit',
                header: t('accounts.debit', 'Debit'),
                align: 'right',
                sortable: true,
                export: { key: 'debitamount' },
                render: (item) => (
                    <span
                        className={clsx(
                            'tabular-nums font-semibold',
                            item.totaldebit > 0
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-slate-400 dark:text-slate-500'
                        )}
                    >
                        {formatAmount(item.totaldebit)}
                    </span>
                ),
            },
            {
                key: 'totalcredit',
                header: t('accounts.credit', 'Credit'),
                align: 'right',
                sortable: true,
                export: { key: 'creditamount' },
                render: (item) => (
                    <span
                        className={clsx(
                            'tabular-nums font-semibold',
                            item.totalcredit > 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-400 dark:text-slate-500'
                        )}
                    >
                        {formatAmount(item.totalcredit)}
                    </span>
                ),
            },
            {
                key: 'closingbalance',
                header: t('accounts.closingBalance', 'Closing Balance'),
                align: 'right',
                sortable: true,
                export: { exclude: true }, // Summary/computed field
                render: (item) => (
                    <span
                        className={clsx(
                            'tabular-nums font-bold',
                            item.closingbalance >= 0
                                ? 'text-slate-800 dark:text-slate-100'
                                : 'text-rose-600 dark:text-rose-400'
                        )}
                    >
                        {formatAmount(item.closingbalance)}
                    </span>
                ),
            },
            {
                key: 'actions',
                header: '',
                width: '80px',
                render: (item) => (
                    <ViewButton
                        onClick={() => handleViewAccount(item)}
                        label={t('common.view')}
                    />
                ),
            },
        ],
        [t, expandedAccounts, toggleExpand, handleViewAccount]
    )

    // Export - supports both client-side and backend streaming
    const { exportState, toggleDropdown, closeDropdown, handleStreamExport } =
        useListingExport({
            filename: 'general-ledger',
            columns,
            sheetName: 'General Ledger',
            entity: 'accountingentries',
        })

    // Build filters for streaming export
    const streamExportFilters = useMemo(
        () => ({
            fromDate: filters.dateFrom || undefined,
            toDate: filters.dateTo || undefined,
            ledgerCode: filters.ledgerCode || undefined,
        }),
        [filters]
    )

    // Action buttons
    const actions = useMemo<ListingAction[]>(
        () => [
            {
                key: 'refresh',
                label: t('common.refresh', 'Refresh'),
                icon: (
                    <RefreshCw
                        className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`}
                    />
                ),
                onClick: handleRefresh,
                variant: 'outline',
                loading: isFetching,
            },
            {
                key: 'export',
                label: t('common.export', 'Export'),
                icon: <Download className="w-4 h-4" />,
                onClick: toggleDropdown,
                hideOnMobile: true,
                render: () => (
                    <ExportDropdown
                        isOpen={exportState.isOpen}
                        onToggle={toggleDropdown}
                        onClose={closeDropdown}
                        onExport={(format) =>
                            handleStreamExport(format, streamExportFilters)
                        }
                        isExporting={exportState.isExporting}
                    />
                ),
            },
        ],
        [
            t,
            isFetching,
            handleRefresh,
            exportState,
            toggleDropdown,
            closeDropdown,
            handleStreamExport,
            streamExportFilters,
        ]
    )

    // Get account entries for expanded row
    const getAccountEntries = useCallback(
        (accountCode: string) => {
            return entries.filter((e) => e.accountcode === accountCode)
        },
        [entries]
    )

    // Loading state
    if (isLoading) {
        return (
            <div className="space-y-4">
                <ListingHeader
                    title={t('accounts.generalLedger', 'General Ledger')}
                    subtitle={t(
                        'accounts.generalLedgerSubtitle',
                        'View account balances and transactions'
                    )}
                    icon={BookOpen}
                    actions={actions}
                    searchValue={searchTerm}
                    onSearchChange={setSearchTerm}
                    searchPlaceholder={t(
                        'accounts.searchAccounts',
                        'Search accounts...'
                    )}
                    filters={filterFields}
                    filterValues={filters}
                    onFilterChange={handleFilterChange}
                    onFilterClear={handleFilterClear}
                    filterMode="sidebar"
                />
                <Card>
                    <ListingLoadingState />
                </Card>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {/* Header with Search, Filters */}
            <ListingHeader
                title={t('accounts.generalLedger', 'General Ledger')}
                subtitle={t(
                    'accounts.generalLedgerSubtitle',
                    'View account balances and transactions'
                )}
                icon={BookOpen}
                actions={actions}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                searchPlaceholder={t(
                    'accounts.searchAccounts',
                    'Search accounts...'
                )}
                filters={filterFields}
                filterValues={filters}
                onFilterChange={handleFilterChange}
                onFilterClear={handleFilterClear}
                filterMode="sidebar"
            />

            {/* Account Count */}
            <div className="flex items-center justify-end">
                <Badge variant="default" className="px-3 py-1.5">
                    {filteredSummaries.length}{' '}
                    {t('accounts.accounts', 'accounts')}
                </Badge>
            </div>

            {/* Accounts Table */}
            <Card padding="none" className="relative overflow-hidden">
                <RefreshingOverlay show={isFetching && !isLoading} />

                {/* Custom table to support expandable rows */}
                <div className="overflow-x-auto">
                    <table className="min-w-full">
                        {/* Header */}
                        <thead>
                            <tr className="border-b border-slate-200/80 dark:border-slate-700/80 bg-slate-50/80 dark:bg-slate-800/80">
                                {columns.map((col) => (
                                    <th
                                        key={col.key}
                                        scope="col"
                                        className={clsx(
                                            'px-5 py-3',
                                            'text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider',
                                            col.align === 'right'
                                                ? 'text-right'
                                                : 'text-left'
                                        )}
                                        style={{ width: col.width }}
                                    >
                                        {col.header}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        {/* Body */}
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {paginatedSummaries.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={columns.length}
                                        className="px-6 py-16"
                                    >
                                        <div className="flex flex-col items-center justify-center gap-3">
                                            <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                                                <BookOpen className="w-7 h-7 text-slate-400 dark:text-slate-500" />
                                            </div>
                                            <div className="text-center">
                                                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                                                    {t(
                                                        'accounts.noAccounts',
                                                        'No accounts found'
                                                    )}
                                                </p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                                    {t(
                                                        'accounts.noAccountsDesc',
                                                        'Try adjusting your filters or search'
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                <>
                                    {paginatedSummaries.map((account) => (
                                        <React.Fragment
                                            key={account.accountcode}
                                        >
                                            <tr
                                                className={clsx(
                                                    'group transition-colors duration-150',
                                                    'hover:bg-slate-50/80 dark:hover:bg-slate-800/50'
                                                )}
                                            >
                                                {columns.map((col) => (
                                                    <td
                                                        key={col.key}
                                                        className={clsx(
                                                            'px-5 py-4',
                                                            'text-slate-700 dark:text-slate-200',
                                                            col.align ===
                                                                'right'
                                                                ? 'text-right'
                                                                : 'text-left'
                                                        )}
                                                    >
                                                        {col.render
                                                            ? col.render(
                                                                  account
                                                              )
                                                            : String(
                                                                  account[
                                                                      col.key as keyof AccountSummary
                                                                  ] ?? ''
                                                              )}
                                                    </td>
                                                ))}
                                            </tr>
                                            {expandedAccounts.has(
                                                account.accountcode
                                            ) && (
                                                <ExpandedContent
                                                    entries={getAccountEntries(
                                                        account.accountcode
                                                    )}
                                                />
                                            )}
                                        </React.Fragment>
                                    ))}

                                    {/* Totals Row */}
                                    <tr className="bg-slate-100/80 dark:bg-slate-800/80 border-t-2 border-slate-300 dark:border-slate-600">
                                        <td className="px-5 py-4"></td>
                                        <td className="px-5 py-4 font-bold text-slate-800 dark:text-slate-100">
                                            {t('accounts.total', 'Total')}
                                        </td>
                                        <td className="px-5 py-4"></td>
                                        <td className="px-5 py-4 text-right tabular-nums font-bold text-slate-800 dark:text-slate-100">
                                            {formatAmount(
                                                totals.openingbalance
                                            )}
                                        </td>
                                        <td className="px-5 py-4 text-right tabular-nums font-bold text-rose-600 dark:text-rose-400">
                                            {formatAmount(totals.totaldebit)}
                                        </td>
                                        <td className="px-5 py-4 text-right tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                                            {formatAmount(totals.totalcredit)}
                                        </td>
                                        <td className="px-5 py-4 text-right tabular-nums font-bold text-slate-800 dark:text-slate-100">
                                            {formatAmount(
                                                totals.closingbalance
                                            )}
                                        </td>
                                        <td className="px-5 py-4"></td>
                                    </tr>
                                </>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <Pagination
                    currentPage={currentPage}
                    pageSize={pageSize}
                    totalCount={filteredSummaries.length}
                    currentPageItemCount={paginatedSummaries.length}
                    onPageChange={setCurrentPage}
                    onPageSizeChange={setPageSize}
                    pageSizeOptions={PAGE_SIZE_OPTIONS}
                    className="p-4 border-t border-slate-200 dark:border-slate-700"
                />
            </Card>
        </div>
    )
}

export default GeneralLedger
