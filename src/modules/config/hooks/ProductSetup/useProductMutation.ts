import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryClient'
import { productService } from '../../services/ProductSetup/productServicesFunctionality'
import type {
    SaveProductPayload,
    BaseApiError,
} from '../../types/ProductSetup/ProductSetup.types'
import { toast } from '@/utils/toast'
import { useTranslation } from '@/context/LanguageContext'

/**
 * Hook to manage product mutations (save/create)
 * Structured for easy maintenance in the ProductSetup flow
 */
export function useProductMutation() {
    const queryClient = useQueryClient()
    const { t } = useTranslation()

    // Mutation for saving/creating a product
    const saveProduct = useMutation({
        mutationFn: (payload: SaveProductPayload) =>
            productService.saveWithCustomPayload(payload),
        onSuccess: () => {
            // Invalidate product lists to refetch and update UI
            queryClient.invalidateQueries({
                queryKey: queryKeys.configProducts.lists(),
            })
            queryClient.invalidateQueries({
                queryKey: queryKeys.products.list(),
            })

            // Show success toast
            toast.success(
                t('config.products.saveSuccess', 'Product saved successfully')
            )
        },
        onError: (error: BaseApiError) => {
            // Show error toast
            // If the API returns a specific message, it might be in error.response.data
            const errorMessage =
                error?.response?.data?.statusMsg ||
                error?.message ||
                t('config.products.saveError', 'Failed to save product')

            toast.error(errorMessage)
        },
    })

    // Mutation for the specialized Copy Product API
    const copyProduct = useMutation({
        mutationFn: (data: {
            productid: string | number
            newproductid: string | number
            copyuserid: string
            // companycode: string
            // regcode: string
        }) => productService.copyProduct(data),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: queryKeys.configProducts.lists(),
            })
            queryClient.invalidateQueries({
                queryKey: queryKeys.products.list(),
            })

            toast.success(
                t('config.products.copySuccess', 'Product copied successfully')
            )
        },
        onError: (error: BaseApiError) => {
            const errorMessage =
                error?.response?.data?.statusMsg ||
                error?.message ||
                t('config.products.copyError', 'Failed to copy product')

            toast.error(errorMessage)
        },
    })

    return {
        saveProduct,
        copyProduct,
        isPending: saveProduct.isPending || copyProduct.isPending,
    }
}
