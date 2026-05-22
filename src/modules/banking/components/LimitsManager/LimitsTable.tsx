/**
 * LimitsTable Component
 * Premium data table for financial account limits - consistent with StatementTab UI
 */
import React, { useState, useMemo, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import {
    Shield,
    Plus,
    Search,
    X,
    Edit2,
    Trash2,
    Zap,
    TrendingUp,
} from 'lucide-react'
import { exportToCsv, exportToExcel } from '@/utils/exportUtils'
import { ExportDropdown } from '@/components/ui/ExportDropdown'
import type { LimitsTableProps } from './types'
import type { FinancialAccountLimit } from '@/types/financialInstruments.types'
import { Table, type Column, MobileListCard } from '@/components/ui/Table'
import { Select, Input } from '@/components/ui/form-inputs'
import { StatusBadge } from '@/components/ui/Badge'
import { IdCell, DateCell, AmountCell } from '@/components/ui/TableCells'
import { formatCurrencyByCode } from '@/constants/currency'

// Get icon for limit type
const getLimitTypeIcon = (type: string) => {
    switch (type) {
        case 'ALIM':
            return Shield
        case 'TRNS':
            return Zap
        case 'AGGR':
            return TrendingUp
        default:
            return Shield
    }
}

// Get style for limit type badge
const getLimitTypeStyle = (type: string) => {
    switch (type) {
        case 'ALIM':
            return 'bg-emerald-50 dark:bg-slate-700 text-emerald-700 dark:text-emerald-400'
        case 'TRNS':
            return 'bg-amber-50 dark:bg-slate-700 text-amber-700 dark:text-amber-400'
        case 'AGGR':
            return 'bg-primary-50 dark:bg-slate-700 text-primary-700 dark:text-primary-400'
        default:
            return 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
    }
}

// Scope Cell with Portal tooltip
const ScopeCell: React.FC<{ limit: FinancialAccountLimit }> = ({ limit }) => {
    const { t } = useTranslation()
    const [isHovered, setIsHovered] = useState(false)
    const [tooltipPos, setTooltipPos] = useState({ top: 0, left: 0 })
    const cellRef = useRef<HTMLDivElement>(null)

    const handleMouseEnter = useCallback(() => {
        if (cellRef.current) {
            const rect = cellRef.current.getBoundingClientRect()
            setTooltipPos({
                top: rect.top + rect.height / 2,
                left: rect.right + 8,
            })
        }
        setIsHovered(true)
    }, [])

    const handleMouseLeave = useCallback(() => {
        setIsHovered(false)
    }, [])

    const referenceEntries = useMemo<[string, unknown][]>(() => {
        const raw = limit.referenceid ?? limit.reference
        if (!raw) return []
        try {
            const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
            return Object.entries(parsed as Record<string, unknown>).filter(
                ([, v]) => v !== null && v !== undefined
            )
        } catch {
            return []
        }
    }, [limit.referenceid, limit.reference])

    // Determine primary display
    const getPrimaryScope = () => {
        if (limit.policyid)
            return {
                label: t('finance.limits.scope.policy', 'Policy'),
                value: limit.policyid,
            }
        if (limit.productid)
            return {
                label: t('finance.limits.scope.product', 'Product'),
                value: limit.productid,
            }
        if (limit.lob && limit.sublob)
            return { label: limit.lob, value: limit.sublob }
        if (limit.lob)
            return {
                label: t('finance.limits.scope.lob', 'LOB'),
                value: limit.lob,
            }
        if (referenceEntries.length > 0)
            return {
                label: referenceEntries[0][0],
                value: String(referenceEntries[0][1]),
            }
        return {
            label: t('finance.limits.scope.all', 'All'),
            value: t('finance.limits.scope.allScopes', 'All Scopes'),
        }
    }

    const primary = getPrimaryScope()
    const hasDetails =
        limit.lob ||
        limit.sublob ||
        limit.productid ||
        limit.policyid ||
        referenceEntries.length > 0

    // Count additional scope items (standard fields + reference entries)
    const scopeCount =
        [limit.lob, limit.sublob, limit.productid, limit.policyid].filter(
            Boolean
        ).length + referenceEntries.length

    return (
        <>
            <div
                ref={cellRef}
                className="flex items-center gap-1.5 cursor-default"
                onMouseEnter={hasDetails ? handleMouseEnter : undefined}
                onMouseLeave={hasDetails ? handleMouseLeave : undefined}
            >
                <span
                    className={clsx(
                        'text-sm font-medium transition-colors',
                        isHovered
                            ? 'text-primary-600 dark:text-primary-400'
                            : 'text-slate-800 dark:text-slate-100'
                    )}
                >
                    {primary.label}: {primary.value}
                </span>
                {scopeCount > 1 && (
                    <span
                        className={clsx(
                            'text-2xs font-medium px-1.5 py-0.5 rounded-full transition-colors',
                            isHovered
                                ? 'bg-primary-100 dark:bg-slate-600 text-primary-600 dark:text-primary-400'
                                : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                        )}
                    >
                        +{scopeCount - 1}
                    </span>
                )}
            </div>

            {/* Portal tooltip */}
            {hasDetails &&
                isHovered &&
                createPortal(
                    <div
                        className="fixed z-[9999] pointer-events-none"
                        style={{
                            top: tooltipPos.top,
                            left: tooltipPos.left,
                            transform: 'translateY(-50%)',
                        }}
                    >
                        <div className="bg-slate-900 dark:bg-slate-700 text-white rounded-lg shadow-xl p-2.5 min-w-[160px] text-xs whitespace-nowrap">
                            <div className="absolute right-full top-1/2 -translate-y-1/2 w-0 h-0 border-t-[6px] border-t-transparent border-b-[6px] border-b-transparent border-r-[6px] border-r-slate-900 dark:border-r-slate-700" />
                            <div className="space-y-1.5">
                                {limit.lob && (
                                    <div className="flex flex-col">
                                        <span className="text-slate-400 dark:text-slate-300 text-2xs uppercase tracking-wider">
                                            {t(
                                                'finance.limits.scope.lob',
                                                'LINE OF BUSINESS'
                                            )}
                                        </span>
                                        <span className="font-mono font-medium">
                                            {limit.lob}
                                        </span>
                                    </div>
                                )}
                                {limit.sublob && (
                                    <div className="flex flex-col">
                                        <span className="text-slate-400 dark:text-slate-300 text-2xs uppercase tracking-wider">
                                            {t(
                                                'finance.limits.scope.sublob',
                                                'SUB-LOB'
                                            )}
                                        </span>
                                        <span className="font-mono font-medium">
                                            {limit.sublob}
                                        </span>
                                    </div>
                                )}
                                {limit.productid && (
                                    <div className="flex flex-col">
                                        <span className="text-slate-400 dark:text-slate-300 text-2xs uppercase tracking-wider">
                                            {t(
                                                'finance.limits.scope.product',
                                                'PRODUCT ID'
                                            )}
                                        </span>
                                        <span className="font-mono font-medium">
                                            {limit.productid}
                                        </span>
                                    </div>
                                )}
                                {limit.policyid && (
                                    <div className="flex flex-col">
                                        <span className="text-slate-400 dark:text-slate-300 text-2xs uppercase tracking-wider">
                                            {t(
                                                'finance.limits.scope.policy',
                                                'POLICY ID'
                                            )}
                                        </span>
                                        <span className="font-mono font-medium">
                                            {limit.policyid}
                                        </span>
                                    </div>
                                )}
                                {referenceEntries.length > 0 && (
                                    <>
                                        {(limit.lob ||
                                            limit.sublob ||
                                            limit.productid ||
                                            limit.policyid) && (
                                            <div className="border-t border-slate-700 dark:border-slate-500 my-1" />
                                        )}
                                        {referenceEntries.map(([key, val]) => (
                                            <div
                                                key={key}
                                                className="flex flex-col"
                                            >
                                                <span className="text-slate-400 dark:text-slate-300 text-2xs uppercase tracking-wider">
                                                    {key}
                                                </span>
                                                <span className="font-mono font-medium">
                                                    {String(val)}
                                                </span>
                                            </div>
                                        ))}
                                    </>
                                )}
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </>
    )
}

// Extended type for table key
type LimitWithIndex = FinancialAccountLimit & { _idx: number } & Record<
        string,
        unknown
    >

const LimitsTable: React.FC<LimitsTableProps> = ({
    limits,
    onEdit,
    onDelete,
    onAdd,
    isLoading = false,
}) => {
    const { t } = useTranslation()
    const [searchTerm, setSearchTerm] = useState('')
    const [typeFilter, setTypeFilter] = useState<string>('ALL')
    const [isExporting, setIsExporting] = useState(false)
    const [isExportOpen, setIsExportOpen] = useState(false)

    // Get unique utilization types for filter
    const utilizationTypes = useMemo(() => {
        const types = new Set<string>()
        limits.forEach((limit) => {
            if (limit.limitutilisationtype) {
                types.add(limit.limitutilisationtype)
            }
        })
        return Array.from(types).sort()
    }, [limits])

    // Filter limits and add index
    const filteredLimits = useMemo(() => {
        let filtered = limits.map((limit, idx) => ({ ...limit, _idx: idx }))

        // Apply type filter
        if (typeFilter !== 'ALL') {
            filtered = filtered.filter(
                (limit) => limit.limitutilisationtype === typeFilter
            )
        }

        // Apply search filter
        if (searchTerm.trim()) {
            const term = searchTerm.toLowerCase()
            filtered = filtered.filter((limit) => {
                if (limit.lob?.toLowerCase().includes(term)) return true
                if (limit.sublob?.toLowerCase().includes(term)) return true
                if (
                    limit.productid != null &&
                    String(limit.productid).toLowerCase().includes(term)
                )
                    return true
                if (limit.policyid?.toLowerCase().includes(term)) return true
                if (limit.financialaccountlimitno?.toLowerCase().includes(term))
                    return true
                return false
            })
        }

        return filtered
    }, [limits, searchTerm, typeFilter])

    // Export handler for limits
    const handleExport = useCallback(
        async (format: 'csv' | 'excel') => {
            setIsExporting(true)
            try {
                const exportData = filteredLimits.map((limit) => ({
                    limitId: limit.financialaccountlimitno,
                    limitAmount: limit.limitamount,
                    balanceAmount: limit.balanceamount,
                    utilizationType: limit.limitutilisationtype,
                    startDate: limit.startdate,
                    endDate: limit.enddate,
                    lob: limit.lob,
                    subLob: limit.sublob,
                    productId: limit.productid,
                    policyId: limit.policyid,
                    status: limit.status,
                    currency: limit.currencycode,
                }))

                const columns = [
                    {
                        key: 'limitId' as const,
                        header: t('finance.limits.limitId', 'Limit ID'),
                    },
                    {
                        key: 'limitAmount' as const,
                        header: t('finance.limits.limitAmount', 'Limit Amount'),
                    },
                    {
                        key: 'balanceAmount' as const,
                        header: t('finance.limits.balanceAmount', 'Balance'),
                    },
                    {
                        key: 'utilizationType' as const,
                        header: t('finance.limits.utilizationType', 'Type'),
                    },
                    {
                        key: 'startDate' as const,
                        header: t('finance.limits.startDate', 'Start Date'),
                    },
                    {
                        key: 'endDate' as const,
                        header: t('finance.limits.endDate', 'End Date'),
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
                    filename: 'limits-export',
                    columns,
                    data: exportData,
                    sheetName: 'Limits',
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
        [filteredLimits, t]
    )

    // Get status display info
    const getStatusInfo = (status: string) => {
        switch (status) {
            case 'ACTV':
                return {
                    label: t('finance.instrumentStatuses.ACTV', 'Active'),
                    variant: 'success' as const,
                }
            case 'INACTV':
                return {
                    label: t('finance.instrumentStatuses.INACTV', 'Inactive'),
                    variant: 'default' as const,
                }
            case 'CLSD':
                return {
                    label: t('finance.instrumentStatuses.CLSD', 'Closed'),
                    variant: 'danger' as const,
                }
            default:
                return { label: status, variant: 'default' as const }
        }
    }

    // Table columns - matches BlocksTable style
    const columns: Column<LimitWithIndex>[] = useMemo(
        () => [
            {
                key: 'financialaccountlimitno',
                header: t('finance.limits.limitId', 'Limit ID'),
                sortable: true,
                render: (limit) => (
                    <IdCell
                        id={limit.financialaccountlimitno || '-'}
                        truncateToLast={8}
                        copyable
                    />
                ),
            },
            {
                key: 'limitamount',
                header: t('finance.limits.limitAmount', 'Limit Amount'),
                sortable: true,
                render: (limit) => (
                    <AmountCell
                        amount={limit.limitamount}
                        currency={limit.currencycode}
                        bold
                    />
                ),
            },
            {
                key: 'limitutilisationtype',
                header: t('finance.limits.utilizationType', 'Type'),
                width: '140px',
                render: (limit) => {
                    const Icon = getLimitTypeIcon(limit.limitutilisationtype)
                    return (
                        <span
                            className={clsx(
                                'inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-semibold',
                                getLimitTypeStyle(limit.limitutilisationtype)
                            )}
                        >
                            <Icon className="w-3.5 h-3.5" />
                            {t(
                                `finance.limits.utilisationTypes.${limit.limitutilisationtype}`,
                                limit.limitutilisationtype
                            )}
                        </span>
                    )
                },
            },
            {
                key: 'balanceamount',
                header: t('finance.limits.balanceAmount', 'Balance'),
                hideOnMobile: true,
                render: (limit) =>
                    limit.balanceamount != null ? (
                        <AmountCell
                            amount={limit.balanceamount}
                            currency={limit.currencycode}
                            variant="balance"
                        />
                    ) : (
                        <span className="text-sm text-slate-300 dark:text-slate-600">
                            -
                        </span>
                    ),
            },
            {
                key: 'startdate',
                header: t('finance.limits.period', 'Period'),
                hideOnMobile: true,
                render: (limit) => (
                    <div className="flex flex-col gap-0.5">
                        <DateCell date={limit.startdate} format="short" />
                        {limit.enddate && (
                            <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                →{' '}
                                <DateCell date={limit.enddate} format="short" />
                            </span>
                        )}
                    </div>
                ),
            },
            {
                key: 'scope',
                header: t('finance.limits.appliedTo', 'Applied To'),
                hideOnMobile: true,
                render: (limit) => <ScopeCell limit={limit} />,
            },
            {
                key: 'status',
                header: t('common.status', 'Status'),
                width: '100px',
                hideOnMobile: true,
                render: (limit) => {
                    const statusInfo = limit.status
                        ? getStatusInfo(limit.status)
                        : { label: '-', variant: 'default' as const }
                    return (
                        <StatusBadge
                            status={limit.status}
                            label={statusInfo.label}
                            variant={statusInfo.variant}
                        />
                    )
                },
            },
            ...(onEdit || onDelete
                ? [
                      {
                          key: 'actions' as const,
                          header: t('common.actions', 'Actions'),
                          align: 'right' as const,
                          width: '90px',
                          render: (limit: LimitWithIndex) => (
                              <div className="flex items-center justify-end gap-1">
                                  {onEdit && (
                                      <button
                                          onClick={() => onEdit(limit)}
                                          className="p-1.5 hover:bg-primary-50 dark:hover:bg-slate-700 rounded-lg text-primary-600 dark:text-primary-400 transition-colors"
                                          title={t('common.edit', 'Edit')}
                                      >
                                          <Edit2 className="w-4 h-4" />
                                      </button>
                                  )}
                                  {onDelete &&
                                      limit.financialaccountlimitno && (
                                          <button
                                              onClick={() =>
                                                  onDelete(
                                                      limit.financialaccountlimitno!
                                                  )
                                              }
                                              className="p-1.5 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg text-rose-600 dark:text-rose-400 transition-colors"
                                              title={t(
                                                  'common.delete',
                                                  'Delete'
                                              )}
                                          >
                                              <Trash2 className="w-4 h-4" />
                                          </button>
                                      )}
                              </div>
                          ),
                      },
                  ]
                : []),
        ],
        [t, onEdit, onDelete]
    )

    // Mobile card render
    const mobileCardRender = useCallback(
        ({ item }: { item: LimitWithIndex }) => {
            const Icon = getLimitTypeIcon(item.limitutilisationtype)
            const statusInfo = item.status
                ? getStatusInfo(item.status)
                : { label: '-', variant: 'default' as const }
            return (
                <MobileListCard
                    id={item.financialaccountlimitno || `limit-${item._idx}`}
                    typeBadge={
                        <span
                            className={clsx(
                                'inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-semibold',
                                getLimitTypeStyle(item.limitutilisationtype)
                            )}
                        >
                            <Icon className="w-3 h-3" />
                            {t(
                                `finance.limits.utilisationTypes.${item.limitutilisationtype}`,
                                item.limitutilisationtype
                            )}
                        </span>
                    }
                    statusBadge={
                        <StatusBadge
                            status={item.status}
                            label={statusInfo.label}
                            variant={statusInfo.variant}
                        />
                    }
                    amount={
                        <span className="font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
                            {formatCurrencyByCode(
                                item.limitamount,
                                item.currencycode
                            )}
                        </span>
                    }
                    secondaryAmount={
                        item.balanceamount != null ? (
                            <span className="text-slate-600 dark:text-slate-400">
                                {t('finance.limits.balance', 'Bal')}:{' '}
                                {formatCurrencyByCode(
                                    item.balanceamount,
                                    item.currencycode
                                )}
                            </span>
                        ) : undefined
                    }
                    actions={
                        onEdit || onDelete ? (
                            <div className="flex items-center gap-2">
                                {onEdit && (
                                    <button
                                        onClick={() => onEdit(item)}
                                        className="p-2 bg-primary-50 dark:bg-slate-700 hover:bg-primary-100 dark:hover:bg-slate-600 text-primary-600 dark:text-primary-400 rounded-lg transition-colors"
                                    >
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                )}
                                {onDelete && item.financialaccountlimitno && (
                                    <button
                                        onClick={() =>
                                            onDelete(
                                                item.financialaccountlimitno!
                                            )
                                        }
                                        className="p-2 bg-rose-50 dark:bg-slate-700 hover:bg-rose-100 dark:hover:bg-slate-600 text-rose-600 dark:text-rose-400 rounded-lg transition-colors"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        ) : undefined
                    }
                />
            )
        },
        [t, onEdit, onDelete]
    )

    // Empty state - show Add button here as primary CTA
    if (!isLoading && (!limits || limits.length === 0)) {
        return (
            <div className="flex flex-col items-center justify-center py-16 px-4">
                <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                    <Shield className="w-8 h-8 text-slate-400 dark:text-slate-500" />
                </div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400 text-center">
                    {t('finance.limits.noLimits', 'No limits configured')}
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 text-center max-w-xs">
                    {t(
                        'finance.limits.emptyStateMessage',
                        'Set up limits to control transaction amounts and track usage'
                    )}
                </p>
                {onAdd && (
                    <button
                        onClick={onAdd}
                        className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-sm font-medium transition-colors shadow-xs"
                    >
                        <Plus className="w-4 h-4" />
                        {t('finance.limits.addLimit', 'Add Limit')}
                    </button>
                )}
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {/* Header with Search & Filters - compact style */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
                <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-primary-500" />
                    <div>
                        <span className="text-base font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                            {t(
                                'finance.limits.configuredLimits',
                                'Configured Limits'
                            )}
                        </span>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            <span className="font-semibold text-primary-600 dark:text-primary-400 tabular-nums">
                                {filteredLimits.length}
                            </span>{' '}
                            {filteredLimits.length === 1
                                ? t('finance.limits.limit', 'limit')
                                : t('finance.limits.limits', 'limits')}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {/* Type Filter */}
                    {utilizationTypes.length > 1 && (
                        <Select
                            value={typeFilter}
                            onChange={(val) => setTypeFilter(val as string)}
                            options={[
                                {
                                    value: 'ALL',
                                    label: t('common.allTypes', 'All Types'),
                                },
                                ...utilizationTypes.map((type) => ({
                                    value: type,
                                    label: t(
                                        `finance.limits.utilisationTypes.${type}`,
                                        type
                                    ),
                                })),
                            ]}
                            size="sm"
                            placeholder={t('common.allTypes', 'All Types')}
                        />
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
                        wrapperClassName="w-36 sm:w-44"
                    />

                    {/* Export Dropdown */}
                    {filteredLimits.length > 0 && (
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
                    {onAdd && limits.length > 0 && (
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

            {/* Table */}
            {filteredLimits.length === 0 &&
            (searchTerm || typeFilter !== 'ALL') ? (
                <div className="flex flex-col items-center justify-center py-12 px-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <Search className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-3" />
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t('common.noResultsFound', 'No results found')}
                    </p>
                    <button
                        type="button"
                        onClick={() => {
                            setSearchTerm('')
                            setTypeFilter('ALL')
                        }}
                        className="mt-2 text-xs text-primary-600 dark:text-primary-400 hover:underline"
                    >
                        {t('common.clearFilters', 'Clear filters')}
                    </button>
                </div>
            ) : (
                <div className="overflow-x-hidden">
                    <Table<LimitWithIndex>
                        columns={columns}
                        data={filteredLimits}
                        keyField="_idx"
                        loading={isLoading}
                        size="sm"
                        hoverable
                        emptyMessage={t(
                            'finance.limits.noLimits',
                            'No limits configured'
                        )}
                        mobileCardRender={mobileCardRender}
                    />
                </div>
            )}
        </div>
    )
}

export default LimitsTable
