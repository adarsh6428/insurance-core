import React, { useState, useMemo, useCallback, useEffect } from 'react'
import { X } from 'lucide-react'
import {
    Modal,
    Button,
    Badge,
    LoadingPlaceholder,
    IconButton,
    Checkbox,
} from '@/components/ui'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { useTranslation } from '@/context/LanguageContext'
import {
    useTransactionMasterData,
    useSaveProductTransactionMap,
} from '../../hooks/LobSetup/useTransactionMaster'
import {
    TransactionMaster as TransactionType,
    AddNewTransactionProps,
} from '../../types/LobSetup'

/**
 * AddNewTransaction Component
 * Premium modal for mapping existing transactions to a LOB/Product.
 */
export const AddNewTransaction: React.FC<AddNewTransactionProps> = ({
    isOpen,
    onClose,
    activeLob,
    activeSubLob,
    existingTransactions = [],
}) => {
    const { t } = useTranslation()
    // Fetch all transactions (unfiltered by LOB/Sub-LOB) so the user can add any master transaction
    const { transactions, isLoading } = useTransactionMasterData('', null)

    // Selection and Search state
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
    // const [searchTerm] = useState('')

    // Initial pre-selection logic
    useEffect(() => {
        if (isOpen) {
            const existingIds = new Set(
                existingTransactions?.map((tx) => String(tx.id)) || []
            )
            setSelectedIds(existingIds)
        }
    }, [isOpen, existingTransactions])

    // Mutation with built-in toast handling
    const saveMutation = useSaveProductTransactionMap(
        activeLob ?? '',
        activeSubLob ?? ''
    )

    // Selection handlers optimized with useCallback
    const toggleSelect = useCallback((id: string) => {
        setSelectedIds((prev) => {
            const next = new Set(prev)
            if (next.has(id)) next.delete(id)
            else next.add(id)
            return next
        })
    }, [])

    const toggleSelectAll = useCallback((ids: string[]) => {
        setSelectedIds((prev) =>
            prev?.size === ids?.length ? new Set() : new Set(ids)
        )
    }, [])

    const handleSave = async () => {
        if (selectedIds?.size === 0) return

        try {
            const selectedItems = transactions.filter((tx) =>
                selectedIds.has(String(tx.id))
            )
            await saveMutation.mutateAsync(selectedItems)
            onClose()
        } catch (error) {
            console.error('Failed to map transactions:', error)
        }
    }

    // Modal Header - Consistent with premium UI patterns
    const header = useMemo(
        () => (
            <div className="flex items-center justify-between w-full px-4 py-2 border-b border-border bg-background sticky top-0 z-20">
                <h2 className="text-xl font-bold font-display text-foreground">
                    {t(
                        'config.transactionMaster.addNew.title',
                        'Add New Transaction'
                    )}
                </h2>
                <div className="flex items-center gap-3">
                    <Button
                        variant="primary"
                        className="px-8 py-2.5 rounded-lg font-bold shadow-lg shadow-primary-500/20 active:scale-95 transition-all"
                        onClick={handleSave}
                        disabled={
                            selectedIds?.size === 0 || saveMutation?.isPending
                        }
                        loading={saveMutation?.isPending}
                    >
                        {t('common.save', 'Save')}
                    </Button>
                    <IconButton
                        icon={<X className="w-5 h-5" />}
                        onClick={onClose}
                        variant="ghost"
                        aria-label="Close"
                        className="text-muted-foreground hover:bg-surface-elevated"
                    />
                </div>
            </div>
        ),
        [selectedIds?.size, saveMutation?.isPending, t, onClose]
    )

    // Table Columns definition optimized with useMemo
    const columns = useMemo<IDraggableColumn<TransactionType>[]>(
        () => [
            {
                key: 'selection',
                header: (
                    <div className="flex items-center justify-center">
                        <Checkbox
                            checked={
                                selectedIds?.size > 0 &&
                                selectedIds?.size === transactions?.length
                            }
                            indeterminate={
                                selectedIds?.size > 0 &&
                                selectedIds?.size < transactions?.length
                            }
                            onChange={() =>
                                toggleSelectAll(
                                    transactions?.map((tx) => String(tx.id))
                                )
                            }
                            className="accent-primary-500"
                        />
                    </div>
                ),
                width: '50px',
                align: 'center',
                render: (item) => (
                    <div className="flex items-center justify-center">
                        <Checkbox
                            checked={selectedIds?.has(String(item?.id))}
                            onChange={() => toggleSelect(String(item?.id))}
                            className="accent-primary-500"
                        />
                    </div>
                ),
            },
            {
                key: 'transactionname',
                header: t(
                    'config.transactionMaster.column.name',
                    'Transaction Name'
                ),
                width: '280px',
                sortable: true,
                className: 'font-semibold text-foreground',
            },
            {
                key: 'financialtype',
                header: t(
                    'config.transactionMaster.column.financialType',
                    'Financial Type'
                ),
                width: '180px',
                sortable: true,
                render: (item) => (
                    <Badge
                        variant="default"
                        size="sm"
                        className="font-bold text-[10px] uppercase bg-surface-elevated text-foreground border-none ring-1 ring-border"
                    >
                        {item?.financialtype}
                    </Badge>
                ),
            },
            {
                key: 'transactioncode',
                header: t(
                    'config.transactionMaster.column.code',
                    'Transaction Code'
                ),
                width: '180px',
                sortable: true,
                render: (item) => (
                    <code className="text-[11px] font-bold text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/30 px-2 py-1 rounded-lg border border-primary-100 dark:border-primary-800">
                        {item?.transactioncode}
                    </code>
                ),
            },
            {
                key: 'lob',
                header: t('config.transactionMaster.column.lob', 'LOB'),
                width: '140px',
                render: (item) => (
                    <span className="text-muted-foreground text-xs font-bold font-mono">
                        {item?.lob || '-'}
                    </span>
                ),
            },
            {
                key: 'sublob',
                header: t('config.transactionMaster.column.subLob', 'SUBLOB'),
                width: '140px',
                render: (item) => (
                    <span className="text-muted-foreground text-xs font-bold font-mono">
                        {item?.sublob || '-'}
                    </span>
                ),
            },
        ],
        [transactions, selectedIds, t, toggleSelect, toggleSelectAll]
    )

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="full"
            closeOnBackdropClick
            customHeader={header}
            className="bg-background/80"
        >
            <div className="space-y-6 px-2 py-2 h-full flex flex-col">
                {/* Table Container with custom scroll and shadow */}
                <div className="flex-1 relative overflow-hidden rounded-3xl border border-border bg-background shadow-2xl shadow-slate-200/50 dark:shadow-none p-4">
                    {isLoading ? (
                        <div className="absolute inset-0 flex items-center justify-center bg-background/80 z-10 backdrop-blur-sm">
                            <LoadingPlaceholder className="w-full max-w-4xl h-100" />
                        </div>
                    ) : null}

                    <DraggableTable<TransactionType>
                        columns={columns}
                        data={transactions}
                        keyExtractor={(tx) => String(tx.id)}
                        loading={isLoading}
                        config={{
                            enableDragDrop: false,
                            enablePagination: true,
                            enableSearch: true,
                            enableSort: true,
                        }}
                        pagination={{
                            type: 'formatted',
                            format: '{totalItems} transactions available',
                            showPageSize: true,
                        }}
                        className="border-none shadow-none h-full"
                    />
                </div>
            </div>
        </Modal>
    )
}
