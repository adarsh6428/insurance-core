import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { CACHE_TIMES } from '@/lib/queryClient'
import toast from '@/utils/toast'
import { uinService } from '../../services/UINDetails/uinService'
import type { ISaveProductUINItem } from '../../types/UINDetails/UINDetails.types'

export function useProductUINList(productId: number | null) {
    return useQuery({
        queryKey: ['productUIN', productId],
        queryFn: () => uinService.getList(productId!),
        enabled: !!productId,
        ...CACHE_TIMES.STANDARD,
    })
}

export function useSaveProductUIN(productId: number | null) {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (items: ISaveProductUINItem[]) => uinService.save(items),
        onSuccess: () => {
            toast.success('UIN saved successfully')
            queryClient.invalidateQueries({
                queryKey: ['productUIN', productId],
            })
        },
        onError: () => {
            toast.error('Failed to save UIN')
        },
    })
}
