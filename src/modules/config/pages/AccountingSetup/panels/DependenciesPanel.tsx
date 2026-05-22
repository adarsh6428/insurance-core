/**
 * DependenciesPanel - Filter dependencies configuration
 * Premium fintech design with stats, badges, and visual column indicators
 */

import React, { useState, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    Filter,
    Plus,
    Pencil,
    Trash2,
    Lock,
    Download,
    Hash,
    AlertCircle,
    Search,
    RefreshCw,
    X,
} from 'lucide-react'
import { clsx } from 'clsx'

import {
    Button,
    Modal,
    ConfirmModal,
    Select,
    Badge,
    Input,
    Textarea,
} from '@/components/ui'
import { useFeedback } from '@/components/ui/feedback'
import {
    useScenarioDependencies,
    useSaveScenarioDependency,
    useDeleteScenarioDependency,
} from '@/hooks/queries'
import type {
    AccountingScenarioDependency,
    ComparerType,
} from '@/types/accountingConfig.types'
import { COMPARER_TYPES } from '@/types/accountingConfig.types'
import { canModifyRow, sanitizeForApi } from '../helpers'
import {
    COMMON_KEYWORDS,
    DATA_TYPES,
    INPUT_OR_CUSTOM_TYPES,
} from '../constants'

// Type configuration for visual styling
const FILTER_FETCH_CONFIG = {
    FILTER: {
        icon: Filter,
        label: 'Filter',
        variant: 'primary' as const,
        bgClass: 'bg-primary-50 dark:bg-slate-700',
        iconClass: 'text-primary-600 dark:text-primary-400',
        borderClass: 'border-primary-200 dark:border-slate-600',
    },
    FETCH: {
        icon: Download,
        label: 'Fetch',
        variant: 'secondary' as const,
        bgClass: 'bg-secondary-50 dark:bg-slate-700',
        iconClass: 'text-secondary-600 dark:text-secondary-400',
        borderClass: 'border-secondary-200 dark:border-slate-600',
    },
}

interface DependenciesPanelProps {
    groupCode: string
}

export const DependenciesPanel: React.FC<DependenciesPanelProps> = ({
    groupCode,
}) => {
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedback()
    const [showModal, setShowModal] = useState(false)
    const [editingDep, setEditingDep] =
        useState<AccountingScenarioDependency | null>(null)
    const [deleteConfirmUid, setDeleteConfirmUid] = useState<string | null>(
        null
    )

    const {
        data: dependencies = [],
        isLoading,
        isFetching,
        invalidate,
    } = useScenarioDependencies(groupCode)
    const saveDependency = useSaveScenarioDependency()
    const deleteDependency = useDeleteScenarioDependency()
    const [searchTerm, setSearchTerm] = useState('')

    const groupDeps = useMemo(
        () =>
            dependencies
                .filter((d) => d.accountinggroupcode === groupCode)
                .sort((a, b) => a.colindex - b.colindex),
        [dependencies, groupCode]
    )

    // Filtered dependencies
    const filteredDeps = useMemo(() => {
        if (!searchTerm) return groupDeps
        const search = searchTerm.toLowerCase()
        return groupDeps.filter(
            (d) =>
                d.keyword.toLowerCase().includes(search) ||
                d.columnname.toLowerCase().includes(search)
        )
    }, [groupDeps, searchTerm])

    // Stats
    const stats = useMemo(() => {
        const total = groupDeps.length
        const filterCols = groupDeps.filter(
            (d) => d.filterorfetch === 'FILTER'
        ).length
        const fetchCols = groupDeps.filter(
            (d) => d.filterorfetch === 'FETCH'
        ).length
        const mandatoryCols = groupDeps.filter((d) => d.ismandatory).length
        return { total, filterCols, fetchCols, mandatoryCols }
    }, [groupDeps])

    const getNextColIndex = () =>
        groupDeps.length > 0
            ? Math.max(...groupDeps.map((d) => d.colindex)) + 1
            : 0

    // Get operator symbol for comparer type
    const getComparerOperator = (comparer: string) =>
        COMPARER_TYPES.find((c) => c.value === comparer)?.operator || comparer

    const handleAdd = () => {
        setEditingDep(null)
        setShowModal(true)
    }

    const handleEdit = (dep: AccountingScenarioDependency) => {
        setEditingDep(dep)
        setShowModal(true)
    }

    const handleDelete = (dep: AccountingScenarioDependency) => {
        if (!dep.accountingscenariodependencyuid || !canModifyRow(dep)) return
        setDeleteConfirmUid(dep.accountingscenariodependencyuid)
    }

    const confirmDelete = async () => {
        if (!deleteConfirmUid) return
        try {
            await deleteDependency.mutateAsync(deleteConfirmUid)
            showSuccess(
                t(
                    'accountingSetup.dependencies.deleteSuccess',
                    'Dependency deleted successfully'
                )
            )
        } catch {
            showError(
                t(
                    'accountingSetup.dependencies.deleteError',
                    'Failed to delete dependency'
                )
            )
        }
        setDeleteConfirmUid(null)
    }

    const handleSave = async (data: Partial<AccountingScenarioDependency>) => {
        try {
            const isOverride = editingDep && !canModifyRow(editingDep)
            await saveDependency.mutateAsync(
                sanitizeForApi({
                    ...editingDep,
                    // Clear both id and uid for override to create a new record
                    id: isOverride ? undefined : editingDep?.id,
                    accountingscenariodependencyuid: isOverride
                        ? undefined
                        : editingDep?.accountingscenariodependencyuid,
                    accountinggroupcode: groupCode,
                    ...data,
                    keywordtype: 'INPUT',
                })
            )
            setShowModal(false)
            showSuccess(
                t(
                    'accountingSetup.dependencies.saveSuccess',
                    'Dependency saved successfully'
                )
            )
        } catch {
            showError(
                t(
                    'accountingSetup.dependencies.saveError',
                    'Failed to save dependency'
                )
            )
        }
    }

    if (isLoading) {
        return (
            <div className="space-y-6">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map((i) => (
                        <div
                            key={i}
                            className="animate-pulse h-24 bg-slate-100 dark:bg-slate-700 rounded-2xl"
                        />
                    ))}
                </div>
                <div className="animate-pulse h-48 bg-slate-100 dark:bg-slate-700 rounded-2xl" />
            </div>
        )
    }

    return (
        <div className="space-y-2 animate-fade-in">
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
                            {filteredDeps.length}
                        </span>
                        /{groupDeps.length}
                    </span>
                    <div className="hidden sm:flex items-center gap-2 text-xs font-body">
                        <span className="flex items-center gap-1 text-primary-600 dark:text-primary-400">
                            <Filter className="w-3 h-3" />
                            {stats.filterCols}
                        </span>
                        <span className="text-slate-300 dark:text-slate-600">
                            •
                        </span>
                        <span className="flex items-center gap-1 text-secondary-600 dark:text-secondary-400">
                            <Download className="w-3 h-3" />
                            {stats.fetchCols}
                        </span>
                        <span className="text-slate-300 dark:text-slate-600">
                            •
                        </span>
                        <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400">
                            <AlertCircle className="w-3 h-3" />
                            {stats.mandatoryCols}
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
                                    'Index',
                                    'Keyword',
                                    'Column',
                                    'Type',
                                    'Comparer',
                                    'Mandatory',
                                ].join(','),
                                ...filteredDeps.map((d) =>
                                    [
                                        d.colindex,
                                        d.keyword,
                                        d.columnname,
                                        d.filterorfetch,
                                        d.comparer,
                                        d.ismandatory ? 'Yes' : 'No',
                                    ].join(',')
                                ),
                            ].join('\n')
                            const blob = new Blob([csv], { type: 'text/csv' })
                            const url = URL.createObjectURL(blob)
                            const a = document.createElement('a')
                            a.href = url
                            a.download = `dependencies-${groupCode}.csv`
                            a.click()
                        }}
                        className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 rounded-md transition-colors"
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
                        {t('accountingSetup.dependencies.addDependency', 'Add')}
                    </Button>
                </div>
            </div>

            {/* Dependencies List */}
            <div className="space-y-1.5">
                {filteredDeps.length === 0 ? (
                    <div className="text-center py-10 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800/50">
                        <Filter className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                        <p className="text-sm font-body text-slate-500 dark:text-slate-400">
                            {searchTerm
                                ? t(
                                      'common.noSearchResults',
                                      'No results found'
                                  )
                                : t(
                                      'accountingSetup.dependencies.noDependencies',
                                      'No dependencies configured'
                                  )}
                        </p>
                    </div>
                ) : (
                    filteredDeps.map((dep, index) => {
                        const canModify = canModifyRow(dep)
                        const config =
                            FILTER_FETCH_CONFIG[dep.filterorfetch || 'FILTER']
                        const Icon = config.icon

                        return (
                            <div
                                key={dep.id || dep.keyword}
                                className="group relative px-3 py-2 rounded-xl border bg-white dark:bg-slate-800/50 border-slate-200/60 dark:border-slate-700/60 hover:border-primary-300 dark:hover:border-primary-700 hover:shadow-md transition-all duration-200 animate-fade-in"
                                style={{ animationDelay: `${index * 20}ms` }}
                            >
                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        {/* Column Index Badge */}
                                        <div className="w-7 h-7 flex items-center justify-center bg-linear-to-br from-primary-500 to-primary-600 text-white rounded-lg text-xs font-bold shadow-xs">
                                            {dep.colindex}
                                        </div>
                                        {/* Type Icon */}
                                        <div
                                            className={clsx(
                                                'w-7 h-7 rounded-lg flex items-center justify-center',
                                                config.bgClass
                                            )}
                                        >
                                            <Icon
                                                className={clsx(
                                                    'w-3.5 h-3.5',
                                                    config.iconClass
                                                )}
                                            />
                                        </div>
                                        {/* Content */}
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="font-mono text-xs font-semibold text-slate-800 dark:text-slate-100">
                                                    {dep.keyword}
                                                </span>
                                                {!canModify && (
                                                    <Badge
                                                        variant="outline"
                                                        size="sm"
                                                        icon={
                                                            <Lock className="w-2.5 h-2.5" />
                                                        }
                                                        className="whitespace-nowrap"
                                                    >
                                                        {t(
                                                            'common.inherited',
                                                            'Inherited'
                                                        )}
                                                    </Badge>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-1.5 mt-0.5">
                                                <Badge
                                                    variant={config.variant}
                                                    size="sm"
                                                    className="w-fit"
                                                >
                                                    {dep.filterorfetch}
                                                </Badge>
                                                <Badge
                                                    variant={
                                                        dep.comparer === 'EQ'
                                                            ? 'info'
                                                            : 'secondary'
                                                    }
                                                    size="sm"
                                                    className="w-fit"
                                                >
                                                    {getComparerOperator(
                                                        dep.comparer
                                                    )}
                                                </Badge>
                                                {dep.ismandatory && (
                                                    <Badge
                                                        variant="danger"
                                                        size="sm"
                                                        className="w-fit"
                                                    >
                                                        Req
                                                    </Badge>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-0.5">
                                        <button
                                            onClick={() => handleEdit(dep)}
                                            className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-slate-600 rounded-lg transition-colors"
                                        >
                                            <Pencil className="w-3.5 h-3.5" />
                                        </button>
                                        {canModify && (
                                            <button
                                                onClick={() =>
                                                    handleDelete(dep)
                                                }
                                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition-colors"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )
                    })
                )}
            </div>

            <DependencyModal
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                dependency={editingDep}
                onSave={handleSave}
                isSaving={saveDependency.isPending}
                nextColIndex={getNextColIndex()}
            />

            {/* Delete Confirmation */}
            <ConfirmModal
                isOpen={!!deleteConfirmUid}
                onClose={() => setDeleteConfirmUid(null)}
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
                loading={deleteDependency.isPending}
            />
        </div>
    )
}

// ===== Dependency Modal =====

interface DependencyModalProps {
    isOpen: boolean
    onClose: () => void
    dependency: AccountingScenarioDependency | null
    onSave: (data: Partial<AccountingScenarioDependency>) => void
    isSaving: boolean
    nextColIndex: number
}

const DependencyModal: React.FC<DependencyModalProps> = ({
    isOpen,
    onClose,
    dependency,
    onSave,
    isSaving,
    nextColIndex,
}) => {
    const { t } = useTranslation()

    // Track previous state to detect changes during render
    const [prevDep, setPrevDep] = useState(dependency)
    const [prevIsOpen, setPrevIsOpen] = useState(isOpen)

    const getInitialForm = (d: typeof dependency, colIdx: number) => ({
        keyword: d?.keyword || '',
        columnname: d?.columnname || d?.keyword || '',
        colindex: d?.colindex ?? colIdx,
        comparer: (d?.comparer || 'EQ') as ComparerType,
        filterorfetch: (d?.filterorfetch || 'FILTER') as 'FILTER' | 'FETCH',
        datatype: d?.datatype || 'STRING',
        inputorcustom: d?.inputorcustom || 'INPUT',
        ismandatory: d?.ismandatory || false,
        isnullable: d?.isnullable ?? true,
        prioritysequence: d?.prioritysequence || 0,
        priorityscore: d?.priorityscore || 0,
        metadata: d?.metadata || '',
    })

    const [form, setForm] = useState(() =>
        getInitialForm(dependency, nextColIndex)
    )

    // Reset form during render when modal opens or entity changes - no flash
    if (isOpen && (!prevIsOpen || dependency !== prevDep)) {
        setPrevIsOpen(isOpen)
        setPrevDep(dependency)
        setForm(getInitialForm(dependency, nextColIndex))
    }
    if (!isOpen && prevIsOpen) {
        setPrevIsOpen(false)
    }

    const handleKeywordChange = (value: string) => {
        setForm((p) => ({
            ...p,
            keyword: value,
            columnname: p.columnname || value,
        }))
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        // All these fields are required per backend DTO
        if (form.keyword && form.comparer && form.filterorfetch) {
            onSave({
                ...form,
                columnname: form.columnname || form.keyword,
            })
        }
    }

    const isOverride = dependency && !canModifyRow(dependency)
    const config = FILTER_FETCH_CONFIG[form.filterorfetch]

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="lg"
            title={
                dependency
                    ? t('accountingSetup.dependencies.edit', 'Edit Dependency')
                    : t('accountingSetup.dependencies.addNew', 'Add Dependency')
            }
            icon={<Filter className="w-4 h-4" />}
            headerVariant="gradient"
        >
            <form onSubmit={handleSubmit} className="space-y-3">
                {isOverride && (
                    <div className="p-2.5 bg-linear-to-r from-amber-50 to-amber-50/30 dark:from-amber-900/20 dark:to-amber-900/10 border border-amber-200 dark:border-amber-800/50 rounded-lg">
                        <p className="text-xs font-body text-amber-700 dark:text-amber-300 flex items-center gap-2">
                            <Lock className="w-3.5 h-3.5 shrink-0" />
                            {t(
                                'accountingSetup.common.overrideNotice',
                                'Inherited entry. Saving creates a config override.'
                            )}
                        </p>
                    </div>
                )}

                {/* Visual Filter/Fetch Selector */}
                <div>
                    <label className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                        <Filter className="w-3 h-3" />
                        {t(
                            'accountingSetup.dependencies.columnType',
                            'Column Type (Filter/Output)'
                        )}
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                        {(['FILTER', 'FETCH'] as const).map((type) => {
                            const typeConfig = FILTER_FETCH_CONFIG[type]
                            const Icon = typeConfig.icon
                            const isSelected = form.filterorfetch === type
                            return (
                                <button
                                    key={type}
                                    type="button"
                                    onClick={() =>
                                        setForm((f) => ({
                                            ...f,
                                            filterorfetch: type,
                                        }))
                                    }
                                    className={clsx(
                                        'flex items-center gap-2.5 p-2.5 rounded-lg border transition-all',
                                        isSelected
                                            ? clsx(
                                                  typeConfig.bgClass,
                                                  'ring-1',
                                                  type === 'FILTER'
                                                      ? 'ring-primary-300 border-primary-300 dark:ring-primary-700 dark:border-primary-700'
                                                      : 'ring-secondary-300 border-secondary-300 dark:ring-secondary-700 dark:border-secondary-700'
                                              )
                                            : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                                    )}
                                >
                                    <div
                                        className={clsx(
                                            'w-8 h-8 rounded-lg flex items-center justify-center',
                                            isSelected
                                                ? typeConfig.bgClass
                                                : 'bg-slate-100 dark:bg-slate-800'
                                        )}
                                    >
                                        <Icon
                                            className={clsx(
                                                'w-4 h-4',
                                                isSelected
                                                    ? typeConfig.iconClass
                                                    : 'text-slate-400'
                                            )}
                                        />
                                    </div>
                                    <div className="text-left">
                                        <p
                                            className={clsx(
                                                'font-semibold text-xs',
                                                isSelected
                                                    ? typeConfig.iconClass
                                                    : 'text-slate-700 dark:text-slate-300'
                                            )}
                                        >
                                            {type}
                                        </p>
                                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                                            {type === 'FILTER'
                                                ? 'Match input'
                                                : 'Return result'}
                                        </p>
                                    </div>
                                </button>
                            )
                        })}
                    </div>
                </div>

                {/* Row 1: Keyword, Column Name, Index */}
                <div className="grid grid-cols-3 gap-2">
                    <div>
                        <label className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                            <Hash className="w-3 h-3" />
                            {t(
                                'accountingSetup.dependencies.keyword',
                                'Keyword'
                            )}{' '}
                            <span className="text-rose-500">*</span>
                        </label>
                        <Select
                            value={form.keyword}
                            onChange={(val) =>
                                handleKeywordChange(val as string)
                            }
                            options={COMMON_KEYWORDS.map((kw) => ({
                                value: kw.keyword,
                                label: kw.keyword,
                                description: kw.description,
                            }))}
                            placeholder={t('common.select', 'Select...')}
                            required
                            searchable
                            allowFreeText
                            size="sm"
                        />
                    </div>
                    <Input
                        label="Column Name"
                        required
                        value={form.columnname}
                        onChange={(e) =>
                            setForm((p) => ({
                                ...p,
                                columnname: e.target.value,
                            }))
                        }
                        placeholder="Auto from keyword"
                        inputClassName="font-mono"
                        size="sm"
                    />
                    <Input
                        type="number"
                        label={t(
                            'accountingSetup.dependencies.columnOrder',
                            'Column Order'
                        )}
                        required
                        value={form.colindex}
                        onChange={(e) =>
                            setForm((p) => ({
                                ...p,
                                colindex: parseInt(e.target.value) || 0,
                            }))
                        }
                        leftIcon={<Hash />}
                        min={0}
                        size="sm"
                    />
                </div>

                {/* Row 2: Comparer, Data Type, Input/Custom */}
                <div className="grid grid-cols-3 gap-2">
                    <div>
                        <label className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                            {t(
                                'accountingSetup.dependencies.matchType',
                                'Match Type (=, IN, >=)'
                            )}{' '}
                            <span className="text-rose-500">*</span>
                        </label>
                        <Select
                            value={form.comparer}
                            onChange={(val) =>
                                setForm((p) => ({
                                    ...p,
                                    comparer: val as ComparerType,
                                }))
                            }
                            options={COMPARER_TYPES.map((c) => ({
                                value: c.value,
                                label: c.label,
                            }))}
                            size="sm"
                            required
                        />
                    </div>
                    <div>
                        <label className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                            Data Type
                        </label>
                        <Select
                            value={form.datatype}
                            onChange={(val) =>
                                setForm((p) => ({
                                    ...p,
                                    datatype: val as string,
                                }))
                            }
                            options={DATA_TYPES.map((d) => ({
                                value: d.value,
                                label: d.label,
                            }))}
                            size="sm"
                        />
                    </div>
                    <div>
                        <label className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                            Source
                        </label>
                        <Select
                            value={form.inputorcustom}
                            onChange={(val) =>
                                setForm((p) => ({
                                    ...p,
                                    inputorcustom: val as string,
                                }))
                            }
                            options={INPUT_OR_CUSTOM_TYPES.map((i) => ({
                                value: i.value,
                                label: i.label,
                            }))}
                            size="sm"
                        />
                    </div>
                </div>

                {/* Row 3: Priority + Checkboxes */}
                <div className="flex items-end gap-2">
                    <Input
                        type="number"
                        label="Priority Seq"
                        value={form.prioritysequence}
                        onChange={(e) =>
                            setForm((p) => ({
                                ...p,
                                prioritysequence: parseInt(e.target.value) || 0,
                            }))
                        }
                        min={0}
                        size="sm"
                        wrapperClassName="flex-1"
                    />
                    <Input
                        type="number"
                        label="Priority Score"
                        value={form.priorityscore}
                        onChange={(e) =>
                            setForm((p) => ({
                                ...p,
                                priorityscore: parseInt(e.target.value) || 0,
                            }))
                        }
                        min={0}
                        size="sm"
                        wrapperClassName="flex-1"
                    />
                    <div className="flex items-center gap-3 px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={form.ismandatory}
                                onChange={(e) =>
                                    setForm((p) => ({
                                        ...p,
                                        ismandatory: e.target.checked,
                                        // If required, nullable must be false
                                        isnullable: e.target.checked
                                            ? false
                                            : p.isnullable,
                                    }))
                                }
                                className="w-3.5 h-3.5 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                            />
                            <span className="text-xs font-body text-slate-600 dark:text-slate-300">
                                {t(
                                    'accountingSetup.dependencies.requiredField',
                                    'Required Field'
                                )}
                            </span>
                        </label>
                        <label
                            className={`flex items-center gap-1.5 ${form.ismandatory ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                            <input
                                type="checkbox"
                                checked={form.isnullable}
                                onChange={(e) =>
                                    setForm((p) => ({
                                        ...p,
                                        isnullable: e.target.checked,
                                    }))
                                }
                                disabled={form.ismandatory}
                                className="w-3.5 h-3.5 rounded border-slate-300 text-primary-600 focus:ring-primary-500 disabled:opacity-50"
                            />
                            <span className="text-xs font-body text-slate-600 dark:text-slate-300">
                                {t(
                                    'accountingSetup.dependencies.nullable',
                                    'Nullable'
                                )}
                            </span>
                        </label>
                    </div>
                </div>

                {/* Metadata */}
                <Textarea
                    label="Metadata"
                    helperText="Optional"
                    value={form.metadata}
                    onChange={(e) =>
                        setForm((p) => ({ ...p, metadata: e.target.value }))
                    }
                    placeholder='{"description": "..."}'
                    rows={1}
                    inputClassName="font-mono text-xs"
                />

                {/* Preview Card */}
                {form.keyword && (
                    <div
                        className={clsx(
                            'p-2.5 rounded-lg border',
                            config.bgClass,
                            config.borderClass
                        )}
                    >
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                            Preview
                        </p>
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 flex items-center justify-center bg-linear-to-br from-primary-500 to-primary-600 text-white rounded-lg text-xs font-bold shadow-xs">
                                {form.colindex}
                            </div>
                            <div
                                className={clsx(
                                    'w-8 h-8 rounded-lg flex items-center justify-center border',
                                    config.bgClass,
                                    config.borderClass
                                )}
                            >
                                <config.icon
                                    className={clsx(
                                        'w-4 h-4',
                                        config.iconClass
                                    )}
                                />
                            </div>
                            <div>
                                <p className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-200">
                                    {form.keyword}
                                </p>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                    <Badge variant={config.variant} size="sm">
                                        {form.filterorfetch}
                                    </Badge>
                                    <Badge
                                        variant={
                                            form.comparer === 'EQ'
                                                ? 'info'
                                                : 'secondary'
                                        }
                                        size="sm"
                                    >
                                        {COMPARER_TYPES.find(
                                            (c) => c.value === form.comparer
                                        )?.operator || form.comparer}
                                    </Badge>
                                    {form.ismandatory && (
                                        <Badge variant="danger" size="sm">
                                            Req
                                        </Badge>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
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
                        disabled={!form.keyword || isSaving}
                        loading={isSaving}
                    >
                        {isOverride
                            ? t('common.override', 'Override')
                            : t('common.save', 'Save')}
                    </Button>
                </div>
            </form>
        </Modal>
    )
}

export default DependenciesPanel
