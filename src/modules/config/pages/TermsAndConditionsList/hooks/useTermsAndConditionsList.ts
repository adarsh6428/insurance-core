import { useState, useMemo, useCallback } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { useFeedbackContext } from '@/components/ui/feedback/FeedbackProvider'
import {
    useTermConditionMasterList,
    useSaveTermConditionMaster,
} from '../../../hooks/useTermsAndConditionsConfig'
import type {
    ITermConditionMasterResponse,
    TermType,
} from '../../../types/termsAndConditions.types'
import type { TermListView } from '../types'

export function useTermsAndConditionsList() {
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedbackContext()

    // State
    const [activeStep, setActiveStep] = useState<TermListView>('all')
    const [searchText, setSearchText] = useState('')
    const [editorOpen, setEditorOpen] = useState(false)
    const [editItem, setEditItem] =
        useState<ITermConditionMasterResponse | null>(null)
    const [defaultTermType, setDefaultTermType] = useState<
        TermType | undefined
    >(undefined)
    const [deleteItem, setDeleteItem] =
        useState<ITermConditionMasterResponse | null>(null)
    const [viewItem, setViewItem] =
        useState<ITermConditionMasterResponse | null>(null)

    // Data
    const {
        data: items = [],
        isLoading,
        refetch,
    } = useTermConditionMasterList({})
    const deleteMutation = useSaveTermConditionMaster()

    // Handlers
    const handleAdd = useCallback((termType?: TermType) => {
        setEditItem(null)
        setDefaultTermType(termType)
        setEditorOpen(true)
    }, [])

    const handleEdit = useCallback((item: ITermConditionMasterResponse) => {
        setEditItem(item)
        setDefaultTermType(undefined)
        setEditorOpen(true)
    }, [])

    const handleView = useCallback((item: ITermConditionMasterResponse) => {
        setViewItem(item)
    }, [])

    const handleDelete = useCallback((item: ITermConditionMasterResponse) => {
        setDeleteItem(item)
    }, [])

    const handleConfirmDelete = useCallback(async () => {
        if (!deleteItem) return

        try {
            await deleteMutation.mutateAsync({
                termconditionlist: [
                    {
                        termsconditionid: deleteItem.termsconditionid,
                        termcode: deleteItem.termcode,
                        termtype: deleteItem.termtype,
                        isdeleted: true,
                    },
                ],
            })
            showSuccess(
                t(
                    'config.termsConditions.deleteSuccess',
                    'Term & condition deleted successfully'
                )
            )
            setDeleteItem(null)
        } catch {
            showError(
                t(
                    'config.termsConditions.deleteError',
                    'Failed to delete term & condition'
                )
            )
        }
    }, [deleteItem, deleteMutation, showSuccess, showError, t])

    const handleEditorSave = useCallback(() => {
        refetch()
    }, [refetch])

    // Tab counts
    const viewCounts = useMemo(
        () => ({
            all: items.length,
            lob: items.filter((i) => i.lob).length,
            product: items.filter((i) => i.productid).length,
        }),
        [items]
    )

    return {
        // State
        activeStep,
        setActiveStep,
        searchText,
        setSearchText,
        editorOpen,
        setEditorOpen,
        editItem,
        defaultTermType,
        deleteItem,
        setDeleteItem,
        viewItem,
        setViewItem,
        // Data
        items,
        isLoading,
        deleteMutation,
        // Handlers
        handleAdd,
        handleEdit,
        handleView,
        handleDelete,
        handleConfirmDelete,
        handleEditorSave,
        refetch,
        // Computed
        viewCounts,
    }
}
