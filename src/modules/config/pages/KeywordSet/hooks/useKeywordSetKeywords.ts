/**
 * useKeywordSetKeywords Hook
 * Fetches and manages keywords configured within a specific keyword set.
 */

import { useState, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import { useTranslation } from '@/context/LanguageContext'
import { fetchKeywordsBySetCode } from '../services/keywordSetService'
import { deleteKeyword } from '@modules/config/services/keywordService'
import type { ProductKeyword } from '@modules/config/types/inputKeywords/NewKeywordListV1Types'

const KEYWORD_SET_KEYWORDS_QUERY_KEY = 'keywordSetKeywords'

export function useKeywordSetKeywords(keywordsetcode: string | null) {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const { selectedConfig } = useAuthStore()
    const { showToast } = useUIStore()

    const [deleteTarget, setDeleteTarget] = useState<ProductKeyword | null>(
        null
    )

    // ─── Fetch keywords for this set
    const {
        data: keywords = [],
        isLoading,
        refetch,
    } = useQuery({
        queryKey: [
            KEYWORD_SET_KEYWORDS_QUERY_KEY,
            keywordsetcode,
            selectedConfig.companycode,
        ],
        queryFn: () =>
            fetchKeywordsBySetCode({
                keywordsetcodes: [keywordsetcode!],
                companycode: selectedConfig.companycode || null,
                regcode: selectedConfig.regcode || null,
                appcode: selectedConfig.appcode || null,
            }),
        enabled: !!keywordsetcode,
        staleTime: 2 * 60 * 1000,
    })

    // ─── Delete keyword mutation
    const deleteMutation = useMutation({
        mutationFn: (item: ProductKeyword) =>
            deleteKeyword({
                productid: null,
                transactioncode: null,
                sublob: null,
                lob: null,
                calcstep: null,
                keywordidslist: [String(item.keywordid ?? '')],
            }),
        onSuccess: () => {
            showToast(
                t(
                    'config.keywordSet.keywordDeleteSuccess',
                    'Keyword deleted successfully'
                ),
                'success'
            )
            queryClient.invalidateQueries({
                queryKey: [KEYWORD_SET_KEYWORDS_QUERY_KEY, keywordsetcode],
            })
            setDeleteTarget(null)
        },
        onError: (error: Error) => {
            showToast(
                t(
                    'config.keywordSet.keywordDeleteError',
                    'Failed to delete keyword: {{error}}',
                    { error: error.message }
                ),
                'error'
            )
        },
    })

    const handleDeleteKeyword = useCallback((item: ProductKeyword) => {
        setDeleteTarget(item)
    }, [])

    const handleConfirmDeleteKeyword = useCallback(() => {
        if (!deleteTarget) return
        deleteMutation.mutate(deleteTarget)
    }, [deleteTarget, deleteMutation])

    return {
        keywords,
        isLoading,
        refetch,

        // Delete
        deleteTarget,
        setDeleteTarget,
        handleDeleteKeyword,
        handleConfirmDeleteKeyword,
        isDeleting: deleteMutation.isPending,
    }
}
