/**
 * LedgersPanel - Premium Ledger Master Configuration
 *
 * Design: Modern flat card grid layout - consistent with HousebankPanel
 * Features: Status badges, type icons, parent hierarchy, responsive grid
 */

import React, { useState, useMemo, useEffect } from 'react'
import { formatDisplayDate } from '@/constants/date'
import { useTranslation } from '@/context/LanguageContext'
import {
    BookOpen,
    Plus,
    Pencil,
    Trash2,
    Lock,
    Search,
    TrendingUp,
    TrendingDown,
    Wallet,
    Receipt,
    Tag,
    Hash,
    RefreshCw,
    Download,
    X,
    CheckCircle2,
    XCircle,
    GitBranch,
} from 'lucide-react'
import { clsx } from 'clsx'

import {
    Button,
    Modal,
    ConfirmModal,
    Badge,
    TabButton,
    Input,
} from '@/components/ui'

import { useFeedback } from '@/components/ui/feedback'
import { useLedgers, useSaveLedger, useDeleteLedger } from '@/hooks/queries'
import type { LedgerMaster } from '@/types/accountingConfig.types'
import { canModifyRow, sanitizeForApi } from '../helpers'
import { StatusToggle } from './StatusToggle'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ledgerSchema, type LedgerFormData } from '../schemas/ledger.schema'
import {
    RHFTextInput,
    RHFSelect,
    RHFTextarea,
} from '@/components/ui/form-inputs/rhf'

// Ledger type configuration with icons and colors
const LEDGER_TYPE_CONFIG: Record<
    string,
    {
        icon: React.ElementType
        label: string
        labelKey: string
        gradient: string
        bgClass: string
        textClass: string
    }
> = {
    ASST: {
        icon: Wallet,
        label: 'Asset',
        labelKey: 'accountingSetup.ledgers.typeAsset',
        gradient:
            'from-blue-100 to-blue-50 dark:from-blue-900/40 dark:to-blue-800/30',
        bgClass: 'bg-blue-50 dark:bg-blue-900/20',
        textClass: 'text-blue-700 dark:text-blue-400',
    },
    LBTY: {
        icon: TrendingDown,
        label: 'Liability',
        labelKey: 'accountingSetup.ledgers.typeLiability',
        gradient:
            'from-amber-100 to-amber-50 dark:from-amber-900/40 dark:to-amber-800/30',
        bgClass: 'bg-amber-50 dark:bg-amber-900/20',
        textClass: 'text-amber-700 dark:text-amber-400',
    },
    INCM: {
        icon: TrendingUp,
        label: 'Income',
        labelKey: 'accountingSetup.ledgers.typeIncome',
        gradient:
            'from-emerald-100 to-emerald-50 dark:from-emerald-900/40 dark:to-emerald-800/30',
        bgClass: 'bg-emerald-50 dark:bg-emerald-900/20',
        textClass: 'text-emerald-700 dark:text-emerald-400',
    },
    EXPN: {
        icon: Receipt,
        label: 'Expense',
        labelKey: 'accountingSetup.ledgers.typeExpense',
        gradient:
            'from-rose-100 to-rose-50 dark:from-rose-900/40 dark:to-rose-800/30',
        bgClass: 'bg-rose-50 dark:bg-rose-900/20',
        textClass: 'text-rose-700 dark:text-rose-400',
    },
}

// Status configuration - ACTV = Active, INACTV = Inactive (from GENERALSTATUS)
const STATUS_CONFIG: Record<
    string,
    {
        icon: React.ElementType
        label: string
        labelKey: string
        bgClass: string
        textClass: string
        dotClass: string
        gradient: string
    }
> = {
    ACTV: {
        icon: CheckCircle2,
        label: 'Active',
        labelKey: 'common.active',
        bgClass: 'bg-emerald-50 dark:bg-emerald-900/20',
        textClass: 'text-emerald-700 dark:text-emerald-400',
        dotClass: 'bg-emerald-500',
        gradient:
            'from-emerald-100 to-emerald-50 dark:from-emerald-900/40 dark:to-emerald-800/30',
    },
    INACTV: {
        icon: XCircle,
        label: 'Inactive',
        labelKey: 'common.inactive',
        bgClass: 'bg-slate-100 dark:bg-slate-700/30',
        textClass: 'text-slate-600 dark:text-slate-400',
        dotClass: 'bg-slate-400',
        gradient:
            'from-slate-100 to-slate-50 dark:from-slate-700/40 dark:to-slate-800/30',
    },
}

const LEDGER_STATUS_OPTIONS = [
    {
        value: 'ACTV',
        label: 'Active',
        labelKey: 'common.active',
        icon: CheckCircle2,
    },
    {
        value: 'INACTV',
        label: 'Inactive',
        labelKey: 'common.inactive',
        icon: XCircle,
    },
]

export const LedgersPanel: React.FC = () => {
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedback()
    const [showModal, setShowModal] = useState(false)
    const [editingLedger, setEditingLedger] = useState<LedgerMaster | null>(
        null
    )
    const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null)
    const [searchTerm, setSearchTerm] = useState('')
    const [filterType, setFilterType] = useState<string>('')
    const [filterStatus, setFilterStatus] = useState<string>('')

    const {
        data: ledgers = [],
        isLoading,
        isFetching,
        invalidate,
    } = useLedgers()
    const saveLedger = useSaveLedger()
    const deleteLedger = useDeleteLedger()

    // Stats
    const stats = useMemo(
        () => ({
            total: ledgers.length,
            active: ledgers.filter((l) => l.status === 'ACTV').length,
            inactive: ledgers.filter((l) => l.status === 'INACTV').length,
            byType: {
                ASST: ledgers.filter((l) => l.ledgertype === 'ASST').length,
                LBTY: ledgers.filter((l) => l.ledgertype === 'LBTY').length,
                INCM: ledgers.filter((l) => l.ledgertype === 'INCM').length,
                EXPN: ledgers.filter((l) => l.ledgertype === 'EXPN').length,
            },
        }),
        [ledgers]
    )

    const filteredLedgers = useMemo(() => {
        let result = ledgers
        if (searchTerm) {
            const search = searchTerm.toLowerCase()
            result = result.filter(
                (l) =>
                    l.ledgercode.toLowerCase().includes(search) ||
                    l.ledgername.toLowerCase().includes(search) ||
                    l.ledgershortcode?.toLowerCase().includes(search)
            )
        }
        if (filterType) {
            result = result.filter((l) => l.ledgertype === filterType)
        }
        if (filterStatus) {
            result = result.filter((l) => l.status === filterStatus)
        }
        return result
    }, [ledgers, searchTerm, filterType, filterStatus])

    const handleAdd = () => {
        setEditingLedger(null)
        setShowModal(true)
    }

    const handleEdit = (ledger: LedgerMaster) => {
        setEditingLedger(ledger)
        setShowModal(true)
    }

    const handleDelete = (ledger: LedgerMaster) => {
        if (!ledger.id || !canModifyRow(ledger)) return
        setDeleteConfirmId(ledger.id)
    }

    const confirmDelete = async () => {
        if (!deleteConfirmId) return
        try {
            await deleteLedger.mutateAsync(deleteConfirmId)
            showSuccess(
                t(
                    'accountingSetup.ledgers.deleteSuccess',
                    'Ledger deleted successfully'
                )
            )
        } catch {
            showError(
                t(
                    'accountingSetup.ledgers.deleteError',
                    'Failed to delete ledger'
                )
            )
        }
        setDeleteConfirmId(null)
    }

    const handleSave = async (data: Partial<LedgerMaster>) => {
        try {
            const isOverride = editingLedger && !canModifyRow(editingLedger)
            await saveLedger.mutateAsync(
                sanitizeForApi({
                    ...editingLedger,
                    id: isOverride ? undefined : editingLedger?.id,
                    ...data,
                })
            )
            setShowModal(false)
            showSuccess(
                t(
                    'accountingSetup.ledgers.saveSuccess',
                    'Ledger saved successfully'
                )
            )
        } catch {
            showError(
                t('accountingSetup.ledgers.saveError', 'Failed to save ledger')
            )
        }
    }

    const clearFilters = () => {
        setSearchTerm('')
        setFilterType('')
        setFilterStatus('')
    }

    const hasFilters = searchTerm || filterType || filterStatus

    // Get parent ledger name for display
    const getParentName = (parentCode?: string) => {
        if (!parentCode) return null
        const parent = ledgers.find((l) => l.ledgercode === parentCode)
        return parent?.ledgername || parentCode
    }

    if (isLoading) {
        return (
            <div className="space-y-4 p-2">
                {/* Loading skeleton for stats */}
                <div className="grid grid-cols-4 gap-3">
                    {[1, 2, 3, 4].map((i) => (
                        <div
                            key={i}
                            className="animate-pulse h-12 bg-slate-100 dark:bg-slate-700/50 rounded-xl"
                        />
                    ))}
                </div>
                {/* Loading skeleton for cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                        <div
                            key={i}
                            className="animate-pulse h-28 bg-slate-100 dark:bg-slate-700/50 rounded-xl"
                        />
                    ))}
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-2 animate-fade-in">
            {/* Combined Filter Bar with Inline Stats */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 px-3 py-2 bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 rounded-xl">
                {/* Left: Search */}
                <Input
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={t('common.search', 'Search...')}
                    size="sm"
                    leftIcon={<Search />}
                    wrapperClassName="w-36"
                />

                {/* Center: Count + Status Filter Pills */}
                <div className="flex items-center gap-3 flex-1 justify-center">
                    <span className="text-xs font-body text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {filteredLedgers.length}
                        </span>
                        /{ledgers.length}
                    </span>
                    {/* Status Filter Pills - Active first, then Inactive */}
                    <div className="hidden sm:flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-700/50 rounded-lg">
                        <button
                            type="button"
                            onClick={() =>
                                setFilterStatus(
                                    filterStatus === 'ACTV' ? '' : 'ACTV'
                                )
                            }
                            className={clsx(
                                'flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-all',
                                filterStatus === 'ACTV'
                                    ? 'bg-emerald-500 text-white shadow-xs'
                                    : 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/30'
                            )}
                        >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{stats.active}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                setFilterStatus(
                                    filterStatus === 'INACTV' ? '' : 'INACTV'
                                )
                            }
                            className={clsx(
                                'flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-all',
                                filterStatus === 'INACTV'
                                    ? 'bg-slate-500 text-white shadow-xs'
                                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600'
                            )}
                        >
                            <XCircle className="w-3 h-3" />
                            <span>{stats.inactive}</span>
                        </button>
                    </div>
                </div>

                {/* Right: Actions + Add Button */}
                <div className="flex items-center gap-1 justify-end">
                    {hasFilters && (
                        <button
                            type="button"
                            onClick={clearFilters}
                            className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-md transition-colors"
                            title={t('common.clearFilters', 'Clear Filters')}
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => invalidate()}
                        disabled={isFetching}
                        className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-slate-600 rounded-md transition-colors disabled:opacity-50"
                        title={t('common.refresh', 'Refresh')}
                    >
                        <RefreshCw
                            className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`}
                        />
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            const csv = [
                                [
                                    'Code',
                                    'Name',
                                    'Type',
                                    'Short Code',
                                    'Acc. Ledger Code',
                                    'Parent',
                                    'Status',
                                ].join(','),
                                ...filteredLedgers.map((l) =>
                                    [
                                        l.ledgercode,
                                        `"${l.ledgername}"`,
                                        l.ledgertype || '',
                                        l.ledgershortcode || '',
                                        l.accountingledgercode || '',
                                        l.parentledgercode || '',
                                        l.status || '',
                                    ].join(',')
                                ),
                            ].join('\n')
                            const blob = new Blob([csv], { type: 'text/csv' })
                            const url = URL.createObjectURL(blob)
                            const a = document.createElement('a')
                            a.href = url
                            a.download = 'ledgers.csv'
                            a.click()
                        }}
                        className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 rounded-md transition-colors"
                        title={t('common.export', 'Export')}
                    >
                        <Download className="w-3.5 h-3.5" />
                    </button>
                    <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={handleAdd}
                        icon={<Plus className="w-3.5 h-3.5" />}
                    >
                        <span className="hidden sm:inline">
                            {t('accountingSetup.ledgers.addNew', 'Add Ledger')}
                        </span>
                        <span className="sm:hidden">
                            {t('common.add', 'Add')}
                        </span>
                    </Button>
                </div>
            </div>

            {/* Ledger Type Tabs */}
            <div className="flex items-center gap-1 px-1 py-1 bg-white dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 rounded-xl overflow-x-auto">
                <TabButton
                    active={!filterType}
                    label={t('common.all', 'All')}
                    onClick={() => setFilterType('')}
                    badge={ledgers.length}
                    size="sm"
                    icon={<BookOpen className="w-3.5 h-3.5" />}
                />
                {Object.entries(LEDGER_TYPE_CONFIG).map(([type, config]) => {
                    const Icon = config.icon
                    const count =
                        stats.byType[type as keyof typeof stats.byType]
                    return (
                        <TabButton
                            key={type}
                            active={filterType === type}
                            label={t(config.labelKey, config.label)}
                            onClick={() =>
                                setFilterType(filterType === type ? '' : type)
                            }
                            badge={count}
                            size="sm"
                            icon={<Icon className="w-3.5 h-3.5" />}
                        />
                    )
                })}
            </div>

            {/* Card Grid - Flat Layout */}
            {filteredLedgers.length === 0 ? (
                <div className="py-12 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-800/30">
                    <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-slate-100 dark:bg-slate-700/50 flex items-center justify-center">
                        <BookOpen className="w-7 h-7 text-slate-400 dark:text-slate-500" />
                    </div>
                    <p className="text-sm font-display font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        {hasFilters
                            ? t(
                                  'accountingSetup.ledgers.noResults',
                                  'No matching ledgers'
                              )
                            : t(
                                  'accountingSetup.ledgers.noLedgers',
                                  'No ledgers configured'
                              )}
                    </p>
                    <p className="text-xs font-body text-slate-400 dark:text-slate-500 mb-4">
                        {hasFilters
                            ? t(
                                  'accountingSetup.ledgers.tryDifferentSearch',
                                  'Try a different search or filter'
                              )
                            : t(
                                  'accountingSetup.ledgers.addFirstDesc',
                                  'Add your first ledger account to get started'
                              )}
                    </p>
                    {!hasFilters && (
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={handleAdd}
                            icon={<Plus className="w-3.5 h-3.5" />}
                        >
                            {t(
                                'accountingSetup.ledgers.addFirst',
                                'Add Ledger'
                            )}
                        </Button>
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {filteredLedgers.map((ledger, index) => {
                        const typeConfig =
                            LEDGER_TYPE_CONFIG[ledger.ledgertype] ||
                            LEDGER_TYPE_CONFIG.ASST
                        const statusConfig =
                            STATUS_CONFIG[ledger.status] || STATUS_CONFIG.ACTV
                        const canModify = canModifyRow(ledger)
                        const TypeIcon = typeConfig.icon
                        const parentName = getParentName(
                            ledger.parentledgercode
                        )

                        return (
                            <div
                                key={ledger.id || ledger.ledgercode}
                                className={clsx(
                                    'group relative bg-white dark:bg-slate-800/80 rounded-xl border border-slate-200/80 dark:border-slate-700/60',
                                    'hover:shadow-lg hover:shadow-slate-200/50 dark:hover:shadow-slate-900/30',
                                    'hover:border-slate-300 dark:hover:border-slate-600',
                                    'transition-all duration-200 animate-fade-in'
                                )}
                                style={{ animationDelay: `${index * 30}ms` }}
                            >
                                {/* Type Strip - Top Edge */}
                                <div
                                    className={clsx(
                                        'absolute top-0 left-4 right-4 h-0.5 rounded-b-full bg-linear-to-r',
                                        typeConfig.gradient
                                    )}
                                />

                                {/* Card Content */}
                                <div className="p-3 pt-4">
                                    {/* Header: Icon + Code/Name + Status + Actions */}
                                    <div className="flex items-start justify-between gap-2 mb-2">
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <div
                                                className={clsx(
                                                    'w-9 h-9 rounded-lg flex items-center justify-center shrink-0',
                                                    typeConfig.bgClass
                                                )}
                                            >
                                                <TypeIcon
                                                    className={clsx(
                                                        'w-4.5 h-4.5',
                                                        typeConfig.textClass
                                                    )}
                                                />
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5">
                                                    <h4 className="font-display text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                                                        {ledger.ledgername}
                                                    </h4>
                                                    {!canModify && (
                                                        <span
                                                            title={t(
                                                                'common.inherited',
                                                                'Inherited'
                                                            )}
                                                        >
                                                            <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="font-mono text-xs text-slate-500 dark:text-slate-400 truncate">
                                                    {ledger.ledgercode}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleEdit(ledger)
                                                }
                                                className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50 dark:hover:bg-slate-600 transition-colors"
                                                title={
                                                    canModify
                                                        ? t(
                                                              'common.edit',
                                                              'Edit'
                                                          )
                                                        : t(
                                                              'common.override',
                                                              'Override'
                                                          )
                                                }
                                            >
                                                <Pencil className="w-3.5 h-3.5" />
                                            </button>
                                            {canModify && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleDelete(ledger)
                                                    }
                                                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/30 transition-colors"
                                                    title={t(
                                                        'common.delete',
                                                        'Delete'
                                                    )}
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Badges Row: Type + Status */}
                                    <div className="flex items-center gap-1.5 mb-2">
                                        <Badge
                                            variant={
                                                ledger.ledgertype === 'ASST'
                                                    ? 'info'
                                                    : ledger.ledgertype ===
                                                        'LBTY'
                                                      ? 'warning'
                                                      : ledger.ledgertype ===
                                                          'INCM'
                                                        ? 'success'
                                                        : ledger.ledgertype ===
                                                            'EXPN'
                                                          ? 'danger'
                                                          : 'default'
                                            }
                                            size="xs"
                                        >
                                            {t(
                                                typeConfig.labelKey,
                                                typeConfig.label
                                            )}
                                        </Badge>
                                        <Badge
                                            variant={
                                                ledger.status === 'ACTV'
                                                    ? 'success'
                                                    : 'default'
                                            }
                                            size="xs"
                                        >
                                            {t(
                                                statusConfig.labelKey,
                                                statusConfig.label
                                            )}
                                        </Badge>
                                    </div>

                                    {/* Details Grid */}
                                    <div className="space-y-1.5">
                                        {/* Short Code + Acc Ledger Code */}
                                        <div className="grid grid-cols-2 gap-2">
                                            <div className="flex items-center gap-1.5 px-2 py-1.5 bg-slate-50/80 dark:bg-slate-700/30 rounded-md">
                                                <Tag className="w-3 h-3 text-violet-500 shrink-0" />
                                                <span className="text-xs font-mono font-medium text-slate-600 dark:text-slate-300 truncate">
                                                    {ledger.ledgershortcode ||
                                                        '—'}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-1.5 px-2 py-1.5 bg-slate-50/80 dark:bg-slate-700/30 rounded-md">
                                                <Hash className="w-3 h-3 text-cyan-500 shrink-0" />
                                                <span className="text-xs font-mono font-medium text-slate-600 dark:text-slate-300 truncate">
                                                    {ledger.accountingledgercode ||
                                                        '—'}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Parent Ledger (if exists) */}
                                        {parentName && (
                                            <div className="flex items-center gap-1.5 px-2 py-1.5 bg-indigo-50/50 dark:bg-indigo-900/20 rounded-md border border-indigo-100 dark:border-indigo-800/30">
                                                <GitBranch className="w-3 h-3 text-indigo-500 shrink-0" />
                                                <span className="text-[10px] font-body text-indigo-600 dark:text-indigo-400 truncate">
                                                    {t(
                                                        'accountingSetup.ledgers.parentOf',
                                                        'Parent'
                                                    )}
                                                    : {parentName}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}

            {/* Ledger Modal */}
            <LedgerModal
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                ledger={editingLedger}
                ledgers={ledgers}
                onSave={handleSave}
                isSaving={saveLedger.isPending}
            />

            {/* Delete Confirmation */}
            <ConfirmModal
                isOpen={!!deleteConfirmId}
                onClose={() => setDeleteConfirmId(null)}
                onConfirm={confirmDelete}
                title={t('common.confirmDelete', 'Confirm Delete')}
                message={t(
                    'common.deleteConfirmMessage',
                    'Are you sure you want to delete this item? This action cannot be undone.'
                )}
                confirmText={t('common.delete', 'Delete')}
                cancelText={t('common.cancel', 'Cancel')}
                variant="danger"
                icon={<Trash2 className="w-5 h-5" />}
                loading={deleteLedger.isPending}
            />
        </div>
    )
}

// ===== Ledger Modal =====

interface LedgerModalProps {
    isOpen: boolean
    onClose: () => void
    ledger: LedgerMaster | null
    ledgers: LedgerMaster[]
    onSave: (data: Partial<LedgerMaster>) => void
    isSaving: boolean
}

const LedgerModal: React.FC<LedgerModalProps> = ({
    isOpen,
    onClose,
    ledger,
    ledgers,
    onSave,
    isSaving,
}) => {
    const { t } = useTranslation()

    const getInitialValues = (l: typeof ledger): LedgerFormData => ({
        ledgercode: l?.ledgercode || '',
        ledgername: l?.ledgername || '',
        parentledgercode: l?.parentledgercode || '',
        ledgertype: (l?.ledgertype || 'ASST') as LedgerFormData['ledgertype'],
        ledgershortcode: l?.ledgershortcode || '',
        accountingledgercode: l?.accountingledgercode || '',
        ledgerselectioncriteria: l?.ledgerselectioncriteria || '',
        status: (l?.status || 'ACTV') as LedgerFormData['status'],
        metadata: l?.metadata || '',
    })

    const form = useForm<LedgerFormData>({
        resolver: zodResolver(ledgerSchema),
        defaultValues: getInitialValues(ledger),
        mode: 'onSubmit',
    })

    const { handleSubmit, reset, setValue, watch } = form

    // Targeted watches for UI reactivity
    const currentLedgerType = watch('ledgertype')
    const currentStatus = watch('status')
    const currentLedgerCode = watch('ledgercode')
    const currentLedgerName = watch('ledgername')

    // Reset form when modal opens or entity changes
    useEffect(() => {
        if (isOpen) {
            reset(getInitialValues(ledger))
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen, ledger, reset])

    // Filter parent ledgers by selected type
    const parentLedgerOptions = useMemo(() => {
        if (!currentLedgerType) return []
        return ledgers
            .filter(
                (l) =>
                    l.ledgercode !== ledger?.ledgercode &&
                    l.ledgertype === currentLedgerType
            )
            .map((l) => ({
                value: l.ledgercode,
                label: `${l.ledgercode} - ${l.ledgername}`,
            }))
    }, [ledgers, ledger?.ledgercode, currentLedgerType])

    const onValid = (data: LedgerFormData) => {
        onSave({
            ledgercode: data.ledgercode,
            ledgername: data.ledgername,
            parentledgercode: data.parentledgercode || undefined,
            ledgertype: data.ledgertype,
            ledgershortcode: data.ledgershortcode,
            accountingledgercode: data.accountingledgercode,
            ledgerselectioncriteria: data.ledgerselectioncriteria || undefined,
            status: data.status,
            metadata: data.metadata || undefined,
        })
    }

    const isOverride = ledger && !canModifyRow(ledger)
    const selectedTypeConfig = currentLedgerType
        ? LEDGER_TYPE_CONFIG[currentLedgerType]
        : null
    const selectedStatusConfig = currentStatus
        ? STATUS_CONFIG[currentStatus]
        : STATUS_CONFIG.ACTV

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="md"
            title={
                ledger
                    ? t(
                          'accountingSetup.ledgers.editTitle',
                          'Edit Ledger Account'
                      )
                    : t(
                          'accountingSetup.ledgers.addTitle',
                          'New Ledger Account'
                      )
            }
            icon={<BookOpen className="w-4 h-4" />}
            headerVariant="gradient"
        >
            <FormProvider {...form}>
                <form onSubmit={handleSubmit(onValid)} className="space-y-3">
                    {/* Override Notice */}
                    {isOverride && (
                        <div className="flex items-center gap-2 px-3 py-2 bg-linear-to-r from-amber-50 to-orange-50 dark:from-amber-900/30 dark:to-orange-900/20 rounded-lg border border-amber-200/60 dark:border-amber-700/40">
                            <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                            <p className="text-xs font-body text-amber-700 dark:text-amber-300">
                                {t(
                                    'accountingSetup.common.overrideNotice',
                                    'Inherited entry. Saving creates a config override.'
                                )}
                            </p>
                        </div>
                    )}

                    {/* Type Selection - Compact Cards */}
                    <div>
                        <label className="flex items-center gap-1.5 text-xs font-semibold font-body text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wide">
                            <Tag className="w-3 h-3 text-primary-500" />
                            {t(
                                'accountingSetup.ledgers.type',
                                'Account Type'
                            )}{' '}
                            <span className="text-rose-500">*</span>
                        </label>
                        <div className="grid grid-cols-4 gap-1.5">
                            {Object.entries(LEDGER_TYPE_CONFIG).map(
                                ([type, config]) => {
                                    const Icon = config.icon
                                    const isSelected =
                                        currentLedgerType === type
                                    return (
                                        <button
                                            key={type}
                                            type="button"
                                            onClick={() => {
                                                setValue(
                                                    'ledgertype',
                                                    type as LedgerFormData['ledgertype']
                                                )
                                                setValue('parentledgercode', '')
                                            }}
                                            className={clsx(
                                                'relative p-2 rounded-lg border-2 transition-all duration-200 group',
                                                isSelected
                                                    ? `bg-linear-to-br ${config.gradient} border-current/20 shadow-sm scale-[1.02] ${config.textClass}`
                                                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                                            )}
                                        >
                                            <Icon
                                                className={clsx(
                                                    'w-4 h-4 mx-auto transition-transform group-hover:scale-110',
                                                    isSelected
                                                        ? config.textClass
                                                        : 'text-slate-400 dark:text-slate-500'
                                                )}
                                            />
                                            <span
                                                className={clsx(
                                                    'text-[10px] font-semibold block mt-1 tracking-wide',
                                                    isSelected
                                                        ? config.textClass
                                                        : 'text-slate-500 dark:text-slate-400'
                                                )}
                                            >
                                                {config.label}
                                            </span>
                                        </button>
                                    )
                                }
                            )}
                        </div>
                    </div>

                    {/* Code and Name */}
                    <div className="grid grid-cols-2 gap-3">
                        <RHFTextInput
                            name="ledgercode"
                            label={t('accountingSetup.ledgers.code', 'Code')}
                            required
                            placeholder="CASH001"
                            disabled={!!ledger}
                            maxLength={20}
                            inputClassName="font-mono"
                            size="sm"
                            transform={(v) => v.toUpperCase()}
                        />
                        <RHFTextInput
                            name="ledgername"
                            label={t('accountingSetup.ledgers.name', 'Name')}
                            required
                            placeholder="Cash in Hand"
                            size="sm"
                        />
                    </div>

                    {/* Short Code and Accounting Ledger Code */}
                    <div className="grid grid-cols-2 gap-3">
                        <RHFTextInput
                            name="ledgershortcode"
                            label={t(
                                'accountingSetup.ledgers.shortCode',
                                'Short Code'
                            )}
                            required
                            placeholder="CSH"
                            maxLength={10}
                            inputClassName="font-mono"
                            size="sm"
                            transform={(v) => v.toUpperCase()}
                        />
                        <RHFTextInput
                            name="accountingledgercode"
                            label={t(
                                'accountingSetup.ledgers.accountingLedgerCode',
                                'Acc. Ledger Code'
                            )}
                            required
                            placeholder="ACC001"
                            maxLength={20}
                            inputClassName="font-mono"
                            size="sm"
                            transform={(v) => v.toUpperCase()}
                        />
                    </div>

                    {/* Parent Ledger + Status Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {/* Parent Ledger */}
                        <RHFSelect
                            name="parentledgercode"
                            label={t(
                                'accountingSetup.ledgers.parentLedger',
                                'Parent Ledger'
                            )}
                            options={parentLedgerOptions}
                            placeholder={t('common.none', '-- None --')}
                            size="sm"
                            clearable
                            searchable
                        />

                        {/* Status Toggle */}
                        <StatusToggle
                            value={currentStatus}
                            onChange={(v) =>
                                setValue(
                                    'status',
                                    v as LedgerFormData['status']
                                )
                            }
                            options={LEDGER_STATUS_OPTIONS}
                            label={t(
                                'accountingSetup.ledgers.status',
                                'Status'
                            )}
                            required
                        />
                    </div>

                    {/* Selection Criteria & Metadata */}
                    <div className="grid grid-cols-2 gap-2">
                        <RHFTextarea
                            name="ledgerselectioncriteria"
                            label={t(
                                'accountingSetup.ledgers.selectionCriteria',
                                'Selection Criteria'
                            )}
                            placeholder='{"housebankcode": "HB002"}'
                            rows={2}
                            inputClassName="font-mono text-xs"
                        />
                        <RHFTextarea
                            name="metadata"
                            label={t(
                                'accountingSetup.common.metadata',
                                'Metadata'
                            )}
                            placeholder='{"key": "value"}'
                            rows={2}
                            inputClassName="font-mono text-xs"
                        />
                    </div>

                    {/* Live Preview Card */}
                    {currentLedgerCode && (
                        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60">
                            <div className="flex items-center gap-2">
                                <div
                                    className={clsx(
                                        'w-8 h-8 rounded-lg flex items-center justify-center',
                                        selectedTypeConfig
                                            ? selectedTypeConfig.bgClass
                                            : 'bg-slate-200 dark:bg-slate-700'
                                    )}
                                >
                                    {selectedTypeConfig ? (
                                        <selectedTypeConfig.icon
                                            className={clsx(
                                                'w-4 h-4',
                                                selectedTypeConfig.textClass
                                            )}
                                        />
                                    ) : (
                                        <BookOpen className="w-4 h-4 text-slate-500" />
                                    )}
                                </div>
                                <div>
                                    <div className="flex items-center gap-1.5">
                                        <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate max-w-[180px]">
                                            {currentLedgerName ||
                                                currentLedgerCode}
                                        </span>
                                        {selectedTypeConfig && (
                                            <Badge variant="info" size="sm">
                                                {selectedTypeConfig.label}
                                            </Badge>
                                        )}
                                        <Badge
                                            variant={
                                                currentStatus === 'ACTV'
                                                    ? 'success'
                                                    : 'outline'
                                            }
                                            size="sm"
                                        >
                                            {selectedStatusConfig.label}
                                        </Badge>
                                    </div>
                                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                                        {currentLedgerCode}
                                    </p>
                                </div>
                            </div>
                            <Badge
                                variant="outline"
                                size="sm"
                                className="text-3xs shrink-0"
                            >
                                {t('common.preview', 'PREVIEW')}
                            </Badge>
                        </div>
                    )}

                    {/* Audit Info */}
                    {ledger && (ledger.addedby || ledger.addeddate) && (
                        <div className="flex items-center gap-4 px-3 py-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200/60 dark:border-slate-700/60">
                            <div className="flex items-center gap-2 text-xs font-body text-slate-500 dark:text-slate-400">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                {ledger.addedby && (
                                    <span>
                                        {t('common.createdBy', 'Created by')}:{' '}
                                        <span className="text-slate-700 dark:text-slate-300 font-medium">
                                            {ledger.addedby}
                                        </span>
                                    </span>
                                )}
                            </div>
                            {ledger.addeddate && (
                                <div className="flex items-center gap-2 text-xs font-body text-slate-500 dark:text-slate-400">
                                    <span className="w-1.5 h-1.5 rounded-full bg-primary-500" />
                                    <span>
                                        {formatDisplayDate(ledger.addeddate)}
                                    </span>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Footer */}
                    <div className="flex justify-end gap-2 pt-4 border-t border-slate-200/60 dark:border-slate-700/60">
                        <Button
                            variant="outline"
                            size="sm"
                            type="button"
                            onClick={onClose}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            type="submit"
                            disabled={isSaving}
                            loading={isSaving}
                            className="shadow-md hover:shadow-lg transition-shadow"
                        >
                            {isOverride
                                ? t('common.override', 'Override')
                                : t('common.save', 'Save')}
                        </Button>
                    </div>
                </form>
            </FormProvider>
        </Modal>
    )
}

export default LedgersPanel
