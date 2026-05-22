/**
 * Fund Mapping Service
 * Uses CommonCRUDOperation to fetch fund master and fund rule data
 */

import { API_ENDPOINTS } from '@/constants/api'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import type {
    FundMasterRecord,
    FundRuleRecord,
    GetFundRuleResponse,
    SaveFundRuleItem,
    SaveProductFundMapItem,
    ProductFundMapRecord,
    CommonCRUDApiResponse,
    UpsertMasterKeywordValueItem,
} from '@/modules/config/types/ProductGenericSetup/types'
import {
    FUND_MASTER_TABLE_NAME,
    FUND_MASTER_DATABASE_NAME,
    FUND_MASTER_APP_CODE,
} from '@/modules/config/pages/LobSetup/Masters/constants/fundMaster.constants'

const ENDPOINT = API_ENDPOINTS.PRODUCT_CONFIG.GENERIC_SETUP.GET_PRODUCT_DETAILS

/**
 * Get fund master data (all available funds)
 */
export async function getFundMasterData(): Promise<FundMasterRecord[]> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<
        CommonCRUDApiResponse<FundMasterRecord>
    >(ENDPOINT, {
        req: {
            tablename: FUND_MASTER_TABLE_NAME,
            conditions: `${FUND_MASTER_TABLE_NAME}.companycode='${companycode}'`,
            filterparam: {
                StartFrom: '0',
                NoOfRecord: '200',
                skipcompanycodefilter: true,
            },
            databasename: FUND_MASTER_DATABASE_NAME,
        },
        methodname: 'GetData',
        param: [
            {
                key: 'servicecode',
                value: 'PRODUCTCONFIG',
            },
        ],
    })

    return response?.data?.Item1?.datatableresponse ?? []
}

/**
 * Get fund rule data for a specific product and fund strategy
 */
export async function getFundRuleData(
    productId: number | string,
    fundstrategycode: string
): Promise<FundRuleRecord[]> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<
        CommonCRUDApiResponse<FundRuleRecord>
    >(ENDPOINT, {
        req: {
            tablename: 'fundrule',
            conditions: `productid=${productId} and fundstrategycode='${fundstrategycode}' and companycode='${companycode}'`,
            filterparam: {
                StartFrom: '0',
                NoOfRecord: '200',
                skipcompanycodefilter: true,
            },
            databasename: 'productconfig',
        },
        methodname: 'GetData',
        param: {
            '0': {
                key: 'servicecode',
                value: 'PRODUCTCONFIG',
            },
            productid: String(productId),
            fundstrategycode,
        },
    })

    return response?.data?.Item1?.datatableresponse ?? []
}

/**
 * Get fund rule data via GetFundRule API
 */
export async function getFundRuleByStrategy(
    productId: number,
    fundstrategycode: string
): Promise<GetFundRuleResponse | null> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<{
        statusCode: number
        statusMsg: string
        response: GetFundRuleResponse[]
    }>(API_ENDPOINTS.PRODUCT_CONFIG.GENERIC_SETUP.GET_FUND_RULE, {
        fundstrategycode,
        productid: productId,
        companycode: companycode || '',
    })

    const data = response?.data?.response
    if (Array.isArray(data) && data?.length > 0) {
        return data[0]
    }
    return null
}

/**
 * Save fund rule data via SaveFundRule API
 */
export async function saveFundRule(
    productId: number,
    fundrulelist: SaveFundRuleItem[]
): Promise<{ statusCode: number; statusMsg: string }> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<{
        statusCode: number
        statusMsg: string
    }>(API_ENDPOINTS.PRODUCT_CONFIG.GENERIC_SETUP.SAVE_FUND_RULE, {
        productid: productId,
        companycode: companycode || '',
        fundrulelist,
    })

    return response?.data
}

/**
 * Get product fund map data for a specific product and fund strategy
 */
export async function getProductFundMap(
    fundstrategycode: string
): Promise<ProductFundMapRecord[]> {
    const { companycode, productid, regcode } = getSelectedConfig()

    const response = await apiClient.post<
        CommonCRUDApiResponse<ProductFundMapRecord>
    >(API_ENDPOINTS.PRODUCT_CONFIG.GENERIC_SETUP.GET_PRODUCT_DETAILS, {
        req: {
            tablename: 'productfundmap',
            conditions: `productfundmap.companycode='${companycode}' and productfundmap.fundstrategycode='${fundstrategycode}'and productfundmap.productid='${productid}'`,
            filterparam: {
                StartFrom: '0',
                NoOfRecord: '200',
                COMPANYCODE: companycode || '',
                regcode: regcode || '',
            },
            databasename: 'productconfig',
        },
        methodname: 'GetData',
        param: [
            {
                key: 'servicecode',
                value: 'PRODUCTCONFIG',
            },
        ],
    })

    return response?.data?.Item1?.datatableresponse ?? []
}

/**
 * Save product fund map data via SaveProductFundMap API
 */
export async function saveProductFundMap(
    productId: string | number,
    productFundMapList: SaveProductFundMapItem[]
): Promise<{ statusCode: number; statusMsg: string }> {
    const response = await apiClient.post<{
        statusCode: number
        statusMsg: string
    }>(API_ENDPOINTS.PRODUCT_CONFIG.GENERIC_SETUP.SAVE_PRODUCT_FUND_MAP, {
        productid: productId,
        productFundMapList,
    })

    return response?.data
}

/**
 * Upsert master keyword value (add/update fund strategy)
 */
export async function upsertMasterKeywordValue(
    masterkeywordvaluedtoList: UpsertMasterKeywordValueItem[]
): Promise<{ statusCode: number; statusMsg: string }> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<{
        statusCode: number
        statusMsg: string
    }>(API_ENDPOINTS.COMMON.UPSERT_MASTER_KEYWORD_VALUE, {
        companycode: companycode || '',
        masterkeywordvaluedtoList,
    })

    return response?.data
}

/**
 * Get all fund master records (for Masters tab — no companycode filter)
 */
export async function getAllFundMasterData(): Promise<FundMasterRecord[]> {
    const response = await apiClient.post<
        CommonCRUDApiResponse<FundMasterRecord>
    >(ENDPOINT, {
        req: {
            tablename: FUND_MASTER_TABLE_NAME,
            conditions: '',
            filterparam: {
                includeDefaultRegCode: true,
                StartFrom: '0',
                NoOfRecord: '200',
            },
            databasename: FUND_MASTER_DATABASE_NAME,
        },
        methodname: 'GetData',
    })

    return response?.data?.Item1?.datatableresponse ?? []
}

/**
 * Save or update a fund master record via CommonCRUDOperation
 * If payload.fundfmcid is present, updates (EditData); otherwise adds (AddData)
 */
export async function saveFundMasterRecord(payload: {
    fundfmcid?: number | string
    fundcode: string
    fundname: string
    fundtype: string
}): Promise<void> {
    const isEdit = !!payload.fundfmcid
    const columndata = {
        fundname: payload.fundname || null,
        fundcode: payload.fundcode || null,
        fundtype: payload.fundtype || null,
    }

    if (isEdit) {
        const { companycode } = getSelectedConfig()
        await apiClient.post(ENDPOINT, {
            req: {
                records: [
                    {
                        condition: `fundfmcid=${payload.fundfmcid}`,
                        columndata,
                    },
                ],
                tablename: FUND_MASTER_TABLE_NAME,
                databasename: FUND_MASTER_DATABASE_NAME,
            },
            methodname: 'EditData',
            companycode: companycode || '',
            appcode: FUND_MASTER_APP_CODE,
        })
    } else {
        await apiClient.post(ENDPOINT, {
            req: {
                tablename: FUND_MASTER_TABLE_NAME,
                columndata: [columndata],
                databasename: FUND_MASTER_DATABASE_NAME,
            },
            methodname: 'AddData',
            param: {
                servicecode: 'PRODUCTCONFIG',
            },
        })
    }
}

/**
 * Delete a fund master record (DeleteData via CommonCRUDOperation)
 */
export async function deleteFundMasterRecord(
    fundfmcid: number | string
): Promise<void> {
    const condition = `fundfmcid IN ('${fundfmcid}')`
    await apiClient.post(ENDPOINT, {
        req: {
            tablename: FUND_MASTER_TABLE_NAME,
            conditions: condition,
            databasename: FUND_MASTER_DATABASE_NAME,
        },
        methodname: 'DeleteData',
        param: {
            //servicecode: 'productconfig',
            wherecondition: condition,
        },
    })
}

export const fundMappingService = {
    getFundMasterData,
    getAllFundMasterData,
    saveFundMasterRecord,
    deleteFundMasterRecord,
    getFundRuleData,
    getFundRuleByStrategy,
    saveFundRule,
    getProductFundMap,
    saveProductFundMap,
    upsertMasterKeywordValue,
}

export default fundMappingService
