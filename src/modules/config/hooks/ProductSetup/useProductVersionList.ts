import { useQuery } from '@tanstack/react-query'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import { productService } from '../../services/ProductSetup/productServicesFunctionality'
import type { ProductAllConfigResponse } from '../../types/ProductSetup/ProductSetup.types'

export function useProductVersionList(productId: number | null): {
    data: ProductAllConfigResponse | undefined
    isLoading: boolean
    isFetching: boolean
    isError: boolean
    refetch: () => void
} {
    return useQuery({
        queryKey: queryKeys.configProducts.versions(productId!),
        queryFn: () => productService.getVersionList(productId!),
        enabled: !!productId,
        ...CACHE_TIMES.STANDARD,
    })
}
