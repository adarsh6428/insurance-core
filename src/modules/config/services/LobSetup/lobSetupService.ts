import { API_ENDPOINTS, API_HEADERS } from '@/constants/api'
import { apiClient, validateAPIResponse } from '@/utils'

import {
    LobSetupResponse,
    LobSubLobMasterResponse,
    ProductResponse,
} from '../../types/LobSetup'

/**
 * Fetch LOB and Sub-LOB master data using the provided API configuration
 * @deprecated Use fetchLobSubLobMaster instead
 */
export async function fetchMasterKeywords() {
    const payload = {
        isfilterbybaseinput: false,
        keywordnames: ['SUBLOB', 'LOB'],
        param: {
            keywordnames: ['SUBLOB', 'LOB'],
        },
    }

    const response = await apiClient.post<LobSetupResponse>(
        API_ENDPOINTS.COMMON.GET_MASTER_KEYWORD_VALUES,
        payload
    )

    return validateAPIResponse(response.data, 'Failed to fetch LOB Setup data')
}

/**
 * Fetch LOB and Sub-LOB master data from the GetLobSubLobMaster API.
 * Returns a flat list of LOB/Sub-LOB pairs scoped to the given regcode/companycode.
 */
export async function fetchLobSubLobMaster(
    companycode: string,
    regcode: string,
    appcode: string
) {
    const payload = { companycode, regcode, appcode }

    const response = await apiClient.post<LobSubLobMasterResponse>(
        API_ENDPOINTS.COMMON.GET_LOB_SUBLOB_MASTER,
        payload
    )

    return validateAPIResponse(
        response.data,
        'Failed to fetch LOB Sub-LOB master data'
    )
}

/**
 * Fetch all products from GetProductMasterList to calculate LOB/Sub-LOB product counts
 */
export async function fetchProductMasterList(
    companycode: string
): Promise<ProductResponse['response']> {
    const response = await apiClient.post<ProductResponse>(
        API_ENDPOINTS.PRODUCT_CONFIG.PRODUCT.GET_LIST,
        { companycode },
        { headers: API_HEADERS.STANDARD }
    )

    return validateAPIResponse(response.data, 'Failed to fetch products')
}
