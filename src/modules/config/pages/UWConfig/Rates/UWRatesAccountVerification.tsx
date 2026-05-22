import { useMemo, useState, useCallback } from 'react'
import { Trash2, ShieldCheck, Plus, Pencil } from 'lucide-react'

import {
    LoadingOverlay,
    DeleteConfirmModal,
    ListingHeader,
} from '@/components/ui'
import { Button } from '@/components/ui/Button'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import { useTranslation } from '@/context/LanguageContext'

import { useUWRateTableView } from '../../../hooks/UW/useUWRateTableView'
import { UWAddRowPanel } from './UWAddRowPanel'
import type { RateTableData } from '../../../types'

const STATUS_TAB_IDS = ['DRAFT', 'ACTV', 'INACTIVE', 'DUPLICATE'] as const

const STATUS_TAB_LABELS: Record<string, string> = {
    DRAFT: 'Draft',
    ACTV: 'Active',
    INACTIVE: 'Inactive',
    DUPLICATE: 'Duplicate',
}

export function UWRatesAccountVerification() {
    const { t } = useTranslation()
    const [isPanelOpen, setIsPanelOpen] = useState(false)
    const [editingRow, setEditingRow] = useState<Record<
        string,
        unknown
    > | null>(null)

    const {
        ratetablename,
        activeTab,
        searchTerm,
        setSearchTerm,
        handleTabChange,
        tableData,
        columnKeys,
        isLoading,
        isError,
        selectedRows,
        setSelectedRows,
        handleBulkStatusChange,
        isBulkUpdating,
        deletingRow,
        setDeletingRow,
        handleDeleteConfirm,
        isDeleting,
        tabCounts,
        totalCount,
        apiBatchSize,
        setApiBatchPage,
    } = useUWRateTableView()

    // Derived state for checkbox selection
    const isAllSelected =
        tableData.length > 0 && selectedRows.length === tableData.length
    const isIndeterminate =
        selectedRows.length > 0 && selectedRows.length < tableData.length

    const handleSelectAll = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            setSelectedRows(e.target.checked ? [...tableData] : [])
        },
        [tableData, setSelectedRows]
    )

    const handleToggleRow = useCallback(
        (item: RateTableData, checked: boolean) => {
            setSelectedRows((prev) =>
                checked
                    ? [...prev, item]
                    : prev.filter(
                          (r) =>
                              String(r['rowid'] ?? '') !==
                              String(item['rowid'] ?? '')
                      )
            )
        },
        [setSelectedRows]
    )

    // Status transitions per tab
    const bulkStatusOptions: Record<
        string,
        { status: string; label: string }[]
    > = {
        DRAFT: [
            { status: 'ACTV', label: 'Save as Active' },
            { status: 'INACTIVE', label: 'Save as Inactive' },
        ],
        ACTV: [
            { status: 'INACTIVE', label: 'Save as Inactive' },
            { status: 'DRAFT', label: 'Save as Draft' },
        ],
        INACTIVE: [
            { status: 'ACTV', label: 'Save as Active' },
            { status: 'DRAFT', label: 'Save as Draft' },
        ],
        DUPLICATE: [
            { status: 'DRAFT', label: 'Save as Draft' },
            { status: 'ACTV', label: 'Save as Active' },
            { status: 'INACTIVE', label: 'Save as Inactive' },
        ],
    }

    // Build DraggableTable columns dynamically
    const columns: IDraggableColumn<RateTableData>[] = useMemo(() => {
        // Checkbox column
        const checkboxCol: IDraggableColumn<RateTableData> = {
            key: '_select',
            header: (
                <Checkbox
                    size="sm"
                    checked={isAllSelected}
                    indeterminate={isIndeterminate}
                    onChange={handleSelectAll}
                />
            ),
            minWidth: '48px',
            render: (item: RateTableData) => (
                <Checkbox
                    size="sm"
                    checked={selectedRows.some(
                        (r) =>
                            String(r['rowid'] ?? '') ===
                            String(item['rowid'] ?? '')
                    )}
                    onChange={(e) =>
                        handleToggleRow(
                            item,
                            (e.target as HTMLInputElement).checked
                        )
                    }
                />
            ),
        }

        const dataCols: IDraggableColumn<RateTableData>[] = columnKeys.map(
            (key) => ({
                key,
                header: key.toUpperCase(),
                sortable: true,
                minWidth: '140px',
                render: (item: RateTableData) => {
                    const value = item[key]
                    return (
                        <span className="text-sm text-slate-700 dark:text-slate-200">
                            {value != null && value !== ''
                                ? String(value)
                                : '-'}
                        </span>
                    )
                },
            })
        )

        // Action column
        dataCols.push({
            key: '_actions',
            header: '',
            minWidth: '80px',
            render: (item: RateTableData) => (
                <div className="flex items-center gap-0.5">
                    <TooltipIconButton
                        tooltip={t('common.edit', 'Edit')}
                        icon={<Pencil className="w-3.5 h-3.5" />}
                        onClick={() => {
                            setEditingRow(item as Record<string, unknown>)
                            setIsPanelOpen(true)
                        }}
                    />
                    <TooltipIconButton
                        tooltip={t('common.delete', 'Delete')}
                        icon={<Trash2 className="w-3.5 h-3.5" />}
                        onClick={() => setDeletingRow(item)}
                        disabled={isDeleting}
                    />
                </div>
            ),
        })

        return [checkboxCol, ...dataCols]
    }, [
        columnKeys,
        isDeleting,
        t,
        setDeletingRow,
        isAllSelected,
        isIndeterminate,
        handleSelectAll,
        selectedRows,
        handleToggleRow,
    ])

    const headerActions = useMemo(
        () => [
            {
                key: 'add',
                label: t('config.uw.addRow', 'Add Row'),
                icon: <Plus className="w-4 h-4" />,
                onClick: () => {
                    setEditingRow(null)
                    setIsPanelOpen(true)
                },
                variant: 'primary' as const,
            },
        ],
        [t]
    )

    return (
        <div className="space-y-5">
            <ListingHeader
                title={`${t('config.uw.rateTableTitle', 'Rate Table')} - ${ratetablename}`}
                subtitle={t(
                    'config.uw.accountVerificationDesc',
                    'View and manage rate table data'
                )}
                icon={ShieldCheck}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                tabGroups={[
                    {
                        key: 'status',
                        tabs: STATUS_TAB_IDS.map((id) => ({
                            id,
                            label: STATUS_TAB_LABELS[id] ?? id,
                            count: tabCounts[id] ?? 0,
                        })),
                        activeTab,
                        onTabChange: handleTabChange,
                    },
                ]}
                actions={headerActions}
            />

            {/* Bulk Action Buttons */}
            {selectedRows.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 sm:py-2.5 bg-primary-50 dark:bg-primary-900/20 rounded-xl border border-primary-200 dark:border-primary-800 animate-in fade-in duration-200">
                    <span className="text-xs sm:text-sm font-medium text-primary-700 dark:text-primary-300 whitespace-nowrap">
                        {selectedRows.length} row(s) selected
                    </span>
                    <div className="hidden sm:block h-4 w-px bg-primary-200 dark:bg-primary-700" />
                    {(bulkStatusOptions[activeTab] || []).map((opt) => (
                        <Button
                            key={opt.status}
                            variant="outline"
                            size="sm"
                            onClick={() => handleBulkStatusChange(opt.status)}
                            disabled={isBulkUpdating}
                            className="text-xs sm:text-sm whitespace-nowrap"
                        >
                            {opt.label}
                        </Button>
                    ))}
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedRows([])}
                        disabled={isBulkUpdating}
                        className="text-xs sm:text-sm whitespace-nowrap"
                    >
                        {t('common.clearSelection', 'Clear Selection')}
                    </Button>
                </div>
            ) : null}

            {/* Table Card */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                <LoadingOverlay
                    isLoading={isDeleting || isBulkUpdating}
                    message={
                        isBulkUpdating
                            ? t(
                                  'config.uw.updatingStatus',
                                  'Updating status...'
                              )
                            : t('config.rateTables.deleting', 'Deleting...')
                    }
                >
                    <DraggableTable<RateTableData>
                        data={tableData}
                        columns={columns}
                        keyExtractor={(item) =>
                            String(item['rowid'] ?? Math.random())
                        }
                        loading={isLoading}
                        emptyMessage={
                            isError
                                ? t('common.error', 'Failed to load data')
                                : t(
                                      'config.rateTables.noData',
                                      'No records found.'
                                  )
                        }
                        config={{
                            enableDragDrop: false,
                            enableSearch: false,
                            enablePagination: true,
                            enableSort: true,
                        }}
                        pagination={{
                            type: 'arrowpage',
                            pageSize: 10,
                            totalItems: totalCount,
                            batchSize: apiBatchSize,
                            onBatchChange: setApiBatchPage,
                            pageSizeOptions: [10, 20, 50],
                            showPageSize: true,
                        }}
                        stickyHeader
                    />
                </LoadingOverlay>
            </div>

            {/* Delete confirmation modal */}
            <DeleteConfirmModal
                isOpen={!!deletingRow}
                onClose={() => setDeletingRow(null)}
                onConfirm={handleDeleteConfirm}
                isDeleting={isDeleting}
                title={t('config.rateTables.deleteRowTitle', 'Delete Row')}
                message={t(
                    'config.rateTables.confirmDeleteRow',
                    'Are you sure you want to delete this row? This action cannot be undone.'
                )}
            />

            {/* Add Row Side Panel */}
            <UWAddRowPanel
                isOpen={isPanelOpen}
                onClose={() => {
                    setIsPanelOpen(false)
                    setEditingRow(null)
                }}
                editingRow={editingRow}
            />
        </div>
    )
}
