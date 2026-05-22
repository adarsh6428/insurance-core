import { API_ENDPOINTS } from '@/constants'
import { ProductKeyword } from '@/types'
import { ApiResponse } from '@/types/api.types'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'

import {
    IUpsertProductKeywordPayload,
    IUpsertProductKeywordValuePayload,
} from '../../types/ProductGenericSetup/policyTerm.types'
import {
    fetchMasterKeywordsResponse,
    GetKeywordsParams,
    getKeywordsResponse,
    getProductKeywordParams,
    getProductKeywordResponse,
} from '../../types/ProductGenericSetup/types'

export class PolicyTermService {
    static async getProductKeyword(
        params: getProductKeywordParams
    ): Promise<getProductKeywordResponse> {
        const response = await apiClient.post<ApiResponse<ProductKeyword[]>>(
            API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.GET_LIST,
            params
        )
        return {
            statusCode: response?.data?.statusCode,
            statusMsg: response?.data?.statusMsg,
            data: response?.data?.response,
        }
    }

    static async getMasterKeywordValues(
        keywordnames: string[]
    ): Promise<fetchMasterKeywordsResponse> {
        const { companycode, lob, sublob, calcstep, transactioncode } =
            getSelectedConfig()
        const response = await apiClient.post<ApiResponse<ProductKeyword[]>>(
            API_ENDPOINTS.COMMON.GET_MASTER_KEYWORD_VALUES,
            {
                keywordnames,
                lob,
                sublob,
                companycode,
                transactioncode: transactioncode ?? '',
                calcstep: calcstep ?? '',
                param: {
                    keywordnames: keywordnames,
                },
                groupprioritykeys: ['RegCode', 'COMPANYCODE'],
            }
        )
        return {
            statusCode: response?.data?.statusCode,
            statusMsg: response?.data?.statusMsg,
            data: response?.data?.response,
        }
    }

    static async getProductKeywordValue(
        params: GetKeywordsParams
    ): Promise<getKeywordsResponse> {
        const { companycode, lob, sublob } = getSelectedConfig()
        const response = await apiClient.post<ApiResponse<ProductKeyword[]>>(
            API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.GET_VALUES,
            {
                companycode,
                productid: params.productId,
                keyword: params.keyword,
                lob,
                sublob,
                transactioncode: params.transactioncode,
                calcstep: params.calcstep,
            }
        )
        return {
            statusCode: response?.data?.statusCode,
            statusMsg: response?.data?.statusMsg,
            data: response?.data?.response,
        }
    }

    static async upsertProductKeywordValue(
        payload: IUpsertProductKeywordValuePayload
    ): Promise<{ statusCode: number; statusMsg: string }> {
        const response = await apiClient.post<ApiResponse<{ message: string }>>(
            API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.UPSERT_VALUE,
            payload
        )
        return {
            statusCode: response?.data?.statusCode,
            statusMsg: response?.data?.statusMsg,
        }
    }

    static async upsertProductKeyword(
        payload: IUpsertProductKeywordPayload
    ): Promise<{ statusCode: number; statusMsg: string }> {
        const response = await apiClient.post<ApiResponse<{ message: string }>>(
            API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.UPSERT,
            payload
        )
        return {
            statusCode: response?.data?.statusCode,
            statusMsg: response?.data?.statusMsg,
        }
    }
}
