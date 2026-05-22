import { API_ENDPOINTS } from '@/constants/api'
import { ProductKeyword } from '@/types'
import { ApiResponse } from '@/types/api.types'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { storage } from '@/hooks/useStorage'
import type {
    fetchMasterKeywordsResponse,
    CoverageTypeItem,
} from '../../types/ProductGenericSetup/types'

export class CoverageTypeService {
    /**
     * API 1: GetMasterKeywordValues — fetches master keyword options for Type column
     */
    static async getMasterCoverageTypes(
        keywordnames: string[]
    ): Promise<fetchMasterKeywordsResponse> {
        const { lob } = getSelectedConfig()
        const response = await apiClient.post<ApiResponse<ProductKeyword[]>>(
            API_ENDPOINTS.COMMON.GET_MASTER_KEYWORD_VALUES,
            {
                lob,
                sublob: null,
                isfilterbybaseinput: true,
                companycode: 'DEFAULT',
                keywordnames,
            }
        )
        return {
            statusCode: response?.data?.statusCode,
            statusMsg: response?.data?.statusMsg,
            data: response?.data?.response,
        }
    }

    /**
     * API 2: getproductkeywordvalue — fetches checked/configured coverage types
     */
    static async getCheckedCoverageTypes(
        keywordnames: string[]
    ): Promise<fetchMasterKeywordsResponse> {
        const { companycode, lob, sublob, productid } = getSelectedConfig()
        const response = await apiClient.post<ApiResponse<ProductKeyword[]>>(
            API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.GET_VALUES,
            {
                productid,
                riderid: null,
                lob,
                transactioncode: 'ISSU',
                calcstep: 'NBQUOTE',
                sublob,
                effectivedate: null,
                prodtype: '',
                versionid: null,
                keyword: 'COVERAGETYPE',
                companycode,
                param: {
                    keyword: keywordnames,
                },
            }
        )
        return {
            statusCode: response?.data?.statusCode,
            statusMsg: response?.data?.statusMsg,
            data: response?.data?.response,
        }
    }

    /**
     * API 3: UpsertProductKeywordValue — save with isdeleted pattern (same as family combo)
     */
    static async upsertProductKeywordValue(
        allItems: CoverageTypeItem[],
        productid?: string
    ): Promise<ApiResponse<unknown>> {
        const config = getSelectedConfig()
        const pid = String(productid || config.productid)
        const userEmail = storage.getData<string>('useremail') || 'system'

        const productkeywordvalues = allItems.map((item) => ({
            keyword: 'COVERAGETYPE',
            keyworddisplay: item.keyworddisplay || item.type || '',
            keywordvalue: item.keywordvalue || '',
            regcode: config.regcode,
            addedby: (item.addedby as string) || userEmail,
            updateddate: (item.updateddate as string) || null,
            defaultselected: item.applicable || false,
            keyvalsequence: (item.keyvalsequence as number) || null,
            metadata: JSON.stringify({
                FAMILYCOMBO: item.familyCombo || false,
            }),
            keywordvalueid: (item.keywordvalueid as string) || null,
            updatedby: (item.updatedby as string) || null,
            isdeleted: !item.applicable,
            fromeffectivedate: (item.fromeffectivedate as string) || null,
            toeffectivedate: (item.toeffectivedate as string) || null,
            fromversionid: (item.fromversionid as number) || 1,
            toversionid: (item.toversionid as number) || null,
            fkkeywordgroupid: (item.fkkeywordgroupid as string) || null,
        }))

        const payload = {
            transactioncode: null,
            calcstep: config.calcstep || 'NBQUOTE',
            productid: pid,
            companycode: config.companycode,
            lob: config.lob || 'HLTH',
            sublob: config.sublob || 'TERM',
            prodtype: null,
            productkeywordvalues,
        }

        const response = await apiClient.post<ApiResponse<unknown>>(
            API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.UPSERT_VALUE,
            payload
        )
        return response?.data
    }
}
