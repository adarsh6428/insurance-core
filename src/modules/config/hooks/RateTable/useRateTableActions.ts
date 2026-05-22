import { useState, useCallback } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store'
import { exportFile } from '@/utils/exportUtils'
import { toast } from '@/utils/toast'

import type { RateTableConfig } from '../../types'
import type {
    ApplicabilityMode,
    ApplicabilityFormData,
} from '../../types/RateTable/ApplicabilityModal.types'
import type { RateTablePanelMode } from '../../types/RateTable/RateTableStepper.types'

import {
    useDeleteRateTable,
    useDownloadRateTableViewExcel,
    useSaveRateTableDetail,
} from './useRateTables'

export function useRateTableActions() {
    const { t } = useTranslation()
    const { selectedConfig } = useAuthStore()

    // Panel state
    const [isOpen, setIsOpen] = useState(false)
    const [editingRateTable, setEditingRateTable] =
        useState<RateTableConfig | null>(null)
    const [panelMode, setPanelMode] = useState<RateTablePanelMode>('add')

    // Data panel state (for View action)
    const [viewingRateTable, setViewingRateTable] =
        useState<RateTableConfig | null>(null)

    // Delete confirmation state
    const [deletingRateTable, setDeletingRateTable] =
        useState<RateTableConfig | null>(null)

    // Applicability modal state
    const [applicabilityRateTable, setApplicabilityRateTable] =
        useState<RateTableConfig | null>(null)
    const [applicabilityMode, setApplicabilityMode] =
        useState<ApplicabilityMode>('editApplicability')

    // Mutations
    const deleteRateTableMutation = useDeleteRateTable()
    const downloadExcelMutation = useDownloadRateTableViewExcel()
    const saveDetailMutation = useSaveRateTableDetail()

    // Panel helpers
    const openPanel = useCallback(
        (rateTable: RateTableConfig | null, mode: RateTablePanelMode) => {
            setEditingRateTable(rateTable)
            setPanelMode(mode)
            setIsOpen(true)
        },
        []
    )

    const closePanel = useCallback(() => {
        setIsOpen(false)
        setEditingRateTable(null)
        setPanelMode('add')
    }, [])

    // Action handlers
    const handleAdd = useCallback(() => openPanel(null, 'add'), [openPanel])
    const handleEdit = useCallback(
        (rt: RateTableConfig) => openPanel(rt, 'edit'),
        [openPanel]
    )
    const handleView = useCallback(
        (rt: RateTableConfig) => setViewingRateTable(rt),
        []
    )
    const closeDataPanel = useCallback(() => setViewingRateTable(null), [])
    const handleUpload = useCallback(
        (rt: RateTableConfig) => openPanel(rt, 'upload'),
        [openPanel]
    )
    const handleBulkReplace = useCallback(
        (rt: RateTableConfig) => openPanel(rt, 'bulkReplace'),
        [openPanel]
    )

    // edit applicability and Copy rate table actions
    const handleApplicability = (rt: RateTableConfig) => {
        setApplicabilityRateTable(rt)
        setApplicabilityMode('editApplicability')
    }

    const handleCopyRateTable = (rt: RateTableConfig) => {
        setApplicabilityRateTable(rt)
        setApplicabilityMode('copyRateTable')
    }

    const closeApplicabilityModal = () => {
        setApplicabilityRateTable(null)
    }

    // Save applicability (edit or copy with new effective date)
    const handleApplicabilitySave = useCallback(
        async (formData: ApplicabilityFormData) => {
            if (!applicabilityRateTable) return

            const updatetype =
                applicabilityMode === 'editApplicability' ? 'update' : 'copy'

            try {
                await saveDetailMutation.mutateAsync({
                    productid: selectedConfig?.productid ?? null,
                    riderid: selectedConfig?.riderid ?? null,
                    lob: selectedConfig?.lob || null,
                    sublob: selectedConfig?.sublob || null,
                    transactioncode: selectedConfig?.transactioncode || null,
                    calcstep: selectedConfig?.calcstep || null,
                    ratetype: selectedConfig?.ratetype || 'RATE',
                    versionid: selectedConfig?.versionid || null,
                    prodtype: selectedConfig?.prodtype || null,
                    companycode: selectedConfig?.companycode || '',
                    ratetabledetailuid: String(
                        applicabilityRateTable.ratetabledetailuid
                    ),
                    fromEffectiveDate: formData.fromEffectiveDate,
                    toEffectiveDate: formData.toEffectiveDate || null,
                    updatetype,
                    param: {
                        ratetabledetailuid: String(
                            applicabilityRateTable.ratetabledetailuid
                        ),
                        fromEffectiveDate: formData.fromEffectiveDate,
                        toEffectiveDate: formData.toEffectiveDate || null,
                        ratetype: selectedConfig?.ratetype || 'RATE',
                        updatetype,
                    },
                })

                const successMsg =
                    applicabilityMode === 'editApplicability'
                        ? t(
                              'config.rateTables.applicabilitySaveSuccess',
                              'Applicability updated successfully'
                          )
                        : t(
                              'config.rateTables.copySaveSuccess',
                              'Rate table copied with new effective date'
                          )
                toast.success(successMsg)
                setApplicabilityRateTable(null)
            } catch {
                const errorMsg =
                    applicabilityMode === 'editApplicability'
                        ? t(
                              'config.rateTables.applicabilitySaveError',
                              'Failed to update applicability'
                          )
                        : t(
                              'config.rateTables.copySaveError',
                              'Failed to copy rate table'
                          )
                toast.error(errorMsg)
            }
        },
        [
            applicabilityRateTable,
            applicabilityMode,
            saveDetailMutation,
            selectedConfig,
            t,
        ]
    )

    // Downloads the Excel file for the given rate table
    const handleDownload = useCallback(
        async (rateTable: RateTableConfig) => {
            try {
                const response = await downloadExcelMutation.mutateAsync({
                    ratetabletypeuid: String(rateTable.ratetabletypeuid),
                    ratetabledetailuid: rateTable.ratetabledetailuid
                        ? String(rateTable.ratetabledetailuid)
                        : null,
                })
                exportFile(
                    response?.base64string,
                    response?.filename ||
                        `${rateTable?.ratetablename || 'rate_table'}_data.xlsx`
                )
                toast.success(
                    t(
                        'config.rateTables.downloadSuccess',
                        'Excel downloaded successfully'
                    )
                )
            } catch {
                toast.error(
                    t(
                        'config.rateTables.downloadError',
                        'Failed to download Excel'
                    )
                )
            }
        },
        [downloadExcelMutation, t]
    )

    // Opens the delete confirmation modal
    const handleDelete = useCallback((rateTable: RateTableConfig) => {
        setDeletingRateTable(rateTable)
    }, [])

    // Called when user confirms deletion in the modal
    const handleDeleteConfirm = useCallback(async () => {
        if (!deletingRateTable) return
        try {
            await deleteRateTableMutation.mutateAsync({
                ratetabletypeuid: String(deletingRateTable.ratetabletypeuid),
                ratetabledetailuid: deletingRateTable.ratetabledetailuid
                    ? String(deletingRateTable.ratetabledetailuid)
                    : null,
            })
            toast.success(
                t(
                    'config.rateTables.deleteSuccess',
                    'Rate table deleted successfully'
                )
            )
            setDeletingRateTable(null)
        } catch {
            toast.error(
                t(
                    'config.rateTables.deleteError',
                    'Failed to delete rate table'
                )
            )
        }
    }, [deletingRateTable, deleteRateTableMutation, t])

    const handleDeleteCancel = useCallback(() => {
        setDeletingRateTable(null)
    }, [])

    // Loading state
    const isDownloading = downloadExcelMutation.isPending
    const isDeleting = deleteRateTableMutation.isPending
    const isSavingApplicability = saveDetailMutation.isPending
    const isActionLoading = isDownloading || isDeleting

    return {
        panel: { isOpen, editingRateTable, panelMode, close: closePanel },
        dataPanel: {
            viewingRateTable,
            isDataPanelOpen: !!viewingRateTable,
            closeDataPanel,
        },
        actions: {
            handleAdd,
            handleEdit,
            handleView,
            handleUpload,
            handleBulkReplace,
            handleDownload,
            handleDelete,
            handleApplicability,
            handleCopyRateTable,
        },
        deleteConfirm: {
            deletingRateTable,
            handleDeleteConfirm,
            handleDeleteCancel,
        },
        loading: { isActionLoading, isDownloading, isDeleting },
        applicability: {
            rateTable: applicabilityRateTable,
            mode: applicabilityMode,
            isOpen: !!applicabilityRateTable,
            close: closeApplicabilityModal,
            handleSave: handleApplicabilitySave,
            isSaving: isSavingApplicability,
        },
    }
}
