/**
 * useDocConfig Hook
 * Business logic for Document Configuration page — listing, filtering, save, state.
 */

import { useState, useCallback, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import { useTranslation } from '@/context/LanguageContext'
import {
    fetchDocConfigList,
    saveDocConfig,
    deleteDocConfig,
} from '../services/docConfigService'
import type { IDocConfigItem } from '../types'
import { DOC_CONFIG_QUERY_KEY } from '../constants'

export function useDocConfig() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const { selectedConfig, user } = useAuthStore()
    const { showToast } = useUIStore()

    // ─── Local UI state
    const [searchTerm, setSearchTerm] = useState('')
    const [addModalOpen, setAddModalOpen] = useState(false)
    const [editItem, setEditItem] = useState<IDocConfigItem | null>(null)
    const [editDrawerOpen, setEditDrawerOpen] = useState(false)
    const [deleteItem, setDeleteItem] = useState<IDocConfigItem | null>(null)

    // ─── Fetch doc config list
    const {
        data: items = [],
        isLoading,
        refetch,
    } = useQuery({
        queryKey: [
            DOC_CONFIG_QUERY_KEY,
            selectedConfig.companycode,
            selectedConfig.productid,
            selectedConfig.lob,
            selectedConfig.sublob,
            selectedConfig.transactioncode,
            selectedConfig.riderid,
        ],
        queryFn: () =>
            fetchDocConfigList({
                productid: selectedConfig.productid
                    ? Number(selectedConfig.productid)
                    : null,
                riderid: selectedConfig.riderid
                    ? Number(selectedConfig.riderid)
                    : null,
                lob: selectedConfig.lob || null,
                sublob: selectedConfig.sublob || null,
                transactioncode: selectedConfig.transactioncode || null,
                companycode: selectedConfig.companycode || null,
                doccategory: null,
            }),
        staleTime: 5 * 60 * 1000,
    })

    // ─── Save mutation (Add — simple name-only save)
    const saveMutation = useMutation({
        mutationFn: saveDocConfig,
        onSuccess: () => {
            showToast(
                t(
                    'config.docConfig.saveSuccess',
                    'Document configuration saved successfully'
                ),
                'success'
            )
            queryClient.invalidateQueries({ queryKey: [DOC_CONFIG_QUERY_KEY] })
            setAddModalOpen(false)
        },
        onError: (error: Error) => {
            showToast(
                t('config.docConfig.saveError', 'Failed to save: {{error}}', {
                    error: error.message,
                }),
                'error'
            )
        },
    })

    // ─── Delete mutation
    const deleteMutation = useMutation({
        mutationFn: deleteDocConfig,
        onSuccess: () => {
            showToast(
                t(
                    'config.docConfig.deleteSuccess',
                    'Document configuration deleted successfully'
                ),
                'success'
            )
            queryClient.invalidateQueries({ queryKey: [DOC_CONFIG_QUERY_KEY] })
            setDeleteItem(null)
        },
        onError: (error: Error) => {
            showToast(
                t(
                    'config.docConfig.deleteError',
                    'Failed to delete: {{error}}',
                    {
                        error: error.message,
                    }
                ),
                'error'
            )
        },
    })

    // ─── Filtered items (search by name, type, template, status)
    const filteredItems = useMemo(() => {
        if (!searchTerm.trim()) return items
        const term = searchTerm.toLowerCase()
        return items.filter(
            (item) =>
                item.configdocname?.toLowerCase().includes(term) ||
                item.configdoctype?.toLowerCase().includes(term) ||
                item.doccateg?.toLowerCase().includes(term) ||
                item.statuscode?.toLowerCase().includes(term) ||
                item.statusname?.toLowerCase().includes(term)
        )
    }, [items, searchTerm])

    // ─── Handlers
    const handleAdd = useCallback(() => {
        setAddModalOpen(true)
    }, [])

    const handleEdit = useCallback((item: IDocConfigItem) => {
        setEditItem(item)
        setEditDrawerOpen(true)
    }, [])

    const handleDelete = useCallback((item: IDocConfigItem) => {
        setDeleteItem(item)
    }, [])

    const handleConfirmDelete = useCallback(() => {
        if (!deleteItem) return
        deleteMutation.mutate(deleteItem.configdocmappingcode)
    }, [deleteItem, deleteMutation])

    const handleSave = useCallback(
        async (data: { configdocname: string }) => {
            saveMutation.mutate({
                configdocname: data.configdocname,
                addedupdatedby: user?.id || '',
            })
        },
        [saveMutation, user]
    )

    const handleConfigure = useCallback(
        (item: IDocConfigItem) => {
            if (!item.configdoctype) {
                showToast(
                    t(
                        'config.docConfig.editFirstForConfigure',
                        'Please edit this document and set Config Doc Type before configuring.'
                    ),
                    'warning'
                )
                setEditItem(item)
                setEditDrawerOpen(true)
                return
            }
            const encoded = btoa(item.configdocmappingcode)
            if (item.variationtype === 'MULTIPLE') {
                navigate(`/config/doc-config/${encoded}/variants`, {
                    state: { docItem: item },
                })
            } else {
                navigate(`/config/doc-config/${encoded}`, {
                    state: { docItem: item },
                })
            }
        },
        [navigate, showToast, t]
    )

    return {
        // Data
        items: filteredItems,
        totalCount: items.length,
        filteredCount: filteredItems.length,
        isLoading,
        refetch,

        // Search
        searchTerm,
        setSearchTerm,

        // Add modal
        addModalOpen,
        setAddModalOpen,
        handleAdd,
        handleSave,
        isSaving: saveMutation.isPending,

        // Edit drawer
        editItem,
        editDrawerOpen,
        setEditDrawerOpen,
        handleEdit,

        // Delete
        deleteItem,
        setDeleteItem,
        handleDelete,
        handleConfirmDelete,
        isDeleting: deleteMutation.isPending,

        // Configure
        handleConfigure,
    }
}
