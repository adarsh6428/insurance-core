import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryClient'
import { productService } from '../../services/ProductSetup/productServicesFunctionality'
import type {
    SaveProductVersionPayload,
    BaseApiError,
} from '../../types/ProductSetup/ProductSetup.types'
import { toast } from '@/utils/toast'
import { useTranslation } from '@/context/LanguageContext'

/**
 * Hook to save (create or update) a product version via SaveProductVersion API.
 * On success, invalidates the versions query for the given productId so the
 * ProductVersionList re-fetches automatically.
 *
 * @param productId - The product whose versions cache should be invalidated on success
 */
export function useProductVersionSave(productId: number | null) {
    const queryClient = useQueryClient()
    const { t } = useTranslation()

    return useMutation({
        mutationFn: (payload: SaveProductVersionPayload) =>
            productService.saveProductVersion(payload),

        onSuccess: () => {
            // Refetch the version list for this product so UI is always up-to-date
            if (productId) {
                queryClient.invalidateQueries({
                    queryKey: queryKeys.configProducts.versions(productId),
                })
            }

            toast.success(
                t(
                    'config.productVersion.saveSuccess',
                    'Version saved successfully'
                )
            )
        },

        onError: (error: BaseApiError) => {
            const message =
                error?.response?.data?.statusMsg ||
                error?.message ||
                t('config.productVersion.saveError', 'Failed to save version')
            toast.error(message)
        },
    })
}
