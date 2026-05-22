import React, { useMemo, useState, useCallback } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import {
    Waypoints,
    Search,
    X,
    Link2,
    User,
    Calendar,
    CheckCircle,
    Clock,
    XCircle,
    Wallet,
    ArrowRight,
    RefreshCw,
    Unlink,
    Ban,
    Loader2,
    FlaskConical,
    Zap,
} from 'lucide-react'
import { formatCurrency } from '@/constants/currency'
import { Select, Input } from '@/components/ui/form-inputs'
import { parseJsonString, formatRefKey } from './utils/referenceUtils'
import { exportToCsv, exportToExcel } from '@/utils/exportUtils'
import { ExportDropdown } from '@/components/ui/ExportDropdown'

// Generic mapping entry
export interface MappingEntry {
    receiptmappingid?: number
    purpose?: string
    referenceid?: string
    currencycode?: string
    allotedamount?: number
    utilizedamount?: number
    refundedamount?: number
    balanceamount?: number
    status?: string
    effectivedate?: string
    customerdetails?: string
}

/** Config for allowed utilisation: { receiptType: { status: [purposes] } } */
type AllowedStatusesForUtilisation = Record<string, Record<string, string[]>>

interface MappingsTabProps {
    mappings?: MappingEntry[]
    loading?: boolean
    receiptId?: string
    /** Receipt instrument code (CHEQ, DD, NEFT, etc.) */
    receiptInstrument?: string
    /** Current receipt status (RLSD, ACPT, etc.) */
    receiptStatus?: string
    onUnmap?: (mapping: MappingEntry) => Promise<void>
    onCancel?: (mapping: MappingEntry) => Promise<void>
    onUtilise?: (mapping: MappingEntry) => Promise<void>
    /** List of non-policy purposes that can be unmapped/cancelled */
    nonPolicyPurposes?: string[]
    /** List of policy purposes that can be utilised (in test mode) */
    policyPurposes?: string[]
    /** Config for allowed utilisation by receipt type and status */
    allowedStatusesForUtilisation?: AllowedStatusesForUtilisation
    /** Admin users can unmap/cancel all purposes including policy */
    isAdmin?: boolean
}

// Purpose badge colors and labels - RECEIPTPURPOSE values
const getPurposeStyle = (purpose: string) => {
    const purposeUpper = purpose?.toUpperCase() || ''
    switch (purposeUpper) {
        // New Business
        case 'NWBS':
            return {
                bg: 'bg-primary-50 dark:bg-slate-700',
                text: 'text-primary-700 dark:text-primary-400',
                label: 'New Business',
            }
        // Renewal
        case 'RNWL':
            return {
                bg: 'bg-emerald-50 dark:bg-slate-700',
                text: 'text-emerald-700 dark:text-emerald-400',
                label: 'Renewal',
            }
        // Endorsement
        case 'ENDR':
            return {
                bg: 'bg-blue-50 dark:bg-slate-700',
                text: 'text-blue-700 dark:text-blue-400',
                label: 'Endorsement',
            }
        // Cash Deposit
        case 'CHDP':
            return {
                bg: 'bg-amber-50 dark:bg-slate-700',
                text: 'text-amber-700 dark:text-amber-400',
                label: 'Cash Deposit',
            }
        // Bank Guarantee
        case 'BKGT':
            return {
                bg: 'bg-teal-50 dark:bg-slate-700',
                text: 'text-teal-700 dark:text-teal-400',
                label: 'Bank Guarantee',
            }
        // Credit Line
        case 'CRLN':
            return {
                bg: 'bg-cyan-50 dark:bg-slate-700',
                text: 'text-cyan-700 dark:text-cyan-400',
                label: 'Credit Line',
            }
        // Refund
        case 'REFU':
        case 'RFND':
            return {
                bg: 'bg-amber-50 dark:bg-slate-700',
                text: 'text-amber-700 dark:text-amber-400',
                label: 'Refund',
            }
        // Reinsurance
        case 'REIN':
            return {
                bg: 'bg-purple-50 dark:bg-slate-700',
                text: 'text-purple-700 dark:text-purple-400',
                label: 'Reinsurance',
            }
        // Orphan Receipt
        case 'ORPH':
            return {
                bg: 'bg-slate-100 dark:bg-slate-700',
                text: 'text-slate-600 dark:text-slate-300',
                label: 'Orphan Receipt',
            }
        default:
            return {
                bg: 'bg-slate-100 dark:bg-slate-800',
                text: 'text-slate-700 dark:text-slate-300',
                label: purpose || 'Other',
            }
    }
}

// Status styling - RECEIPTMAPPINGSTATUS: CNCL (Cancel), ACTV (Active), INACTV (Inactive)
const getStatusStyle = (status: string) => {
    const statusUpper = status?.toUpperCase() || ''
    switch (statusUpper) {
        case 'ACTV':
        case 'ACTIVE':
            return {
                icon: CheckCircle,
                bg: 'bg-emerald-50 dark:bg-slate-700',
                text: 'text-emerald-600 dark:text-emerald-400',
                label: 'Active',
            }
        case 'INACTV':
        case 'INACTIVE':
            return {
                icon: Clock,
                bg: 'bg-slate-100 dark:bg-slate-800',
                text: 'text-slate-500 dark:text-slate-400',
                label: 'Inactive',
            }
        case 'CNCL':
        case 'CANCEL':
        case 'CANCELLED':
            return {
                icon: XCircle,
                bg: 'bg-rose-50 dark:bg-slate-700',
                text: 'text-rose-600 dark:text-rose-400',
                label: 'Cancelled',
            }
        case 'PEND':
        case 'PENDING':
            return {
                icon: Clock,
                bg: 'bg-amber-50 dark:bg-slate-700',
                text: 'text-amber-600 dark:text-amber-400',
                label: 'Pending',
            }
        case 'CLSD':
        case 'CLOSED':
            return {
                icon: XCircle,
                bg: 'bg-slate-100 dark:bg-slate-800',
                text: 'text-slate-500 dark:text-slate-400',
                label: 'Closed',
            }
        case 'UTIL':
        case 'UTILIZED':
            return {
                icon: CheckCircle,
                bg: 'bg-primary-50 dark:bg-slate-700',
                text: 'text-primary-600 dark:text-primary-400',
                label: 'Utilized',
            }
        default:
            return {
                icon: Clock,
                bg: 'bg-slate-100 dark:bg-slate-800',
                text: 'text-slate-500 dark:text-slate-400',
                label: status || 'Unknown',
            }
    }
}

export const MappingsTab: React.FC<MappingsTabProps> = ({
    mappings = [],
    loading = false,
    receiptId,
    receiptInstrument,
    receiptStatus,
    onUnmap,
    onCancel,
    onUtilise,
    nonPolicyPurposes = [],
    policyPurposes = [],
    allowedStatusesForUtilisation,
    isAdmin = false,
}) => {
    const { t } = useTranslation()
    const [searchTerm, setSearchTerm] = useState('')
    const [statusFilter, setStatusFilter] = useState<string>('ALL')
    const [actionLoading, setActionLoading] = useState<number | null>(null)
    const [testModeEnabled, setTestModeEnabled] = useState(false)
    const [isExporting, setIsExporting] = useState(false)
    const [isExportOpen, setIsExportOpen] = useState(false)

    // Filter mappings (must be before handleExport which uses it)
    const filteredMappings = useMemo(() => {
        let filtered = [...mappings]

        // Apply status filter
        if (statusFilter !== 'ALL') {
            filtered = filtered.filter(
                (m) => m.status?.toUpperCase() === statusFilter
            )
        }

        // Apply search filter
        if (searchTerm.trim()) {
            const term = searchTerm.toLowerCase()
            filtered = filtered.filter((m) => {
                // Search in purpose
                if (m.purpose?.toLowerCase().includes(term)) return true
                // Search in reference
                const refData = parseJsonString(m.referenceid)
                if (
                    Object.values(refData).some((val) =>
                        String(val).toLowerCase().includes(term)
                    )
                )
                    return true
                // Search in customer details
                const custData = parseJsonString(m.customerdetails)
                if (
                    Object.values(custData).some((val) =>
                        String(val).toLowerCase().includes(term)
                    )
                )
                    return true
                return false
            })
        }

        return filtered
    }, [mappings, searchTerm, statusFilter])

    // Export handler for mappings
    const handleExport = useCallback(
        async (format: 'csv' | 'excel') => {
            setIsExporting(true)
            try {
                const exportData = filteredMappings.map((m) => {
                    const refData = parseJsonString(m.referenceid)
                    const custData = parseJsonString(m.customerdetails)
                    return {
                        mappingId: m.receiptmappingid,
                        purpose: m.purpose,
                        referenceId: Object.entries(refData)
                            .map(([k, v]) => `${k}: ${v}`)
                            .join(', '),
                        customer: Object.entries(custData)
                            .map(([k, v]) => `${k}: ${v}`)
                            .join(', '),
                        allotedAmount: m.allotedamount,
                        utilizedAmount: m.utilizedamount,
                        refundedAmount: m.refundedamount,
                        balanceAmount: m.balanceamount,
                        status: m.status,
                        effectiveDate: m.effectivedate,
                    }
                })

                const columns = [
                    {
                        key: 'mappingId' as const,
                        header: t('finance.mappingId', 'Mapping ID'),
                    },
                    {
                        key: 'purpose' as const,
                        header: t('finance.purpose', 'Purpose'),
                    },
                    {
                        key: 'referenceId' as const,
                        header: t('finance.reference', 'Reference'),
                    },
                    {
                        key: 'customer' as const,
                        header: t('finance.customer', 'Customer'),
                    },
                    {
                        key: 'allotedAmount' as const,
                        header: t('finance.alloted', 'Alloted'),
                    },
                    {
                        key: 'utilizedAmount' as const,
                        header: t('finance.utilized', 'Utilized'),
                    },
                    {
                        key: 'refundedAmount' as const,
                        header: t('finance.refunded', 'Refunded'),
                    },
                    {
                        key: 'balanceAmount' as const,
                        header: t('finance.balanceAmount', 'Balance'),
                    },
                    {
                        key: 'status' as const,
                        header: t('common.status', 'Status'),
                    },
                    {
                        key: 'effectiveDate' as const,
                        header: t('finance.effectiveDate', 'Effective Date'),
                    },
                ]

                const options = {
                    filename: `mappings-${receiptId || 'export'}`,
                    columns,
                    data: exportData,
                    sheetName: 'Mappings',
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
        [filteredMappings, receiptId, t]
    )

    // Get unique statuses for filter
    const statuses = useMemo(() => {
        const statusSet = new Set<string>()
        mappings.forEach((m) => {
            if (m.status) statusSet.add(m.status.toUpperCase())
        })
        return Array.from(statusSet).sort()
    }, [mappings])

    // Calculate totals
    const totals = useMemo(() => {
        return filteredMappings.reduce(
            (acc, m) => ({
                alloted: acc.alloted + (m.allotedamount || 0),
                utilized: acc.utilized + (m.utilizedamount || 0),
                refunded: acc.refunded + (m.refundedamount || 0),
                balance: acc.balance + (m.balanceamount || 0),
            }),
            { alloted: 0, utilized: 0, refunded: 0, balance: 0 }
        )
    }, [filteredMappings])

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

    if (!mappings || mappings.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 px-4">
                <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                    <Waypoints className="w-8 h-8 text-slate-400 dark:text-slate-500" />
                </div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400 text-center">
                    {t('finance.noMappings', 'No mappings found')}
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                    {t(
                        'finance.noMappingsHint',
                        'Allocations will appear here when created'
                    )}
                </p>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {/* Header with Search & Filters */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
                <div className="flex items-center gap-2">
                    <Waypoints className="w-4 h-4 text-primary-500" />
                    <span className="text-base font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                        {t('finance.mappings', 'Mappings')}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {filteredMappings.length !== mappings.length
                            ? `${filteredMappings.length}/${mappings.length}`
                            : mappings.length}
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    {/* Admin Test Mode Toggle */}
                    {isAdmin && (
                        <button
                            type="button"
                            onClick={() => setTestModeEnabled(!testModeEnabled)}
                            className={clsx(
                                'inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors',
                                testModeEnabled
                                    ? 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800'
                                    : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                            )}
                            title={t(
                                'finance.testModeHint',
                                'Enable to allow unmap/cancel on policy mappings'
                            )}
                        >
                            <FlaskConical className="w-3.5 h-3.5" />
                            {t('finance.testMode', 'Test')}
                        </button>
                    )}

                    {/* Status Filter */}
                    {statuses.length > 1 && (
                        <Select
                            value={statusFilter}
                            onChange={(val) => setStatusFilter(val as string)}
                            options={[
                                {
                                    value: 'ALL',
                                    label: t('common.allStatus', 'All Status'),
                                },
                                ...statuses.map((status) => ({
                                    value: status,
                                    label: status,
                                })),
                            ]}
                            size="sm"
                            placeholder={t('common.allStatus', 'All Status')}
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
                    {filteredMappings.length > 0 && (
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
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 px-1">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 p-3">
                    <div className="flex items-center gap-2 mb-1.5">
                        <Wallet className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                            {t('finance.alloted', 'Alloted')}
                        </span>
                    </div>
                    <p className="text-base font-medium text-slate-800 dark:text-slate-100 tabular-nums">
                        {formatCurrency(totals.alloted)}
                    </p>
                </div>
                <div className="rounded-xl bg-primary-50 dark:bg-slate-800/50 border border-primary-100 dark:border-primary-700 p-3">
                    <div className="flex items-center gap-2 mb-1.5">
                        <ArrowRight className="w-3.5 h-3.5 text-primary-500" />
                        <span className="text-xs font-medium text-primary-600 dark:text-primary-400 uppercase tracking-wider">
                            {t('finance.utilized', 'Utilized')}
                        </span>
                    </div>
                    <p className="text-base font-medium text-primary-800 dark:text-primary-300 tabular-nums">
                        {formatCurrency(totals.utilized)}
                    </p>
                </div>
                <div className="rounded-xl bg-amber-50 dark:bg-slate-800/50 border border-amber-100 dark:border-amber-800 p-3">
                    <div className="flex items-center gap-2 mb-1.5">
                        <RefreshCw className="w-3.5 h-3.5 text-amber-500" />
                        <span className="text-xs font-medium text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                            {t('finance.refunded', 'Refunded')}
                        </span>
                    </div>
                    <p className="text-base font-medium text-amber-800 dark:text-amber-100 tabular-nums">
                        {formatCurrency(totals.refunded)}
                    </p>
                </div>
                <div className="rounded-xl bg-emerald-50 dark:bg-slate-800/50 border border-emerald-100 dark:border-emerald-800 p-3">
                    <div className="flex items-center gap-2 mb-1.5">
                        <Wallet className="w-3.5 h-3.5 text-emerald-500" />
                        <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                            {t('finance.balanceAmount', 'Balance')}
                        </span>
                    </div>
                    <p className="text-base font-medium text-emerald-800 dark:text-emerald-100 tabular-nums">
                        {formatCurrency(totals.balance)}
                    </p>
                </div>
            </div>

            {/* Mapping Cards */}
            <div className="space-y-2">
                {filteredMappings.length === 0 &&
                (searchTerm || statusFilter !== 'ALL') ? (
                    <div className="flex flex-col items-center justify-center py-12 px-4">
                        <Search className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-3" />
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t('common.noResultsFound', 'No results found')}
                        </p>
                        <button
                            type="button"
                            onClick={() => {
                                setSearchTerm('')
                                setStatusFilter('ALL')
                            }}
                            className="mt-2 text-xs text-primary-600 dark:text-primary-400 hover:underline"
                        >
                            {t('common.clearFilters', 'Clear filters')}
                        </button>
                    </div>
                ) : (
                    filteredMappings.map((mapping, idx) => {
                        const purposeStyle = getPurposeStyle(
                            mapping.purpose || ''
                        )
                        const statusStyle = getStatusStyle(mapping.status || '')
                        const StatusIcon = statusStyle.icon
                        const refData = parseJsonString(mapping.referenceid)
                        const custData = parseJsonString(
                            mapping.customerdetails
                        )
                        const hasRef = Object.keys(refData).length > 0
                        const hasCust = Object.keys(custData).length > 0

                        return (
                            <div
                                key={mapping.receiptmappingid || idx}
                                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                            >
                                <div className="p-4">
                                    {/* Header: Purpose, Status, Date */}
                                    <div className="flex items-center justify-between gap-3 mb-3">
                                        <div className="flex items-center gap-2 min-w-0">
                                            {/* Purpose Badge */}
                                            <span
                                                className={clsx(
                                                    'px-2.5 py-1 rounded-lg text-xs font-semibold',
                                                    purposeStyle.bg,
                                                    purposeStyle.text
                                                )}
                                            >
                                                {purposeStyle.label}
                                            </span>

                                            {/* Status */}
                                            <span
                                                className={clsx(
                                                    'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium',
                                                    statusStyle.bg,
                                                    statusStyle.text
                                                )}
                                            >
                                                <StatusIcon className="w-3 h-3" />
                                                {statusStyle.label}
                                            </span>
                                        </div>

                                        {/* Date */}
                                        {mapping.effectivedate && (
                                            <div className="flex items-center gap-1.5 text-slate-400 dark:text-slate-500 shrink-0">
                                                <Calendar className="w-3.5 h-3.5" />
                                                <span className="text-xs font-medium">
                                                    {new Date(
                                                        mapping.effectivedate
                                                    ).toLocaleDateString(
                                                        'en-IN',
                                                        {
                                                            day: '2-digit',
                                                            month: 'short',
                                                            year: 'numeric',
                                                        }
                                                    )}
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Reference & Customer Info */}
                                    {(hasRef || hasCust) && (
                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mb-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                                            {hasRef && (
                                                <div className="flex items-center gap-1.5">
                                                    <Link2 className="w-3 h-3 text-slate-400 shrink-0" />
                                                    <div className="flex items-center gap-2 text-xs">
                                                        {Object.entries(refData)
                                                            .filter(
                                                                ([, val]) =>
                                                                    val != null
                                                            )
                                                            .map(
                                                                ([
                                                                    key,
                                                                    val,
                                                                ]) => (
                                                                    <span
                                                                        key={
                                                                            key
                                                                        }
                                                                        className="inline-flex items-center gap-1"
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
                                                                    </span>
                                                                )
                                                            )}
                                                    </div>
                                                </div>
                                            )}
                                            {hasCust && (
                                                <div className="flex items-center gap-1.5">
                                                    <User className="w-3 h-3 text-slate-400 shrink-0" />
                                                    <div className="flex items-center gap-2 text-xs">
                                                        {Object.entries(
                                                            custData
                                                        )
                                                            .filter(
                                                                ([, val]) =>
                                                                    val != null
                                                            )
                                                            .map(
                                                                ([
                                                                    key,
                                                                    val,
                                                                ]) => (
                                                                    <span
                                                                        key={
                                                                            key
                                                                        }
                                                                        className="inline-flex items-center gap-1"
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
                                                                    </span>
                                                                )
                                                            )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Amount Breakdown with inline action */}
                                    {(() => {
                                        // Calculate action availability
                                        const purposeUpper =
                                            mapping.purpose?.toUpperCase() || ''
                                        const isNonPolicyPurpose =
                                            nonPolicyPurposes
                                                .map((p) => p.toUpperCase())
                                                .includes(purposeUpper)
                                        const isPolicyPurpose = policyPurposes
                                            .map((p) => p.toUpperCase())
                                            .includes(purposeUpper)
                                        const canPerformActions =
                                            (isAdmin && testModeEnabled) ||
                                            isNonPolicyPurpose
                                        const isActive =
                                            mapping.status?.toUpperCase() ===
                                            'ACTV'
                                        const alloted =
                                            mapping.allotedamount || 0
                                        const balance =
                                            mapping.balanceamount || 0
                                        const isFullyUnused =
                                            alloted === balance
                                        const hasBalance = balance > 0
                                        const isLoading =
                                            actionLoading ===
                                            mapping.receiptmappingid
                                        const showAction =
                                            receiptId &&
                                            isActive &&
                                            (onUnmap || onCancel) &&
                                            canPerformActions

                                        // Utilise: policy purpose + test mode + config allows
                                        const instrumentUpper =
                                            receiptInstrument?.toUpperCase() ||
                                            ''
                                        const receiptStatusUpper =
                                            receiptStatus?.toUpperCase() || ''
                                        const allowedPurposes =
                                            allowedStatusesForUtilisation?.[
                                                instrumentUpper
                                            ]?.[receiptStatusUpper] || []
                                        const isAllowedByConfig =
                                            allowedPurposes
                                                .map((p) => p.toUpperCase())
                                                .includes(purposeUpper)
                                        // Show utilise if: policy purpose + test mode + config allows + has balance
                                        const showUtilise =
                                            receiptId &&
                                            isActive &&
                                            hasBalance &&
                                            onUtilise &&
                                            isPolicyPurpose &&
                                            isAdmin &&
                                            testModeEnabled &&
                                            isAllowedByConfig

                                        const hasActions =
                                            showAction || showUtilise

                                        return (
                                            <div className="space-y-3">
                                                {/* Amount Breakdown Grid */}
                                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                                    <div>
                                                        <span className="text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
                                                            {t(
                                                                'finance.alloted',
                                                                'Alloted'
                                                            )}
                                                        </span>
                                                        <span className="text-base font-medium text-slate-800 dark:text-slate-100 tabular-nums">
                                                            {formatCurrency(
                                                                alloted
                                                            )}
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <span className="text-xs font-medium text-primary-500 dark:text-primary-400 uppercase tracking-wider block mb-1">
                                                            {t(
                                                                'finance.utilized',
                                                                'Utilized'
                                                            )}
                                                        </span>
                                                        <span className="text-base font-medium text-primary-800 dark:text-primary-100 tabular-nums">
                                                            {formatCurrency(
                                                                mapping.utilizedamount ||
                                                                    0
                                                            )}
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <span className="text-xs font-medium text-amber-500 dark:text-amber-400 uppercase tracking-wider block mb-1">
                                                            {t(
                                                                'finance.refunded',
                                                                'Refunded'
                                                            )}
                                                        </span>
                                                        <span className="text-base font-medium text-amber-800 dark:text-amber-100 tabular-nums">
                                                            {formatCurrency(
                                                                mapping.refundedamount ||
                                                                    0
                                                            )}
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <span className="text-xs font-medium text-emerald-500 dark:text-emerald-400 uppercase tracking-wider block mb-1">
                                                            {t(
                                                                'finance.balanceAmount',
                                                                'Balance'
                                                            )}
                                                        </span>
                                                        <span className="text-base font-medium text-emerald-800 dark:text-emerald-100 tabular-nums">
                                                            {formatCurrency(
                                                                balance
                                                            )}
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Action Buttons Row */}
                                                {hasActions && (
                                                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                                                        {/* Utilise button - policy purposes in test mode with balance */}
                                                        {showUtilise && (
                                                            <button
                                                                onClick={async () => {
                                                                    if (
                                                                        !mapping.receiptmappingid
                                                                    )
                                                                        return
                                                                    setActionLoading(
                                                                        mapping.receiptmappingid
                                                                    )
                                                                    try {
                                                                        await onUtilise(
                                                                            mapping
                                                                        )
                                                                    } finally {
                                                                        setActionLoading(
                                                                            null
                                                                        )
                                                                    }
                                                                }}
                                                                disabled={
                                                                    isLoading
                                                                }
                                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-linear-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white shadow-xs hover:shadow-md transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                                                            >
                                                                {isLoading ? (
                                                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                                ) : (
                                                                    <Zap className="w-3.5 h-3.5" />
                                                                )}
                                                                {t(
                                                                    'finance.utilise',
                                                                    'Utilise'
                                                                )}
                                                            </button>
                                                        )}
                                                        {/* Unmap/Cancel buttons - non-policy or admin test mode */}
                                                        {showAction && (
                                                            <>
                                                                {isFullyUnused &&
                                                                onUnmap ? (
                                                                    <button
                                                                        onClick={async () => {
                                                                            if (
                                                                                !mapping.receiptmappingid
                                                                            )
                                                                                return
                                                                            setActionLoading(
                                                                                mapping.receiptmappingid
                                                                            )
                                                                            try {
                                                                                await onUnmap(
                                                                                    mapping
                                                                                )
                                                                            } finally {
                                                                                setActionLoading(
                                                                                    null
                                                                                )
                                                                            }
                                                                        }}
                                                                        disabled={
                                                                            isLoading
                                                                        }
                                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-linear-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white shadow-xs hover:shadow-md transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                                                                    >
                                                                        {isLoading ? (
                                                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                                        ) : (
                                                                            <Unlink className="w-3.5 h-3.5" />
                                                                        )}
                                                                        {t(
                                                                            'finance.unmap',
                                                                            'Unmap'
                                                                        )}
                                                                    </button>
                                                                ) : !isFullyUnused &&
                                                                  onCancel ? (
                                                                    <button
                                                                        onClick={async () => {
                                                                            if (
                                                                                !mapping.receiptmappingid
                                                                            )
                                                                                return
                                                                            setActionLoading(
                                                                                mapping.receiptmappingid
                                                                            )
                                                                            try {
                                                                                await onCancel(
                                                                                    mapping
                                                                                )
                                                                            } finally {
                                                                                setActionLoading(
                                                                                    null
                                                                                )
                                                                            }
                                                                        }}
                                                                        disabled={
                                                                            isLoading
                                                                        }
                                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-linear-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white shadow-xs hover:shadow-md transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                                                                    >
                                                                        {isLoading ? (
                                                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                                        ) : (
                                                                            <Ban className="w-3.5 h-3.5" />
                                                                        )}
                                                                        {t(
                                                                            'finance.cancelMapping',
                                                                            'Cancel'
                                                                        )}
                                                                    </button>
                                                                ) : null}
                                                            </>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        )
                                    })()}
                                </div>
                            </div>
                        )
                    })
                )}
            </div>
        </div>
    )
}
