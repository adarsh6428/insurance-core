import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/utils/toast'
import { CACHE_TIMES } from '@/lib/queryClient'
import {
    fetchSubLobCategoryMapData,
    saveSubLobCategoryMapData,
    deleteSubLobCategoryMapData,
} from '@/modules/config/services/LobSetup/subLobCategoryMapService'

const QUERY_KEY = ['config', 'masters', 'subLobCategoryMap'] as const

export function useSubLobCategoryMapData() {
    return useQuery({
        queryKey: [...QUERY_KEY],
        queryFn: fetchSubLobCategoryMapData,
        ...CACHE_TIMES.STANDARD,
    })
}

export function useSaveSubLobCategoryMap({
    onSuccess,
}: { onSuccess?: () => void } = {}) {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: saveSubLobCategoryMapData,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [...QUERY_KEY] })
            toast.success('Sub-LOB category mapping saved successfully')
            onSuccess?.()
        },
        onError: (error: Error) => {
            toast.error(
                error.message || 'Failed to save sub-LOB category mapping'
            )
        },
    })
}

export function useDeleteSubLobCategoryMap({
    onSuccess,
}: { onSuccess?: () => void } = {}) {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: deleteSubLobCategoryMapData,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [...QUERY_KEY] })
            toast.success('Sub-LOB category mapping deleted successfully')
            onSuccess?.()
        },
        onError: () => {
            toast.error('Failed to delete sub-LOB category mapping')
        },
    })
}
