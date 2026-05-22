import { API_ENDPOINTS } from '@/constants'
import { getUser } from '@/store/authStore'
import { ProductKeyword } from '@/types'
import { ApiResponse } from '@/types/api.types'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'

import {
    fetchMasterKeywordsResponse,
    GetKeywordsParams,
    getKeywordsResponse,
    getProductKeywordParams,
    getProductKeywordResponse,
    IKeywordSectionDetail,
} from '../../types/ProductGenericSetup/types'

export class genericInputService {
    static async getKeywordList(
        params: GetKeywordsParams
    ): Promise<getKeywordsResponse> {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post<ApiResponse<ProductKeyword[]>>(
            API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.GET_VALUES,
            {
                companycode: companycode,
                productid: params.productId,
                transactioncode: params.transactioncode,
                calcstep: params.calcstep,
                keyword: params.keyword,
            }
        )
        return {
            statusCode: response?.data?.statusCode,
            statusMsg: response?.data?.statusMsg,
            data: response?.data?.response,
        }
    }
    static async getFieldValueCodeMasters(fieldvaluecode: string) {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS,
            {
                companycode,
                fieldvaluecode: [{ fieldvaluecode }],
                param: {},
            }
        )
        return response?.data
    }

    static async fetchMasterKeywords(
        keywordnames: string[] = ['INPUTMODE'],
        companycode?: string
    ): Promise<fetchMasterKeywordsResponse> {
        const { lob, sublob } = getSelectedConfig()
        const payload = {
            keywordnames,
            lob: lob,
            sublob: sublob,
            companycode: companycode ? companycode : 'DEFAULT',
        }

        const response = await apiClient.post<ApiResponse<ProductKeyword[]>>(
            API_ENDPOINTS.COMMON.GET_MASTER_KEYWORD_VALUES,
            payload
        )

        return {
            statusCode: response?.data?.statusCode,
            statusMsg: response?.data?.statusMsg,
            data: response?.data?.response,
        }
    }
    static async replaceProductKeywordValue(params: {
        lob: string
        sublob: string
        productid: number
        transactioncode: string
        companycode?: string
        productkeywordvalues: {
            keyword: string
            keyworddisplay: string
            keywordvalueId?: string | null
            keywordvalueid?: string | null
            keywordvalue: string
            metadata?: string
            regcode: string | null
            addedby: string | null
        }[]
    }): Promise<{ statusCode: number; statusMsg: string }> {
        const response = await apiClient.post<ApiResponse<unknown>>(
            API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.REPLACE_VALUE,
            params
        )
        return {
            statusCode: response?.data?.statusCode,
            statusMsg: response?.data?.statusMsg,
        }
    }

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

    /**
     * ReplaceProductKeyword — saves selected keywords for a section (INSUREDSECTION / PROPOSERSECTION)
     * Same API for both Life Assured and Proposer, only keywordsection differs
     */
    static async replaceProductKeyword(
        selectedItems: IKeywordSectionDetail[],
        keywordsection: string
    ): Promise<{ statusCode: number; statusMsg: string }> {
        const config = getSelectedConfig()
        const user = getUser()
        const userId = user?.email ?? ''

        // Determine fieldsToMatch based on prodtype
        const prodtypeLower = (config.prodtype ?? '').toLowerCase()
        const fieldsToMatch =
            prodtypeLower === 'rider' ? 'riderid' : 'productid'

        const productkeywords = selectedItems.map((row) => {
            // Only send keywordid if it's a GUID (contains dashes), not a numeric master ID
            const kid = row.keywordid
            const validKeywordId =
                typeof kid === 'string' && kid.includes('-') ? kid : null

            return {
                productid: Number(config.productid),
                riderid: config.riderid ?? null,
                lob: config.lob,
                transactioncode: config.transactioncode,
                calcstep: config.calcstep,
                sublob: config.sublob,
                prodtype: config.prodtype,
                companycode: config.companycode,
                versionid: config.versionid ?? '1',
                keyword: row.keyword,
                keywordcaption: row.keywordcaption,
                keywordtype: row.keywordtype,
                keyworddatatype: row.keyworddatatype,
                addedby: userId,
                fkkeywordgroupid: null,
                keywordid: validKeywordId,
                keywordsection,
            }
        })

        const requestBody = {
            productid: String(config.productid),
            riderid: config.riderid ?? null,
            lob: config.lob,
            transactioncode: config.transactioncode,
            calcstep: config.calcstep,
            sublob: config.sublob,
            prodtype: config.prodtype,
            companycode: config.companycode,
            versionid: config.versionid ?? '1',
            regcode: config.regcode || config.companycode,
            fieldsToMatch: [fieldsToMatch],
            productkeywords,
            param: {
                productkeywords,
                fieldsToMatch,
            },
        }

        const response = await apiClient.post<ApiResponse<unknown>>(
            API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.REPLACE,
            requestBody
        )

        return {
            statusCode: response?.data?.statusCode,
            statusMsg: response?.data?.statusMsg,
        }
    }
}
