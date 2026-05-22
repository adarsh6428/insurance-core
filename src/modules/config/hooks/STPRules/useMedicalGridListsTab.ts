import { useCallback, useState } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'
import { exportFile } from '@/utils/exportUtils'

import {
    useMedicalGridLists,
    useDeleteMedicalGrid,
    useDownloadMedicalGridTemplate,
    useMedicalTestMasters,
    useSaveMedicalTest,
} from './useMedicalGrid'
import type { IMedicalGrid } from '../../types/STPRules/medicalGrid.types'

export function useMedicalGridListsTab(lob: string) {
    const { t } = useTranslation()
    const { data: gridLists = [], isLoading } = useMedicalGridLists(lob)
    const deleteMutation = useDeleteMedicalGrid(lob)
    const downloadMutation = useDownloadMedicalGridTemplate()
    const {
        data: medicalTestMastersList = [],
        isLoading: isLoadingMedicalTests,
    } = useMedicalTestMasters(lob)

    const saveMedicalTestMutation = useSaveMedicalTest(lob)

    const [deletingGrid, setDeletingGrid] = useState<IMedicalGrid | null>(null)
    const [isPanelOpen, setIsPanelOpen] = useState(false)
    const [editingGrid, setEditingGrid] = useState<IMedicalGrid | null>(null)
    const [isMedicalTestsPanelOpen, setIsMedicalTestsPanelOpen] =
        useState(false)
    const [isAddTestModalOpen, setIsAddTestModalOpen] = useState(false)

    const handleCreate = useCallback(() => {
        setEditingGrid(null)
        setIsPanelOpen(true)
    }, [])

    const handleEdit = useCallback((item: IMedicalGrid) => {
        setEditingGrid(item)
        setIsPanelOpen(true)
    }, [])

    const handleClosePanel = useCallback(() => {
        setIsPanelOpen(false)
        setEditingGrid(null)
    }, [])

    const handleDelete = useCallback((item: IMedicalGrid) => {
        setDeletingGrid(item)
    }, [])

    const handleConfirmDelete = useCallback(async () => {
        if (!deletingGrid) return
        await deleteMutation.mutateAsync(deletingGrid.medicalgriduid)
        setDeletingGrid(null)
    }, [deletingGrid, deleteMutation])

    const handleCloseDelete = useCallback(() => {
        setDeletingGrid(null)
    }, [])

    const [viewingGrid, setViewingGrid] = useState<IMedicalGrid | null>(null)

    const handleView = useCallback((item: IMedicalGrid) => {
        setViewingGrid(item)
    }, [])

    const handleCloseView = useCallback(() => {
        setViewingGrid(null)
    }, [])

    const handleDownload = useCallback(
        async (item: IMedicalGrid) => {
            try {
                const base64Data = await downloadMutation.mutateAsync({
                    lob,
                    typeuid: item.medicalgriduid,
                })
                if (base64Data) {
                    exportFile(
                        base64Data,
                        `${item.medicalgridcode || 'medical_grid'}.xlsx`
                    )
                    toast.success(
                        t(
                            'config.stp.toast.templateDownloaded',
                            'Template downloaded successfully'
                        )
                    )
                }
            } catch {
                // Error already handled by mutation onError
            }
        },
        [lob, downloadMutation]
    )

    return {
        gridLists,
        isLoading,
        deletingGrid,
        isDeleting: deleteMutation.isPending,
        isDownloading: downloadMutation.isPending,
        // Panel state
        isPanelOpen,
        editingGrid,
        handleCreate,
        handleEdit,
        handleClosePanel,
        // Actions
        handleDelete,
        handleConfirmDelete,
        handleCloseDelete,
        handleView,
        viewingGrid,
        handleCloseView,
        handleDownload,
        // Medical Tests Panel
        isMedicalTestsPanelOpen,
        setIsMedicalTestsPanelOpen,
        medicalTestMastersList,
        isLoadingMedicalTests,
        handleSaveNewTest: async (testCode: string, testName: string) => {
            await saveMedicalTestMutation.mutateAsync({ testCode, testName })
        },
        isSavingTest: saveMedicalTestMutation.isPending,
        isAddTestModalOpen,
        setIsAddTestModalOpen,
    }
}
