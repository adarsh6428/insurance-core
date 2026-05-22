/**
 * KeywordSet Service — Real API Implementation
 */

import { API_ENDPOINTS } from '@/constants/api'
import apiClient from '@/utils/apiClient'
import type { ApiResponse } from '@modules/config/types'
import type { IFieldValueCodeResponse } from '@modules/config/pages/DocConfig/types'
import type {
    IKeywordSetItem,
    IKeywordSetListRequest,
    IKeywordSetUpsertItem,
    IKeywordSetDeleteRequest,
    IKeywordSetKeywordsRequest,
} from '../types'
import type { ProductKeyword } from '@modules/config/types/inputKeywords/NewKeywordListV1Types'

// Field value codes needed for KeywordSet editor dropdowns
const KEYWORD_SET_FIELD_VALUE_CODES = [
    { fieldvaluecode: 'LOBMASTER' },
    { fieldvaluecode: 'SUBLOBMASTER' },
    { fieldvaluecode: 'TRANSACTIONMASTER' },
    { fieldvaluecode: 'productmaster' },
]

/**
 * Fetch field value code masters for the KeywordSet editor dropdowns
 */
export async function fetchKeywordSetFieldMasters(): Promise<
    IFieldValueCodeResponse[]
> {
    const payload = {
        fieldvaluecode: KEYWORD_SET_FIELD_VALUE_CODES,
    }
    const response = await apiClient.post<
        ApiResponse<{ fieldvaluecoderesponse: IFieldValueCodeResponse[] }>
    >(API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS, payload)
    return response?.data?.response?.fieldvaluecoderesponse || []
}

/**
 * Fetch FPVL (product version list) with context params
 */
export async function fetchKeywordSetVersionOptions(params: {
    productid: number | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    companycode: string | null
    prodtype?: string | null
}): Promise<IFieldValueCodeResponse[]> {
    const payload = {
        companycode: params.companycode,
        fieldvaluecode: [{ fieldvaluecode: 'FPVL' }],
        param: {
            productid: params.productid,
            riderid: null,
            lob: params.lob || null,
            sublob: params.sublob || null,
            transactioncode: params.transactioncode || null,
            calcstep: params.calcstep || null,
            prodtype: params.prodtype || null,
            COMPANYCODE: params.companycode,
            versionid: null,
        },
    }
    const response = await apiClient.post<
        ApiResponse<{ fieldvaluecoderesponse: IFieldValueCodeResponse[] }>
    >(API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS, payload)
    return response?.data?.response?.fieldvaluecoderesponse || []
}

/**
 * Fetch keyword sets matching filter criteria
 * POST ProductConfig/api/GetKeywordSet
 */
export async function fetchKeywordSetList(
    params: IKeywordSetListRequest
): Promise<IKeywordSetItem[]> {
    const response = await apiClient.post<ApiResponse<IKeywordSetItem[]>>(
        API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD_SET.GET_LIST,
        params
    )
    return response.data.response ?? []
}

/**
 * Create or update keyword set(s)
 * POST ProductConfig/api/UpsertKeywordSet
 */
export async function upsertKeywordSet(
    items: IKeywordSetUpsertItem[]
): Promise<IKeywordSetItem[]> {
    const response = await apiClient.post<ApiResponse<IKeywordSetItem[]>>(
        API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD_SET.UPSERT,
        items
    )
    return response.data.response ?? []
}

/**
 * Delete keyword set(s) by IDs
 * POST ProductConfig/api/DeleteKeywordSet
 */
export async function deleteKeywordSet(
    params: IKeywordSetDeleteRequest
): Promise<void> {
    await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD_SET.DELETE,
        params
    )
}

/**
 * Fetch keywords configured in a keyword set
 * POST ProductConfig/api/getproductkeyword
 */
export async function fetchKeywordsBySetCode(
    params: IKeywordSetKeywordsRequest
): Promise<ProductKeyword[]> {
    const response = await apiClient.post<ApiResponse<ProductKeyword[]>>(
        API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.GET_LIST,
        params
    )
    return response.data.response ?? []
}
