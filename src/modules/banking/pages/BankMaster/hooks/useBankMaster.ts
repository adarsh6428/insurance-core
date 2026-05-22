/**
 * useBankMaster - Hook for Bank Master page state, modals, and CRUD operations
 */
import { useState, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'

import { queryKeys } from '@/lib/queryClient'
import { useBankMasterList } from '@/hooks/queries/useBankMasterList'
import {
    saveBankMaster,
    updateBankMaster,
    deleteBankMaster,
} from '@modules/banking/services/bankMasterService'
import { toast } from '@/utils/toast'
import { logger } from '@/utils/logger'
import type { BankMaster } from '@/hooks/queries/useIfscLookup'
import type { BankMasterFormData } from '../schemas/bankMaster.schema'

interface IUseBankMasterParams {
    page?: number
    pageSize?: number
    ifsccode?: string
    bankname?: string
    branchname?: string
    stdcode?: string
}

interface IUseBankMasterReturn {
    // Data
    bankMasters: BankMaster[]
    isLoading: boolean
    isFetching: boolean
    // Modal state
    isFormModalOpen: boolean
    isDeleteModalOpen: boolean
    isViewModalOpen: boolean
    isStatusModalOpen: boolean
    selectedRecord: BankMaster | null
    isEditing: boolean
    // Actions
    handleOpenAdd: () => void
    handleOpenView: (record: BankMaster) => void
    handleOpenEdit: (record: BankMaster) => void
    handleOpenDelete: (record: BankMaster) => void
    handleOpenStatusToggle: (record: BankMaster) => void
    handleCloseFormModal: () => void
    handleCloseDeleteModal: () => void
    handleCloseViewModal: () => void
    handleCloseStatusModal: () => void
    handleSave: (data: BankMasterFormData) => Promise<void>
    handleDelete: () => Promise<void>
    handleToggleStatus: () => Promise<void>
    handleRefresh: () => Promise<void>
    // Save/delete state
    isSaving: boolean
    isDeleting: boolean
    isTogglingStatus: boolean
    // Filters
    invalidate: () => Promise<void>
}

export function useBankMaster(
    params: IUseBankMasterParams = {}
): IUseBankMasterReturn {
    const queryClient = useQueryClient()
    const {
        page = 1,
        pageSize = 25,
        ifsccode,
        bankname,
        branchname,
        stdcode,
    } = params

    // Data fetching — server-side pagination + filters via filterparam
    const { bankMasters, isLoading, isFetching, invalidate } =
        useBankMasterList({
            page,
            pageSize,
            ifsccode: ifsccode || undefined,
            bankname: bankname || undefined,
            branchname: branchname || undefined,
            stdcode: stdcode || undefined,
        })

    // Modal state
    const [isFormModalOpen, setIsFormModalOpen] = useState(false)
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
    const [isViewModalOpen, setIsViewModalOpen] = useState(false)
    const [isStatusModalOpen, setIsStatusModalOpen] = useState(false)
    const [selectedRecord, setSelectedRecord] = useState<BankMaster | null>(
        null
    )
    const [isEditing, setIsEditing] = useState(false)
    const [isSaving, setIsSaving] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)
    const [isTogglingStatus, setIsTogglingStatus] = useState(false)

    const handleOpenAdd = useCallback(() => {
        setSelectedRecord(null)
        setIsEditing(false)
        setIsFormModalOpen(true)
    }, [])

    const handleOpenView = useCallback((record: BankMaster) => {
        setSelectedRecord(record)
        setIsViewModalOpen(true)
    }, [])

    const handleOpenEdit = useCallback((record: BankMaster) => {
        setSelectedRecord(record)
        setIsEditing(true)
        setIsFormModalOpen(true)
    }, [])

    const handleOpenDelete = useCallback((record: BankMaster) => {
        setSelectedRecord(record)
        setIsDeleteModalOpen(true)
    }, [])

    const handleOpenStatusToggle = useCallback((record: BankMaster) => {
        setSelectedRecord(record)
        setIsStatusModalOpen(true)
    }, [])

    const handleCloseStatusModal = useCallback(() => {
        setIsStatusModalOpen(false)
        setSelectedRecord(null)
    }, [])

    const handleCloseFormModal = useCallback(() => {
        setIsFormModalOpen(false)
        setSelectedRecord(null)
        setIsEditing(false)
    }, [])

    const handleCloseDeleteModal = useCallback(() => {
        setIsDeleteModalOpen(false)
        setSelectedRecord(null)
    }, [])

    const handleCloseViewModal = useCallback(() => {
        setIsViewModalOpen(false)
        setSelectedRecord(null)
    }, [])

    const handleSave = useCallback(
        async (data: BankMasterFormData) => {
            setIsSaving(true)
            try {
                const result = isEditing
                    ? await updateBankMaster(data)
                    : await saveBankMaster(data)

                if (result) {
                    toast.success(
                        isEditing
                            ? 'Bank record updated successfully'
                            : 'Bank record added successfully'
                    )
                    await queryClient.invalidateQueries({
                        queryKey: queryKeys.bankMaster.all,
                    })
                    handleCloseFormModal()
                }
            } catch (error) {
                logger.error('BankMaster', 'Save failed', error)
            } finally {
                setIsSaving(false)
            }
        },
        [isEditing, queryClient, handleCloseFormModal]
    )

    const handleDelete = useCallback(async () => {
        if (!selectedRecord) return

        setIsDeleting(true)
        try {
            const success = await deleteBankMaster(selectedRecord.ifsccode)
            if (success) {
                toast.success('Bank record deleted successfully')
                await queryClient.invalidateQueries({
                    queryKey: queryKeys.bankMaster.all,
                })
                handleCloseDeleteModal()
            }
        } catch (error) {
            logger.error('BankMaster', 'Delete failed', error)
        } finally {
            setIsDeleting(false)
        }
    }, [selectedRecord, queryClient, handleCloseDeleteModal])

    const handleToggleStatus = useCallback(async () => {
        if (!selectedRecord) return

        const newStatus = selectedRecord.status === 'ACTV' ? 'INACTV' : 'ACTV'

        setIsTogglingStatus(true)
        try {
            const result = await updateBankMaster({
                ...selectedRecord,
                status: newStatus,
            })
            if (result) {
                toast.success(
                    newStatus === 'ACTV'
                        ? 'Bank record activated successfully'
                        : 'Bank record deactivated successfully'
                )
                await queryClient.invalidateQueries({
                    queryKey: queryKeys.bankMaster.all,
                })
                handleCloseStatusModal()
            }
        } catch (error) {
            logger.error('BankMaster', 'Status toggle failed', error)
        } finally {
            setIsTogglingStatus(false)
        }
    }, [selectedRecord, queryClient, handleCloseStatusModal])

    const handleRefresh = useCallback(async () => {
        await invalidate()
    }, [invalidate])

    return {
        bankMasters,
        isLoading,
        isFetching,
        isFormModalOpen,
        isDeleteModalOpen,
        isViewModalOpen,
        isStatusModalOpen,
        selectedRecord,
        isEditing,
        handleOpenAdd,
        handleOpenView,
        handleOpenEdit,
        handleOpenDelete,
        handleOpenStatusToggle,
        handleCloseFormModal,
        handleCloseDeleteModal,
        handleCloseViewModal,
        handleCloseStatusModal,
        handleSave,
        handleDelete,
        handleToggleStatus,
        handleRefresh,
        isSaving,
        isDeleting,
        isTogglingStatus,
        invalidate,
    }
}
