/**
 * Terms & Conditions Service
 * API service for T&C master configuration CRUD operations
 */

import { API_ENDPOINTS } from '@/constants/api'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import type { ApiResponse } from '../types'
import type {
    ITermConditionMasterResponse,
    ISaveTermConditionMasterRequest,
    IGetTermConditionMasterParams,
} from '../types/termsAndConditions.types'

// ============================================================================
// Read Operations
// ============================================================================

/**
 * Get list of term condition master records
 */
export async function getTermConditionMasterList(
    params: IGetTermConditionMasterParams
): Promise<ITermConditionMasterResponse[]> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<ITermConditionMasterResponse[]>
    >(API_ENDPOINTS.PRODUCT_CONFIG.GET_TERMS_CONDITIONS_MASTER, {
        companycode,
        regcode,
        filterparam: {},
        rolecode: params.rolecode,
        ...(params.lob && { lob: params.lob }),
        ...(params.sublob && { sublob: params.sublob }),
        ...(params.productid && { productid: params.productid }),
    })
    return response.data.response ?? []
}

// ============================================================================
// Write Operations
// ============================================================================

/**
 * Save or update term condition master records
 */
export async function saveTermConditionMaster(
    data: ISaveTermConditionMasterRequest
): Promise<ITermConditionMasterResponse[]> {
    const response = await apiClient.post<
        ApiResponse<ITermConditionMasterResponse[]>
    >(API_ENDPOINTS.PRODUCT_CONFIG.SAVE_TERMS_CONDITIONS_MASTER, data)
    return response.data.response ?? []
}

// ============================================================================
// Export convenience object
// ============================================================================

export const termsAndConditionsService = {
    getList: getTermConditionMasterList,
    save: saveTermConditionMaster,
}
