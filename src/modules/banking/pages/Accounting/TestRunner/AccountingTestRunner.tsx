/**
 * AccountingTestRunner Component
 * E2E test runner panel for accounting rule scenarios
 * Laboratory/Console aesthetic with premium fintech styling
 */

import {
    FlaskConical,
    Play,
    Square,
    RotateCcw,
    ChevronRight,
    ChevronLeft,
    ChevronDown,
    ChevronUp,
    CheckCircle2,
    XCircle,
    Loader2,
    AlertCircle,
    Clock,
    Eye,
    Copy,
    RefreshCw,
    Hash,
    BookOpen,
    CheckSquare,
    MinusSquare,
    List,
    FolderTree,
    FileEdit,
    Download,
} from 'lucide-react'
import React, {
    useState,
    useCallback,
    useMemo,
    forwardRef,
    useImperativeHandle,
} from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { useSecureNavigate } from '@/hooks/useSecureUrl'

// Note: CheckSquare and Square are still needed for the header selection toggle
import { AccountingEntriesTab } from '@/modules/banking/components/AccountingEntriesTab'
import type { AccountingEntry } from '@/types/accounts.types'
import type { Receipt } from '@/types/receipt.types'
import { exportToCsv, exportToExcel, exportToJson } from '@/utils/exportUtils'
import type { ExportColumn } from '@/utils/exportUtils'
import { getAccountingInfoById } from '@modules/banking/services/accountsService'
import { getReceiptById } from '@modules/banking/services/receiptService'

import {
    InstrumentBadge,
    PurposeBadge,
    MappingBadge,
    StepStatusIcon,
    ScenarioStatusIcon,
    ScenarioNumber,
    ScenarioCard,
} from './components'
import type { ParsedScenario } from './postmanParser'
import { TestFileEditor } from './TestFileEditor'
import { useTestRunner } from './useTestRunner'

/** Handle type exposed to parent via ref */
export interface TestRunnerHandle {
    isRunning: boolean
    isRunningAll: boolean
    hasBatchResults: boolean
    onRunAll: () => void
    onStop: () => void
    onReset: () => void
    onToggleVariables: () => void
    showVariables: boolean
    variables: Record<string, string>
    onUpdateVariable: (key: string, value: string) => void
    onSaveVariables: () => void
    onResetVariables: () => void
    hasUnsavedChanges: boolean
    selectedCount: number
    totalScenarios: number
}

/** Props for AccountingTestRunner */
interface AccountingTestRunnerProps {
    /** Optional callback when controls change (for parent re-render trigger) */
    onControlsChange?: () => void
}

export const AccountingTestRunner = forwardRef<
    TestRunnerHandle,
    AccountingTestRunnerProps
>(({ onControlsChange }, ref) => {
    const { t } = useTranslation()
    const { navigateSecure } = useSecureNavigate()
    const {
        // Category
        activeCategory,
        setActiveCategory,
        categories,
        activeCategoryConfig,
        // Collection
        collection,
        isLoading,
        loadError,
        // Variables
        variables,
        updateVariable,
        saveVariables,
        resetVariablesToDefaults,
        hasUnsavedChanges,
        // Single execution
        execution,
        isRunning,
        runScenario,
        stopExecution,
        resetExecution,
        getStepStatus,
        // Batch execution
        batchExecution,
        isRunningAll,
        runAllScenarios,
        stopBatchExecution,
        resetBatchExecution,
        getScenarioStatus,
        // Scenario selection
        selectedScenarioIds,
        toggleScenarioSelection,
        selectAllScenarios,
        deselectAllScenarios,
        selectedCount,
        // Session edits
        hasSessionEdits,
        applySessionEdits,
        resetToOriginalFile,
        // Reload
        reloadCollection,
    } = useTestRunner()

    const [selectedScenario, setSelectedScenario] =
        useState<ParsedScenario | null>(null)
    const [showConfig, setShowConfig] = useState(false)
    const [copiedId, setCopiedId] = useState(false)
    const [copiedBatchId, setCopiedBatchId] = useState<string | null>(null)
    const [batchResultsCollapsed, setBatchResultsCollapsed] = useState(false)
    // View mode: flat list or grouped by category
    const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('grouped')
    const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(
        new Set()
    )
    // Test file editor modal
    const [showFileEditor, setShowFileEditor] = useState(false)

    // Toggle group collapse
    const toggleGroupCollapse = useCallback((groupId: string) => {
        setCollapsedGroups((prev) => {
            const next = new Set(prev)
            if (next.has(groupId)) {
                next.delete(groupId)
            } else {
                next.add(groupId)
            }
            return next
        })
    }, [])

    // Expose controls to parent via imperative handle (proper React pattern)
    useImperativeHandle(
        ref,
        () => ({
            isRunning,
            isRunningAll,
            hasBatchResults: !!(batchExecution && !isRunningAll),
            onRunAll: runAllScenarios,
            onStop: isRunningAll ? stopBatchExecution : stopExecution,
            onReset: resetBatchExecution,
            onToggleVariables: () => setShowConfig((prev) => !prev),
            showVariables: showConfig,
            variables,
            onUpdateVariable: updateVariable,
            onSaveVariables: saveVariables,
            onResetVariables: resetVariablesToDefaults,
            hasUnsavedChanges,
            selectedCount,
            totalScenarios: collection?.scenarios.length ?? 0,
        }),
        [
            isRunning,
            isRunningAll,
            batchExecution,
            showConfig,
            variables,
            runAllScenarios,
            stopBatchExecution,
            stopExecution,
            resetBatchExecution,
            updateVariable,
            saveVariables,
            resetVariablesToDefaults,
            hasUnsavedChanges,
            selectedCount,
            collection,
        ]
    )

    // Notify parent when controls change (triggers parent re-render to read new ref values)
    React.useEffect(() => {
        onControlsChange?.()
    }, [
        onControlsChange,
        isRunning,
        isRunningAll,
        batchExecution,
        showConfig,
        variables,
        hasUnsavedChanges,
        selectedCount,
        collection,
    ])

    // Accounting view state - single receipt
    const [viewingReceipt, setViewingReceipt] = useState<Receipt | null>(null)
    const [viewingScenario, setViewingScenario] =
        useState<ParsedScenario | null>(null)
    const [loadingReceiptId, setLoadingReceiptId] = useState<string | null>(
        null
    )
    const [accountingError, setAccountingError] = useState<string | null>(null)

    // Accounting view state - all receipts from batch
    const [viewingAllReceipts, setViewingAllReceipts] = useState<
        Array<{ receipt: Receipt; scenario: ParsedScenario | null }>
    >([])
    const [loadingAllReceipts, setLoadingAllReceipts] = useState(false)
    const [allReceiptsError, setAllReceiptsError] = useState<string | null>(
        null
    )
    const [activeReceiptIndex, setActiveReceiptIndex] = useState(0)

    // Accounting view state - all postaccounting entries from batch
    const [viewingAllEntries, setViewingAllEntries] = useState<
        Array<{
            entries: AccountingEntry[]
            accountsentryid: string
            scenario: ParsedScenario | null
        }>
    >([])
    const [loadingAllEntries, setLoadingAllEntries] = useState(false)
    const [allEntriesError, setAllEntriesError] = useState<string | null>(null)
    const [activeEntryIndex, setActiveEntryIndex] = useState(0)

    // Fetch receipt with accounting entries (single)
    const fetchReceiptAccounting = useCallback(
        async (receiptId: string, scenario: ParsedScenario | null) => {
            setViewingScenario(scenario)
            setLoadingReceiptId(receiptId)
            setAccountingError(null)
            setViewingAllReceipts([]) // Clear batch view
            try {
                const receipt = await getReceiptById(receiptId, {
                    RECEIPTDETAILS: {},
                    ACCOUNTING: {},
                })
                if (receipt) {
                    setViewingReceipt(receipt)
                } else {
                    setAccountingError(
                        t(
                            'accounting.testRunner.receiptNotFound',
                            'Receipt not found'
                        )
                    )
                }
            } catch (error) {
                setAccountingError(
                    error instanceof Error
                        ? error.message
                        : t(
                              'accounting.testRunner.fetchError',
                              'Failed to fetch accounting'
                          )
                )
            } finally {
                setLoadingReceiptId(null)
            }
        },
        [t]
    )

    // Fetch all accounting entries from batch run (for postaccounting types)
    const fetchAllAccountingEntries = useCallback(async () => {
        if (!batchExecution?.results) return

        const entriesToFetch = batchExecution.results
            .filter((r) => r.accountingEntryId && r.status === 'completed')
            .map((r) => ({
                accountsentryid: r.accountingEntryId!,
                scenario:
                    collection?.scenarios.find((s) => s.id === r.scenarioId) ??
                    null,
            }))

        if (entriesToFetch.length === 0) {
            setAllEntriesError(
                t(
                    'accounting.testRunner.noEntriesToView',
                    'No accounting entries to view'
                )
            )
            return
        }

        setLoadingAllEntries(true)
        setAllEntriesError(null)
        setViewingReceipt(null)
        setViewingScenario(null)
        setViewingAllReceipts([])
        setActiveEntryIndex(0)

        try {
            const fetchPromises = entriesToFetch.map(
                async ({ accountsentryid, scenario }) => {
                    const entries = await getAccountingInfoById(accountsentryid)
                    return entries.length > 0
                        ? { entries, accountsentryid, scenario }
                        : null
                }
            )

            const fetchedResults = await Promise.all(fetchPromises)
            const results = fetchedResults.filter(
                (
                    r
                ): r is {
                    entries: AccountingEntry[]
                    accountsentryid: string
                    scenario: ParsedScenario | null
                } => r !== null
            )

            if (results.length === 0) {
                setAllEntriesError(
                    t(
                        'accounting.testRunner.noEntriesFound',
                        'No accounting entries found'
                    )
                )
            } else {
                setViewingAllEntries(results)
            }
        } catch (error) {
            setAllEntriesError(
                error instanceof Error
                    ? error.message
                    : t(
                          'accounting.testRunner.fetchError',
                          'Failed to fetch accounting'
                      )
            )
        } finally {
            setLoadingAllEntries(false)
        }
    }, [batchExecution, collection, t])

    // Fetch all receipts from batch run (parallel fetching for performance)
    const fetchAllReceiptsAccounting = useCallback(async () => {
        if (!batchExecution?.results) return

        const receiptsToFetch = batchExecution.results
            .filter((r) => r.receiptId && r.status === 'completed')
            .map((r) => ({
                receiptId: r.receiptId!,
                scenario:
                    collection?.scenarios.find((s) => s.id === r.scenarioId) ??
                    null,
            }))

        if (receiptsToFetch.length === 0) {
            setAllReceiptsError(
                t(
                    'accounting.testRunner.noReceiptsToView',
                    'No receipts to view'
                )
            )
            return
        }

        setLoadingAllReceipts(true)
        setAllReceiptsError(null)
        setViewingReceipt(null) // Clear single view
        setViewingScenario(null)
        setActiveReceiptIndex(0)

        try {
            // Fetch all receipts in parallel for better performance
            const fetchPromises = receiptsToFetch.map(
                async ({ receiptId, scenario }) => {
                    const receipt = await getReceiptById(receiptId, {
                        RECEIPTDETAILS: {},
                        ACCOUNTING: {},
                    })
                    return receipt ? { receipt, scenario } : null
                }
            )

            const fetchedResults = await Promise.all(fetchPromises)
            const results = fetchedResults.filter(
                (
                    r
                ): r is { receipt: Receipt; scenario: ParsedScenario | null } =>
                    r !== null
            )

            if (results.length === 0) {
                setAllReceiptsError(
                    t(
                        'accounting.testRunner.noReceiptsFound',
                        'No receipts found'
                    )
                )
            } else {
                setViewingAllReceipts(results)
            }
        } catch (error) {
            setAllReceiptsError(
                error instanceof Error
                    ? error.message
                    : t(
                          'accounting.testRunner.fetchError',
                          'Failed to fetch accounting'
                      )
            )
        } finally {
            setLoadingAllReceipts(false)
        }
    }, [batchExecution, collection, t])

    // Handle "View All" - different behavior based on apiType
    const handleViewAll = useCallback(() => {
        if (!batchExecution?.results || !activeCategoryConfig) return

        if (activeCategoryConfig.apiType === 'postaccounting') {
            fetchAllAccountingEntries()
        } else {
            fetchAllReceiptsAccounting()
        }
    }, [
        batchExecution,
        activeCategoryConfig,
        fetchAllAccountingEntries,
        fetchAllReceiptsAccounting,
    ])

    // Close accounting view
    const closeAccountingView = useCallback(() => {
        setViewingReceipt(null)
        setViewingScenario(null)
        setAccountingError(null)
        setViewingAllReceipts([])
        setAllReceiptsError(null)
        setActiveReceiptIndex(0)
        setViewingAllEntries([])
        setAllEntriesError(null)
        setActiveEntryIndex(0)
    }, [])

    // Export state
    const [isExporting, setIsExporting] = useState(false)

    // Build flat export rows from accounting entries with scenario context
    const getExportData = useCallback(() => {
        interface ExportRow {
            scenarioId: string
            scenarioDescription: string
            entityId: string
            accCode: string
            ledgerCode: string
            ledgerName: string
            ledgerDate: string
            transactionType: string
            amount: number
            currency: string
        }

        const rows: ExportRow[] = []

        if (viewingAllReceipts.length > 0) {
            // View All receipts
            for (const item of viewingAllReceipts) {
                const sid = item.scenario?.id ?? ''
                const sdesc = item.scenario?.description ?? ''
                for (const entry of item.receipt.accounting || []) {
                    rows.push({
                        scenarioId: sid,
                        scenarioDescription: sdesc,
                        entityId: item.receipt.receiptid,
                        accCode: entry.acccode,
                        ledgerCode: entry.ledgercode,
                        ledgerName: entry.ledgername,
                        ledgerDate: entry.ledgerdate ?? '',
                        transactionType: entry.accountingtransactiontype,
                        amount: entry.amount,
                        currency: entry.currencycode,
                    })
                }
            }
        } else if (viewingAllEntries.length > 0) {
            // View All postaccounting entries
            for (const item of viewingAllEntries) {
                const sid = item.scenario?.id ?? ''
                const sdesc = item.scenario?.description ?? ''
                for (const entry of item.entries) {
                    rows.push({
                        scenarioId: sid,
                        scenarioDescription: sdesc,
                        entityId: item.accountsentryid,
                        accCode: entry.acccode,
                        ledgerCode: entry.ledgercode,
                        ledgerName: entry.ledgername,
                        ledgerDate: entry.ledgerdate ?? '',
                        transactionType: entry.accountingtransactiontype,
                        amount: entry.amount,
                        currency: entry.currencycode,
                    })
                }
            }
        } else if (viewingReceipt) {
            // Single receipt
            const sid = viewingScenario?.id ?? ''
            const sdesc = viewingScenario?.description ?? ''
            for (const entry of viewingReceipt.accounting || []) {
                rows.push({
                    scenarioId: sid,
                    scenarioDescription: sdesc,
                    entityId: viewingReceipt.receiptid,
                    accCode: entry.acccode,
                    ledgerCode: entry.ledgercode,
                    ledgerName: entry.ledgername,
                    ledgerDate: entry.ledgerdate ?? '',
                    transactionType: entry.accountingtransactiontype,
                    amount: entry.amount,
                    currency: entry.currencycode,
                })
            }
        }

        return rows
    }, [viewingAllReceipts, viewingAllEntries, viewingReceipt, viewingScenario])

    // Handle export
    const handleExport = useCallback(
        async (format: 'csv' | 'excel' | 'json') => {
            setIsExporting(true)
            try {
                const filename = 'accounting-test'

                if (format === 'json') {
                    // Structured JSON with scenario metadata
                    let jsonData: unknown
                    if (viewingAllReceipts.length > 0) {
                        jsonData = viewingAllReceipts.map((item) => ({
                            scenarioId: item.scenario?.id,
                            scenarioDescription: item.scenario?.description,
                            receiptId: item.receipt.receiptid,
                            entries: item.receipt.accounting,
                        }))
                    } else if (viewingAllEntries.length > 0) {
                        jsonData = viewingAllEntries.map((item) => ({
                            scenarioId: item.scenario?.id,
                            scenarioDescription: item.scenario?.description,
                            accountsentryid: item.accountsentryid,
                            entries: item.entries,
                        }))
                    } else if (viewingReceipt) {
                        jsonData = {
                            scenarioId: viewingScenario?.id,
                            scenarioDescription: viewingScenario?.description,
                            receiptId: viewingReceipt.receiptid,
                            entries: viewingReceipt.accounting,
                        }
                    }
                    if (jsonData) {
                        exportToJson(jsonData, filename)
                    }
                } else {
                    const rows = getExportData()
                    if (rows.length === 0) return

                    const columns: ExportColumn<(typeof rows)[0]>[] = [
                        {
                            key: 'scenarioId',
                            header: t(
                                'accounting.testRunner.scenarioId',
                                'Scenario ID'
                            ),
                        },
                        {
                            key: 'scenarioDescription',
                            header: t(
                                'accounting.testRunner.scenario',
                                'Scenario'
                            ),
                        },
                        {
                            key: 'entityId',
                            header:
                                activeCategoryConfig?.entityIdLabel ||
                                'Entity ID',
                        },
                        {
                            key: 'accCode',
                            header: t('accounting.accCode', 'Account Code'),
                        },
                        {
                            key: 'ledgerCode',
                            header: t('accounting.ledgerCode', 'Ledger Code'),
                        },
                        {
                            key: 'ledgerName',
                            header: t('accounting.ledgerName', 'Ledger Name'),
                        },
                        {
                            key: 'ledgerDate',
                            header: t('accounting.ledgerDate', 'Ledger Date'),
                        },
                        {
                            key: 'transactionType',
                            header: t('accounting.type', 'Type'),
                        },
                        { key: 'amount', header: t('common.amount', 'Amount') },
                        {
                            key: 'currency',
                            header: t('common.currency', 'Currency'),
                        },
                    ]

                    const options = {
                        filename,
                        columns,
                        data: rows,
                        sheetName: 'Accounting Test',
                    }
                    if (format === 'csv') {
                        await exportToCsv(options)
                    } else {
                        await exportToExcel(options)
                    }
                }
            } finally {
                setIsExporting(false)
            }
        },
        [
            viewingAllReceipts,
            viewingAllEntries,
            viewingReceipt,
            viewingScenario,
            activeCategoryConfig,
            getExportData,
            t,
        ]
    )

    // Handle scenario selection
    const handleSelectScenario = useCallback(
        (scenario: ParsedScenario) => {
            if (isRunning) return
            setSelectedScenario(scenario)
            resetExecution()
        },
        [isRunning, resetExecution]
    )

    // Handle run
    const handleRun = useCallback(() => {
        if (selectedScenario && !isRunning) {
            runScenario(selectedScenario)
        }
    }, [selectedScenario, isRunning, runScenario])

    // Handle view entity - different behavior based on apiType
    const handleViewEntity = useCallback(
        (entityId: string, scenario: ParsedScenario | null) => {
            if (!activeCategoryConfig) return

            if (activeCategoryConfig.apiType === 'receipt') {
                // For receipts, fetch receipt with accounting data
                fetchReceiptAccounting(entityId, scenario)
            } else {
                // For postaccounting, navigate to accounting entry detail
                navigateSecure('/banking/accounting', entityId)
            }
        },
        [activeCategoryConfig, fetchReceiptAccounting, navigateSecure]
    )

    // Memoized entity ID for selected scenario based on apiType
    const selectedScenarioEntityId = useMemo(() => {
        if (!selectedScenario || !activeCategoryConfig) return null
        const batchResult = batchExecution?.results.find(
            (r) => r.scenarioId === selectedScenario.id
        )

        if (activeCategoryConfig.apiType === 'receipt') {
            return batchResult?.receiptId || execution?.receiptId || null
        } else {
            return (
                batchResult?.accountingEntryId ||
                execution?.accountingEntryId ||
                null
            )
        }
    }, [selectedScenario, batchExecution, execution, activeCategoryConfig])

    // Memoized execution summary data (avoids IIFE in JSX)
    const executionSummaryData = useMemo(() => {
        if (!selectedScenario) return null
        const batchResult = batchExecution?.results.find(
            (r) => r.scenarioId === selectedScenario.id
        )
        const showBatch = batchResult && batchResult.status !== 'running'
        const showSingle =
            !batchResult && execution && execution.status !== 'running'

        if (!showBatch && !showSingle) return null

        return {
            isCompleted: showBatch
                ? batchResult.status === 'completed'
                : execution?.status === 'completed',
            duration: showBatch
                ? batchResult.duration
                : execution?.endTime && execution?.startTime
                  ? execution.endTime - execution.startTime
                  : null,
        }
    }, [selectedScenario, batchExecution, execution])

    // Loading state
    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 text-primary-500 animate-spin" />
                <span className="ml-2 text-sm text-slate-600 dark:text-slate-400">
                    {t(
                        'accounting.testRunner.loading',
                        'Loading test scenarios...'
                    )}
                </span>
            </div>
        )
    }

    // Error state
    if (loadError) {
        return (
            <div className="flex flex-col items-center justify-center py-12 text-center">
                <AlertCircle className="w-10 h-10 text-rose-500 mb-3" />
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                    {loadError}
                </p>
                <button
                    type="button"
                    onClick={reloadCollection}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-primary-600 hover:bg-primary-700 text-white transition-colors"
                >
                    <RefreshCw className="w-4 h-4" />
                    {t('common.retry', 'Retry')}
                </button>
            </div>
        )
    }

    return (
        <div className="relative flex flex-col h-full min-h-0">
            {/* Category Tabs */}
            <div className="flex items-center gap-1 mb-4 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto">
                {categories.map((category) => (
                    <button
                        type="button"
                        key={category.id}
                        onClick={() => setActiveCategory(category.id)}
                        disabled={isRunning || isRunningAll}
                        className={`px-4 py-2 text-xs font-medium rounded-lg whitespace-nowrap transition-all ${
                            activeCategory === category.id
                                ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-400 shadow-xs'
                                : category.enabled
                                  ? 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white/50 dark:hover:bg-slate-700/50'
                                  : 'text-slate-400 dark:text-slate-600 cursor-not-allowed'
                        } ${isRunning || isRunningAll ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                        {category.label}
                        {!category.enabled && (
                            <span className="ml-1 text-2xs text-slate-400 dark:text-slate-600">
                                (Soon)
                            </span>
                        )}
                    </button>
                ))}
            </div>

            {/* Disabled Category Message */}
            {activeCategoryConfig && !activeCategoryConfig.enabled && (
                <div className="flex-1 flex flex-col items-center justify-center py-12 text-center">
                    <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-slate-100 to-slate-50 dark:from-slate-700 dark:to-slate-800 flex items-center justify-center mb-4">
                        <FlaskConical className="w-7 h-7 text-slate-400 dark:text-slate-500" />
                    </div>
                    <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {t('accounting.testRunner.comingSoon', 'Coming Soon')}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-[250px]">
                        {t(
                            'accounting.testRunner.categoryNotAvailable',
                            '{{category}} test scenarios are not yet available.',
                            { category: activeCategoryConfig.label }
                        )}
                    </p>
                </div>
            )}

            {/* Active Category Content */}
            {activeCategoryConfig?.enabled && !collection && !isLoading && (
                <div className="flex-1 flex flex-col items-center justify-center py-12 text-center">
                    <AlertCircle className="w-10 h-10 text-amber-500 mb-3" />
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                        {t(
                            'accounting.testRunner.noScenarios',
                            'No test scenarios found'
                        )}
                    </p>
                </div>
            )}

            {/* Batch Progress & Results */}
            {collection && batchExecution && (
                <div className="mb-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                    {/* Progress Header */}
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            {isRunningAll
                                ? t(
                                      'accounting.testRunner.running',
                                      'Running...'
                                  )
                                : t(
                                      'accounting.testRunner.completed',
                                      'Completed'
                                  )}
                        </span>
                        <span className="text-sm text-slate-500 dark:text-slate-400">
                            {batchExecution.completedCount} /{' '}
                            {batchExecution.totalScenarios}
                        </span>
                    </div>
                    {/* Progress Bar */}
                    <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-primary-500 transition-all duration-300"
                            style={{
                                width: `${(batchExecution.completedCount / batchExecution.totalScenarios) * 100}%`,
                            }}
                        />
                    </div>
                    {/* Summary Stats & View All Button */}
                    <div className="flex items-center gap-4 mt-2 text-xs">
                        <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {batchExecution.passedCount}{' '}
                            {t('accounting.testRunner.passed', 'passed')}
                        </span>
                        <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400">
                            <XCircle className="w-3.5 h-3.5" />
                            {batchExecution.failedCount}{' '}
                            {t('accounting.testRunner.failed', 'failed')}
                        </span>
                        {batchExecution.endTime && batchExecution.startTime && (
                            <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                                <Clock className="w-3.5 h-3.5" />
                                {(
                                    (batchExecution.endTime -
                                        batchExecution.startTime) /
                                    1000
                                ).toFixed(1)}
                                s
                            </span>
                        )}
                        {/* View All Accounting Button - shown after completion with passed scenarios */}
                        {!isRunningAll && batchExecution.passedCount > 0 && (
                            <button
                                type="button"
                                onClick={handleViewAll}
                                disabled={loadingAllReceipts}
                                className="ml-auto inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-lg bg-primary-600 hover:bg-primary-700 text-white transition-colors disabled:opacity-50"
                            >
                                {loadingAllReceipts ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                    <BookOpen className="w-3.5 h-3.5" />
                                )}
                                {t('accounting.testRunner.viewAll', 'View All')}{' '}
                                ({batchExecution.passedCount})
                            </button>
                        )}
                    </div>

                    {/* Results Table - shown after completion */}
                    {!isRunningAll && batchExecution.results.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                            <button
                                type="button"
                                onClick={() =>
                                    setBatchResultsCollapsed((prev) => !prev)
                                }
                                className="w-full flex items-center justify-between mb-3 group"
                            >
                                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                    {t(
                                        'accounting.testRunner.results',
                                        'Results'
                                    )}
                                </h4>
                                <span className="text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-colors">
                                    {batchResultsCollapsed ? (
                                        <ChevronDown className="w-4 h-4" />
                                    ) : (
                                        <ChevronUp className="w-4 h-4" />
                                    )}
                                </span>
                            </button>
                            {!batchResultsCollapsed && (
                                <div className="space-y-2 max-h-[200px] overflow-y-auto pr-1">
                                    {batchExecution.results.map(
                                        (result, idx) => {
                                            const scenario =
                                                collection?.scenarios.find(
                                                    (s) =>
                                                        s.id ===
                                                        result.scenarioId
                                                )
                                            return (
                                                <div
                                                    key={result.scenarioId}
                                                    className={`flex items-center gap-2 p-2 rounded-lg text-sm ${
                                                        result.status ===
                                                        'completed'
                                                            ? 'bg-emerald-50 dark:bg-emerald-900/20'
                                                            : result.status ===
                                                                'failed'
                                                              ? 'bg-rose-50 dark:bg-rose-900/20'
                                                              : 'bg-slate-100 dark:bg-slate-800'
                                                    }`}
                                                >
                                                    <span className="text-xs text-slate-400 w-5 shrink-0">
                                                        {idx + 1}.
                                                    </span>
                                                    <ScenarioStatusIcon
                                                        status={result.status}
                                                    />
                                                    {scenario && (
                                                        <div className="flex items-center gap-1 shrink-0">
                                                            <InstrumentBadge
                                                                type={
                                                                    scenario.instrument
                                                                }
                                                            />
                                                            <PurposeBadge
                                                                type={
                                                                    scenario.purpose
                                                                }
                                                            />
                                                            <MappingBadge
                                                                type={
                                                                    scenario.mapping
                                                                }
                                                            />
                                                        </div>
                                                    )}
                                                    <span className="flex-1 truncate text-slate-700 dark:text-slate-300 text-xs min-w-0">
                                                        {scenario?.description ||
                                                            result.scenarioId}
                                                    </span>
                                                    {(result.receiptId ||
                                                        result.accountingEntryId) && (
                                                        <div className="flex items-center gap-1.5 shrink-0">
                                                            <code className="text-xs font-mono font-medium text-slate-700 dark:text-slate-200 tracking-wide">
                                                                {result.receiptId ||
                                                                    result.accountingEntryId}
                                                            </code>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    const id =
                                                                        (result.receiptId ||
                                                                            result.accountingEntryId)!
                                                                    navigator.clipboard.writeText(
                                                                        id
                                                                    )
                                                                    setCopiedBatchId(
                                                                        id
                                                                    )
                                                                    setTimeout(
                                                                        () =>
                                                                            setCopiedBatchId(
                                                                                null
                                                                            ),
                                                                        2000
                                                                    )
                                                                }}
                                                                className="p-1 text-slate-500 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-700 rounded transition-colors"
                                                                title={t(
                                                                    'common.copy',
                                                                    'Copy'
                                                                )}
                                                            >
                                                                {copiedBatchId ===
                                                                (result.receiptId ||
                                                                    result.accountingEntryId) ? (
                                                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                                                                ) : (
                                                                    <Copy className="w-3.5 h-3.5" />
                                                                )}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    handleViewEntity(
                                                                        (result.receiptId ||
                                                                            result.accountingEntryId)!,
                                                                        scenario ??
                                                                            null
                                                                    )
                                                                }
                                                                disabled={
                                                                    activeCategoryConfig?.apiType ===
                                                                        'receipt' &&
                                                                    loadingReceiptId ===
                                                                        result.receiptId
                                                                }
                                                                className="p-1 text-primary-600 hover:bg-primary-100 dark:text-primary-400 dark:hover:bg-primary-900/30 rounded transition-colors disabled:opacity-50"
                                                                title={t(
                                                                    'accounting.testRunner.viewAccounting',
                                                                    'View Accounting'
                                                                )}
                                                            >
                                                                {activeCategoryConfig?.apiType ===
                                                                    'receipt' &&
                                                                loadingReceiptId ===
                                                                    result.receiptId ? (
                                                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                                ) : (
                                                                    <Eye className="w-3.5 h-3.5" />
                                                                )}
                                                            </button>
                                                        </div>
                                                    )}
                                                    {result.error && (
                                                        <span
                                                            className="text-2xs text-rose-600 dark:text-rose-400 font-mono truncate max-w-[120px] shrink-0"
                                                            title={result.error}
                                                        >
                                                            {result.error}
                                                        </span>
                                                    )}
                                                    {result.duration && (
                                                        <span className="text-2xs text-slate-400 tabular-nums shrink-0">
                                                            {(
                                                                result.duration /
                                                                1000
                                                            ).toFixed(1)}
                                                            s
                                                        </span>
                                                    )}
                                                </div>
                                            )
                                        }
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Two Column Layout - only show when collection exists */}
            {collection && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1 min-h-0">
                    {/* Scenarios List */}
                    <div className="space-y-2 overflow-y-auto pr-1">
                        {/* Header with selection and view controls */}
                        <div className="sticky top-0 bg-white dark:bg-slate-900 py-1 z-10">
                            <div className="flex items-center justify-between">
                                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                    {t(
                                        'accounting.testRunner.selectScenario',
                                        'Select Scenario'
                                    )}
                                </h4>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-slate-400 dark:text-slate-500">
                                        {selectedCount}/
                                        {collection.scenarios.length}
                                    </span>
                                    {/* Edit test file button */}
                                    <button
                                        type="button"
                                        onClick={() => setShowFileEditor(true)}
                                        disabled={isRunning || isRunningAll}
                                        className={`p-1 rounded transition-colors disabled:opacity-50 ${
                                            hasSessionEdits
                                                ? 'text-amber-600 hover:text-amber-700 dark:text-amber-400 dark:hover:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-900/20'
                                                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                                        }`}
                                        title={
                                            hasSessionEdits
                                                ? t(
                                                      'accounting.testRunner.editFileModified',
                                                      'Edit Test File (Modified)'
                                                  )
                                                : t(
                                                      'accounting.testRunner.editFile',
                                                      'Edit Test File'
                                                  )
                                        }
                                    >
                                        <FileEdit className="w-4 h-4" />
                                    </button>
                                    {/* View mode toggle */}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setViewMode(
                                                viewMode === 'flat'
                                                    ? 'grouped'
                                                    : 'flat'
                                            )
                                        }
                                        className="p-1 rounded text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                        title={
                                            viewMode === 'flat'
                                                ? t(
                                                      'accounting.testRunner.groupedView',
                                                      'Grouped View'
                                                  )
                                                : t(
                                                      'accounting.testRunner.flatView',
                                                      'Flat View'
                                                  )
                                        }
                                    >
                                        {viewMode === 'flat' ? (
                                            <FolderTree className="w-4 h-4" />
                                        ) : (
                                            <List className="w-4 h-4" />
                                        )}
                                    </button>
                                    {/* Select all toggle */}
                                    <button
                                        type="button"
                                        onClick={
                                            selectedCount ===
                                            collection.scenarios.length
                                                ? deselectAllScenarios
                                                : selectAllScenarios
                                        }
                                        disabled={isRunning || isRunningAll}
                                        className="p-1 rounded text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
                                        title={
                                            selectedCount ===
                                            collection.scenarios.length
                                                ? t(
                                                      'accounting.testRunner.deselectAll',
                                                      'Deselect All'
                                                  )
                                                : t(
                                                      'accounting.testRunner.selectAll',
                                                      'Select All'
                                                  )
                                        }
                                    >
                                        {selectedCount ===
                                        collection.scenarios.length ? (
                                            <MinusSquare className="w-4 h-4" />
                                        ) : selectedCount === 0 ? (
                                            <Square className="w-4 h-4" />
                                        ) : (
                                            <CheckSquare className="w-4 h-4" />
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>
                        {/* Flat View */}
                        {viewMode === 'flat' &&
                            collection.scenarios.map(
                                (scenario, scenarioIndex) => {
                                    const isSelected =
                                        selectedScenario?.id === scenario.id
                                    const isCurrentExecution =
                                        execution?.scenarioId === scenario.id
                                    const executionStatus =
                                        isCurrentExecution &&
                                        execution?.status !== 'running'
                                            ? (execution?.status as
                                                  | 'completed'
                                                  | 'failed'
                                                  | null)
                                            : null

                                    return (
                                        <ScenarioCard
                                            key={scenario.id}
                                            scenario={scenario}
                                            scenarioIndex={scenarioIndex}
                                            isSelected={isSelected}
                                            isChecked={selectedScenarioIds.has(
                                                scenario.id
                                            )}
                                            isRunning={isRunning}
                                            isRunningAll={isRunningAll}
                                            batchStatus={
                                                batchExecution
                                                    ? getScenarioStatus(
                                                          scenario.id
                                                      )?.status
                                                    : undefined
                                            }
                                            executionStatus={executionStatus}
                                            onToggleSelection={
                                                toggleScenarioSelection
                                            }
                                            onSelect={handleSelectScenario}
                                        />
                                    )
                                }
                            )}

                        {/* Grouped View */}
                        {viewMode === 'grouped' &&
                            collection.groups.map((group) => {
                                const isCollapsed = collapsedGroups.has(
                                    group.id
                                )
                                const groupSelectedCount =
                                    group.scenarios.filter((s) =>
                                        selectedScenarioIds.has(s.id)
                                    ).length
                                return (
                                    <div key={group.id} className="space-y-2">
                                        {/* Group Header */}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                toggleGroupCollapse(group.id)
                                            }
                                            className="w-full flex items-center gap-2 p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                                        >
                                            {isCollapsed ? (
                                                <ChevronRight className="w-4 h-4 text-slate-500" />
                                            ) : (
                                                <ChevronDown className="w-4 h-4 text-slate-500" />
                                            )}
                                            <span className="flex-1 text-left text-sm font-medium text-slate-700 dark:text-slate-200">
                                                {group.name}
                                            </span>
                                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                                {groupSelectedCount}/
                                                {group.scenarios.length}
                                            </span>
                                        </button>
                                        {/* Group Scenarios */}
                                        {!isCollapsed &&
                                            group.scenarios.map((scenario) => {
                                                const globalIndex =
                                                    collection.scenarios.findIndex(
                                                        (s) =>
                                                            s.id === scenario.id
                                                    )
                                                const isSelected =
                                                    selectedScenario?.id ===
                                                    scenario.id
                                                const isCurrentExecution =
                                                    execution?.scenarioId ===
                                                    scenario.id
                                                const executionStatus =
                                                    isCurrentExecution &&
                                                    execution?.status !==
                                                        'running'
                                                        ? (execution?.status as
                                                              | 'completed'
                                                              | 'failed'
                                                              | null)
                                                        : null

                                                return (
                                                    <div
                                                        key={scenario.id}
                                                        className="ml-4"
                                                    >
                                                        <ScenarioCard
                                                            scenario={scenario}
                                                            scenarioIndex={
                                                                globalIndex
                                                            }
                                                            isSelected={
                                                                isSelected
                                                            }
                                                            isChecked={selectedScenarioIds.has(
                                                                scenario.id
                                                            )}
                                                            isRunning={
                                                                isRunning
                                                            }
                                                            isRunningAll={
                                                                isRunningAll
                                                            }
                                                            batchStatus={
                                                                batchExecution
                                                                    ? getScenarioStatus(
                                                                          scenario.id
                                                                      )?.status
                                                                    : undefined
                                                            }
                                                            executionStatus={
                                                                executionStatus
                                                            }
                                                            showInstrumentBadge={
                                                                false
                                                            }
                                                            onToggleSelection={
                                                                toggleScenarioSelection
                                                            }
                                                            onSelect={
                                                                handleSelectScenario
                                                            }
                                                        />
                                                    </div>
                                                )
                                            })}
                                    </div>
                                )
                            })}
                    </div>

                    {/* Execution Panel */}
                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30 overflow-hidden flex flex-col">
                        {selectedScenario ? (
                            <>
                                {/* Scenario Header */}
                                <div className="p-4 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-1.5">
                                            <InstrumentBadge
                                                type={
                                                    selectedScenario.instrument
                                                }
                                            />
                                            <PurposeBadge
                                                type={selectedScenario.purpose}
                                            />
                                            <MappingBadge
                                                type={selectedScenario.mapping}
                                            />
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {isRunning ? (
                                                <button
                                                    type="button"
                                                    onClick={stopExecution}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-rose-100 text-rose-700 hover:bg-rose-200 dark:bg-rose-900/30 dark:text-rose-400 dark:hover:bg-rose-900/50 transition-colors"
                                                >
                                                    <Square className="w-3.5 h-3.5" />
                                                    {t(
                                                        'accounting.testRunner.stop',
                                                        'Stop'
                                                    )}
                                                </button>
                                            ) : (
                                                <>
                                                    {execution && (
                                                        <button
                                                            type="button"
                                                            onClick={
                                                                resetExecution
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
                                                    <button
                                                        type="button"
                                                        onClick={handleRun}
                                                        className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded-lg bg-primary-600 hover:bg-primary-700 text-white transition-colors shadow-xs"
                                                    >
                                                        <Play className="w-3.5 h-3.5" />
                                                        {t(
                                                            'accounting.testRunner.run',
                                                            'Run'
                                                        )}
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                    <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                        {selectedScenario.description}
                                    </h4>

                                    {/* Entity ID Display - show from batch or single execution */}
                                    {selectedScenarioEntityId && (
                                        <div className="mt-3 p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/50">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <Hash className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                                    <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                                                        {activeCategoryConfig?.entityIdLabel ||
                                                            'ID'}
                                                        :
                                                    </span>
                                                    <code className="text-sm font-mono font-medium text-emerald-800 dark:text-emerald-200 tracking-wider">
                                                        {
                                                            selectedScenarioEntityId
                                                        }
                                                    </code>
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            navigator.clipboard.writeText(
                                                                selectedScenarioEntityId
                                                            )
                                                            setCopiedId(true)
                                                            setTimeout(
                                                                () =>
                                                                    setCopiedId(
                                                                        false
                                                                    ),
                                                                2000
                                                            )
                                                        }}
                                                        className="p-1.5 rounded text-emerald-600 hover:bg-emerald-100 dark:text-emerald-400 dark:hover:bg-emerald-900/30 transition-colors"
                                                        title={t(
                                                            'common.copy',
                                                            'Copy'
                                                        )}
                                                    >
                                                        {copiedId ? (
                                                            <CheckCircle2 className="w-4 h-4" />
                                                        ) : (
                                                            <Copy className="w-4 h-4" />
                                                        )}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleViewEntity(
                                                                selectedScenarioEntityId,
                                                                selectedScenario
                                                            )
                                                        }
                                                        disabled={
                                                            activeCategoryConfig?.apiType ===
                                                                'receipt' &&
                                                            loadingReceiptId ===
                                                                selectedScenarioEntityId
                                                        }
                                                        className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded bg-emerald-600 hover:bg-emerald-700 text-white transition-colors disabled:opacity-50"
                                                    >
                                                        {activeCategoryConfig?.apiType ===
                                                            'receipt' &&
                                                        loadingReceiptId ===
                                                            selectedScenarioEntityId ? (
                                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                        ) : (
                                                            <Eye className="w-3.5 h-3.5" />
                                                        )}
                                                        {t(
                                                            'accounting.testRunner.viewAccounting',
                                                            'View'
                                                        )}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Steps List */}
                                <div className="p-4 space-y-2 flex-1 overflow-y-auto">
                                    {selectedScenario.steps.map(
                                        (step, index) => {
                                            // Get step results - prefer batch results if available for this scenario
                                            const batchScenarioResult =
                                                batchExecution?.results.find(
                                                    (r) =>
                                                        r.scenarioId ===
                                                        selectedScenario.id
                                                )
                                            const batchStepResult =
                                                batchScenarioResult?.stepResults?.find(
                                                    (r) => r.stepId === step.id
                                                )
                                            const singleStepResult =
                                                execution?.stepResults.find(
                                                    (r) => r.stepId === step.id
                                                )

                                            // Use batch result if available, otherwise fall back to single execution result
                                            const result =
                                                batchStepResult ||
                                                singleStepResult
                                            const status =
                                                result?.status ||
                                                (batchScenarioResult
                                                    ? 'pending'
                                                    : getStepStatus(step.id))
                                            const isCurrentStep =
                                                execution?.currentStepIndex ===
                                                    index &&
                                                isRunning &&
                                                !batchExecution

                                            return (
                                                <div
                                                    key={step.id}
                                                    className={`p-3 rounded-lg border transition-all duration-200 ${
                                                        isCurrentStep
                                                            ? 'border-primary-400 bg-primary-50 dark:bg-primary-900/20 dark:border-primary-500/50'
                                                            : status ===
                                                                'success'
                                                              ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-800/50 dark:bg-emerald-900/10'
                                                              : status ===
                                                                  'error'
                                                                ? 'border-rose-200 bg-rose-50/50 dark:border-rose-800/50 dark:bg-rose-900/10'
                                                                : status ===
                                                                    'skipped'
                                                                  ? 'border-amber-200 bg-amber-50/50 dark:border-amber-800/50 dark:bg-amber-900/10'
                                                                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div className="shrink-0">
                                                            <StepStatusIcon
                                                                status={status}
                                                            />
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">
                                                                {step.name}
                                                            </p>
                                                            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
                                                                {step.endpoint.replace(
                                                                    /^.*?api\//,
                                                                    ''
                                                                )}
                                                            </p>
                                                        </div>
                                                        {result?.duration && (
                                                            <div className="flex items-center gap-1 text-xs text-slate-400 dark:text-slate-500">
                                                                <Clock className="w-3 h-3" />
                                                                {
                                                                    result.duration
                                                                }
                                                                ms
                                                            </div>
                                                        )}
                                                    </div>
                                                    {result?.error && (
                                                        <p className="mt-2 text-xs text-rose-600 dark:text-rose-400 font-mono bg-rose-100 dark:bg-rose-900/30 px-2 py-1 rounded">
                                                            {result.error}
                                                        </p>
                                                    )}
                                                </div>
                                            )
                                        }
                                    )}
                                </div>

                                {/* Execution Summary - show batch or single execution result */}
                                {executionSummaryData && (
                                    <div
                                        className={`px-4 py-3 border-t ${
                                            executionSummaryData.isCompleted
                                                ? 'bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-800/50'
                                                : 'bg-rose-50 border-rose-200 dark:bg-rose-900/20 dark:border-rose-800/50'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                {executionSummaryData.isCompleted ? (
                                                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                                                ) : (
                                                    <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                                                )}
                                                <span
                                                    className={`text-sm font-medium ${
                                                        executionSummaryData.isCompleted
                                                            ? 'text-emerald-700 dark:text-emerald-300'
                                                            : 'text-rose-700 dark:text-rose-300'
                                                    }`}
                                                >
                                                    {executionSummaryData.isCompleted
                                                        ? t(
                                                              'accounting.testRunner.completed',
                                                              'Completed successfully'
                                                          )
                                                        : t(
                                                              'accounting.testRunner.failed',
                                                              'Execution failed'
                                                          )}
                                                </span>
                                            </div>
                                            {executionSummaryData.duration && (
                                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                                    {(
                                                        executionSummaryData.duration /
                                                        1000
                                                    ).toFixed(1)}
                                                    s
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </>
                        ) : (
                            /* Empty State */
                            <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
                                <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-slate-100 to-slate-50 dark:from-slate-700 dark:to-slate-800 flex items-center justify-center mb-4">
                                    <FlaskConical className="w-7 h-7 text-slate-400 dark:text-slate-500" />
                                </div>
                                <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                                    {t(
                                        'accounting.testRunner.selectScenarioPrompt',
                                        'Select a scenario'
                                    )}
                                </h4>
                                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-[200px]">
                                    {t(
                                        'accounting.testRunner.selectScenarioDesc',
                                        'Choose a test scenario from the list to run'
                                    )}
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Accounting Entries Panel - Slide up overlay (single or all receipts) */}
            {(viewingReceipt ||
                viewingAllReceipts.length > 0 ||
                viewingAllEntries.length > 0 ||
                loadingReceiptId ||
                loadingAllReceipts ||
                loadingAllEntries ||
                accountingError ||
                allReceiptsError ||
                allEntriesError) && (
                <div className="absolute inset-0 bg-white dark:bg-slate-900 flex flex-col z-10 animate-fade-in">
                    {/* Panel Header */}
                    <div className="p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={closeAccountingView}
                                    className="p-2 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                                >
                                    <ChevronLeft className="w-5 h-5 text-slate-600 dark:text-slate-400" />
                                </button>
                                <div>
                                    <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                                        <BookOpen className="w-4 h-4 text-primary-500" />
                                        {viewingAllReceipts.length > 0 ||
                                        viewingAllEntries.length > 0
                                            ? t(
                                                  'accounting.testRunner.allAccountingEntries',
                                                  'All Accounting Entries'
                                              )
                                            : t(
                                                  'accounting.testRunner.accountingEntries',
                                                  'Accounting Entries'
                                              )}
                                    </h3>
                                    {viewingReceipt &&
                                        !viewingAllReceipts.length && (
                                            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                                                {viewingReceipt.receiptid}
                                            </p>
                                        )}
                                    {viewingAllReceipts.length > 0 && (
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                            {viewingAllReceipts.length}{' '}
                                            {t(
                                                'accounting.testRunner.receipts',
                                                'receipts'
                                            )}
                                        </p>
                                    )}
                                    {viewingAllEntries.length > 0 && (
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                            {viewingAllEntries.length}{' '}
                                            {t(
                                                'accounting.testRunner.entries',
                                                'entries'
                                            )}
                                        </p>
                                    )}
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                {/* Export Dropdown */}
                                {(viewingReceipt ||
                                    viewingAllReceipts.length > 0 ||
                                    viewingAllEntries.length > 0) && (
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
                                                type="button"
                                                onClick={() =>
                                                    handleExport('csv')
                                                }
                                                className="w-full px-3 py-2 text-xs text-left hover:bg-slate-50 dark:hover:bg-slate-700 rounded-t-lg"
                                            >
                                                CSV
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleExport('excel')
                                                }
                                                className="w-full px-3 py-2 text-xs text-left hover:bg-slate-50 dark:hover:bg-slate-700"
                                            >
                                                Excel
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleExport('json')
                                                }
                                                className="w-full px-3 py-2 text-xs text-left hover:bg-slate-50 dark:hover:bg-slate-700 rounded-b-lg"
                                            >
                                                JSON
                                            </button>
                                        </div>
                                    </div>
                                )}
                                <button
                                    type="button"
                                    onClick={closeAccountingView}
                                    className="text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
                                >
                                    {t('common.close', 'Close')}
                                </button>
                            </div>
                        </div>

                        {/* Receipt Tabs - for viewing all */}
                        {viewingAllReceipts.length > 0 && (
                            <div className="mt-3 flex gap-1 overflow-x-auto pb-1">
                                {viewingAllReceipts.map((item, idx) => {
                                    const scenarioIndex =
                                        collection?.scenarios.findIndex(
                                            (s) => s.id === item.scenario?.id
                                        ) ?? -1
                                    return (
                                        <button
                                            type="button"
                                            key={item.receipt.receiptid}
                                            onClick={() =>
                                                setActiveReceiptIndex(idx)
                                            }
                                            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                                                activeReceiptIndex === idx
                                                    ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400'
                                                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                                            }`}
                                        >
                                            <ScenarioNumber
                                                number={scenarioIndex + 1}
                                                isSelected={
                                                    activeReceiptIndex === idx
                                                }
                                            />
                                            <span className="font-mono">
                                                {item.receipt.receiptid}
                                            </span>
                                        </button>
                                    )
                                })}
                            </div>
                        )}

                        {/* Entry Tabs - for viewing all postaccounting entries */}
                        {viewingAllEntries.length > 0 && (
                            <div className="mt-3 flex gap-1 overflow-x-auto pb-1">
                                {viewingAllEntries.map((item, idx) => {
                                    const scenarioIndex =
                                        collection?.scenarios.findIndex(
                                            (s) => s.id === item.scenario?.id
                                        ) ?? -1
                                    return (
                                        <button
                                            type="button"
                                            key={item.accountsentryid}
                                            onClick={() =>
                                                setActiveEntryIndex(idx)
                                            }
                                            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                                                activeEntryIndex === idx
                                                    ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400'
                                                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                                            }`}
                                        >
                                            <ScenarioNumber
                                                number={scenarioIndex + 1}
                                                isSelected={
                                                    activeEntryIndex === idx
                                                }
                                            />
                                            <span className="font-mono">
                                                {item.accountsentryid}
                                            </span>
                                        </button>
                                    )
                                })}
                            </div>
                        )}

                        {/* Scenario Details - for single receipt view */}
                        {viewingScenario && !viewingAllReceipts.length && (
                            <div className="mt-3 p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                                <div className="flex items-center gap-2 mb-1.5">
                                    <ScenarioNumber
                                        number={
                                            (collection?.scenarios.findIndex(
                                                (s) =>
                                                    s.id === viewingScenario.id
                                            ) ?? -1) + 1
                                        }
                                        isSelected
                                    />
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        <InstrumentBadge
                                            type={viewingScenario.instrument}
                                        />
                                        <PurposeBadge
                                            type={viewingScenario.purpose}
                                        />
                                        <MappingBadge
                                            type={viewingScenario.mapping}
                                        />
                                    </div>
                                </div>
                                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                    {viewingScenario.description}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                    {viewingScenario.steps.length}{' '}
                                    {t('accounting.testRunner.steps', 'steps')}
                                </p>
                            </div>
                        )}

                        {/* Scenario Details - for active receipt in all view */}
                        {viewingAllReceipts.length > 0 &&
                            viewingAllReceipts[activeReceiptIndex]
                                ?.scenario && (
                                <div className="mt-3 p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        <InstrumentBadge
                                            type={
                                                viewingAllReceipts[
                                                    activeReceiptIndex
                                                ].scenario!.instrument
                                            }
                                        />
                                        <PurposeBadge
                                            type={
                                                viewingAllReceipts[
                                                    activeReceiptIndex
                                                ].scenario!.purpose
                                            }
                                        />
                                        <MappingBadge
                                            type={
                                                viewingAllReceipts[
                                                    activeReceiptIndex
                                                ].scenario!.mapping
                                            }
                                        />
                                    </div>
                                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200 mt-1.5">
                                        {
                                            viewingAllReceipts[
                                                activeReceiptIndex
                                            ].scenario!.description
                                        }
                                    </p>
                                </div>
                            )}

                        {/* Scenario Details - for active entry in all entries view */}
                        {viewingAllEntries.length > 0 &&
                            viewingAllEntries[activeEntryIndex]?.scenario && (
                                <div className="mt-3 p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                        {
                                            viewingAllEntries[activeEntryIndex]
                                                .scenario!.description
                                        }
                                    </p>
                                </div>
                            )}
                    </div>

                    {/* Panel Content */}
                    <div className="flex-1 overflow-y-auto p-4">
                        {loadingReceiptId ||
                        loadingAllReceipts ||
                        loadingAllEntries ? (
                            <div className="flex items-center justify-center py-12">
                                <Loader2 className="w-6 h-6 text-primary-500 animate-spin" />
                                <span className="ml-2 text-sm text-slate-600 dark:text-slate-400">
                                    {t(
                                        'accounting.testRunner.loadingAllAccounting',
                                        'Loading all accounting entries...'
                                    )}
                                </span>
                            </div>
                        ) : accountingError ||
                          allReceiptsError ||
                          allEntriesError ? (
                            <div className="flex flex-col items-center justify-center py-12 text-center">
                                <AlertCircle className="w-10 h-10 text-rose-500 mb-3" />
                                <p className="text-sm text-slate-600 dark:text-slate-400">
                                    {accountingError ||
                                        allReceiptsError ||
                                        allEntriesError}
                                </p>
                                <button
                                    type="button"
                                    onClick={closeAccountingView}
                                    className="mt-4 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                >
                                    {t('common.goBack', 'Go Back')}
                                </button>
                            </div>
                        ) : viewingAllEntries.length > 0 ? (
                            <AccountingEntriesTab
                                entries={
                                    viewingAllEntries[activeEntryIndex]?.entries
                                }
                                accountsentryids={[
                                    viewingAllEntries[activeEntryIndex]
                                        ?.accountsentryid,
                                ]}
                            />
                        ) : viewingAllReceipts.length > 0 ? (
                            <AccountingEntriesTab
                                entries={
                                    viewingAllReceipts[activeReceiptIndex]
                                        ?.receipt.accounting
                                }
                                accountsentryids={
                                    viewingAllReceipts[activeReceiptIndex]
                                        ?.receipt.accountsentryids
                                }
                            />
                        ) : viewingReceipt ? (
                            <AccountingEntriesTab
                                entries={viewingReceipt.accounting}
                                accountsentryids={
                                    viewingReceipt.accountsentryids
                                }
                            />
                        ) : null}
                    </div>
                </div>
            )}

            {/* Test File Editor Modal */}
            {showFileEditor && collection && (
                <TestFileEditor
                    collection={collection}
                    onClose={() => setShowFileEditor(false)}
                    onApplyChanges={(edited) => {
                        applySessionEdits(edited)
                        setShowFileEditor(false)
                    }}
                    onResetToFile={() => {
                        resetToOriginalFile()
                        setShowFileEditor(false)
                    }}
                    hasSessionChanges={hasSessionEdits}
                />
            )}
        </div>
    )
})

AccountingTestRunner.displayName = 'AccountingTestRunner'

export default AccountingTestRunner
