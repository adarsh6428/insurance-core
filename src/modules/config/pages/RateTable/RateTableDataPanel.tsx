import { Download, Trash2, Edit3, Loader2, Table, Plus } from 'lucide-react'
import { useState, useMemo, useCallback } from 'react'

import { LoadingOverlay, DeleteConfirmModal } from '@/components/ui'
import { Button } from '@/components/ui/Button'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import { useTranslation } from '@/context/LanguageContext'
import { exportFile } from '@/utils/exportUtils'
import { toast } from '@/utils/toast'

import {
    useRateTableViewData,
    useDownloadRateTableViewExcel,
    useDeleteRateTableRow,
    useUpsertRateTableRow,
} from '../../hooks'
import type { RateTableData } from '../../types'
import type { RateTableDataPanelProps } from '../../types/RateTable/RateTableDataPanel.types'

import RateTableRowModal from './RateTableRowModal'

const API_BATCH_SIZE = 500

export default function RateTableDataPanel({
    isOpen,
    onClose,
    ratetabletypeuid,
    ratetabledetailuid,
    ratetablename,
}: RateTableDataPanelProps) {
    const { t } = useTranslation()

    // API batch page — each batch fetches API_BATCH_SIZE records
    const [apiBatchPage, setApiBatchPage] = useState(1)

    // Row modal state
    const [rowModalOpen, setRowModalOpen] = useState(false)
    const [rowModalMode, setRowModalMode] = useState<'add' | 'edit'>('add')
    const [editingRowData, setEditingRowData] = useState<RateTableData | null>(
        null
    )

    // Delete confirmation state
    const [deletingRow, setDeletingRow] = useState<RateTableData | null>(null)

    const {
        data: responseData,
        isLoading,
        isError,
    } = useRateTableViewData(
        ratetabletypeuid,
        ratetabledetailuid,
        apiBatchPage,
        API_BATCH_SIZE,
        isOpen && !!ratetabletypeuid
    )

    const totalCount = responseData?.totalCount ?? 0

    const downloadMutation = useDownloadRateTableViewExcel()
    const deleteMutation = useDeleteRateTableRow()
    const upsertMutation = useUpsertRateTableRow()

    const tableData = responseData?.ratedata || []

    // Derive column keys from data (exclude internal fields)
    const columnKeys = useMemo(() => {
        if (tableData.length === 0) return []
        return Object.keys(tableData[0]).filter((k) => !k.startsWith('_'))
    }, [tableData])

    // Build DraggableTable columns dynamically
    const columns: IDraggableColumn<RateTableData>[] = useMemo(() => {
        const dataCols: IDraggableColumn<RateTableData>[] = columnKeys.map(
            (key) => ({
                key,
                header: key,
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
            header: t('common.actions', 'Actions'),
            minWidth: '100px',
            render: (item: RateTableData) => (
                <div className="flex items-center gap-0.5">
                    <TooltipIconButton
                        tooltip={t('common.edit', 'Edit')}
                        icon={<Edit3 className="w-3.5 h-3.5" />}
                        onClick={() => {
                            setEditingRowData(item)
                            setRowModalMode('edit')
                            setRowModalOpen(true)
                        }}
                    />
                    <TooltipIconButton
                        tooltip={t('common.delete', 'Delete')}
                        icon={<Trash2 className="w-3.5 h-3.5" />}
                        onClick={() => setDeletingRow(item)}
                        disabled={deleteMutation.isPending}
                    />
                </div>
            ),
        })

        return dataCols
    }, [columnKeys, deleteMutation.isPending, t])

    const handleDownload = useCallback(async () => {
        try {
            const response = await downloadMutation.mutateAsync({
                ratetabletypeuid: String(ratetabletypeuid),
                ratetabledetailuid: ratetabledetailuid
                    ? String(ratetabledetailuid)
                    : null,
            })
            exportFile(
                response.base64string,
                response.filename ||
                    `${ratetablename || 'rate_table'}_data.xlsx`
            )
            toast.success(
                t(
                    'config.rateTables.downloadSuccess',
                    'Excel downloaded successfully'
                )
            )
        } catch {
            toast.error(
                t('config.rateTables.downloadError', 'Failed to download Excel')
            )
        }
    }, [
        ratetabletypeuid,
        ratetabledetailuid,
        ratetablename,
        downloadMutation,
        t,
    ])

    const handleDeleteConfirm = useCallback(async () => {
        if (!deletingRow) return

        try {
            await deleteMutation.mutateAsync({
                ratetabledetailuid: String(ratetabledetailuid),
                rowindex: String(deletingRow['rowid'] ?? ''),
            })
            toast.success(
                t('config.rateTables.rowDeleted', 'Row deleted successfully')
            )
            setDeletingRow(null)
        } catch {
            toast.error(
                t('config.rateTables.rowDeleteError', 'Failed to delete row')
            )
        }
    }, [deletingRow, ratetabledetailuid, deleteMutation, t])

    const handleOpenAddModal = useCallback(() => {
        setEditingRowData(null)
        setRowModalMode('add')
        setRowModalOpen(true)
    }, [])

    const handleCloseRowModal = useCallback(() => {
        setRowModalOpen(false)
        setEditingRowData(null)
    }, [])

    const handleSaveRows = useCallback(
        async (rows: Record<string, string>[]) => {
            try {
                const apiRows = rows.map((row) => {
                    const rowid = row['rowid']
                    const rowdata = columnKeys
                        .filter((k) => k.toLowerCase() !== 'rowid')
                        .map((k) => {
                            const val = row[k]
                            return val === '' || val == null ? null : val
                        })
                    return {
                        rowindex: rowid ? Number(rowid) : null,
                        rowdata,
                    }
                })

                await upsertMutation.mutateAsync({
                    ratetabledetailuid: String(ratetabledetailuid),
                    rows: apiRows,
                })

                toast.success(
                    rowModalMode === 'edit'
                        ? t(
                              'config.rateTables.rowUpdated',
                              'Row updated successfully'
                          )
                        : t(
                              'config.rateTables.rowsAdded',
                              'Row(s) added successfully'
                          )
                )
                handleCloseRowModal()
            } catch {
                toast.error(
                    rowModalMode === 'edit'
                        ? t(
                              'config.rateTables.rowUpdateError',
                              'Failed to update row'
                          )
                        : t(
                              'config.rateTables.rowAddError',
                              'Failed to add row(s)'
                          )
                )
            }
        },
        [
            ratetabledetailuid,
            columnKeys,
            rowModalMode,
            upsertMutation,
            handleCloseRowModal,
            t,
        ]
    )

    const handleClose = useCallback(() => {
        setApiBatchPage(1)
        onClose()
    }, [onClose])

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={handleClose}
            title={
                ratetablename || t('config.rateTables.rateTable', 'Rate Table')
            }
            subtitle={t(
                'config.rateTables.viewDataSubtitle',
                'View and manage rate table data'
            )}
            headerIcon={<Table className="w-5 h-5" />}
            size="full"
            className="w-[100vw] md:w-[80vw]"
            contentClassName="p-0"
        >
            <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950">
                <div className="flex-1 min-h-0 p-5">
                    <LoadingOverlay
                        isLoading={
                            downloadMutation.isPending ||
                            deleteMutation.isPending
                        }
                        message={
                            downloadMutation.isPending
                                ? t(
                                      'config.rateTables.downloading',
                                      'Downloading Excel...'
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
                                          'No data found'
                                      )
                            }
                            config={{
                                enableDragDrop: false,
                                enableSearch: true,
                                enablePagination: true,
                            }}
                            searchPlaceholder={t(
                                'config.rateTables.searchData',
                                'Search across all columns...'
                            )}
                            pagination={{
                                type: 'arrowpage',
                                pageSize: 10,
                                totalItems: totalCount,
                                batchSize: API_BATCH_SIZE,
                                pageSizeOptions: [10, 20, 50],
                                showPageSize: true,
                                onBatchChange: setApiBatchPage,
                            }}
                            stickyHeader
                            toolbarExtra={
                                <div className="flex items-center gap-3">
                                    <Button
                                        variant="primary"
                                        size="sm"
                                        onClick={handleOpenAddModal}
                                        icon={<Plus className="w-4 h-4" />}
                                    >
                                        {t(
                                            'config.rateTables.addRow',
                                            'Add Row'
                                        )}
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={handleDownload}
                                        disabled={downloadMutation.isPending}
                                        icon={
                                            downloadMutation.isPending ? (
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                            ) : (
                                                <Download className="w-4 h-4" />
                                            )
                                        }
                                    >
                                        {t(
                                            'config.rateTables.downloadExcel',
                                            'Download Excel'
                                        )}
                                    </Button>
                                </div>
                            }
                        />
                    </LoadingOverlay>
                </div>
            </div>
            {/* rate table add edit modal */}
            <RateTableRowModal
                isOpen={rowModalOpen}
                onClose={handleCloseRowModal}
                columnKeys={columnKeys}
                mode={rowModalMode}
                editingRow={editingRowData}
                onSave={handleSaveRows}
                isSaving={upsertMutation.isPending}
            />
            {/* delete confirmation modal */}
            <DeleteConfirmModal
                isOpen={!!deletingRow}
                onClose={() => setDeletingRow(null)}
                onConfirm={handleDeleteConfirm}
                isDeleting={deleteMutation.isPending}
                title={t('config.rateTables.deleteRowTitle', 'Delete Row')}
                message={t(
                    'config.rateTables.confirmDeleteRow',
                    'Are you sure you want to delete this row? This action cannot be undone.'
                )}
            />
        </SlidePanel>
    )
}
