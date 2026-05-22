/**
 * useKeywordSet Hook
 * Business logic for KeywordSet listing page — listing, filtering, CRUD, state.
 */

import { useState, useCallback, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import { useTranslation } from '@/context/LanguageContext'
import {
    upsertKeywordSet,
    deleteKeywordSet,
} from '../services/keywordSetService'
import {
    upsertMasterKeywordValue,
    getMasterKeywordValuesByNames,
} from '@modules/config/services/keywordService'
import type { IKeywordSetItem, IKeywordSetUpsertItem } from '../types'
import { KEYWORD_SET_QUERY_KEY } from '../constants'

export function useKeywordSet() {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const { selectedConfig } = useAuthStore()
    const { showToast } = useUIStore()

    // ─── Local UI state
    const [searchTerm, setSearchTerm] = useState('')
    const [editItem, setEditItem] = useState<IKeywordSetItem | null>(null)
    const [editorOpen, setEditorOpen] = useState(false)
    const [deleteItem, setDeleteItem] = useState<IKeywordSetItem | null>(null)
    const [addGroupModalOpen, setAddGroupModalOpen] = useState(false)

    // ─── Fetch keyword set list via GetMasterKeywordValues
    const {
        data: items = [],
        isLoading,
        refetch,
    } = useQuery({
        queryKey: [KEYWORD_SET_QUERY_KEY, selectedConfig.companycode],
        queryFn: async () => {
            const raw = await getMasterKeywordValuesByNames(
                ['KEYWORDSETNAMES'],
                selectedConfig.companycode || null,
                {
                    groupprioritykeys: ['RegCode', 'COMPANYCODE'],
                }
            )
            return raw.map(
                (r) =>
                    ({
                        ...r,
                        keywordsetid: String(r.id ?? ''),
                        keywordsetcode:
                            r.keyworddisplay || r.keywordvalue || '',
                    }) as IKeywordSetItem & typeof r
            )
        },
        staleTime: 5 * 60 * 1000,
    })

    // ─── Upsert mutation (handles both add and edit)
    const upsertMutation = useMutation({
        mutationFn: (items: IKeywordSetUpsertItem[]) => upsertKeywordSet(items),
        onSuccess: () => {
            showToast(
                t(
                    'config.keywordSet.saveSuccess',
                    'Keyword set saved successfully'
                ),
                'success'
            )
            queryClient.invalidateQueries({
                queryKey: [KEYWORD_SET_QUERY_KEY],
            })
            setEditorOpen(false)
            setEditItem(null)
        },
        onError: (error: Error) => {
            showToast(
                t('config.keywordSet.saveError', 'Failed to save: {{error}}', {
                    error: error.message,
                }),
                'error'
            )
        },
    })

    // ─── Delete mutation
    const deleteMutation = useMutation({
        mutationFn: (keywordsetid: string) =>
            deleteKeywordSet({
                keywordsetids: [keywordsetid],
                companycode: selectedConfig.companycode || null,
            }),
        onSuccess: () => {
            showToast(
                t(
                    'config.keywordSet.deleteSuccess',
                    'Keyword set deleted successfully'
                ),
                'success'
            )
            queryClient.invalidateQueries({
                queryKey: [KEYWORD_SET_QUERY_KEY],
            })
            setDeleteItem(null)
        },
        onError: (error: Error) => {
            showToast(
                t(
                    'config.keywordSet.deleteError',
                    'Failed to delete: {{error}}',
                    {
                        error: error.message,
                    }
                ),
                'error'
            )
        },
    })

    // ─── Add keyword group name mutation (modal)
    const addKeywordGroupMutation = useMutation({
        mutationFn: (name: string) =>
            upsertMasterKeywordValue({
                companycode: selectedConfig.companycode || null,
                masterkeywordvaluedtoList: [
                    {
                        id: 0,
                        keyword: 'KEYWORDSETNAMES',
                        keyworddisplay: name,
                        keywordvalue: name,
                        regcode: selectedConfig.regcode || null,
                        companycode: selectedConfig.companycode || null,
                        lob: null,
                        sublob: null,
                        isdeleted: false,
                        defaultselected: false,
                    },
                ],
            }),
        onSuccess: () => {
            showToast(
                t(
                    'config.keywordSet.addGroupSuccess',
                    'Keyword set added successfully'
                ),
                'success'
            )
            queryClient.invalidateQueries({
                queryKey: [KEYWORD_SET_QUERY_KEY],
            })
            setAddGroupModalOpen(false)
        },
        onError: (error: Error) => {
            showToast(
                t(
                    'config.keywordSet.addGroupError',
                    'Failed to add keyword set: {{error}}',
                    { error: error.message }
                ),
                'error'
            )
        },
    })

    const handleAddKeywordGroup = useCallback(
        (name: string) => {
            addKeywordGroupMutation.mutate(name)
        },
        [addKeywordGroupMutation]
    )

    // ─── Filtered items (search by code)
    const filteredItems = useMemo(() => {
        if (!searchTerm.trim()) return items
        const term = searchTerm.toLowerCase()
        return items.filter((item) =>
            item.keywordsetcode?.toLowerCase().includes(term)
        )
    }, [items, searchTerm])

    // ─── Handlers
    const handleAdd = useCallback(() => {
        setEditItem(null)
        setEditorOpen(true)
    }, [])

    const handleEdit = useCallback((item: IKeywordSetItem) => {
        setEditItem(item)
        setEditorOpen(true)
    }, [])

    const handleDelete = useCallback((item: IKeywordSetItem) => {
        setDeleteItem(item)
    }, [])

    const handleConfirmDelete = useCallback(() => {
        if (!deleteItem) return
        deleteMutation.mutate(deleteItem.keywordsetid)
    }, [deleteItem, deleteMutation])

    const handleSave = useCallback(
        async (data: IKeywordSetUpsertItem) => {
            upsertMutation.mutate([data])
        },
        [upsertMutation]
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

        // Editor (add + edit)
        editItem,
        editorOpen,
        setEditorOpen,
        handleAdd,
        handleEdit,
        handleSave,
        isSaving: upsertMutation.isPending,

        // Delete
        deleteItem,
        setDeleteItem,
        handleDelete,
        handleConfirmDelete,
        isDeleting: deleteMutation.isPending,

        // Add keyword group (modal)
        addGroupModalOpen,
        setAddGroupModalOpen,
        handleAddKeywordGroup,
        isAddingGroup: addKeywordGroupMutation.isPending,
    }
}
