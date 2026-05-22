/**
 * TransactionsPanel - Transaction mapping configuration
 * Premium fintech design with stats and badges
 */

import React, { useState, useMemo, useEffect } from 'react'
import { formatDisplayDate } from '@/constants/date'
import { useTranslation } from '@/context/LanguageContext'
import {
    ArrowRightLeft,
    Plus,
    Pencil,
    Trash2,
    Lock,
    Layers,
    Filter,
    Globe,
    Search,
    RefreshCw,
    Download,
    X,
} from 'lucide-react'

import { Button, Modal, ConfirmModal, Badge, Input } from '@/components/ui'
import { useFeedback } from '@/components/ui/feedback'
import {
    useTransactionMappings,
    useSaveTransactionMapping,
    useDeleteTransactionMapping,
    useTransactionMasters,
    useLobSubLobMaster,
} from '@/hooks/queries'
import {
    getUniqueLobs,
    getSubLobsByLob,
    getAllSubLobs,
} from '@/services/lobService'
import type { AccountingGroupTransactionMap } from '@/types/accountingConfig.types'
import { canModifyRow, sanitizeForApi } from '../helpers'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
    transactionMappingSchema,
    type TransactionMappingFormData,
} from '../schemas/transactionMapping.schema'
import { RHFSelect, RHFTextarea } from '@/components/ui/form-inputs/rhf'

interface TransactionsPanelProps {
    groupCode: string
}

export const TransactionsPanel: React.FC<TransactionsPanelProps> = ({
    groupCode,
}) => {
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedback()
    const [showModal, setShowModal] = useState(false)
    const [editingMapping, setEditingMapping] =
        useState<AccountingGroupTransactionMap | null>(null)
    const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null)
    const [searchTerm, setSearchTerm] = useState('')

    const {
        data: mappings = [],
        isLoading: isLoadingMappings,
        isFetching,
        invalidate,
    } = useTransactionMappings(groupCode)
    const { data: transactionMasters = [], isLoading: isLoadingMasters } =
        useTransactionMasters()
    const saveMapping = useSaveTransactionMapping()
    const deleteMapping = useDeleteTransactionMapping()

    const isLoading = isLoadingMappings || isLoadingMasters

    const groupMappings = useMemo(
        () => mappings.filter((m) => m.accountinggroupcode === groupCode),
        [mappings, groupCode]
    )

    const getTransactionName = (code: string) =>
        transactionMasters.find((t) => t.transactioncode === code)
            ?.transactionname

    // Filtered mappings based on search
    const filteredMappings = useMemo(() => {
        if (!searchTerm) return groupMappings
        const search = searchTerm.toLowerCase()
        return groupMappings.filter(
            (m) =>
                m.transactioncode.toLowerCase().includes(search) ||
                getTransactionName(m.transactioncode)
                    ?.toLowerCase()
                    .includes(search) ||
                m.lob?.toLowerCase().includes(search) ||
                m.sublob?.toLowerCase().includes(search)
        )
    }, [groupMappings, searchTerm, transactionMasters])

    // Stats
    const stats = useMemo(() => {
        const total = groupMappings.length
        const withLob = groupMappings.filter((m) => m.lob || m.sublob).length
        const withoutLob = total - withLob
        return { total, withLob, withoutLob }
    }, [groupMappings])

    const handleAdd = () => {
        setEditingMapping(null)
        setShowModal(true)
    }

    const handleEdit = (mapping: AccountingGroupTransactionMap) => {
        setEditingMapping(mapping)
        setShowModal(true)
    }

    const handleDelete = (mapping: AccountingGroupTransactionMap) => {
        if (!mapping.id || !canModifyRow(mapping)) return
        setDeleteConfirmId(mapping.id)
    }

    const confirmDelete = async () => {
        if (!deleteConfirmId) return
        try {
            await deleteMapping.mutateAsync(deleteConfirmId)
            showSuccess(
                t(
                    'accountingSetup.transactions.deleteSuccess',
                    'Transaction mapping deleted'
                )
            )
        } catch {
            showError(
                t(
                    'accountingSetup.transactions.deleteError',
                    'Failed to delete mapping'
                )
            )
        }
        setDeleteConfirmId(null)
    }

    const handleSave = async (data: Partial<AccountingGroupTransactionMap>) => {
        try {
            const isOverride = editingMapping && !canModifyRow(editingMapping)
            await saveMapping.mutateAsync(
                sanitizeForApi({
                    ...editingMapping,
                    id: isOverride ? undefined : editingMapping?.id,
                    accountinggroupcode: groupCode,
                    ...data,
                })
            )
            setShowModal(false)
            showSuccess(
                t(
                    'accountingSetup.transactions.saveSuccess',
                    'Transaction mapping saved'
                )
            )
        } catch {
            showError(
                t(
                    'accountingSetup.transactions.saveError',
                    'Failed to save mapping'
                )
            )
        }
    }

    const availableTransactions = useMemo(
        () =>
            transactionMasters.filter(
                (txn) =>
                    !groupMappings.some(
                        (m) => m.transactioncode === txn.transactioncode
                    )
            ),
        [transactionMasters, groupMappings]
    )

    if (isLoading) {
        return (
            <div className="space-y-6">
                <div className="grid grid-cols-3 gap-4">
                    {[1, 2, 3].map((i) => (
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
                            {filteredMappings.length}
                        </span>
                        /{groupMappings.length}
                    </span>
                    <div className="hidden sm:flex items-center gap-2 text-xs font-body">
                        <span className="flex items-center gap-1 text-primary-600 dark:text-primary-400">
                            <Filter className="w-3 h-3" />
                            {stats.withLob}
                        </span>
                        <span className="text-slate-300 dark:text-slate-600">
                            •
                        </span>
                        <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                            <Globe className="w-3 h-3" />
                            {stats.withoutLob}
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
                                ['Transaction', 'Name', 'LOB', 'Sub-LOB'].join(
                                    ','
                                ),
                                ...filteredMappings.map((m) =>
                                    [
                                        m.transactioncode,
                                        `"${getTransactionName(m.transactioncode) || ''}"`,
                                        m.lob || '',
                                        m.sublob || '',
                                    ].join(',')
                                ),
                            ].join('\n')
                            const blob = new Blob([csv], { type: 'text/csv' })
                            const url = URL.createObjectURL(blob)
                            const a = document.createElement('a')
                            a.href = url
                            a.download = `transactions-${groupCode}.csv`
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
                        {t('accountingSetup.transactions.add', 'Add')}
                    </Button>
                </div>
            </div>

            {/* Mappings List */}
            <div className="space-y-3">
                {groupMappings.length === 0 ? (
                    <div className="text-center py-12">
                        <div className="w-16 h-16 mx-auto rounded-2xl bg-linear-to-br from-slate-100 to-slate-50 dark:from-slate-800 dark:to-slate-700 flex items-center justify-center mb-4 shadow-xs">
                            <ArrowRightLeft className="w-7 h-7 text-slate-300 dark:text-slate-600" />
                        </div>
                        <p className="text-sm font-body text-slate-400 dark:text-slate-500">
                            {t(
                                'accountingSetup.transactions.noMappings',
                                'No transactions mapped'
                            )}
                        </p>
                    </div>
                ) : (
                    filteredMappings.map((mapping, index) => {
                        const txnName = getTransactionName(
                            mapping.transactioncode
                        )
                        const canModify = canModifyRow(mapping)
                        const hasFilter = mapping.lob || mapping.sublob

                        return (
                            <div
                                key={mapping.id || mapping.transactioncode}
                                className="group relative p-4 rounded-2xl border bg-white dark:bg-slate-800/50 border-slate-200/60 dark:border-slate-700/60 hover:border-primary-300 dark:hover:border-primary-700 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 animate-fade-in"
                                style={{ animationDelay: `${index * 50}ms` }}
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className="w-11 h-11 rounded-xl bg-linear-to-br from-secondary-100 to-secondary-200 dark:from-slate-700 dark:to-slate-800 flex items-center justify-center shadow-xs">
                                            <ArrowRightLeft className="w-5 h-5 text-secondary-600 dark:text-secondary-400" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span
                                                    className="text-sm font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[200px]"
                                                    title={
                                                        txnName ||
                                                        mapping.transactioncode
                                                    }
                                                >
                                                    {txnName ||
                                                        mapping.transactioncode}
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
                                                {!hasFilter && (
                                                    <Badge
                                                        variant="success"
                                                        size="sm"
                                                        icon={
                                                            <Globe className="w-2.5 h-2.5" />
                                                        }
                                                        className="whitespace-nowrap"
                                                    >
                                                        {t(
                                                            'accountingSetup.transactions.allLobs',
                                                            'All LOBs'
                                                        )}
                                                    </Badge>
                                                )}
                                            </div>
                                            <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-1">
                                                {mapping.transactioncode}
                                            </p>
                                            {hasFilter && (
                                                <div className="flex items-center gap-2 mt-2">
                                                    {mapping.lob && (
                                                        <Badge
                                                            variant="info"
                                                            size="sm"
                                                            icon={
                                                                <Layers className="w-2.5 h-2.5" />
                                                            }
                                                        >
                                                            {mapping.lob}
                                                        </Badge>
                                                    )}
                                                    {mapping.sublob && (
                                                        <Badge
                                                            variant="secondary"
                                                            size="sm"
                                                        >
                                                            {mapping.sublob}
                                                        </Badge>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button
                                            onClick={() => handleEdit(mapping)}
                                            className="p-2.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-slate-600 rounded-xl transition-colors"
                                        >
                                            <Pencil className="w-4 h-4" />
                                        </button>
                                        {canModify ? (
                                            <button
                                                onClick={() =>
                                                    handleDelete(mapping)
                                                }
                                                className="p-2.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-xl transition-colors"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        ) : (
                                            <div className="w-9" />
                                        )}
                                    </div>
                                </div>
                            </div>
                        )
                    })
                )}
            </div>

            <TransactionMappingModal
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                mapping={editingMapping}
                transactionMasters={transactionMasters}
                availableTransactions={availableTransactions}
                onSave={handleSave}
                isSaving={saveMapping.isPending}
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
                loading={deleteMapping.isPending}
            />
        </div>
    )
}

// ===== Transaction Mapping Modal =====

interface TransactionMappingModalProps {
    isOpen: boolean
    onClose: () => void
    mapping: AccountingGroupTransactionMap | null
    transactionMasters: { transactioncode: string; transactionname: string }[]
    availableTransactions: {
        transactioncode: string
        transactionname: string
    }[]
    onSave: (data: Partial<AccountingGroupTransactionMap>) => void
    isSaving: boolean
}

const TransactionMappingModal: React.FC<TransactionMappingModalProps> = ({
    isOpen,
    onClose,
    mapping,
    transactionMasters,
    availableTransactions,
    onSave,
    isSaving,
}) => {
    const { t } = useTranslation()

    const getInitialValues = (
        m: AccountingGroupTransactionMap | null
    ): TransactionMappingFormData => ({
        transactioncode: m?.transactioncode || '',
        lob: m?.lob || '',
        sublob: m?.sublob || '',
        metadata: m?.metadata || '',
    })

    const form = useForm<TransactionMappingFormData>({
        resolver: zodResolver(transactionMappingSchema),
        defaultValues: getInitialValues(mapping),
    })

    const {
        handleSubmit,
        watch,
        reset,
        formState: { isSubmitting },
    } = form

    // Reset form when modal opens or entity changes
    useEffect(() => {
        if (isOpen) {
            reset(getInitialValues(mapping))
        }
    }, [isOpen, mapping])

    const { data: lobSubLobData = [] } = useLobSubLobMaster()

    const currentLob = watch('lob')
    const currentTransactionCode = watch('transactioncode')
    const currentSublob = watch('sublob')

    const lobOptions = useMemo(
        () => getUniqueLobs(lobSubLobData),
        [lobSubLobData]
    )
    const sublobOptions = useMemo(() => {
        if (!currentLob) return getAllSubLobs(lobSubLobData)
        return getSubLobsByLob(lobSubLobData, currentLob)
    }, [lobSubLobData, currentLob])

    const onValid = (data: TransactionMappingFormData) => {
        onSave({
            transactioncode: data.transactioncode,
            lob: data.lob || null,
            sublob: data.sublob || null,
            metadata: data.metadata || undefined,
        })
    }

    const isOverride = mapping && !canModifyRow(mapping)
    const selectedTxn = transactionMasters.find(
        (tm) => tm.transactioncode === currentTransactionCode
    )

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="md"
            title={
                mapping
                    ? t(
                          'accountingSetup.transactions.editTitle',
                          'Edit Transaction Mapping'
                      )
                    : t(
                          'accountingSetup.transactions.addTitle',
                          'New Transaction Mapping'
                      )
            }
            icon={<ArrowRightLeft className="w-4 h-4" />}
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

                    {/* Transaction Selection */}
                    <RHFSelect
                        name="transactioncode"
                        label={t(
                            'accountingSetup.transactions.transaction',
                            'Transaction Code'
                        )}
                        required
                        options={(mapping
                            ? transactionMasters
                            : availableTransactions
                        ).map((txn) => ({
                            value: txn.transactioncode,
                            label: `${txn.transactionname} (${txn.transactioncode})`,
                        }))}
                        placeholder={t(
                            'common.select',
                            'Select transaction...'
                        )}
                        disabled={!!mapping}
                        searchable
                    />

                    {/* LOB/SubLOB Grid */}
                    <div className="grid grid-cols-2 gap-3">
                        <RHFSelect
                            name="lob"
                            label={t('accountingSetup.transactions.lob', 'LOB')}
                            options={lobOptions.map((lob) => ({
                                value: lob.value,
                                label: lob.label,
                            }))}
                            placeholder={t('common.all', 'All')}
                            clearable
                        />
                        <RHFSelect
                            name="sublob"
                            label={t(
                                'accountingSetup.transactions.sublob',
                                'Sub LOB'
                            )}
                            options={sublobOptions.map((sublob) => ({
                                value: sublob.value,
                                label: sublob.label,
                            }))}
                            placeholder={t('common.all', 'All')}
                            disabled={sublobOptions.length === 0}
                            clearable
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

                    {/* Live Preview */}
                    {selectedTxn && (
                        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60">
                            <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-lg bg-linear-to-br from-secondary-500 to-secondary-600 flex items-center justify-center">
                                    <ArrowRightLeft className="w-4 h-4 text-white" />
                                </div>
                                <div>
                                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate max-w-[180px]">
                                        {selectedTxn.transactionname}
                                    </span>
                                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                                        {selectedTxn.transactioncode}
                                    </p>
                                </div>
                            </div>
                            <Badge
                                variant={
                                    currentLob || currentSublob
                                        ? 'info'
                                        : 'success'
                                }
                                size="sm"
                            >
                                {currentLob || currentSublob
                                    ? t('common.filtered', 'Filtered')
                                    : t('common.allLobs', 'All LOBs')}
                            </Badge>
                        </div>
                    )}

                    {/* Audit Info */}
                    {mapping && (mapping.addedby || mapping.addeddate) && (
                        <div className="flex items-center gap-4 px-3 py-2 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200/60 dark:border-slate-700/60">
                            <div className="flex items-center gap-2 text-xs font-body text-slate-500 dark:text-slate-400">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                {mapping.addedby && (
                                    <span>
                                        {t('common.by', 'By')}:{' '}
                                        <span className="text-slate-700 dark:text-slate-300 font-medium">
                                            {mapping.addedby}
                                        </span>
                                    </span>
                                )}
                            </div>
                            {mapping.addeddate && (
                                <div className="flex items-center gap-2 text-xs font-body text-slate-500 dark:text-slate-400">
                                    <span className="w-1.5 h-1.5 rounded-full bg-primary-500" />
                                    <span>
                                        {formatDisplayDate(mapping.addeddate)}
                                    </span>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Footer */}
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-200/60 dark:border-slate-700/60">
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

export default TransactionsPanel
