/**
 * BlocksTable Component
 * Premium table for financial account blocks - matches Receipt listing style
 */
import {
    Plus,
    Unlock,
    X,
    AlertTriangle,
    Lock,
    Search,
    Lightbulb,
    Building2,
    Calendar,
} from 'lucide-react'
import React, { useState, useMemo, useCallback } from 'react'
import { createPortal } from 'react-dom'

import { StatusBadge } from '@/components/ui/Badge'
import { ExportDropdown } from '@/components/ui/ExportDropdown'
import { Input } from '@/components/ui/form-inputs'
import { Table, type Column, MobileListCard } from '@/components/ui/Table'
import { IdCell, DateCell, AmountCell } from '@/components/ui/TableCells'
import { Tooltip } from '@/components/ui/Tooltip'
import { formatCurrency, formatCurrencyByCode } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import type { FinancialAccountBlock } from '@/types/financialInstruments.types'
import { exportToCsv, exportToExcel } from '@/utils/exportUtils'
import { getBlockStats } from '@modules/banking/services/blockService'

interface BlocksTableProps {
    blocks: FinancialAccountBlock[]
    accountNo: string
    onRelease?: (blockNo: string) => void
    onAdd?: () => void
    onRefresh?: () => void
    isLoading?: boolean
    availableBalance?: number
}

type BlockWithIndex = FinancialAccountBlock & { _idx: number } & Record<
        string,
        unknown
    >

type BlockTab = 'blocked' | 'released'

const BlocksTable: React.FC<BlocksTableProps> = ({
    blocks,
    accountNo: _accountNo,
    onRelease,
    onAdd,
    isLoading = false,
}) => {
    const { t } = useTranslation()
    const [searchTerm, setSearchTerm] = useState('')
    const [isExporting, setIsExporting] = useState(false)
    const [isExportOpen, setIsExportOpen] = useState(false)
    const [activeTab, setActiveTab] = useState<BlockTab>('blocked')

    const [confirmUnblockModal, setConfirmUnblockModal] = useState<{
        isOpen: boolean
        blockNo: string | null
        amount?: number
    }>({
        isOpen: false,
        blockNo: null,
    })

    // Separate blocks by status
    const { blockedItems, releasedItems } = useMemo(() => {
        const blocked = blocks.filter((block) => block.status === 'BLKD')
        const released = blocks.filter(
            (block) => block.status === 'RLSD' || block.status === 'EXPR'
        )
        return { blockedItems: blocked, releasedItems: released }
    }, [blocks])

    // Filter based on active tab and search
    const filteredBlocks = useMemo(() => {
        const sourceBlocks =
            activeTab === 'blocked' ? blockedItems : releasedItems
        let filtered = sourceBlocks.map((block, idx) => ({
            ...block,
            _idx: idx,
        }))

        if (searchTerm.trim()) {
            const term = searchTerm.toLowerCase()
            filtered = filtered.filter((block) => {
                if (
                    block.financialaccountamountblockno
                        ?.toLowerCase()
                        .includes(term)
                )
                    return true
                if (block.lob?.toLowerCase().includes(term)) return true
                if (block.sublob?.toLowerCase().includes(term)) return true
                if (block.policyid?.toLowerCase().includes(term)) return true
                const refStr =
                    block.referenceid ?? JSON.stringify(block.reference ?? '')
                if (refStr.toLowerCase().includes(term)) return true
                return false
            })
        }

        return filtered
    }, [blockedItems, releasedItems, activeTab, searchTerm])

    const stats = useMemo(() => getBlockStats(blocks), [blocks])
    const totalBlocked = stats.totalBlocked
    const totalReleased = releasedItems.reduce(
        (sum, b) => sum + (b.blockamount || 0),
        0
    )

    // Export handler for blocks
    const handleExport = useCallback(
        async (format: 'csv' | 'excel') => {
            setIsExporting(true)
            try {
                const exportData = filteredBlocks.map((block) => ({
                    blockId: block.financialaccountamountblockno,
                    blockAmount: block.blockamount,
                    startDate: block.startdate,
                    endDate: block.enddate,
                    lob: block.lob,
                    subLob: block.sublob,
                    productId: block.productid,
                    policyId: block.policyid,
                    status: block.status,
                    currency: block.currencycode,
                }))

                const columns = [
                    {
                        key: 'blockId' as const,
                        header: t('finance.blocks.blockId', 'Block ID'),
                    },
                    {
                        key: 'blockAmount' as const,
                        header: t('common.amount', 'Amount'),
                    },
                    {
                        key: 'startDate' as const,
                        header: t('finance.blocks.startDate', 'Start Date'),
                    },
                    {
                        key: 'endDate' as const,
                        header: t('finance.blocks.endDate', 'End Date'),
                    },
                    {
                        key: 'lob' as const,
                        header: t('finance.limits.scope.lob', 'LOB'),
                    },
                    {
                        key: 'subLob' as const,
                        header: t('finance.limits.scope.sublob', 'Sub-LOB'),
                    },
                    {
                        key: 'productId' as const,
                        header: t('finance.limits.scope.product', 'Product'),
                    },
                    {
                        key: 'policyId' as const,
                        header: t('finance.limits.scope.policy', 'Policy'),
                    },
                    {
                        key: 'status' as const,
                        header: t('common.status', 'Status'),
                    },
                    {
                        key: 'currency' as const,
                        header: t('common.currency', 'Currency'),
                    },
                ]

                const options = {
                    filename: 'blocks-export',
                    columns,
                    data: exportData,
                    sheetName: 'Blocks',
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
        [filteredBlocks, t]
    )

    const handleUnblockClick = (blockNo: string, amount?: number) => {
        setConfirmUnblockModal({ isOpen: true, blockNo, amount })
    }

    const handleCancelUnblock = () => {
        setConfirmUnblockModal({ isOpen: false, blockNo: null })
    }

    const handleConfirmUnblock = async () => {
        if (confirmUnblockModal.blockNo && onRelease) {
            await onRelease(confirmUnblockModal.blockNo)
        }
        setConfirmUnblockModal({ isOpen: false, blockNo: null })
    }

    // Get status display info
    const getStatusInfo = (status: string) => {
        switch (status) {
            case 'BLKD':
                return {
                    label: t('finance.blocks.statuses.BLKD', 'Blocked'),
                    variant: 'warning' as const,
                }
            case 'RLSD':
                return {
                    label: t('finance.blocks.statuses.RLSD', 'Released'),
                    variant: 'success' as const,
                }
            case 'EXPR':
                return {
                    label: t('finance.blocks.statuses.EXPR', 'Expired'),
                    variant: 'default' as const,
                }
            default:
                return { label: status, variant: 'default' as const }
        }
    }

    // Table columns - matches receipt listing style
    const columns: Column<BlockWithIndex>[] = useMemo(
        () => [
            {
                key: 'financialaccountamountblockno',
                header: t('finance.blocks.blockId', 'Block ID'),
                sortable: true,
                render: (block) => (
                    <IdCell
                        id={block.financialaccountamountblockno || '-'}
                        copyable
                    />
                ),
            },
            {
                key: 'blockamount',
                header: t('common.amount', 'Amount'),
                sortable: true,
                render: (block) => (
                    <AmountCell
                        amount={block.blockamount}
                        currency={block.currencycode}
                        bold
                    />
                ),
            },
            {
                key: 'scope',
                header: t('finance.blocks.scope', 'Scope'),
                render: (block) => {
                    if (block.policyid) {
                        return (
                            <div className="flex flex-col gap-0.5">
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-violet-50 dark:bg-slate-700 text-violet-700 dark:text-violet-400 max-w-fit">
                                    Policy
                                </span>
                                <span className="text-xs text-slate-600 dark:text-slate-400 font-mono">
                                    {block.policyid}
                                </span>
                            </div>
                        )
                    }
                    if (block.lob || block.sublob || block.productid) {
                        // Build hierarchical path: LOB > SubLOB > Product
                        const parts = [
                            block.lob,
                            block.sublob,
                            block.productid,
                        ].filter(Boolean)
                        return (
                            <div className="flex items-center gap-1 text-xs">
                                <Building2 className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                                <span className="text-slate-700 dark:text-slate-300 font-medium">
                                    {parts.join(' › ')}
                                </span>
                            </div>
                        )
                    }
                    return (
                        <span className="text-xs text-slate-400 dark:text-slate-500 italic">
                            {t('finance.blocks.accountWide', 'Account-wide')}
                        </span>
                    )
                },
            },
            {
                key: 'startdate',
                header: t('finance.blocks.period', 'Period'),
                render: (block) => (
                    <div className="flex flex-col gap-0.5">
                        <DateCell date={block.startdate} format="short" />
                        {block.enddate && (
                            <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                →{' '}
                                <DateCell date={block.enddate} format="short" />
                            </span>
                        )}
                    </div>
                ),
            },
            {
                key: 'status',
                header: t('common.status', 'Status'),
                render: (block) => {
                    const statusInfo = getStatusInfo(block.status || 'BLKD')
                    return (
                        <StatusBadge
                            status={block.status || 'BLKD'}
                            label={statusInfo.label}
                            variant={statusInfo.variant}
                        />
                    )
                },
            },
            {
                key: 'actions',
                header: '',
                align: 'right',
                width: '80px',
                render: (block) =>
                    onRelease && block.status === 'BLKD' ? (
                        <Tooltip
                            content={t('finance.blocks.release', 'Release')}
                        >
                            <button
                                onClick={() =>
                                    handleUnblockClick(
                                        block.financialaccountamountblockno!,
                                        block.blockamount
                                    )
                                }
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-slate-700 hover:bg-emerald-100 dark:hover:bg-slate-600 rounded-lg transition-colors border border-emerald-200 dark:border-slate-600"
                            >
                                <Unlock className="w-3.5 h-3.5" />
                                <span className="hidden lg:inline">
                                    {t('finance.blocks.release', 'Release')}
                                </span>
                            </button>
                        </Tooltip>
                    ) : null,
            },
        ],
        [t, onRelease]
    )

    // Mobile card render
    const mobileCardRender = useCallback(
        ({ item }: { item: BlockWithIndex }) => {
            const statusInfo = getStatusInfo(item.status || 'BLKD')

            return (
                <MobileListCard
                    id={
                        item.financialaccountamountblockno ||
                        `block-${item._idx}`
                    }
                    typeBadge={
                        item.lob ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-cyan-50 dark:bg-slate-700 text-cyan-700 dark:text-cyan-400">
                                <Building2 className="w-3 h-3" />
                                {item.lob}
                            </span>
                        ) : item.policyid ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-violet-50 dark:bg-slate-700 text-violet-700 dark:text-violet-400">
                                Policy: {item.policyid}
                            </span>
                        ) : undefined
                    }
                    statusBadge={
                        <StatusBadge
                            status={item.status || 'BLKD'}
                            label={statusInfo.label}
                            variant={statusInfo.variant}
                            showDot
                        />
                    }
                    infoItems={[
                        {
                            label: t('finance.blocks.startDate', 'Start'),
                            value: item.startdate
                                ? new Date(item.startdate).toLocaleDateString(
                                      'en-IN',
                                      {
                                          day: '2-digit',
                                          month: 'short',
                                          year: 'numeric',
                                      }
                                  )
                                : '-',
                            icon: <Calendar className="w-3 h-3" />,
                        },
                    ]}
                    amount={formatCurrencyByCode(
                        item.blockamount,
                        item.currencycode
                    )}
                    actions={
                        onRelease && item.status === 'BLKD' ? (
                            <button
                                onClick={() =>
                                    handleUnblockClick(
                                        item.financialaccountamountblockno!,
                                        item.blockamount
                                    )
                                }
                                className="p-2 bg-emerald-50 dark:bg-slate-700 hover:bg-emerald-100 dark:hover:bg-slate-600 text-emerald-600 dark:text-emerald-400 rounded-lg transition-colors border border-emerald-200 dark:border-slate-600"
                            >
                                <Unlock className="w-4 h-4" />
                            </button>
                        ) : undefined
                    }
                />
            )
        },
        [t, onRelease]
    )

    // Empty state - only show if no blocks at all
    if (!isLoading && (!blocks || blocks.length === 0)) {
        return (
            <div className="flex flex-col items-center justify-center py-16 px-4">
                <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                    <Lock className="w-8 h-8 text-slate-400 dark:text-slate-500" />
                </div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400 text-center">
                    {t('finance.blocks.noBlocks', 'No blocked amounts')}
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 text-center max-w-xs">
                    {t(
                        'finance.blocks.noBlocksDesc',
                        'Block amounts to reserve funds for specific purposes.'
                    )}
                </p>
                {onAdd && (
                    <button
                        onClick={onAdd}
                        className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-sm font-medium transition-colors shadow-xs"
                    >
                        <Plus className="w-4 h-4" />
                        {t('finance.blocks.createBlock', 'Create Block')}
                    </button>
                )}
                <div className="mt-6 p-4 bg-primary-50 dark:bg-slate-700 border border-primary-200 dark:border-primary-700 rounded-lg max-w-sm mx-auto">
                    <div className="flex items-start gap-3">
                        <Lightbulb className="w-5 h-5 text-primary-600 dark:text-primary-400 shrink-0 mt-0.5" />
                        <p className="text-xs text-primary-700 dark:text-primary-300 text-left">
                            {t(
                                'finance.blocks.tip',
                                'Tip: Block specific amounts to reserve funds for designated purposes.'
                            )}
                        </p>
                    </div>
                </div>
            </div>
        )
    }

    // Tab empty state component - no Add button here since header already has one
    const TabEmptyState = ({ isBlocked }: { isBlocked: boolean }) => (
        <div className="flex flex-col items-center justify-center py-12 px-4">
            <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3">
                {isBlocked ? (
                    <Lock className="w-6 h-6 text-slate-400 dark:text-slate-500" />
                ) : (
                    <Unlock className="w-6 h-6 text-slate-400 dark:text-slate-500" />
                )}
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 text-center">
                {isBlocked
                    ? t('finance.blocks.noBlockedAmounts', 'No blocked amounts')
                    : t(
                          'finance.blocks.noReleasedAmounts',
                          'No released amounts'
                      )}
            </p>
        </div>
    )

    return (
        <div className="space-y-4">
            {/* Header: Tabs + Tools on same row */}
            <div className="flex flex-col gap-3 px-1">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    {/* Tabs */}
                    <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
                        <button
                            onClick={() => setActiveTab('blocked')}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                                activeTab === 'blocked'
                                    ? 'bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-400 shadow-xs'
                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                            }`}
                        >
                            <Lock className="w-3.5 h-3.5" />
                            {t('finance.blocks.blocked', 'Blocked')}
                            <span
                                className={`px-1.5 py-0.5 rounded text-2xs font-semibold ${
                                    activeTab === 'blocked'
                                        ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'
                                        : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                                }`}
                            >
                                {blockedItems.length}
                            </span>
                        </button>
                        <button
                            onClick={() => setActiveTab('released')}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                                activeTab === 'released'
                                    ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-400 shadow-xs'
                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                            }`}
                        >
                            <Unlock className="w-3.5 h-3.5" />
                            {t('finance.blocks.released', 'Released')}
                            <span
                                className={`px-1.5 py-0.5 rounded text-2xs font-semibold ${
                                    activeTab === 'released'
                                        ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                                        : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                                }`}
                            >
                                {releasedItems.length}
                            </span>
                        </button>
                    </div>

                    {/* Tools */}
                    <div className="flex items-center gap-2">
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
                            wrapperClassName="w-36 sm:w-44"
                        />

                        {/* Export Dropdown */}
                        {filteredBlocks.length > 0 && (
                            <ExportDropdown
                                isOpen={isExportOpen}
                                onToggle={() => setIsExportOpen(!isExportOpen)}
                                onClose={() => setIsExportOpen(false)}
                                onExport={(format) => {
                                    handleExport(format)
                                    setIsExportOpen(false)
                                }}
                                isExporting={isExporting}
                            />
                        )}

                        {/* Add Button - only show when data exists (empty state has its own) */}
                        {onAdd && blocks.length > 0 && (
                            <button
                                onClick={onAdd}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-xs font-medium transition-colors"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">
                                    {t('common.add', 'Add')}
                                </span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Summary for active tab */}
                <p className="text-xs text-slate-500 dark:text-slate-400">
                    {activeTab === 'blocked' ? (
                        <>
                            {t('finance.blocks.totalBlocked', 'Total Blocked')}:{' '}
                            <span className="font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                                {formatCurrency(totalBlocked)}
                            </span>
                        </>
                    ) : (
                        <>
                            {t(
                                'finance.blocks.totalReleased',
                                'Total Released'
                            )}
                            :{' '}
                            <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                                {formatCurrency(totalReleased)}
                            </span>
                        </>
                    )}{' '}
                    •{' '}
                    <span className="text-slate-600 dark:text-slate-400">
                        {filteredBlocks.length}{' '}
                        {filteredBlocks.length === 1
                            ? t('finance.blocks.block', 'block')
                            : t('finance.blocks.blocks', 'blocks')}
                    </span>
                </p>
            </div>

            {/* Table */}
            {filteredBlocks.length === 0 && searchTerm ? (
                <div className="flex flex-col items-center justify-center py-12 px-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <Search className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-3" />
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t('common.noResultsFound', 'No results found')}
                    </p>
                    <button
                        type="button"
                        onClick={() => setSearchTerm('')}
                        className="mt-2 text-xs text-primary-600 dark:text-primary-400 hover:underline"
                    >
                        {t('common.clearFilters', 'Clear filters')}
                    </button>
                </div>
            ) : filteredBlocks.length === 0 ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <TabEmptyState isBlocked={activeTab === 'blocked'} />
                </div>
            ) : (
                <div className="overflow-x-hidden">
                    <Table<BlockWithIndex>
                        columns={columns}
                        data={filteredBlocks}
                        keyField="_idx"
                        loading={isLoading}
                        size="sm"
                        hoverable
                        emptyMessage={t(
                            'finance.blocks.noBlocks',
                            'No blocked amounts'
                        )}
                        mobileCardRender={mobileCardRender}
                    />
                </div>
            )}

            {/* Release Confirmation Modal */}
            {confirmUnblockModal.isOpen &&
                createPortal(
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-2 sm:p-4 animate-fade-in">
                        <div
                            className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
                            onClick={handleCancelUnblock}
                        />
                        <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 animate-slide-in p-4">
                            {/* Header */}
                            <div className="relative overflow-hidden rounded-xl p-3 bg-linear-to-br from-emerald-500 to-teal-600">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
                                <div className="relative flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur-xs flex items-center justify-center shadow-lg">
                                            <Unlock className="w-5 h-5 text-white" />
                                        </div>
                                        <div>
                                            <h4 className="font-display text-base font-semibold text-white">
                                                {t(
                                                    'finance.blocks.confirmRelease',
                                                    'Confirm Release'
                                                )}
                                            </h4>
                                            <p className="text-xs text-white/80 font-body">
                                                {t(
                                                    'finance.blocks.confirmReleaseDesc',
                                                    'Release this blocked amount'
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={handleCancelUnblock}
                                        className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors shrink-0"
                                    >
                                        <X className="w-4 h-4 text-white" />
                                    </button>
                                </div>
                            </div>

                            {/* Content */}
                            <div className="p-4 sm:p-5 space-y-3 sm:space-y-4">
                                <div className="flex items-start gap-2 sm:gap-3 p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                                    <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                                    <p className="text-xs sm:text-sm text-amber-800 dark:text-amber-200">
                                        {t(
                                            'finance.blocks.releaseWarning',
                                            'This will release the blocked funds and make them available for use.'
                                        )}
                                    </p>
                                </div>
                                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2">
                                    <div>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">
                                            {t(
                                                'finance.blocks.blockId',
                                                'Block ID'
                                            )}
                                        </p>
                                        <p className="font-mono text-xs sm:text-sm text-gray-900 dark:text-gray-100 break-all">
                                            {confirmUnblockModal.blockNo}
                                        </p>
                                    </div>
                                    {confirmUnblockModal.amount !==
                                        undefined && (
                                        <div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">
                                                {t('common.amount', 'Amount')}
                                            </p>
                                            <p className="text-sm sm:text-base font-semibold text-emerald-600 dark:text-emerald-400">
                                                {formatCurrency(
                                                    confirmUnblockModal.amount
                                                )}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Footer */}
                            <div className="flex items-center justify-end gap-2.5 pt-4">
                                <button
                                    onClick={handleCancelUnblock}
                                    className="px-5 py-2 border border-slate-300 dark:border-slate-600 rounded-full text-gray-700 dark:text-gray-300 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                >
                                    {t('common.cancel', 'Cancel')}
                                </button>
                                <button
                                    onClick={handleConfirmUnblock}
                                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-sm font-medium transition-all duration-200 inline-flex items-center justify-center gap-2"
                                >
                                    <Unlock className="w-4 h-4" />
                                    {t('finance.blocks.release', 'Release')}
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    )
}

export default BlocksTable
