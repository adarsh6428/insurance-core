/**
 * HousebankPanel - Premium House Bank Master Configuration
 *
 * Design: Modern banking data card grid - distinct from LedgersPanel accordion style
 * Features: Flat card grid, inline status badges, prominent account info, responsive layout
 */

import React, { useState, useMemo, useEffect } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    Building2,
    Plus,
    Pencil,
    Trash2,
    Lock,
    Search,
    CheckCircle2,
    XCircle,
    RefreshCw,
    Download,
    X,
    CreditCard,
    Calendar,
    GitBranch,
    Banknote,
    ArrowRightLeft,
    Package,
    Wallet,
} from 'lucide-react'
import { clsx } from 'clsx'

import { Button, Modal, ConfirmModal, Input, Badge } from '@/components/ui'
import { useFeedback } from '@/components/ui/feedback'
import {
    getTodayApiFormat,
    formatDisplayDate,
    formatDisplayDate as formatDate,
} from '@/constants/date'
import {
    useHouseBanks,
    useSaveHouseBank,
    useDeleteHouseBank,
    useMasterKeywordOptions,
} from '@/hooks/queries'
import type { HouseBankMaster } from '@/types/accountingConfig.types'
import { canModifyRow, sanitizeForApi } from '../helpers'
import { StatusToggle } from './StatusToggle'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
    housebankSchema,
    type HousebankFormData,
} from '../schemas/housebank.schema'
import {
    RHFTextInput,
    RHFDropdown,
    RHFTextarea,
    RHFDateInput,
} from '@/components/ui/form-inputs/rhf'

// Status configuration
const STATUS_CONFIG: Record<
    string,
    {
        icon: React.ElementType
        variant: 'success' | 'danger'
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
        variant: 'success',
        label: 'Active',
        labelKey: 'accountingSetup.housebanks.statusActive',
        bgClass: 'bg-emerald-50 dark:bg-emerald-900/20',
        textClass: 'text-emerald-700 dark:text-emerald-400',
        dotClass: 'bg-emerald-500',
        gradient: 'from-emerald-500 to-emerald-600',
    },
    INAC: {
        icon: XCircle,
        variant: 'danger',
        label: 'Inactive',
        labelKey: 'accountingSetup.housebanks.statusInactive',
        bgClass: 'bg-rose-50 dark:bg-rose-900/20',
        textClass: 'text-rose-700 dark:text-rose-400',
        dotClass: 'bg-rose-500',
        gradient: 'from-rose-400 to-rose-500',
    },
}

// Format date for display — uses centralized core date formatter
// const formatDate = (dateStr?: string) => {
//     if (!dateStr) return '—'
//     try {
//         return new Date(dateStr).toLocaleDateString(undefined, {
//             day: '2-digit',
//             month: 'short',
//             year: 'numeric',
//         })
//     } catch {
//         return dateStr
//     }
// }

interface HousebankPanelProps {
    readOnly?: boolean
}

export const HousebankPanel: React.FC<HousebankPanelProps> = ({
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedback()
    const [showModal, setShowModal] = useState(false)
    const [editingHousebank, setEditingHousebank] =
        useState<HouseBankMaster | null>(null)
    const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null)
    const [searchTerm, setSearchTerm] = useState('')
    const [moduleFilter, setModuleFilter] = useState<string>('ALL')

    const {
        data: housebanks = [],
        isLoading,
        isFetching,
        invalidate,
    } = useHouseBanks()
    const saveHousebank = useSaveHouseBank()
    const deleteHousebank = useDeleteHouseBank()

    // In readOnly mode, disable all mutation handlers
    const canEdit = !readOnly

    // Stats
    const stats = useMemo(
        () => ({
            total: housebanks.length,
            active: housebanks.filter((h) => h.status === 'ACTV').length,
            inactive: housebanks.filter((h) => h.status === 'INAC').length,
        }),
        [housebanks]
    )

    // Get unique module values for filter tabs
    const moduleOptions = useMemo(() => {
        const modules = new Set<string>()
        housebanks.forEach((h) => {
            if (h.module) modules.add(h.module.toUpperCase())
        })
        return Array.from(modules).sort()
    }, [housebanks])

    const filteredHousebanks = useMemo(() => {
        let filtered = housebanks
        // Apply module filter
        if (moduleFilter !== 'ALL') {
            filtered = filtered.filter(
                (h) => h.module?.toUpperCase() === moduleFilter
            )
        }
        // Apply search filter
        if (searchTerm) {
            const search = searchTerm.toLowerCase()
            filtered = filtered.filter(
                (h) =>
                    h.housebankcode.toLowerCase().includes(search) ||
                    h.accountnumber.toLowerCase().includes(search) ||
                    h.paymentmethod?.toLowerCase().includes(search) ||
                    h.branchcode?.toLowerCase().includes(search) ||
                    h.module?.toLowerCase().includes(search) ||
                    h.payoutsource?.toLowerCase().includes(search)
            )
        }
        return filtered
    }, [housebanks, searchTerm, moduleFilter])

    const handleAdd = () => {
        setEditingHousebank(null)
        setShowModal(true)
    }

    const handleEdit = (housebank: HouseBankMaster) => {
        setEditingHousebank(housebank)
        setShowModal(true)
    }

    const handleDelete = (housebank: HouseBankMaster) => {
        if (!housebank.id || !canModifyRow(housebank)) return
        setDeleteConfirmId(housebank.id)
    }

    const confirmDelete = async () => {
        if (!deleteConfirmId) return
        try {
            await deleteHousebank.mutateAsync(deleteConfirmId)
            showSuccess(
                t(
                    'accountingSetup.housebanks.deleteSuccess',
                    'House bank deleted successfully'
                )
            )
        } catch {
            showError(
                t(
                    'accountingSetup.housebanks.deleteError',
                    'Failed to delete house bank'
                )
            )
        }
        setDeleteConfirmId(null)
    }

    const handleSave = async (data: Partial<HouseBankMaster>) => {
        try {
            const isOverride =
                editingHousebank && !canModifyRow(editingHousebank)
            await saveHousebank.mutateAsync(
                sanitizeForApi({
                    ...editingHousebank,
                    id: isOverride ? undefined : editingHousebank?.id,
                    ...data,
                })
            )
            setShowModal(false)
            showSuccess(
                t(
                    'accountingSetup.housebanks.saveSuccess',
                    'House bank saved successfully'
                )
            )
        } catch {
            showError(
                t(
                    'accountingSetup.housebanks.saveError',
                    'Failed to save house bank'
                )
            )
        }
    }

    if (isLoading) {
        return (
            <div className="space-y-4 p-2">
                {/* Loading skeleton for stats */}
                <div className="grid grid-cols-3 gap-3">
                    {[1, 2, 3].map((i) => (
                        <div
                            key={i}
                            className="animate-pulse h-16 bg-slate-100 dark:bg-slate-700/50 rounded-xl"
                        />
                    ))}
                </div>
                {/* Loading skeleton for cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                        <div
                            key={i}
                            className="animate-pulse h-32 bg-slate-100 dark:bg-slate-700/50 rounded-xl"
                        />
                    ))}
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-2 animate-fade-in">
            {/* Module Filter Tabs */}
            {moduleOptions.length > 0 && (
                <div className="flex items-center gap-1.5 px-1">
                    <button
                        onClick={() => setModuleFilter('ALL')}
                        className={clsx(
                            'px-3 py-1.5 text-xs font-medium rounded-lg transition-colors',
                            moduleFilter === 'ALL'
                                ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300'
                                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-700/50'
                        )}
                    >
                        {t('common.all', 'All')}
                        <span className="ml-1.5 text-[10px] opacity-70">
                            {housebanks.length}
                        </span>
                    </button>
                    {moduleOptions.map((mod) => (
                        <button
                            key={mod}
                            onClick={() => setModuleFilter(mod)}
                            className={clsx(
                                'px-3 py-1.5 text-xs font-medium rounded-lg transition-colors',
                                moduleFilter === mod
                                    ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300'
                                    : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-700/50'
                            )}
                        >
                            {mod}
                            <span className="ml-1.5 text-[10px] opacity-70">
                                {
                                    housebanks.filter(
                                        (h) => h.module?.toUpperCase() === mod
                                    ).length
                                }
                            </span>
                        </button>
                    ))}
                </div>
            )}

            {/* Combined Filter Bar with Inline Stats */}
            <div className="flex items-center justify-between gap-3 px-3 py-2 bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 rounded-xl">
                {/* Left: Search */}
                <Input
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={t('common.search', 'Search...')}
                    size="sm"
                    leftIcon={<Search />}
                    wrapperClassName="w-36"
                />

                {/* Center: Count + Inline Stats */}
                <div className="flex items-center gap-3 flex-1 justify-center">
                    <span className="text-xs font-body text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {filteredHousebanks.length}
                        </span>
                        /{housebanks.length}
                    </span>
                    <div className="hidden sm:flex items-center gap-2 text-xs font-body">
                        <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-3 h-3" />
                            {stats.active}
                        </span>
                        <span className="text-slate-300 dark:text-slate-600">
                            •
                        </span>
                        <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400">
                            <XCircle className="w-3 h-3" />
                            {stats.inactive}
                        </span>
                    </div>
                </div>

                {/* Right: Actions + Add Button */}
                <div className="flex items-center gap-1">
                    {searchTerm && (
                        <button
                            onClick={() => setSearchTerm('')}
                            className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-md transition-colors"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                    <button
                        onClick={() => invalidate()}
                        disabled={isFetching}
                        className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-slate-600 rounded-md transition-colors disabled:opacity-50"
                    >
                        <RefreshCw
                            className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`}
                        />
                    </button>
                    <button
                        onClick={() => {
                            const csv = [
                                [
                                    'Code',
                                    'Account Number',
                                    'Payment Method',
                                    'Branch',
                                    'Module',
                                    'Payout Source',
                                    'Status',
                                    'From Date',
                                    'To Date',
                                ].join(','),
                                ...filteredHousebanks.map((h) =>
                                    [
                                        h.housebankcode,
                                        `"${h.accountnumber}"`,
                                        h.paymentmethod || '',
                                        h.branchcode || '',
                                        h.module || '',
                                        h.payoutsource || '',
                                        h.status,
                                        h.fromeffectivedate,
                                        h.toeffectivedate || '',
                                    ].join(',')
                                ),
                            ].join('\n')
                            const blob = new Blob([csv], { type: 'text/csv' })
                            const url = URL.createObjectURL(blob)
                            const a = document.createElement('a')
                            a.href = url
                            a.download = 'housebanks.csv'
                            a.click()
                        }}
                        className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 rounded-md transition-colors"
                    >
                        <Download className="w-3.5 h-3.5" />
                    </button>
                    {canEdit && (
                        <>
                            <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={handleAdd}
                                icon={<Plus className="w-3.5 h-3.5" />}
                            >
                                <span className="hidden sm:inline">
                                    {t(
                                        'accountingSetup.housebanks.addNew',
                                        'Add House Bank'
                                    )}
                                </span>
                                <span className="sm:hidden">
                                    {t('common.add', 'Add')}
                                </span>
                            </Button>
                        </>
                    )}
                </div>
            </div>

            {/* Card Grid - Flat Layout */}
            {filteredHousebanks.length === 0 ? (
                <div className="py-12 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-800/30">
                    <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-slate-100 dark:bg-slate-700/50 flex items-center justify-center">
                        <Banknote className="w-7 h-7 text-slate-400 dark:text-slate-500" />
                    </div>
                    <p className="text-sm font-display font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        {searchTerm
                            ? t(
                                  'accountingSetup.housebanks.noResults',
                                  'No matching accounts'
                              )
                            : t(
                                  'accountingSetup.housebanks.noHousebanks',
                                  'No house banks configured'
                              )}
                    </p>
                    <p className="text-xs font-body text-slate-400 dark:text-slate-500 mb-4">
                        {searchTerm
                            ? t(
                                  'accountingSetup.housebanks.tryDifferentSearch',
                                  'Try a different search term'
                              )
                            : t(
                                  'accountingSetup.housebanks.addFirstDesc',
                                  'Add your first bank account to get started'
                              )}
                    </p>
                    {!searchTerm && canEdit && (
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={handleAdd}
                            icon={<Plus className="w-3.5 h-3.5" />}
                        >
                            {t(
                                'accountingSetup.housebanks.addFirst',
                                'Add House Bank'
                            )}
                        </Button>
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {filteredHousebanks.map((housebank, index) => {
                        const statusConfig =
                            STATUS_CONFIG[housebank.status] ||
                            STATUS_CONFIG.ACTV
                        const canModify = canModifyRow(housebank)

                        return (
                            <div
                                key={housebank.id || housebank.housebankcode}
                                className={clsx(
                                    'group relative bg-white dark:bg-slate-800/80 rounded-xl border border-slate-200/80 dark:border-slate-700/60',
                                    'hover:shadow-lg hover:shadow-slate-200/50 dark:hover:shadow-slate-900/30',
                                    'hover:border-slate-300 dark:hover:border-slate-600',
                                    'transition-all duration-200 animate-fade-in'
                                )}
                                style={{ animationDelay: `${index * 30}ms` }}
                            >
                                {/* Status Strip - Top Edge */}
                                <div
                                    className={clsx(
                                        'absolute top-0 left-4 right-4 h-0.5 rounded-b-full',
                                        housebank.status === 'ACTV'
                                            ? 'bg-emerald-500'
                                            : 'bg-rose-400'
                                    )}
                                />

                                {/* Card Content */}
                                <div className="p-3 pt-4">
                                    {/* Header: Code + Status + Actions */}
                                    <div className="flex items-start justify-between gap-2 mb-3">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <div className="w-9 h-9 rounded-lg bg-linear-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-xs shrink-0">
                                                <Building2 className="w-4.5 h-4.5 text-white" />
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5">
                                                    <h4 className="font-mono text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                                                        {
                                                            housebank.housebankcode
                                                        }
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
                                                <Badge
                                                    variant={
                                                        housebank.status ===
                                                        'ACTV'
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
                                        </div>

                                        {/* Actions */}
                                        {canEdit && (
                                            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button
                                                    onClick={() =>
                                                        handleEdit(housebank)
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
                                                        onClick={() =>
                                                            handleDelete(
                                                                housebank
                                                            )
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
                                        )}
                                    </div>

                                    {/* Account Details Grid */}
                                    <div className="space-y-2">
                                        {/* Account Number - Prominent */}
                                        <div className="flex items-center gap-2 px-2.5 py-2 bg-slate-50 dark:bg-slate-700/40 rounded-lg">
                                            <CreditCard className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                                            <div className="min-w-0 flex-1">
                                                <p className="text-[10px] font-body text-slate-400 dark:text-slate-500 uppercase tracking-wide">
                                                    {t(
                                                        'accountingSetup.housebanks.accountNumber',
                                                        'Account Number'
                                                    )}
                                                </p>
                                                <p
                                                    className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-200 truncate"
                                                    title={
                                                        housebank.accountnumber
                                                    }
                                                >
                                                    {housebank.accountnumber}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Module + Conditional Field */}
                                        {housebank.module && (
                                            <div className="flex items-center gap-1.5 px-2 py-1.5 bg-indigo-50/60 dark:bg-indigo-900/20 rounded-md">
                                                <Package className="w-3 h-3 text-indigo-500 shrink-0" />
                                                <span className="text-[10px] font-body text-slate-400 dark:text-slate-500 uppercase tracking-wide mr-1">
                                                    {t(
                                                        'accountingSetup.housebanks.module',
                                                        'Module'
                                                    )}
                                                </span>
                                                <span className="text-xs font-semibold font-body text-indigo-700 dark:text-indigo-300 truncate">
                                                    {housebank.module}
                                                </span>
                                            </div>
                                        )}

                                        {/* Payment Method / Payout Source + Branch */}
                                        <div className="grid grid-cols-2 gap-2">
                                            {housebank.module?.toUpperCase() ===
                                            'PAYOUT' ? (
                                                <div className="flex items-center gap-1.5 px-2 py-1.5 bg-slate-50/50 dark:bg-slate-700/20 rounded-md">
                                                    <Wallet className="w-3 h-3 text-amber-500 shrink-0" />
                                                    <span className="text-xs font-body text-slate-600 dark:text-slate-300 truncate">
                                                        {housebank.payoutsource ||
                                                            '—'}
                                                    </span>
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-1.5 px-2 py-1.5 bg-slate-50/50 dark:bg-slate-700/20 rounded-md">
                                                    <ArrowRightLeft className="w-3 h-3 text-violet-500 shrink-0" />
                                                    <span className="text-xs font-body text-slate-600 dark:text-slate-300 truncate">
                                                        {housebank.paymentmethod ||
                                                            '—'}
                                                    </span>
                                                </div>
                                            )}
                                            <div className="flex items-center gap-1.5 px-2 py-1.5 bg-slate-50/50 dark:bg-slate-700/20 rounded-md">
                                                <GitBranch className="w-3 h-3 text-cyan-500 shrink-0" />
                                                <span className="text-xs font-body text-slate-600 dark:text-slate-300 truncate">
                                                    {housebank.branchcode ||
                                                        '—'}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Dates */}
                                        <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-700/50">
                                            <div className="flex items-center gap-1">
                                                <Calendar className="w-3 h-3 text-emerald-500" />
                                                <span className="text-[10px] font-body text-slate-500 dark:text-slate-400">
                                                    {formatDate(
                                                        housebank.fromeffectivedate
                                                    )}
                                                </span>
                                            </div>
                                            {housebank.toeffectivedate && (
                                                <>
                                                    <span className="text-slate-300 dark:text-slate-600">
                                                        →
                                                    </span>
                                                    <div className="flex items-center gap-1">
                                                        <Calendar className="w-3 h-3 text-rose-400" />
                                                        <span className="text-[10px] font-body text-slate-500 dark:text-slate-400">
                                                            {formatDate(
                                                                housebank.toeffectivedate
                                                            )}
                                                        </span>
                                                    </div>
                                                </>
                                            )}
                                            {!housebank.toeffectivedate && (
                                                <span className="text-[10px] font-body text-slate-400 dark:text-slate-500 italic">
                                                    {t(
                                                        'accountingSetup.housebanks.noEndDate',
                                                        'No end date'
                                                    )}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}

            {/* Housebank Modal */}
            {canEdit && (
                <HousebankModal
                    isOpen={showModal}
                    onClose={() => setShowModal(false)}
                    housebank={editingHousebank}
                    onSave={handleSave}
                    isSaving={saveHousebank.isPending}
                />
            )}

            {/* Delete Confirmation */}
            {canEdit && (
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
                    loading={deleteHousebank.isPending}
                />
            )}
        </div>
    )
}

// ===== Housebank Modal =====

interface HousebankModalProps {
    isOpen: boolean
    onClose: () => void
    housebank: HouseBankMaster | null
    onSave: (data: Partial<HouseBankMaster>) => void
    isSaving: boolean
}

const HousebankModal: React.FC<HousebankModalProps> = ({
    isOpen,
    onClose,
    housebank,
    onSave,
    isSaving,
}) => {
    const { t } = useTranslation()

    // Fetch master keywords for dropdowns
    const {
        getOptions,
        getDefaultValue,
        isLoading: isLoadingKeywords,
    } = useMasterKeywordOptions(['PAYMENTMETHOD', 'HOUSEBANKSOURCEMODULE'])

    const getInitialValues = (h: typeof housebank): HousebankFormData => ({
        housebankcode: h?.housebankcode || '',
        accountnumber: h?.accountnumber || '',
        paymentmethod: h?.paymentmethod || '',
        branchcode: h?.branchcode || '',
        module: h?.module || '',
        payoutsource: h?.payoutsource || '',
        fromeffectivedate: h?.fromeffectivedate || getTodayApiFormat(),
        toeffectivedate: h?.toeffectivedate || '',
        status: (h?.status as 'ACTV' | 'INAC') || 'ACTV',
        bankdetails: h?.bankdetails || '',
        filterdataquery: h?.filterdataquery || '',
        metadata: h?.metadata || '',
    })

    const form = useForm<HousebankFormData>({
        resolver: zodResolver(housebankSchema),
        defaultValues: getInitialValues(housebank),
        mode: 'onSubmit',
    })

    const {
        handleSubmit,
        reset,
        setValue,
        watch,
        formState: { isSubmitting },
    } = form

    // Targeted watch for status and module (used for conditional UI)
    const currentStatus = watch('status')
    const currentModule = watch('module')

    // Reset form when modal opens or entity changes
    useEffect(() => {
        if (isOpen) {
            reset(getInitialValues(housebank))
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen, housebank, reset])

    // Apply keyword defaults for new entries once keywords load
    useEffect(() => {
        if (!isLoadingKeywords && isOpen && !housebank) {
            const defaultPayment = getDefaultValue('PAYMENTMETHOD')
            if (defaultPayment) {
                setValue('paymentmethod', defaultPayment)
            }
            const defaultModule = getDefaultValue('HOUSEBANKSOURCEMODULE')
            if (defaultModule) {
                setValue('module', defaultModule)
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isLoadingKeywords, isOpen, housebank])

    const onValid = (data: HousebankFormData) => {
        onSave({
            housebankcode: data.housebankcode,
            accountnumber: data.accountnumber,
            paymentmethod: data.paymentmethod,
            branchcode: data.branchcode || undefined,
            module: data.module || undefined,
            payoutsource: data.payoutsource || undefined,
            fromeffectivedate: data.fromeffectivedate,
            toeffectivedate: data.toeffectivedate || undefined,
            status: data.status,
            bankdetails: data.bankdetails || undefined,
            filterdataquery: data.filterdataquery || undefined,
            metadata: data.metadata || undefined,
        })
    }

    const isOverride = housebank && !canModifyRow(housebank)

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="lg"
            title={
                housebank
                    ? t(
                          'accountingSetup.housebanks.editTitle',
                          'Edit House Bank'
                      )
                    : t('accountingSetup.housebanks.addTitle', 'New House Bank')
            }
            icon={<Building2 className="w-4 h-4" />}
            headerVariant="gradient"
        >
            <FormProvider {...form}>
                <form onSubmit={handleSubmit(onValid)} className="space-y-2">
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

                    {/* Code and Account Number */}
                    <div className="grid grid-cols-2 gap-3">
                        <RHFTextInput
                            name="housebankcode"
                            label={t(
                                'accountingSetup.housebanks.code',
                                'Housebank Code'
                            )}
                            required
                            placeholder="HB001"
                            disabled={!!housebank}
                            maxLength={20}
                            inputClassName="font-mono"
                            size="sm"
                            transform={(v) => v.toUpperCase()}
                        />
                        <RHFTextInput
                            name="accountnumber"
                            label={t(
                                'accountingSetup.housebanks.accountNumber',
                                'Account Number'
                            )}
                            required
                            placeholder="1234567890"
                            inputClassName="font-mono"
                            size="sm"
                        />
                    </div>

                    {/* Module and Branch */}
                    <div className="grid grid-cols-2 gap-3">
                        <RHFDropdown
                            name="module"
                            label={t(
                                'accountingSetup.housebanks.module',
                                'Module'
                            )}
                            options={getOptions('HOUSEBANKSOURCEMODULE')}
                            placeholder={
                                isLoadingKeywords
                                    ? t('common.loading', 'Loading...')
                                    : t('common.select', 'Select...')
                            }
                            size="sm"
                            disabled={isLoadingKeywords}
                        />
                        <RHFTextInput
                            name="branchcode"
                            label={t(
                                'accountingSetup.housebanks.branchCode',
                                'Branch Code'
                            )}
                            helperText={t('common.optional', 'optional')}
                            placeholder="BR001"
                            maxLength={20}
                            inputClassName="font-mono"
                            size="sm"
                            transform={(v) => v.toUpperCase()}
                        />
                    </div>

                    {/* Payment Method (Receipt) or Payout Source (Payout) */}
                    {currentModule?.toUpperCase() === 'RECEIPT' && (
                        <div className="grid grid-cols-2 gap-3">
                            <RHFDropdown
                                name="paymentmethod"
                                label={t(
                                    'accountingSetup.housebanks.paymentMethod',
                                    'Payment Method'
                                )}
                                options={getOptions('PAYMENTMETHOD')}
                                placeholder={
                                    isLoadingKeywords
                                        ? t('common.loading', 'Loading...')
                                        : t('common.select', 'Select...')
                                }
                                size="sm"
                                required
                                disabled={isLoadingKeywords}
                            />
                        </div>
                    )}
                    {currentModule?.toUpperCase() === 'PAYOUT' && (
                        <div className="grid grid-cols-2 gap-3">
                            <RHFTextInput
                                name="payoutsource"
                                label={t(
                                    'accountingSetup.housebanks.payoutSource',
                                    'Payout Source'
                                )}
                                placeholder="e.g. NEFT, RTGS"
                                size="sm"
                            />
                        </div>
                    )}

                    {/* Dates and Status */}
                    <div className="grid grid-cols-4 gap-2">
                        <RHFDateInput
                            name="fromeffectivedate"
                            label={t(
                                'accountingSetup.housebanks.fromDate',
                                'From'
                            )}
                            required
                            storeAsString
                            size="sm"
                        />
                        <RHFDateInput
                            name="toeffectivedate"
                            label={t('accountingSetup.housebanks.toDate', 'To')}
                            storeAsString
                            size="sm"
                        />
                        <div className="col-span-2 mt-1">
                            <StatusToggle
                                value={currentStatus}
                                onChange={(v) =>
                                    setValue('status', v as 'ACTV' | 'INAC')
                                }
                                label={t('common.status', 'Status')}
                            />
                        </div>
                    </div>

                    {/* Bank Details & Filter Query */}
                    <div className="grid grid-cols-2 gap-2">
                        <RHFTextarea
                            name="bankdetails"
                            label={t(
                                'accountingSetup.housebanks.bankDetails',
                                'Bank Details'
                            )}
                            placeholder='{"bankName": "HDFC", "ifscCode": "HDFC0001234"}'
                            rows={2}
                            inputClassName="font-mono text-xs"
                        />
                        <RHFTextarea
                            name="filterdataquery"
                            label={t(
                                'accountingSetup.housebanks.filterQuery',
                                'Filter Query'
                            )}
                            placeholder='{"lob": "FIRE", "sublob": "CPIP"}'
                            rows={2}
                            inputClassName="font-mono text-xs"
                        />
                    </div>

                    {/* Metadata */}
                    <RHFTextarea
                        name="metadata"
                        label={t('accountingSetup.common.metadata', 'Metadata')}
                        placeholder='{"key": "value"}'
                        rows={2}
                        inputClassName="font-mono text-xs"
                    />

                    {/* Audit Info */}
                    {housebank &&
                        (housebank.addedby || housebank.addeddate) && (
                            <div className="flex items-center gap-4 px-3 py-2 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200/60 dark:border-slate-700/60">
                                <div className="flex items-center gap-2 text-xs font-body text-slate-500 dark:text-slate-400">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    {housebank.addedby && (
                                        <span>
                                            {t(
                                                'common.createdBy',
                                                'Created by'
                                            )}
                                            :{' '}
                                            <span className="text-slate-700 dark:text-slate-300 font-medium">
                                                {housebank.addedby}
                                            </span>
                                        </span>
                                    )}
                                </div>
                                {housebank.addeddate && (
                                    <div className="flex items-center gap-2 text-xs font-body text-slate-500 dark:text-slate-400">
                                        <span className="w-1.5 h-1.5 rounded-full bg-primary-500" />
                                        <span>
                                            {formatDisplayDate(
                                                housebank.addeddate
                                            )}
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
                            disabled={isSaving || isSubmitting}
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

export default HousebankPanel
