import React, { useMemo, useState, useCallback } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import {
    ChevronDown,
    ChevronRight,
    BookOpen,
    ArrowUpRight,
    ArrowDownLeft,
    Layers,
    Search,
    X,
    Calendar,
    ChevronsUpDown,
    ChevronsDownUp,
    Download,
    Loader2,
    Copy,
    CheckCircle2,
} from 'lucide-react'
import { exportToCsv, exportToExcel } from '@/utils/exportUtils'
import { Input } from '@/components/ui/form-inputs'
import { formatCurrency } from '@/constants/currency'
import { useRuleMasters } from '@/hooks/queries/useAccountingConfig'
import { useTransactionNames } from '@/hooks/queries/useTransactionNames'
import { useMasterKeywords } from '@/hooks/queries/useMasterKeywords'
import type { AccountingEntry } from '@/types/accounts.types'
import { formatRefKey } from '@/utils/referenceUtils'

interface AccountingEntriesTabProps {
    entries?: AccountingEntry[]
    accountsentryids?: string[]
    loading?: boolean
}

// Group structure: accountsentryid -> acccode -> entries
interface AccCodeGroup {
    acccode: string
    entries: AccountingEntry[]
    totalDebit: number
    totalCredit: number
}

interface EntryGroup {
    accountsentryid: string
    accCodeGroups: AccCodeGroup[]
    totalDebit: number
    totalCredit: number
    transactioncode: string | null
    transactiontypecode: string | null
    referencedetails?: AccountingEntry['referencedetails']
}

export const AccountingEntriesTab: React.FC<AccountingEntriesTabProps> = ({
    entries = [],
    accountsentryids = [],
    loading = false,
}) => {
    const { t } = useTranslation()
    const [expandedEntries, setExpandedEntries] = useState<Set<string>>(
        new Set()
    )
    const [searchTerm, setSearchTerm] = useState('')
    const [isExporting, setIsExporting] = useState(false)
    const [copiedEntryId, setCopiedEntryId] = useState<string | null>(null)

    // Fetch accounting rule masters and transaction lookups
    const { data: ruleMasters = [] } = useRuleMasters()

    // Resolve transaction codes and type codes for display
    const transactionCodes = useMemo(
        () =>
            [
                ...new Set(
                    entries.map((e) => e.transactioncode).filter(Boolean)
                ),
            ] as string[],
        [entries]
    )
    const { getTransactionLabel } = useTransactionNames(transactionCodes)
    const { data: transactionTypeKeywords } = useMasterKeywords([
        'TRANSACTIONTYPE',
    ])
    const transactionTypeLabelMap = useMemo(() => {
        const map = new Map<string, string>()
        const options = transactionTypeKeywords?.['TRANSACTIONTYPE'] || []
        options.forEach((opt) => map.set(opt.value, opt.label))
        return map
    }, [transactionTypeKeywords])

    // Create a map from acccode to rule name
    const ruleNameMap = useMemo(() => {
        const map = new Map<string, string>()
        ruleMasters.forEach((rule) => {
            map.set(rule.acccode, rule.accrulename)
        })
        return map
    }, [ruleMasters])

    // Process entries: group by accountsentryid, then by acccode
    const entryGroups = useMemo(() => {
        if (!Array.isArray(entries) || entries.length === 0) return []

        // First, group by accountsentryid
        const entryMap = new Map<string, AccountingEntry[]>()
        entries.forEach((entry) => {
            const key = entry.accountsentryid
            if (!entryMap.has(key)) {
                entryMap.set(key, [])
            }
            entryMap.get(key)!.push(entry)
        })

        // Create entry groups with acccode subgroups
        const groups: EntryGroup[] = []
        entryMap.forEach((entryList, accountsentryid) => {
            // Group by acccode within this entry
            const accCodeMap = new Map<string, AccountingEntry[]>()
            entryList.forEach((entry) => {
                const accKey = entry.acccode
                if (!accCodeMap.has(accKey)) {
                    accCodeMap.set(accKey, [])
                }
                accCodeMap.get(accKey)!.push(entry)
            })

            // Calculate totals and create acccode groups
            const accCodeGroups: AccCodeGroup[] = []
            let entryTotalDebit = 0
            let entryTotalCredit = 0

            accCodeMap.forEach((accEntries, acccode) => {
                const groupDebit = accEntries.reduce(
                    (sum, e) =>
                        sum +
                        (e.accountingtransactiontype === 'DR' ? e.amount : 0),
                    0
                )
                const groupCredit = accEntries.reduce(
                    (sum, e) =>
                        sum +
                        (e.accountingtransactiontype === 'CR' ? e.amount : 0),
                    0
                )

                entryTotalDebit += groupDebit
                entryTotalCredit += groupCredit

                accCodeGroups.push({
                    acccode,
                    entries: accEntries,
                    totalDebit: groupDebit,
                    totalCredit: groupCredit,
                })
            })

            groups.push({
                accountsentryid,
                accCodeGroups,
                totalDebit: entryTotalDebit,
                totalCredit: entryTotalCredit,
                transactioncode: entryList[0]?.transactioncode || null,
                transactiontypecode: entryList[0]?.transactiontypecode || null,
                referencedetails: entryList[0]?.referencedetails,
            })
        })

        return groups
    }, [entries])

    // Filter entry groups based on search and type filter
    const filteredGroups = useMemo(() => {
        let filtered = entryGroups

        // Apply search filter
        if (searchTerm.trim()) {
            const term = searchTerm.toLowerCase()
            filtered = filtered.filter((group) => {
                // Search in entry ID
                if (group.accountsentryid.toLowerCase().includes(term))
                    return true
                // Search in reference details
                if (group.referencedetails) {
                    const refMatch = Object.values(group.referencedetails).some(
                        (val) =>
                            typeof val === 'string' &&
                            val.toLowerCase().includes(term)
                    )
                    if (refMatch) return true
                }
                // Search in acccode groups
                return group.accCodeGroups.some((accGroup) => {
                    if (accGroup.acccode.toLowerCase().includes(term))
                        return true
                    const ruleName = ruleNameMap.get(accGroup.acccode)
                    if (ruleName?.toLowerCase().includes(term)) return true
                    return accGroup.entries.some(
                        (entry) =>
                            entry.ledgername?.toLowerCase().includes(term) ||
                            entry.ledgercode?.toLowerCase().includes(term)
                    )
                })
            })
        }

        return filtered
    }, [entryGroups, searchTerm, ruleNameMap])

    const toggleEntry = (entryId: string) => {
        setExpandedEntries((prev) => {
            const newSet = new Set(prev)
            if (newSet.has(entryId)) {
                newSet.delete(entryId)
            } else {
                newSet.add(entryId)
            }
            return newSet
        })
    }

    const expandAll = () => {
        setExpandedEntries(
            new Set(filteredGroups.map((g) => g.accountsentryid))
        )
    }

    const collapseAll = () => {
        setExpandedEntries(new Set())
    }

    const allExpanded =
        filteredGroups.length > 0 &&
        filteredGroups.every((g) => expandedEntries.has(g.accountsentryid))
    const allCollapsed = expandedEntries.size === 0

    // Export handler for accounting entries
    const handleExport = useCallback(
        async (format: 'csv' | 'excel') => {
            setIsExporting(true)
            try {
                // Flatten all entries for export
                const exportData = entries.map((entry) => ({
                    accountsEntryId: entry.accountsentryid,
                    accCode: entry.acccode,
                    ledgerCode: entry.ledgercode,
                    ledgerName: entry.ledgername,
                    ledgerDate: entry.ledgerdate,
                    transactionType: entry.accountingtransactiontype,
                    transactionCode: entry.transactioncode || '',
                    transactionTypeCode: entry.transactiontypecode || '',
                    amount: entry.amount,
                    currency: entry.currencycode,
                }))

                const columns = [
                    {
                        key: 'accountsEntryId' as const,
                        header: t('accounting.accountingEntryId', 'Entry ID'),
                    },
                    {
                        key: 'accCode' as const,
                        header: t('accounting.accCode', 'Account Code'),
                    },
                    {
                        key: 'ledgerCode' as const,
                        header: t('accounting.ledgerCode', 'Ledger Code'),
                    },
                    {
                        key: 'ledgerName' as const,
                        header: t('accounting.ledgerName', 'Ledger Name'),
                    },
                    {
                        key: 'ledgerDate' as const,
                        header: t('accounting.ledgerDate', 'Ledger Date'),
                    },
                    {
                        key: 'transactionType' as const,
                        header: t('accounting.type', 'DR/CR'),
                    },
                    {
                        key: 'transactionCode' as const,
                        header: t(
                            'accounting.transactionCode',
                            'Transaction Code'
                        ),
                    },
                    {
                        key: 'transactionTypeCode' as const,
                        header: t(
                            'accounting.transactionType',
                            'Transaction Type'
                        ),
                    },
                    {
                        key: 'amount' as const,
                        header: t('common.amount', 'Amount'),
                    },
                    {
                        key: 'currency' as const,
                        header: t('common.currency', 'Currency'),
                    },
                ]

                const options = {
                    filename: 'accounting-entries-export',
                    columns,
                    data: exportData,
                    sheetName: 'Accounting Entries',
                }
                if (format === 'csv') {
                    await exportToCsv(options)
                } else {
                    await exportToExcel(options)
                }
            } finally {
                setIsExporting(false)
            }
        },
        [entries, t]
    )

    if (loading) {
        return (
            <div className="flex items-center justify-center py-16">
                <div className="flex flex-col items-center gap-4">
                    <div className="relative">
                        <div className="w-12 h-12 rounded-full border-2 border-slate-200 dark:border-slate-700" />
                        <div className="absolute inset-0 w-12 h-12 rounded-full border-2 border-transparent border-t-primary-500 animate-spin" />
                    </div>
                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                        {t('common.loading', 'Loading...')}
                    </p>
                </div>
            </div>
        )
    }

    if (!entries || entries.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 px-4">
                <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                    <BookOpen className="w-8 h-8 text-slate-400 dark:text-slate-500" />
                </div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400 text-center">
                    {t('accounts.noEntries', 'No accounting entries found')}
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                    {t(
                        'accounts.noEntriesHint',
                        'Entries will appear here when transactions are posted'
                    )}
                </p>
            </div>
        )
    }

    return (
        <div className="space-y-3">
            {/* Header with Search & Filters */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1 mb-4">
                <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-primary-500" />
                    <span className="text-base font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                        {t('accounts.entries', 'Accounting Entries')}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {searchTerm
                            ? `${filteredGroups.length}/${accountsentryids.length || entryGroups.length}`
                            : accountsentryids.length || entryGroups.length}
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    {/* Expand/Collapse All Buttons */}
                    {filteredGroups.length > 1 && (
                        <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                            <button
                                type="button"
                                onClick={expandAll}
                                disabled={allExpanded}
                                title={t('common.expandAll', 'Expand All')}
                                className={clsx(
                                    'px-2 py-1.5 text-xs font-medium flex items-center gap-1 transition-colors',
                                    allExpanded
                                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                                )}
                            >
                                <ChevronsUpDown className="w-3.5 h-3.5" />
                            </button>
                            <div className="w-px h-5 bg-slate-200 dark:bg-slate-700" />
                            <button
                                type="button"
                                onClick={collapseAll}
                                disabled={allCollapsed}
                                title={t('common.collapseAll', 'Collapse All')}
                                className={clsx(
                                    'px-2 py-1.5 text-xs font-medium flex items-center gap-1 transition-colors',
                                    allCollapsed
                                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                                )}
                            >
                                <ChevronsDownUp className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    )}

                    {/* Search Input */}
                    <Input
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder={t('common.search', 'Search...')}
                        size="sm"
                        leftIcon={<Search />}
                        rightIcon={
                            searchTerm ? (
                                <button
                                    type="button"
                                    onClick={() => setSearchTerm('')}
                                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            ) : undefined
                        }
                        wrapperClassName="w-40 sm:w-48"
                    />

                    {/* Export Dropdown */}
                    {entries.length > 0 && (
                        <div className="relative group">
                            <button
                                type="button"
                                disabled={isExporting}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
                            >
                                {isExporting ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                    <Download className="w-3.5 h-3.5" />
                                )}
                            </button>
                            <div className="absolute right-0 top-full mt-1 w-28 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                                <button
                                    onClick={() => handleExport('csv')}
                                    className="w-full px-3 py-2 text-xs text-left hover:bg-slate-50 dark:hover:bg-slate-700 rounded-t-lg"
                                >
                                    CSV
                                </button>
                                <button
                                    onClick={() => handleExport('excel')}
                                    className="w-full px-3 py-2 text-xs text-left hover:bg-slate-50 dark:hover:bg-slate-700 rounded-b-lg"
                                >
                                    Excel
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Entry Cards */}
            <div className="space-y-2">
                {filteredGroups.length === 0 && searchTerm ? (
                    <div className="flex flex-col items-center justify-center py-12 px-4">
                        <Search className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-3" />
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t('common.noResultsFound', 'No results found')}
                        </p>
                        <button
                            type="button"
                            onClick={() => setSearchTerm('')}
                            className="mt-2 text-xs text-primary-600 dark:text-primary-400 hover:underline"
                        >
                            {t('common.clearSearch', 'Clear search')}
                        </button>
                    </div>
                ) : (
                    filteredGroups.map((group) => {
                        const isExpanded = expandedEntries.has(
                            group.accountsentryid
                        )
                        const isBalanced =
                            Math.abs(group.totalDebit - group.totalCredit) <
                            0.01

                        return (
                            <div
                                key={group.accountsentryid}
                                className={clsx(
                                    'rounded-xl border transition-all duration-200',
                                    'bg-white dark:bg-slate-900',
                                    isExpanded
                                        ? 'border-primary-200 dark:border-primary-800 shadow-xs'
                                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                                )}
                            >
                                {/* Entry Header */}
                                <button
                                    type="button"
                                    onClick={() =>
                                        toggleEntry(group.accountsentryid)
                                    }
                                    className="w-full px-4 py-3.5 flex items-center justify-between gap-4 text-left"
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        {/* Expand Icon */}
                                        <div
                                            className={clsx(
                                                'w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors',
                                                isExpanded
                                                    ? 'bg-primary-100 dark:bg-slate-700 text-primary-600 dark:text-primary-400'
                                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                                            )}
                                        >
                                            {isExpanded ? (
                                                <ChevronDown className="w-4 h-4" />
                                            ) : (
                                                <ChevronRight className="w-4 h-4" />
                                            )}
                                        </div>

                                        {/* Entry ID & Reference */}
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-sm font-medium text-slate-800 dark:text-slate-100 tracking-wider truncate">
                                                    {group.accountsentryid}
                                                </span>
                                                <span
                                                    role="button"
                                                    tabIndex={0}
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        navigator.clipboard.writeText(
                                                            group.accountsentryid
                                                        )
                                                        setCopiedEntryId(
                                                            group.accountsentryid
                                                        )
                                                        setTimeout(
                                                            () =>
                                                                setCopiedEntryId(
                                                                    null
                                                                ),
                                                            2000
                                                        )
                                                    }}
                                                    onKeyDown={(e) => {
                                                        if (
                                                            e.key === 'Enter' ||
                                                            e.key === ' '
                                                        ) {
                                                            e.stopPropagation()
                                                            navigator.clipboard.writeText(
                                                                group.accountsentryid
                                                            )
                                                            setCopiedEntryId(
                                                                group.accountsentryid
                                                            )
                                                            setTimeout(
                                                                () =>
                                                                    setCopiedEntryId(
                                                                        null
                                                                    ),
                                                                2000
                                                            )
                                                        }
                                                    }}
                                                    className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
                                                    title={t(
                                                        'common.copy',
                                                        'Copy'
                                                    )}
                                                >
                                                    {copiedEntryId ===
                                                    group.accountsentryid ? (
                                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                                                    ) : (
                                                        <Copy className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                                                    )}
                                                </span>
                                                {/* Balance Indicator */}
                                                <div
                                                    className={clsx(
                                                        'w-1.5 h-1.5 rounded-full shrink-0',
                                                        isBalanced
                                                            ? 'bg-emerald-500'
                                                            : 'bg-amber-500'
                                                    )}
                                                    title={
                                                        isBalanced
                                                            ? t(
                                                                  'accounts.balanced',
                                                                  'Balanced'
                                                              )
                                                            : t(
                                                                  'accounts.unbalanced',
                                                                  'Unbalanced'
                                                              )
                                                    }
                                                />
                                            </div>
                                            {/* Accounting Codes - show above reference details */}
                                            {group.accCodeGroups.length > 0 && (
                                                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                                    {group.accCodeGroups.map(
                                                        (accGroup, idx) => (
                                                            <span
                                                                key={
                                                                    accGroup.acccode
                                                                }
                                                            >
                                                                {idx > 0 && (
                                                                    <span className="mx-1.5">
                                                                        |
                                                                    </span>
                                                                )}
                                                                {
                                                                    accGroup.acccode
                                                                }
                                                                {ruleNameMap.get(
                                                                    accGroup.acccode
                                                                ) && (
                                                                    <span>
                                                                        {' '}
                                                                        -{' '}
                                                                        {ruleNameMap.get(
                                                                            accGroup.acccode
                                                                        )}
                                                                    </span>
                                                                )}
                                                            </span>
                                                        )
                                                    )}
                                                </div>
                                            )}
                                            {/* Transaction info */}
                                            {(group.transactiontypecode ||
                                                group.transactioncode) && (
                                                <div className="flex items-center gap-1.5 mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                                    {group.transactiontypecode && (
                                                        <span className="font-medium text-slate-600 dark:text-slate-300">
                                                            {transactionTypeLabelMap.get(
                                                                group.transactiontypecode
                                                            ) ||
                                                                group.transactiontypecode}
                                                        </span>
                                                    )}
                                                    {group.transactiontypecode &&
                                                        group.transactioncode && (
                                                            <span className="text-slate-300 dark:text-slate-600">
                                                                •
                                                            </span>
                                                        )}
                                                    {group.transactioncode && (
                                                        <span>
                                                            {
                                                                group.transactioncode
                                                            }{' '}
                                                            -{' '}
                                                            {getTransactionLabel(
                                                                group.transactioncode
                                                            )}
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                            {group.referencedetails &&
                                                Object.keys(
                                                    group.referencedetails
                                                ).length > 0 && (
                                                    <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                                        {Object.entries(
                                                            group.referencedetails
                                                        )
                                                            .filter(([, val]) =>
                                                                Boolean(val)
                                                            )
                                                            .map(
                                                                (
                                                                    [key, val],
                                                                    idx,
                                                                    arr
                                                                ) => (
                                                                    <span
                                                                        key={
                                                                            key
                                                                        }
                                                                        className="inline-flex items-center gap-1 text-xs"
                                                                    >
                                                                        <span className="text-slate-400 dark:text-slate-500">
                                                                            {formatRefKey(
                                                                                key
                                                                            )}
                                                                            :
                                                                        </span>
                                                                        <span className="font-medium text-slate-800 dark:text-slate-100 font-mono">
                                                                            {String(
                                                                                val
                                                                            )}
                                                                        </span>
                                                                        {idx <
                                                                            arr.length -
                                                                                1 && (
                                                                            <span className="text-slate-300 dark:text-slate-600 ml-1">
                                                                                •
                                                                            </span>
                                                                        )}
                                                                    </span>
                                                                )
                                                            )}
                                                    </div>
                                                )}
                                        </div>
                                    </div>

                                    {/* Totals */}
                                    <div className="flex items-center gap-4 shrink-0">
                                        {/* Debit Total */}
                                        <div className="text-right">
                                            <div className="flex items-center gap-1.5 justify-end">
                                                <ArrowUpRight className="w-3 h-3 text-rose-500" />
                                                <span className="text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                                    {t('accounts.dr', 'Dr')}
                                                </span>
                                            </div>
                                            <span
                                                className={clsx(
                                                    'text-base font-medium tabular-nums',
                                                    group.totalDebit > 0
                                                        ? 'text-rose-800 dark:text-rose-100'
                                                        : 'text-slate-300 dark:text-slate-600'
                                                )}
                                            >
                                                {group.totalDebit > 0
                                                    ? formatCurrency(
                                                          group.totalDebit
                                                      )
                                                    : '-'}
                                            </span>
                                        </div>

                                        {/* Credit Total */}
                                        <div className="text-right">
                                            <div className="flex items-center gap-1.5 justify-end">
                                                <ArrowDownLeft className="w-3 h-3 text-emerald-500" />
                                                <span className="text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                                    {t('accounts.cr', 'Cr')}
                                                </span>
                                            </div>
                                            <span
                                                className={clsx(
                                                    'text-base font-medium tabular-nums',
                                                    group.totalCredit > 0
                                                        ? 'text-emerald-800 dark:text-emerald-100'
                                                        : 'text-slate-300 dark:text-slate-600'
                                                )}
                                            >
                                                {group.totalCredit > 0
                                                    ? formatCurrency(
                                                          group.totalCredit
                                                      )
                                                    : '-'}
                                            </span>
                                        </div>
                                    </div>
                                </button>

                                {/* Expanded Content - AccCode Groups */}
                                {isExpanded && (
                                    <div className="px-4 pb-4">
                                        <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-2">
                                            {group.accCodeGroups.map(
                                                (accGroup) => (
                                                    <div
                                                        key={accGroup.acccode}
                                                        className="rounded-lg bg-slate-50 dark:bg-slate-800/50 p-3"
                                                    >
                                                        {/* AccCode Header */}
                                                        <div className="flex items-center justify-between mb-2">
                                                            <div className="flex items-center gap-2 min-w-0">
                                                                <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-xs font-mono font-medium text-slate-800 dark:text-slate-100 shrink-0">
                                                                    {
                                                                        accGroup.acccode
                                                                    }
                                                                </span>
                                                                {ruleNameMap.get(
                                                                    accGroup.acccode
                                                                ) && (
                                                                    <span className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">
                                                                        {ruleNameMap.get(
                                                                            accGroup.acccode
                                                                        )}
                                                                    </span>
                                                                )}
                                                                <span className="text-xs font-medium text-slate-400 dark:text-slate-500 shrink-0">
                                                                    {
                                                                        accGroup
                                                                            .entries
                                                                            .length
                                                                    }{' '}
                                                                    {accGroup
                                                                        .entries
                                                                        .length ===
                                                                    1
                                                                        ? t(
                                                                              'accounts.entry',
                                                                              'Entry'
                                                                          )
                                                                        : t(
                                                                              'accounts.entriesPlural',
                                                                              'Entries'
                                                                          )}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        {/* Ledger Entries */}
                                                        <div className="space-y-1.5">
                                                            {accGroup.entries.map(
                                                                (
                                                                    entry,
                                                                    idx
                                                                ) => (
                                                                    <div
                                                                        key={`${entry.ledgercode}-${idx}`}
                                                                        className="flex items-center justify-between py-2 px-3 rounded-md bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-700"
                                                                    >
                                                                        {/* Ledger Info */}
                                                                        <div className="flex items-center gap-3 min-w-0">
                                                                            {/* DR/CR Badge */}
                                                                            <span
                                                                                className={clsx(
                                                                                    'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold',
                                                                                    entry.accountingtransactiontype ===
                                                                                        'DR'
                                                                                        ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400'
                                                                                        : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400'
                                                                                )}
                                                                            >
                                                                                {
                                                                                    entry.accountingtransactiontype
                                                                                }
                                                                            </span>

                                                                            {/* Ledger Details */}
                                                                            <div className="min-w-0">
                                                                                <div className="text-base font-medium text-slate-800 dark:text-slate-100 truncate">
                                                                                    {
                                                                                        entry.ledgername
                                                                                    }
                                                                                </div>
                                                                                <div className="flex items-center gap-2 text-xs font-medium text-slate-400 dark:text-slate-500">
                                                                                    <span className="font-mono">
                                                                                        {
                                                                                            entry.ledgercode
                                                                                        }
                                                                                    </span>
                                                                                    {entry.ledgerdate && (
                                                                                        <>
                                                                                            <span className="text-slate-300 dark:text-slate-600">
                                                                                                •
                                                                                            </span>
                                                                                            <span className="inline-flex items-center gap-1">
                                                                                                <Calendar className="w-3 h-3" />
                                                                                                {new Date(
                                                                                                    entry.ledgerdate
                                                                                                ).toLocaleDateString(
                                                                                                    'en-IN',
                                                                                                    {
                                                                                                        day: '2-digit',
                                                                                                        month: 'short',
                                                                                                        year: 'numeric',
                                                                                                    }
                                                                                                )}
                                                                                            </span>
                                                                                        </>
                                                                                    )}
                                                                                </div>
                                                                            </div>
                                                                        </div>

                                                                        {/* Amount */}
                                                                        <div className="shrink-0 text-right">
                                                                            <span
                                                                                className={clsx(
                                                                                    'text-base font-medium tabular-nums',
                                                                                    entry.accountingtransactiontype ===
                                                                                        'DR'
                                                                                        ? 'text-rose-800 dark:text-rose-100'
                                                                                        : 'text-emerald-800 dark:text-emerald-100'
                                                                                )}
                                                                            >
                                                                                {formatCurrency(
                                                                                    entry.amount
                                                                                )}
                                                                            </span>
                                                                            <div className="text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                                                                {
                                                                                    entry.currencycode
                                                                                }
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                )
                                                            )}
                                                        </div>

                                                        {/* AccCode Totals */}
                                                        {accGroup.entries
                                                            .length > 1 && (
                                                            <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-6">
                                                                {accGroup.totalDebit >
                                                                    0 && (
                                                                    <div className="text-right">
                                                                        <span className="text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                                                            {t(
                                                                                'accounts.totalDr',
                                                                                'Total Dr'
                                                                            )}
                                                                        </span>
                                                                        <div className="text-base font-medium text-rose-800 dark:text-rose-100 tabular-nums">
                                                                            {formatCurrency(
                                                                                accGroup.totalDebit
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                )}
                                                                {accGroup.totalCredit >
                                                                    0 && (
                                                                    <div className="text-right">
                                                                        <span className="text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                                                            {t(
                                                                                'accounts.totalCr',
                                                                                'Total Cr'
                                                                            )}
                                                                        </span>
                                                                        <div className="text-base font-medium text-emerald-800 dark:text-emerald-100 tabular-nums">
                                                                            {formatCurrency(
                                                                                accGroup.totalCredit
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                )
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )
                    })
                )}
            </div>
        </div>
    )
}
