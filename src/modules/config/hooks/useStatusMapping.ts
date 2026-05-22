import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { CACHE_TIMES } from '@/lib/queryClient'
import { getSelectedConfig } from '@/utils/apiClient'
import toast from '@/utils/toast'
import { statusMappingService } from '../services/statusMappingService'
import { StatusMappingItem } from '../types'

export const useStatusMapping = () => {
    const { productid, transactioncode } = getSelectedConfig()

    return useQuery({
        queryKey: ['status-mapping', productid, transactioncode],
        queryFn: () => statusMappingService.getStatusMapping(),
        select: (data) => {
            const item1 =
                data?.response?.Item1 ?? data?.Item1 ?? data?.response ?? data
            const rows = (item1?.datatableresponse ?? []) as StatusMappingItem[]
            return rows
        },
        ...CACHE_TIMES.STANDARD,
    })
}

export const useSaveStatusMapping = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (producttransactionstatusmaps: Record<string, unknown>[]) =>
            statusMappingService.saveStatusMapping(
                producttransactionstatusmaps
            ),
        onSuccess: () => {
            toast.success('Status mapping saved successfully')
            queryClient.invalidateQueries({ queryKey: ['status-mapping'] })
        },
        onError: () => {
            toast.error('Failed to save status mapping')
        },
    })
}
