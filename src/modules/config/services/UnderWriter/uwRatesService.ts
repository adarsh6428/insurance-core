/**
 * UW Rates Service
 * API service for fetching LOB/SubLOB keywords and product masters for the UW Rates tree
 */

import { API_ENDPOINTS } from '@/constants/api'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'

import type { ApiResponse } from '../../types'
import type {
    IKeywordValueItem,
    IProductMasterRow,
} from '../../types/UW/uwRates.types'

// ============================================================================
// API Functions
// ============================================================================

export async function fetchLobSubLobKeywords(): Promise<IKeywordValueItem[]> {
    const response = await apiClient.post<ApiResponse<IKeywordValueItem[]>>(
        API_ENDPOINTS.COMMON.GET_MASTER_KEYWORD_VALUES,
        {
            isfilterbybaseinput: false,
            keywordnames: ['SUBLOB', 'LOB'],
            param: {
                keywordnames: ['SUBLOB', 'LOB'],
            },
        }
    )
    return response.data.response || []
}

export async function fetchAllProducts(): Promise<IProductMasterRow[]> {
    const { companycode } = getSelectedConfig()
    const response = await apiClient.post<ApiResponse<IProductMasterRow[]>>(
        API_ENDPOINTS.PRODUCT_CONFIG.PRODUCT.GET_LIST,
        {
            companycode,
        }
    )
    return response.data.response || []
}

// ============================================================================
// Service Export
// ============================================================================

export const uwRatesService = {
    fetchLobSubLobKeywords,
    fetchAllProducts,
}
