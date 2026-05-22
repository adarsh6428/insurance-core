import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/utils/toast'
import { CACHE_TIMES } from '@/lib/queryClient'
import {
    fetchVehicleMasterData,
    saveVehicleMasterData,
    deleteVehicleMasterData,
} from '@/modules/config/services/LobSetup/vehicleMasterService'

const QUERY_KEY = ['config', 'masters', 'vehicleMaster'] as const

export function useVehicleMasterData() {
    return useQuery({
        queryKey: [...QUERY_KEY],
        queryFn: fetchVehicleMasterData,
        ...CACHE_TIMES.STANDARD,
    })
}

export function useSaveVehicleMaster({
    onSuccess,
}: { onSuccess?: () => void } = {}) {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: saveVehicleMasterData,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [...QUERY_KEY] })
            toast.success('Vehicle saved successfully')
            onSuccess?.()
        },
        onError: (error: Error) => {
            toast.error(error.message || 'Failed to save vehicle')
        },
    })
}

export function useDeleteVehicleMaster({
    onSuccess,
}: { onSuccess?: () => void } = {}) {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: deleteVehicleMasterData,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [...QUERY_KEY] })
            toast.success('Vehicle deleted successfully')
            onSuccess?.()
        },
        onError: () => {
            toast.error('Failed to delete vehicle')
        },
    })
}
