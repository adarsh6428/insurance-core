/**
 * UIN Details Service
 * API service for UIN CRUD and condition builder keyword operations
 */

import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import type {
    IProductUIN,
    IKeywordOption,
    IKeywordValueOption,
    IProductCoverageMap,
    ISaveProductUINItem,
} from '../../types/UINDetails/UINDetails.types'

interface ApiResponse<T> {
    response?: T[]
}

// ============================================================================
// UIN List
// ============================================================================

/**
 * Fetch UIN list for a product
 */
async function getProductUINList(productId: number): Promise<IProductUIN[]> {
    const response = await apiClient.post<ApiResponse<IProductUIN>>(
        API_ENDPOINTS.PRODUCT_CONFIG.UIN.GET_LIST,
        { productid: productId }
    )
    return Array.isArray(response.data?.response) ? response.data.response : []
}

// ============================================================================
// Condition Builder — Keywords
// ============================================================================

/**
 * Fetch product keywords for condition builder Input dropdown.
 * keywordcaption → shown in UI, keyword → sent to backend.
 */
async function getProductKeywords(): Promise<IKeywordOption[]> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<IKeywordOption>>(
        API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.GET_LIST,
        {
            productid:
                config.productid != null ? String(config.productid) : null,
            lob: config.lob ?? null,
            sublob: config.sublob ?? null,
            transactioncode: config.transactioncode ?? null,
            calcstep: config.calcstep ?? null,
            prodtype: config.prodtype ?? null,
            companycode: config.companycode,
            keywordsection: null,
        }
    )

    return Array.isArray(response.data?.response) ? response.data.response : []
}

/**
 * Fetch keyword values for condition builder Value dropdown.
 * Only called when keywordtype is 'List'.
 */
async function getProductKeywordValues(
    keyword: string
): Promise<IKeywordValueOption[]> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<IKeywordValueOption>>(
        API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.GET_VALUES,
        {
            productid: config.productid ?? null,
            lob: config.lob ?? null,
            sublob: config.sublob ?? null,
            transactioncode: config.transactioncode ?? null,
            calcstep: config.calcstep ?? null,
            prodtype: config.prodtype ?? null,
            companycode: config.companycode,
            keywordlist: [keyword],
        }
    )

    return Array.isArray(response.data?.response) ? response.data.response : []
}

// ============================================================================
// Comparer Types (Operator dropdown)
// ============================================================================

interface IMasterOption {
    code: string
    display: string
}

interface IMasterResponse {
    mastertypecode: string
    validoptions: IMasterOption[]
}

/**
 * Fetch comparer types from GetFieldValueCodeMasters.
 * display → shown in UI, code → sent to backend.
 */
async function getComparerTypes(): Promise<IMasterOption[]> {
    const config = getSelectedConfig()

    const response = await apiClient.post<{
        response?: { fieldvaluecoderesponse: IMasterResponse[] }
    }>(API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS, {
        fieldvaluecode: [{ fieldvaluecode: 'COMPARERTYPE' }],
        param: {
            companycode: config.companycode,
        },
    })

    const masters = response.data?.response?.fieldvaluecoderesponse ?? []
    const comparerMaster = masters.find(
        (m) => m.mastertypecode === 'COMPARERTYPE'
    )
    return comparerMaster?.validoptions ?? []
}

// ============================================================================
// Coverage Map
// ============================================================================

/**
 * Fetch product coverage map for Coverage Code dropdown.
 * coveragename → shown in UI, coveragecode → sent to backend.
 */
async function getProductCoverageMap(): Promise<IProductCoverageMap[]> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<IProductCoverageMap>>(
        API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.GET_PRODUCT_MAP,
        {
            productid:
                config.productid != null ? String(config.productid) : null,
            companycode: config.companycode,
            lob: config.lob ?? null,
            sublob: config.sublob ?? null,
            transactioncode: config.transactioncode ?? null,
            calcstep: config.calcstep ?? null,
            prodtype: config.prodtype ?? null,
        }
    )

    return Array.isArray(response.data?.response) ? response.data.response : []
}

// ============================================================================
// Save UIN
// ============================================================================

/**
 * Save/create product UIN.
 * API expects an array of UIN items.
 */
async function saveProductUIN(items: ISaveProductUINItem[]): Promise<unknown> {
    const response = await apiClient.post(
        API_ENDPOINTS.PRODUCT_CONFIG.UIN.SAVE,
        items
    )
    return response.data
}

// ============================================================================
// Export service object
// ============================================================================

export const uinService = {
    getList: getProductUINList,
    save: saveProductUIN,
    getKeywords: getProductKeywords,
    getKeywordValues: getProductKeywordValues,
    getComparerTypes: getComparerTypes,
    getCoverageMap: getProductCoverageMap,
}
