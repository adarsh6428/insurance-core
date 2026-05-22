import { API_ENDPOINTS } from '@/constants/api'
import { ApiResponse } from '@/types/api.types'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { storage } from '@/hooks/useStorage'
import type {
    InsuredCategoryItem,
    InsuredCategoryResponse,
} from '../../types/ProductGenericSetup/types'

// API response interfaces
interface MasterKeywordResponse {
    fieldvaluecoderesponse?: {
        validoptions?: InsuredCategoryItem[]
    }[]
}

interface CommonCrudResponse {
    statusCode?: number
    statusMsg?: string
    response?: {
        Item1?: {
            datatableresponse?: InsuredCategoryItem[]
            status?: string
            message?: Array<{ value?: string }>
        }
    }
    Item1?: {
        datatableresponse?: InsuredCategoryItem[]
        status?: string
        message?: Array<{ value?: string }>
    }
    datatableresponse?: InsuredCategoryItem[]
    status?: string
    message?: Array<{ value?: string }>
}

export class InsuredCategoryService {
    static async getInsuredCategoryData(): Promise<InsuredCategoryResponse> {
        const { companycode } = getSelectedConfig()

        const response = await apiClient.post<
            ApiResponse<MasterKeywordResponse>
        >(API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS, {
            companycode,
            fieldvaluecode: [
                {
                    fieldvaluecode: 'INSUREDCATEGORY',
                },
            ],
            param: {},
        })

        // The API nests items under fieldvaluecoderesponse[0].validoptions
        const validoptions =
            response?.data?.response?.fieldvaluecoderesponse?.[0]
                ?.validoptions || []

        return {
            statusCode: response?.data?.statusCode,
            statusMsg: response?.data?.statusMsg,
            response: validoptions,
        }
    }

    static async getSubsetOptions(
        categoryValue: string
    ): Promise<InsuredCategoryResponse> {
        const { companycode } = getSelectedConfig()

        const response = await apiClient.post<
            ApiResponse<MasterKeywordResponse>
        >(API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS, {
            companycode,
            fieldvaluecode: [
                {
                    code: 'keywordvalue',
                    display: 'keyworddisplay',
                    fieldvaluecode: 'INSUREDCATEGORY',
                },
            ],
            param: {},
        })

        const validoptions =
            response?.data?.response?.fieldvaluecoderesponse?.[0]
                ?.validoptions || []

        return {
            statusCode: response?.data?.statusCode,
            statusMsg: response?.data?.statusMsg,
            response: validoptions,
        }
    }

    static async getCheckedInsuredCategoryData(
        coverageType?: string
    ): Promise<InsuredCategoryResponse> {
        const { companycode, productid } = getSelectedConfig()

        const response = await apiClient.post<ApiResponse<CommonCrudResponse>>(
            API_ENDPOINTS.COMMON.COMMON_CRUD_OPERATION,
            {
                req: {
                    tablename: 'insuredcategory',
                    conditions: `coveragetype='${coverageType}' and productid='${productid}' and companycode='${companycode}'`,
                    filterparam: {
                        StartFrom: '0',
                        skipcompanycodefilter: true,
                        NoOfRecord: '200',
                    },
                    databasename: 'productconfig',
                },
                methodname: 'GetData',
                param: {
                    '0': {
                        key: 'servicecode',
                        value: 'PRODUCTCONFIG',
                    },
                },
            }
        )

        // Ultra-robust extraction: The API response format can vary significantly.
        // We look for the data payload at multiple possible paths.
        const rawData = response?.data as unknown as Record<string, unknown>
        // Path A: { statusCode, response: { Item1: { datatableresponse: [...] } } }
        // Path B: { Item1: { datatableresponse: [...] } }
        // Path C: { response: { datatableresponse: [...] } }
        const item1 =
            (rawData?.response as Record<string, unknown>)?.Item1 ||
            rawData?.Item1 ||
            (rawData?.response as Record<string, unknown>) ||
            rawData

        const datatableresponse =
            ((item1 as Record<string, unknown>)
                ?.datatableresponse as InsuredCategoryItem[]) || []

        // Map status to a standard statusCode
        const statusCode =
            (rawData?.statusCode as number) === 200 ||
            ((item1 as Record<string, unknown>)?.status as string) ===
                'Success' ||
            (Array.isArray(datatableresponse) && datatableresponse.length > 0)
                ? 200
                : 500

        return {
            statusCode,
            statusMsg:
                (rawData?.statusMsg as string) ||
                ((
                    (
                        (item1 as Record<string, unknown>)?.message as unknown[]
                    )?.[0] as Record<string, unknown>
                )?.value as string) ||
                '',
            response: datatableresponse,
        }
    }

    static async saveInsuredCategoryData(
        insuredCategoryList: InsuredCategoryItem[],
        productid: number,
        companycode: string,
        coveragetype: string
    ): Promise<ApiResponse<Record<string, unknown>>> {
        const userEmail = storage.getData<string>('useremail') || 'system'

        const payload = {
            productid,
            companycode,
            insuredCategoryList: insuredCategoryList.map((item) => {
                const result: Record<string, unknown> = {
                    category: item.categoryCode || item.category,
                    mincount: item.minCount?.toString() || '0',
                    maxcount: item.maxCount?.toString() || '0',
                    section: item.section || null,
                    display: 0,
                    addeddate: new Date().toISOString(),
                    familycombo: item.familyCombo ? 1 : 0,
                    coveragetype,
                    addedby: userEmail,
                    regcode: companycode,
                    isdeleted: !item.selected,
                    issubset: item.isSubset ? true : false,
                    subset: item.subset || null,
                }

                if (item.dbId) {
                    result.id = parseInt(item.dbId.toString())
                }

                return result
            }),
        }

        const response = await apiClient.post<
            ApiResponse<Record<string, unknown>>
        >(API_ENDPOINTS.PRODUCT_CONFIG.INSURED_CATEGORY.SAVE, payload)
        return response.data
    }
}
