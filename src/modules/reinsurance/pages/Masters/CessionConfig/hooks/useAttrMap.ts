/**
 * useAttrMap Hook
 * Manages RI Cession Group Attr Map listing, add/edit/delete for a given cession group
 */
import { useCallback, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'

import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import { toast } from '@/utils/toast'
import { useTranslation } from '@/context/LanguageContext'

import { attrMapService } from '../services/attrMapService'
import type {
    IRICessionGroupAttrMap,
    ISaveRICessionGroupAttrMapRequest,
} from '../types'

export function useAttrMap(ricessiongroupid: number | null) {
    const { t } = useTranslation()
    const queryClient = useQueryClient()

    // Modal state
    const [isFormOpen, setIsFormOpen] = useState(false)
    const [editingItem, setEditingItem] =
        useState<IRICessionGroupAttrMap | null>(null)
    const [isSaving, setIsSaving] = useState(false)

    // Delete state
    const [deleteTarget, setDeleteTarget] =
        useState<IRICessionGroupAttrMap | null>(null)
    const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)

    // Query
    const {
        data: attrMaps = [],
        isLoading,
        refetch,
    } = useQuery({
        queryKey: queryKeys.reinsurance.riCessionGroupAttrMap.list({
            ricessiongroupid,
        }),
        queryFn: () => attrMapService.list(ricessiongroupid!),
        enabled: !!ricessiongroupid && ricessiongroupid > 0,
        ...CACHE_TIMES.STANDARD,
    })

    const invalidate = useCallback(
        () =>
            queryClient.invalidateQueries({
                queryKey: queryKeys.reinsurance.riCessionGroupAttrMap.all,
            }),
        [queryClient]
    )

    // --- Add / Edit ---
    const handleAdd = useCallback(() => {
        setEditingItem(null)
        setIsFormOpen(true)
    }, [])

    const handleEdit = useCallback((item: IRICessionGroupAttrMap) => {
        setEditingItem(item)
        setIsFormOpen(true)
    }, [])

    const handleFormClose = useCallback(() => {
        setIsFormOpen(false)
        setEditingItem(null)
    }, [])

    const handleSave = useCallback(
        async (formData: ISaveRICessionGroupAttrMapRequest) => {
            setIsSaving(true)
            try {
                await attrMapService.save(formData)
                toast.success(
                    editingItem
                        ? t(
                              'reinsurance.attrMap.updateSuccess',
                              'Attribute mapping updated successfully'
                          )
                        : t(
                              'reinsurance.attrMap.addSuccess',
                              'Attribute mapping added successfully'
                          )
                )
                setIsFormOpen(false)
                setEditingItem(null)
                invalidate()
            } catch (err) {
                const message =
                    err instanceof Error ? err.message : 'Failed to save'
                toast.error(message)
            } finally {
                setIsSaving(false)
            }
        },
        [editingItem, invalidate, t]
    )

    // --- Delete ---
    const handleDeleteRequest = useCallback((item: IRICessionGroupAttrMap) => {
        setDeleteTarget(item)
        setIsDeleteConfirmOpen(true)
    }, [])

    const handleDeleteCancel = useCallback(() => {
        setIsDeleteConfirmOpen(false)
        setDeleteTarget(null)
    }, [])

    const handleDeleteConfirm = useCallback(async () => {
        if (!deleteTarget) return
        setIsDeleting(true)
        try {
            const success = await attrMapService.delete(
                deleteTarget.ricessiongroupattrmapid
            )
            if (success) {
                toast.success(
                    t(
                        'reinsurance.attrMap.deleteSuccess',
                        'Attribute mapping deleted successfully'
                    )
                )
                setIsDeleteConfirmOpen(false)
                setDeleteTarget(null)
                invalidate()
            } else {
                toast.error(
                    t(
                        'reinsurance.attrMap.deleteError',
                        'Failed to delete attribute mapping'
                    )
                )
            }
        } catch {
            toast.error(
                t(
                    'reinsurance.attrMap.deleteError',
                    'Failed to delete attribute mapping'
                )
            )
        } finally {
            setIsDeleting(false)
        }
    }, [deleteTarget, invalidate, t])

    return {
        // Data
        attrMaps,
        isLoading,

        // Add/Edit
        isFormOpen,
        editingItem,
        isSaving,
        handleAdd,
        handleEdit,
        handleFormClose,
        handleSave,

        // Delete
        deleteTarget,
        isDeleteConfirmOpen,
        isDeleting,
        handleDeleteRequest,
        handleDeleteCancel,
        handleDeleteConfirm,

        // Refresh
        refetch,
    }
}
