/**
 * Accounting Listing Page
 * Displays accounting entries grouped by accountsentryid
 * Uses Table component like Receipt listing
 */
import React, { useCallback, useEffect, useMemo, useState, useRef } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { useSecureNavigate } from '@/hooks/useSecureUrl'
import { useListingFilters } from '@/hooks'
import { useListingExport } from '@/hooks/useListingExport'
import {
    BookOpen,
    Download,
    RefreshCw,
    Calendar,
    ArrowUpRight,
    ArrowDownLeft,
    Eye,
    Layers,
    FlaskConical,
    Play,
    Square,
    RotateCcw,
    Settings2,
    X,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/form-inputs'
import { Table, MobileListCard } from '@/components/ui/Table'
import type { MobileCardRenderProps, Column } from '@/components/ui/Table'
import { Pagination } from '@/components/ui/Pagination'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { ExportDropdown } from '@/components/ui/ExportDropdown'
import { Tooltip } from '@/components/ui/Tooltip'
import { IdCell, DateCell, ViewButton } from '@/components/ui/TableCells'
import { formatCurrency } from '@/constants/currency'
import type { FilterField, ListingAction } from '@/components/ui/ListingHeader'
import { useAccountingList } from '@/hooks/queries'
import {
    useLedgers,
    useRuleMasters,
    useTransactionMasters,
} from '@/hooks/queries/useAccountingConfig'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import { useTransactionNames } from '@/hooks/queries/useTransactionNames'
import {
    RefreshingOverlay,
    ListingLoadingState,
} from '@/modules/banking/components'
import type { AccountingEntry } from '@/types/accounts.types'
import { AccountingTestRunner, type TestRunnerHandle } from './TestRunner'
import { usePermission } from '@/hooks/usePermission'
import { PERMISSIONS } from '@/constants/permissions'

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]

// Filter interface for type safety
interface AccountingFilters extends Record<string, string> {
    search: string
    acccode: string
    ledgercode: string
    transactionType: string
    transactioncode: string
    transactiontypecode: string
    dateFrom: string
    dateTo: string
    receiptid: string
    cashdepositaccountno: string
    bankguaranteeno: string
    creditlineaccountno: string
    proposalid: string
    policyid: string
    endorsementid: string
}

// Accounting code info for display
interface AccountingCodeInfo {
    acccode: string
    accrulename: string
    type: 'DR' | 'CR'
}

// Grouped entry structure
interface GroupedEntry {
    accountsentryid: string
    entries: AccountingEntry[]
    totalDebit: number
    totalCredit: number
    isBalanced: boolean
    ledgerDate: string | null
    referenceId: string | null
    entryCount: number
    accountingCodes: AccountingCodeInfo[] // DR and CR codes for display
    transactioncode: string | null
    transactiontypecode: string | null
}

export const AccountingListing: React.FC = () => {
    const { t } = useTranslation()
    const { navigateSecure } = useSecureNavigate()
    const canAccessTestRunner = usePermission(
        PERMISSIONS.BANKING.ACCOUNTING_TEST_RUNNER
    )

    // Fetch ledgers, rule masters, transaction masters, and keyword options for dropdown filters
    const { data: ledgers = [] } = useLedgers()
    const { data: ruleMasters = [] } = useRuleMasters()
    const { data: transactionMasters = [] } = useTransactionMasters()
    const { getOptions: getKeywordOptions } = useMasterKeywordOptions([
        'TRANSACTIONTYPE',
    ])

    // Use consolidated listing filters hook
    const {
        filters,
        setFilter,
        currentPage,
        setCurrentPage,
        pageSize,
        resetAll,
        searchTerm: quickSearch,
        setSearchTerm: setQuickSearch,
    } = useListingFilters<AccountingFilters>({
        initialFilters: {
            search: '',
            acccode: '',
            ledgercode: '',
            transactionType: '',
            transactioncode: '',
            transactiontypecode: '',
            dateFrom: '',
            dateTo: '',
            receiptid: '',
            cashdepositaccountno: '',
            bankguaranteeno: '',
            creditlineaccountno: '',
            proposalid: '',
            policyid: '',
            endorsementid: '',
        },
        initialTab: 'all',
        pageSize: 25,
    })
    const [clientPage, setClientPage] = useState(1)
    const clientPageSize = 25

    // Test runner state
    const [showTestRunner, setShowTestRunner] = useState(false)
    const [showVariablesModal, setShowVariablesModal] = useState(false)

    // Ref to access test runner controls (proper React pattern using useImperativeHandle)
    const testRunnerRef = useRef<TestRunnerHandle>(null)
    const [, forceUpdate] = useState({})

    // Callback to trigger re-render when test runner controls change
    const handleControlsChange = useCallback(() => {
        forceUpdate({})
    }, [])

    // Prevent background scroll when drawer is open (simplified approach)
    useEffect(() => {
        if (showTestRunner) {
            // Simply hide overflow - no position changes that cause layout shift
            document.body.style.overflow = 'hidden'
            document.documentElement.style.overflow = 'hidden'

            return () => {
                document.body.style.overflow = ''
                document.documentElement.style.overflow = ''
            }
        }
    }, [showTestRunner])

    // Reset client page when quick search changes
    useEffect(() => {
        setClientPage(1)
    }, [quickSearch])

    // Use cached query hook (server-side filtering)
    const {
        entries: fetchedEntries,
        isLoading,
        isFetching,
        invalidate,
    } = useAccountingList({
        page: quickSearch ? 1 : currentPage,
        pageSize: quickSearch ? 500 : pageSize,
        acccode: filters.acccode || undefined,
        ledgercode: filters.ledgercode || undefined,
        transactionType: (filters.transactionType as 'DR' | 'CR') || undefined,
        transactioncode: filters.transactioncode || undefined,
        transactiontypecode: filters.transactiontypecode || undefined,
        fromDate: filters.dateFrom || undefined,
        toDate: filters.dateTo || undefined,
        accountsentryid: filters.search || undefined,
        receiptid: filters.receiptid || undefined,
        cashdepositaccountno: filters.cashdepositaccountno || undefined,
        bankguaranteeno: filters.bankguaranteeno || undefined,
        creditlineaccountno: filters.creditlineaccountno || undefined,
        proposalid: filters.proposalid || undefined,
        policyid: filters.policyid || undefined,
        endorsementid: filters.endorsementid || undefined,
    })

    // Build acccode -> accrulename lookup map
    const acccodeLookup = useMemo(() => {
        const map = new Map<string, string>()
        ruleMasters.forEach((r) =>
            map.set(r.acccode, r.accrulename || r.acccode)
        )
        return map
    }, [ruleMasters])

    // Group entries by accountsentryid
    const groupedEntries = useMemo(() => {
        const groupMap = new Map<string, AccountingEntry[]>()

        fetchedEntries.forEach((entry) => {
            const key = entry.accountsentryid
            if (!groupMap.has(key)) {
                groupMap.set(key, [])
            }
            groupMap.get(key)!.push(entry)
        })

        const groups: GroupedEntry[] = []
        groupMap.forEach((entries, accountsentryid) => {
            const totalDebit = entries.reduce(
                (sum, e) =>
                    sum + (e.accountingtransactiontype === 'DR' ? e.amount : 0),
                0
            )
            const totalCredit = entries.reduce(
                (sum, e) =>
                    sum + (e.accountingtransactiontype === 'CR' ? e.amount : 0),
                0
            )

            // Get reference ID from first entry
            const firstEntry = entries[0]
            const refDetails = firstEntry?.referencedetails
            const referenceId =
                refDetails?.receiptid ||
                refDetails?.policyid ||
                refDetails?.cashdepositaccountno ||
                refDetails?.claimid ||
                refDetails?.payoutid ||
                null

            // Extract unique accounting codes (dedupe by acccode only)
            const seenCodes = new Set<string>()
            const accountingCodes: AccountingCodeInfo[] = []
            entries.forEach((e) => {
                if (!seenCodes.has(e.acccode)) {
                    seenCodes.add(e.acccode)
                    accountingCodes.push({
                        acccode: e.acccode,
                        accrulename: acccodeLookup.get(e.acccode) || e.acccode,
                        type: e.accountingtransactiontype,
                    })
                }
            })

            groups.push({
                accountsentryid,
                entries,
                totalDebit,
                totalCredit,
                isBalanced: Math.abs(totalDebit - totalCredit) < 0.01,
                ledgerDate:
                    firstEntry?.ledgerdate || firstEntry?.effectivedate || null,
                referenceId,
                entryCount: entries.length,
                accountingCodes,
                transactioncode: firstEntry?.transactioncode || null,
                transactiontypecode: firstEntry?.transactiontypecode || null,
            })
        })

        // Sort by accountsentryid descending (newest first)
        return groups.sort((a, b) =>
            b.accountsentryid.localeCompare(a.accountsentryid)
        )
    }, [fetchedEntries, acccodeLookup])

    // Resolve transaction codes to names for display in table
    const transactionCodes = useMemo(
        () =>
            [
                ...new Set(
                    groupedEntries.map((g) => g.transactioncode).filter(Boolean)
                ),
            ] as string[],
        [groupedEntries]
    )
    const { getTransactionLabel } = useTransactionNames(transactionCodes)

    // Lookup for transaction type display names
    const transactionTypeLabelMap = useMemo(() => {
        const map = new Map<string, string>()
        const options = getKeywordOptions('TRANSACTIONTYPE')
        options.forEach((opt) => map.set(opt.value, opt.label))
        return map
    }, [getKeywordOptions])

    // Client-side filtering when quick search is active
    const filteredGroups = useMemo(() => {
        if (!quickSearch.trim()) return groupedEntries

        const searchLower = quickSearch.toLowerCase().trim()
        return groupedEntries.filter((group) => {
            if (group.accountsentryid.toLowerCase().includes(searchLower))
                return true
            if (group.referenceId?.toLowerCase().includes(searchLower))
                return true

            return group.entries.some((entry) => {
                const searchableFields = [
                    entry.acccode,
                    entry.ledgercode,
                    entry.ledgername,
                    entry.ledgerdate,
                    entry.metadata?.description,
                ]
                return searchableFields.some(
                    (field) =>
                        field &&
                        field.toString().toLowerCase().includes(searchLower)
                )
            })
        })
    }, [groupedEntries, quickSearch])

    // Client-side pagination of filtered results
    const paginatedGroups = useMemo(() => {
        if (!quickSearch) return groupedEntries

        const startIndex = (clientPage - 1) * clientPageSize
        return filteredGroups.slice(startIndex, startIndex + clientPageSize)
    }, [
        quickSearch,
        groupedEntries,
        filteredGroups,
        clientPage,
        clientPageSize,
    ])

    // Final groups to display
    const displayGroups = quickSearch ? paginatedGroups : groupedEntries

    // Navigate to detail page
    const handleViewEntry = useCallback(
        (group: GroupedEntry) => {
            navigateSecure('/banking/accounting', group.accountsentryid)
        },
        [navigateSecure]
    )

    // Filter handlers
    const handleFilterChange = useCallback(
        (id: string, value: string) => {
            setFilter(id as keyof AccountingFilters, value)
        },
        [setFilter]
    )

    const resetFilters = useCallback(() => {
        resetAll()
    }, [resetAll])

    // Handle refresh
    const handleRefresh = useCallback(async () => {
        await invalidate()
    }, [invalidate])

    // Build dropdown options from fetched data
    const acccodeOptions = useMemo(() => {
        const uniqueCodes = [...new Set(ruleMasters.map((r) => r.acccode))]
        return uniqueCodes.map((code) => ({
            value: code,
            label: `${code} - ${ruleMasters.find((r) => r.acccode === code)?.accrulename || code}`,
        }))
    }, [ruleMasters])

    const ledgercodeOptions = useMemo(() => {
        return ledgers.map((l) => ({
            value: l.ledgercode,
            label: `${l.ledgercode} - ${l.ledgername}`,
        }))
    }, [ledgers])

    const transactioncodeOptions = useMemo(() => {
        return transactionMasters.map((tm) => ({
            value: tm.transactioncode,
            label: `${tm.transactioncode} - ${tm.transactionname}`,
        }))
    }, [transactionMasters])

    const transactiontypeOptions = useMemo(() => {
        return getKeywordOptions('TRANSACTIONTYPE')
    }, [getKeywordOptions])

    // Filter fields configuration with groups for better UX
    const filterFields = useMemo<FilterField[]>(
        () => [
            // Basic Filters (no group - shown first)
            {
                id: 'search',
                label: t('accounting.accountingEntryId', 'Entry ID'),
                type: 'text',
                placeholder: t('accounting.enterEntryId', 'Enter Entry ID'),
            },
            {
                id: 'acccode',
                label: t('accounting.accountCode', 'Account Code'),
                type: 'select',
                placeholder: t(
                    'accounting.selectAccountCode',
                    'Select Account Code'
                ),
                options: acccodeOptions,
            },
            {
                id: 'ledgercode',
                label: t('accounting.ledgerCode', 'Ledger Code'),
                type: 'select',
                placeholder: t(
                    'accounting.selectLedgerCode',
                    'Select Ledger Code'
                ),
                options: ledgercodeOptions,
            },
            {
                id: 'transactioncode',
                label: t('accounting.transactionCode', 'Transaction Code'),
                type: 'select',
                placeholder: t(
                    'accounting.selectTransactionCode',
                    'Select Transaction'
                ),
                options: transactioncodeOptions,
            },
            {
                id: 'transactiontypecode',
                label: t('accounting.transactionType', 'Transaction Type'),
                type: 'select',
                placeholder: t(
                    'accounting.selectTransactionType',
                    'Select Transaction Type'
                ),
                options: transactiontypeOptions,
            },
            {
                id: 'date',
                label: t('common.dateRange', 'Date Range'),
                type: 'dateRange',
                fromLabel: t('accounting.fromDate', 'From Date'),
                toLabel: t('accounting.toDate', 'To Date'),
            },
            // Reference ID Filters (grouped)
            {
                id: 'receiptid',
                label: t('accounting.receiptId', 'Receipt'),
                type: 'text',
                placeholder: t('accounting.enterReceiptId', 'Enter Receipt ID'),
                group: t('accounting.referenceFilters', 'Reference IDs'),
            },
            {
                id: 'policyid',
                label: t('accounting.policyId', 'Policy'),
                type: 'text',
                placeholder: t('accounting.enterPolicyId', 'Enter Policy ID'),
                group: t('accounting.referenceFilters', 'Reference IDs'),
            },
            {
                id: 'proposalid',
                label: t('accounting.proposalId', 'Proposal'),
                type: 'text',
                placeholder: t(
                    'accounting.enterProposalId',
                    'Enter Proposal ID'
                ),
                group: t('accounting.referenceFilters', 'Reference IDs'),
            },
            {
                id: 'endorsementid',
                label: t('accounting.endorsementId', 'Endorsement'),
                type: 'text',
                placeholder: t(
                    'accounting.enterEndorsementId',
                    'Enter Endorsement ID'
                ),
                group: t('accounting.referenceFilters', 'Reference IDs'),
            },
            // Financial Account Filters (grouped)
            {
                id: 'cashdepositaccountno',
                label: t('accounting.cashDeposit', 'Cash Deposit'),
                type: 'text',
                placeholder: t(
                    'accounting.enterCashDepositAccount',
                    'Enter Account No'
                ),
                group: t('accounting.accountFilters', 'Financial Accounts'),
            },
            {
                id: 'bankguaranteeno',
                label: t('accounting.bankGuarantee', 'Bank Guarantee'),
                type: 'text',
                placeholder: t(
                    'accounting.enterBankGuarantee',
                    'Enter Bank Guarantee No'
                ),
                group: t('accounting.accountFilters', 'Financial Accounts'),
            },
            {
                id: 'creditlineaccountno',
                label: t('accounting.creditLine', 'Credit Line'),
                type: 'text',
                placeholder: t(
                    'accounting.enterCreditLine',
                    'Enter Account No'
                ),
                group: t('accounting.accountFilters', 'Financial Accounts'),
            },
        ],
        [
            t,
            acccodeOptions,
            ledgercodeOptions,
            transactioncodeOptions,
            transactiontypeOptions,
        ]
    )

    // Table columns
    // Note: UI shows GroupedEntry (aggregated), but backend export uses raw accounts rows
    const columns: Column<GroupedEntry>[] = useMemo(
        () => [
            {
                key: 'accountsentryid',
                header: t(
                    'accounting.accountingEntryId',
                    'Accounting Entry ID'
                ),
                sortable: true,
                render: (item) => (
                    <div className="py-0.5">
                        {/* Row 1: Entry ID with indicators */}
                        <div className="flex items-center gap-2">
                            <IdCell
                                id={item.accountsentryid}
                                onClick={() => handleViewEntry(item)}
                            />
                            <div
                                className={`w-2 h-2 rounded-full shrink-0 ${
                                    item.isBalanced
                                        ? 'bg-emerald-500'
                                        : 'bg-amber-500'
                                }`}
                                title={
                                    item.isBalanced
                                        ? t('accounting.balanced', 'Balanced')
                                        : t(
                                              'accounting.unbalanced',
                                              'Unbalanced'
                                          )
                                }
                            />
                            <span className="text-xs text-slate-400 dark:text-slate-500">
                                ({item.entryCount})
                            </span>
                        </div>
                        {/* Row 2: All unique accounting codes as plain text */}
                        {item.accountingCodes.length > 0 && (
                            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                {item.accountingCodes.map((code, idx) => (
                                    <span key={code.acccode}>
                                        {idx > 0 && (
                                            <span className="mx-1.5">|</span>
                                        )}
                                        {code.acccode} - {code.accrulename}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                ),
            },
            {
                key: 'ledgerDate',
                header: t('accounting.ledgerDate', 'Ledger Date'),
                sortable: true,
                export: { key: 'ledgerdate' },
                render: (item) => (
                    <DateCell date={item.ledgerDate} format="relative" />
                ),
            },
            {
                key: 'transaction',
                header: t('accounting.transaction', 'Transaction'),
                render: (item) => (
                    <div className="py-0.5">
                        {item.transactiontypecode ? (
                            <span className="text-xs font-medium text-primary-600 dark:text-primary-400">
                                {transactionTypeLabelMap.get(
                                    item.transactiontypecode
                                ) || item.transactiontypecode}
                            </span>
                        ) : (
                            <span className="text-xs text-slate-300 dark:text-slate-600">
                                -
                            </span>
                        )}
                        {item.transactioncode && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {item.transactioncode} -{' '}
                                {getTransactionLabel(item.transactioncode)}
                            </p>
                        )}
                    </div>
                ),
            },
            {
                key: 'reference',
                header: t('accounting.reference', 'Reference'),
                export: { exclude: true }, // JSONB field - not directly exportable
                render: (item) => (
                    <span className="text-sm text-slate-600 dark:text-slate-300 truncate">
                        {item.referenceId || '-'}
                    </span>
                ),
            },
            {
                key: 'debit',
                header: t('accounting.debit', 'Debit'),
                export: { key: 'debitamount' },
                render: (item) => (
                    <div className="flex items-center gap-1.5">
                        {item.totalDebit > 0 ? (
                            <>
                                <ArrowUpRight className="w-3.5 h-3.5 text-rose-500" />
                                <span className="text-sm font-medium text-rose-700 dark:text-rose-300 tabular-nums">
                                    {formatCurrency(item.totalDebit)}
                                </span>
                            </>
                        ) : (
                            <span className="text-sm text-slate-300 dark:text-slate-600">
                                -
                            </span>
                        )}
                    </div>
                ),
            },
            {
                key: 'credit',
                header: t('accounting.credit', 'Credit'),
                export: { key: 'creditamount' },
                render: (item) => (
                    <div className="flex items-center gap-1.5">
                        {item.totalCredit > 0 ? (
                            <>
                                <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-500" />
                                <span className="text-sm font-medium text-emerald-700 dark:text-emerald-300 tabular-nums">
                                    {formatCurrency(item.totalCredit)}
                                </span>
                            </>
                        ) : (
                            <span className="text-sm text-slate-300 dark:text-slate-600">
                                -
                            </span>
                        )}
                    </div>
                ),
            },
            {
                key: 'actions',
                header: '',
                render: (item) => (
                    <div className="flex items-center justify-end gap-1.5 w-full min-w-[60px]">
                        <Tooltip content={t('common.view', 'View')}>
                            <ViewButton
                                onClick={() => handleViewEntry(item)}
                                label=""
                            />
                        </Tooltip>
                    </div>
                ),
            },
        ],
        [t, handleViewEntry]
    )

    // Explicit export columns for streaming export
    const exportColumns = useMemo(
        () => [
            {
                key: 'accountsentryid',
                header: t(
                    'accounting.accountingEntryId',
                    'Accounting Entry ID'
                ),
            },
            {
                key: 'ledgerdate',
                header: t('accounting.ledgerDate', 'Ledger Date'),
            },
            { key: 'acccode', header: t('accounting.accCode', 'Account Code') },
            {
                key: 'ledgercode',
                header: t('accounting.ledgerCode', 'Ledger Code'),
            },
            { key: 'debitamount', header: t('accounting.debit', 'Debit') },
            { key: 'creditamount', header: t('accounting.credit', 'Credit') },
            { key: 'balance', header: t('accounting.balance', 'Balance') },
            {
                key: 'narration',
                header: t('accounting.narration', 'Narration'),
            },
            {
                key: 'referenceid.receiptid',
                header: t('accounting.receiptId', 'Receipt ID'),
            },
            {
                key: 'referenceid.policyid',
                header: t('accounting.policyId', 'Policy ID'),
            },
            {
                key: 'referenceid.cashdepositaccountno',
                header: t('accounting.cashDepositNo', 'Cash Deposit No'),
            },
            {
                key: 'referenceid.bankguaranteeno',
                header: t('accounting.bankGuaranteeNo', 'Bank Guarantee No'),
            },
            {
                key: 'referenceid.creditlineaccountno',
                header: t('accounting.creditLineNo', 'Credit Line No'),
            },
        ],
        [t]
    )

    // Export - supports both client-side and backend streaming
    const {
        exportState,
        toggleDropdown,
        closeDropdown,
        handleExport,
        handleStreamExport,
    } = useListingExport({
        filename: 'accounting-entries',
        columns,
        exportColumns,
        sheetName: 'Accounting Entries',
        entity: 'accountingentries',
    })

    // Build filters for streaming export
    const streamExportFilters = useMemo(
        () => ({
            acccode: filters.acccode || undefined,
            ledgercode: filters.ledgercode || undefined,
            transactionType: filters.transactionType || undefined,
            fromDate: filters.dateFrom || undefined,
            toDate: filters.dateTo || undefined,
            accountsentryid: filters.search || undefined,
            receiptid: filters.receiptid || undefined,
            cashdepositaccountno: filters.cashdepositaccountno || undefined,
            bankguaranteeno: filters.bankguaranteeno || undefined,
            creditlineaccountno: filters.creditlineaccountno || undefined,
            proposalid: filters.proposalid || undefined,
            policyid: filters.policyid || undefined,
            endorsementid: filters.endorsementid || undefined,
        }),
        [filters]
    )

    // Action buttons
    const actions = useMemo<ListingAction[]>(() => {
        const actionList: ListingAction[] = []

        // Test runner - permission-based
        if (canAccessTestRunner) {
            actionList.push({
                key: 'testRunner',
                label: showTestRunner
                    ? t(
                          'accounting.testRunner.hideTestRunner',
                          'Hide Test Runner'
                      )
                    : t('accounting.testRunner.showTestRunner', 'Test Runner'),
                icon: <FlaskConical className="w-4 h-4" />,
                onClick: () => setShowTestRunner(!showTestRunner),
                variant: showTestRunner ? 'primary' : 'outline',
                hideOnMobile: true,
            })
        }

        actionList.push(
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
                        onExport={(format) => {
                            // Use streaming export for all filtered data from backend
                            // Falls back to client export if quick search is active (local filtering)
                            if (quickSearch) {
                                handleExport(format, filteredGroups)
                            } else {
                                handleStreamExport(format, streamExportFilters)
                            }
                        }}
                        isExporting={exportState.isExporting}
                    />
                ),
            }
        )

        return actionList
    }, [
        t,
        isFetching,
        handleRefresh,
        showTestRunner,
        canAccessTestRunner,
        exportState,
        toggleDropdown,
        closeDropdown,
        handleExport,
        handleStreamExport,
        filteredGroups,
        quickSearch,
        streamExportFilters,
    ])

    // Mobile card render function
    const renderMobileCard = useCallback(
        ({ item, onClick }: MobileCardRenderProps<GroupedEntry>) => {
            const formattedDate = item.ledgerDate
                ? new Date(item.ledgerDate).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                  })
                : '-'

            return (
                <MobileListCard
                    id={item.accountsentryid}
                    onIdClick={() => handleViewEntry(item)}
                    title={
                        item.referenceId ||
                        t('accounting.noReference', 'No Reference')
                    }
                    statusBadge={
                        <div className="flex flex-wrap gap-1">
                            <span
                                className={`inline-flex items-center px-1.5 py-0.5 rounded text-2xs font-medium ${
                                    item.isBalanced
                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                        : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                }`}
                            >
                                {item.isBalanced
                                    ? t('accounting.balanced', 'Balanced')
                                    : t('accounting.unbalanced', 'Unbalanced')}
                            </span>
                            {/* All unique accounting codes */}
                            {item.accountingCodes.map((code) => (
                                <span
                                    key={code.acccode}
                                    className="text-2xs text-slate-500 dark:text-slate-400"
                                    title={code.accrulename}
                                >
                                    {code.acccode}
                                </span>
                            ))}
                        </div>
                    }
                    typeBadge={
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-2xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                            <Layers className="w-3 h-3" />
                            {item.entryCount}{' '}
                            {t('accounting.entries', 'entries')}
                        </span>
                    }
                    infoItems={[
                        {
                            label: t('accounting.ledgerDate', 'Ledger Date'),
                            value: formattedDate,
                            icon: <Calendar className="w-3 h-3" />,
                        },
                    ]}
                    amount={
                        item.totalDebit > 0
                            ? `-${formatCurrency(item.totalDebit)}`
                            : `+${formatCurrency(item.totalCredit)}`
                    }
                    secondaryAmount={
                        item.totalDebit > 0 && item.totalCredit > 0
                            ? `+${formatCurrency(item.totalCredit)}`
                            : undefined
                    }
                    actions={
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                handleViewEntry(item)
                            }}
                            className="p-1.5 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                        >
                            <Eye className="w-4 h-4" />
                        </button>
                    }
                    onClick={onClick}
                />
            )
        },
        [t, handleViewEntry]
    )

    // Loading state
    if (isLoading) {
        return (
            <div className="space-y-4">
                <ListingHeader
                    title={t('accounting.title', 'Accounting Entries')}
                    subtitle={t(
                        'accounting.subtitle',
                        'View and search accounting entries'
                    )}
                    icon={BookOpen}
                    actions={actions}
                    searchValue={quickSearch}
                    onSearchChange={setQuickSearch}
                    searchPlaceholder={t(
                        'accounting.quickSearch',
                        'Quick filter...'
                    )}
                    filters={filterFields}
                    filterValues={filters}
                    onFilterChange={handleFilterChange}
                    onFilterClear={resetFilters}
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
            <ListingHeader
                title={t('accounting.title', 'Accounting Entries')}
                subtitle={t(
                    'accounting.subtitle',
                    'View and search accounting entries'
                )}
                icon={BookOpen}
                actions={actions}
                searchValue={quickSearch}
                onSearchChange={setQuickSearch}
                searchPlaceholder={t(
                    'accounting.quickSearch',
                    'Quick filter...'
                )}
                filters={filterFields}
                filterValues={filters}
                onFilterChange={handleFilterChange}
                onFilterClear={resetFilters}
                filterMode="sidebar"
            />

            {/* Test Runner Drawer */}
            {showTestRunner && (
                <>
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 bg-black/30 dark:bg-black/50 z-40 backdrop-blur-xs transition-opacity"
                        onClick={() => setShowTestRunner(false)}
                    />

                    {/* Drawer */}
                    <div className="fixed top-0 right-0 h-full w-full max-w-6xl bg-white dark:bg-slate-900 shadow-2xl z-50 flex flex-col animate-slide-in-right font-body">
                        {/* Header */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700 bg-linear-to-r from-primary-50 to-white dark:from-slate-800 dark:to-slate-900">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-linear-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500/25">
                                    <FlaskConical className="w-5 h-5 text-white" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 font-display">
                                        {t(
                                            'accounting.testRunner.title',
                                            'Accounting Test Runner'
                                        )}
                                    </h2>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        {t(
                                            'accounting.testRunner.subtitle',
                                            'Run E2E test scenarios for accounting rules'
                                        )}
                                    </p>
                                </div>
                            </div>

                            {/* Header Controls */}
                            <div className="flex items-center gap-2">
                                {testRunnerRef.current && (
                                    <>
                                        {/* Variables Button */}
                                        <button
                                            onClick={() =>
                                                setShowVariablesModal(true)
                                            }
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                        >
                                            <Settings2 className="w-3.5 h-3.5" />
                                            {t(
                                                'accounting.testRunner.variables',
                                                'Variables'
                                            )}
                                        </button>

                                        {/* Reset Button - show when has results and not running */}
                                        {testRunnerRef.current
                                            .hasBatchResults && (
                                            <button
                                                onClick={
                                                    testRunnerRef.current
                                                        .onReset
                                                }
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                            >
                                                <RotateCcw className="w-3.5 h-3.5" />
                                                {t(
                                                    'accounting.testRunner.reset',
                                                    'Reset'
                                                )}
                                            </button>
                                        )}

                                        {/* Run Selected / Stop Button */}
                                        {testRunnerRef.current.isRunningAll ? (
                                            <button
                                                onClick={
                                                    testRunnerRef.current.onStop
                                                }
                                                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition-colors shadow-xs"
                                            >
                                                <Square className="w-3.5 h-3.5" />
                                                {t(
                                                    'accounting.testRunner.stop',
                                                    'Stop'
                                                )}
                                            </button>
                                        ) : (
                                            <button
                                                onClick={
                                                    testRunnerRef.current
                                                        .onRunAll
                                                }
                                                disabled={
                                                    testRunnerRef.current
                                                        .isRunning ||
                                                    testRunnerRef.current
                                                        .selectedCount === 0
                                                }
                                                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded-lg bg-primary-600 hover:bg-primary-700 text-white transition-colors shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
                                            >
                                                <Play className="w-3.5 h-3.5" />
                                                {testRunnerRef.current
                                                    .selectedCount ===
                                                testRunnerRef.current
                                                    .totalScenarios
                                                    ? t(
                                                          'accounting.testRunner.runAll',
                                                          'Run All'
                                                      )
                                                    : t(
                                                          'accounting.testRunner.runSelected',
                                                          'Run Selected'
                                                      )}{' '}
                                                (
                                                {
                                                    testRunnerRef.current
                                                        .selectedCount
                                                }
                                                )
                                            </button>
                                        )}
                                    </>
                                )}

                                {/* Close Button */}
                                <button
                                    onClick={() => setShowTestRunner(false)}
                                    className="p-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors ml-2"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        </div>

                        {/* Content */}
                        <div className="flex-1 overflow-y-auto p-6 relative">
                            <AccountingTestRunner
                                ref={testRunnerRef}
                                onControlsChange={handleControlsChange}
                            />
                        </div>
                    </div>

                    {/* Variables Modal */}
                    {showVariablesModal && testRunnerRef.current && (
                        <>
                            {/* Modal Backdrop */}
                            <div
                                className="fixed inset-0 bg-black/50 z-[60] animate-fade-in"
                                onClick={() => setShowVariablesModal(false)}
                            />
                            {/* Modal */}
                            <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-white dark:bg-slate-800 rounded-2xl shadow-2xl z-[70] animate-scale-in">
                                {/* Modal Header */}
                                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700">
                                    <div className="flex items-center gap-2">
                                        <Settings2 className="w-5 h-5 text-primary-500" />
                                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 font-display">
                                            {t(
                                                'accounting.testRunner.variables',
                                                'Test Variables'
                                            )}
                                        </h3>
                                    </div>
                                    <button
                                        onClick={() =>
                                            setShowVariablesModal(false)
                                        }
                                        className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                </div>
                                {/* Modal Content */}
                                <div className="p-6">
                                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                                        {t(
                                            'accounting.testRunner.variablesDesc',
                                            'Configure test variables used in scenarios'
                                        )}
                                    </p>
                                    <div className="grid grid-cols-2 gap-4">
                                        {Object.keys(
                                            testRunnerRef.current.variables
                                        )
                                            .filter(
                                                (key) =>
                                                    ![
                                                        'baseUrl',
                                                        'regcode',
                                                        'companycode',
                                                    ].includes(key)
                                            )
                                            .map((key) => (
                                                <Input
                                                    key={key}
                                                    type={
                                                        key.includes('date')
                                                            ? 'date'
                                                            : 'text'
                                                    }
                                                    label={key
                                                        .replace(
                                                            /([A-Z])/g,
                                                            ' $1'
                                                        )
                                                        .trim()}
                                                    value={
                                                        testRunnerRef.current
                                                            ?.variables[key] ||
                                                        ''
                                                    }
                                                    onChange={(e) =>
                                                        testRunnerRef.current?.onUpdateVariable(
                                                            key,
                                                            e.target.value
                                                        )
                                                    }
                                                    inputClassName="font-mono tracking-tight"
                                                    spellCheck={false}
                                                />
                                            ))}
                                    </div>
                                </div>
                                {/* Modal Footer */}
                                <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 rounded-b-2xl">
                                    <button
                                        onClick={() => {
                                            testRunnerRef.current?.onResetVariables()
                                        }}
                                        className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                    >
                                        {t(
                                            'accounting.testRunner.resetToDefaults',
                                            'Reset to Defaults'
                                        )}
                                    </button>
                                    <div className="flex items-center gap-2">
                                        {testRunnerRef.current
                                            ?.hasUnsavedChanges && (
                                            <span className="text-xs text-amber-600 dark:text-amber-400">
                                                {t(
                                                    'common.unsavedChanges',
                                                    'Unsaved changes'
                                                )}
                                            </span>
                                        )}
                                        <button
                                            onClick={() => {
                                                testRunnerRef.current?.onSaveVariables()
                                                setShowVariablesModal(false)
                                            }}
                                            className="px-4 py-2 text-sm font-medium rounded-lg bg-primary-600 hover:bg-primary-700 text-white transition-colors"
                                        >
                                            {t(
                                                'accounting.testRunner.applyToSession',
                                                'Apply to Session'
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}
                </>
            )}

            {/* Accounting Table */}
            <Card padding="none" className="relative">
                <RefreshingOverlay show={isFetching && !isLoading} />

                <Table
                    columns={columns}
                    data={displayGroups.map((group) => ({
                        ...group,
                        _rowKey: group.accountsentryid,
                    }))}
                    keyField="_rowKey"
                    emptyMessage={
                        quickSearch
                            ? t(
                                  'common.quickSearchHint',
                                  'No matches on this page. Use the filter panel (⊞) to search across all records.'
                              )
                            : t(
                                  'accounting.noEntries',
                                  'No accounting entries found'
                              )
                    }
                    hoverable
                    mobileCardRender={renderMobileCard}
                />

                {/* Pagination */}
                {quickSearch ? (
                    <Pagination
                        currentPage={clientPage}
                        pageSize={clientPageSize}
                        totalCount={filteredGroups.length}
                        currentPageItemCount={displayGroups.length}
                        onPageChange={setClientPage}
                        pageSizeOptions={PAGE_SIZE_OPTIONS}
                        className="p-4 border-t border-slate-200 dark:border-slate-700"
                    />
                ) : (
                    <Pagination
                        currentPage={currentPage}
                        pageSize={pageSize}
                        currentPageItemCount={displayGroups.length}
                        onPageChange={setCurrentPage}
                        pageSizeOptions={PAGE_SIZE_OPTIONS}
                        className="p-4 border-t border-slate-200 dark:border-slate-700"
                    />
                )}
            </Card>
        </div>
    )
}

export default AccountingListing
