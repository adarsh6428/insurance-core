import { useQuery } from '@tanstack/react-query'

import { CACHE_TIMES } from '@/lib/queryClient'
import toast from '@/utils/toast'

import { BasicInformationService } from '../../services/ProductGenericSetup/basicInformationService'

// Query key factory
export const productKeys = {
    details: (lob: string, sublob: string, productId: string) =>
        ['product', 'details', lob, sublob, productId] as const,
}

// Hook for fetching product details
export const useProductDetails = (
    lob: string,
    sublob: string,
    productId: string,
    enabled: boolean = true
) => {
    return useQuery({
        queryKey: productKeys.details(lob, sublob, productId),
        queryFn: () =>
            BasicInformationService.getProductDetails(lob, sublob, productId),
        select: (response) => {
            // Handle 500 errors gracefully
            if (response?.status === 500) {
                toast.error(response?.data?.statusMsg)
                return []
            }
            return response?.data?.Item1?.datatableresponse || []
        },
        enabled,
        ...CACHE_TIMES.STANDARD,
    })
}
