/**
 * Motor Product Service
 * Dynamic product data — keywords, coverage options, add-ons
 */
import { fetchProductConfig } from '@/services/productConfig/api'
import type { ProductConfig } from '@/services/productConfig/types'
import { apiClient } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import type {
    IMotorSuggestionPlan,
    IMotorSuggestionRequest,
} from '../types/motor.types'

export const motorProductService = {
    /** Fetch product configuration data for a Motor product */
    getMotorProductData: (
        productId: number,
        lob: string,
        sublob: string
    ): Promise<ProductConfig> =>
        fetchProductConfig(productId, lob, sublob, 'ISSU', 'NBQUOTE'),

    /** Fetch dynamic plan suggestions from the product suggestion API */
    getMotorProductSuggestion: async (
        request: IMotorSuggestionRequest
    ): Promise<IMotorSuggestionPlan[]> => {
        const result = await apiClient.post(
            API_ENDPOINTS.PRODUCT_CONFIG.SUGGESTION.GET_PRODUCT_SUGGESTION,
            request
        )
        return result?.data?.response?.SuggestedProductList ?? []
    },
}
