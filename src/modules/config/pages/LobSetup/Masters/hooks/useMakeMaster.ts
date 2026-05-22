import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/utils/toast'
import { CACHE_TIMES } from '@/lib/queryClient'
import {
    fetchMakeMasterData,
    saveMakeMasterData,
    deleteMakeMasterData,
} from '@/modules/config/services/LobSetup/makeMasterService'

const QUERY_KEY = ['config', 'masters', 'makeMaster'] as const

export function useMakeMasterData() {
    return useQuery({
        queryKey: [...QUERY_KEY],
        queryFn: fetchMakeMasterData,
        ...CACHE_TIMES.STANDARD,
    })
}

export function useSaveMakeMaster({
    onSuccess,
}: { onSuccess?: () => void } = {}) {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: saveMakeMasterData,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [...QUERY_KEY] })
            toast.success('Make saved successfully')
            onSuccess?.()
        },
        onError: (error: Error) => {
            toast.error(error.message || 'Failed to save make')
        },
    })
}

export function useDeleteMakeMaster({
    onSuccess,
}: { onSuccess?: () => void } = {}) {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: deleteMakeMasterData,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [...QUERY_KEY] })
            toast.success('Make deleted successfully')
            onSuccess?.()
        },
        onError: () => {
            toast.error('Failed to delete make')
        },
    })
}
