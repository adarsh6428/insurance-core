/**
 * AddOn Management (Rider) Service
 * Fetches productridermap and rider master data via CommonCRUDOperation
 */

import { API_ENDPOINTS } from '@/constants/api'
import apiClient from '@/utils/apiClient'
import type {
    ProductRiderMapRecord,
    ProductMasterRiderRecord,
    CommonCRUDResponse,
    ISaveProductRiderMapPayload,
    IProductRiderCalcTypeRecord,
    ISaveProductRiderCalcTypePayload,
} from '@/modules/config/types/ProductGenericSetup/addOnManagement.types'

const ENDPOINT = API_ENDPOINTS.PRODUCT_CONFIG.GENERIC_SETUP.GET_PRODUCT_DETAILS
const SAVE_RIDER_MAP_ENDPOINT =
    API_ENDPOINTS.PRODUCT_CONFIG.GENERIC_SETUP.SAVE_PRODUCT_RIDER_MAP

const PARAM = {
    '0': { key: 'servicecode', value: 'PRODUCTCONFIG' },
    key: 'servicecode',
    value: 'PRODUCTCONFIG',
}

/**
 * Fetch product rider map records for a given product
 */
export async function fetchProductRiderMap(
    productid: number | string,
    companycode: string,
    lob: string
): Promise<ProductRiderMapRecord[]> {
    const response = await apiClient.post<
        CommonCRUDResponse<ProductRiderMapRecord>
    >(ENDPOINT, {
        req: {
            tablename: 'productridermap',
            conditions: `productid='${productid}'and companycode='${companycode}'AND lob='${lob}'`,
            filterparam: {
                skipcompanycodefilter: true,
                StartFrom: '0',
                NoOfRecord: '200',
            },
            databasename: 'productconfig',
        },
        methodname: 'GetData',
        param: PARAM,
    })
    return response?.data?.Item1?.datatableresponse ?? []
}

/**
 * Fetch all rider-type products from productmaster
 */
export async function fetchRiderMasterProducts(
    companycode: string
): Promise<ProductMasterRiderRecord[]> {
    const response = await apiClient.post<
        CommonCRUDResponse<ProductMasterRiderRecord>
    >(ENDPOINT, {
        req: {
            tablename: 'productmaster',
            conditions: `prodtype='RIDER' AND companycode= '${companycode}' `,
            filterparam: {
                skipcompanycodefilter: true,
                StartFrom: '0',
                NoOfRecord: '200',
                companycode,
            },
            databasename: 'productconfig',
        },
        methodname: 'GetData',
        param: PARAM,
    })
    return response?.data?.Item1?.datatableresponse ?? []
}

/**
 * Fetch calculation type mappings for a rider
 */
export async function fetchProductRiderCalcType(
    productid: number | string,
    riderid: number,
    companycode: string
): Promise<IProductRiderCalcTypeRecord[]> {
    const response = await apiClient.post<
        CommonCRUDResponse<IProductRiderCalcTypeRecord>
    >(ENDPOINT, {
        req: {
            tablename: 'productridercalculationtype',
            conditions: `productid='${productid}' and riderid=${riderid} and companycode='${companycode}'`,
            filterparam: {
                StartFrom: '0',
                skipcompanycodefilter: true,
                NoOfRecord: '200',
            },
            databasename: 'productconfig',
        },
        methodname: 'GetData',
        param: PARAM,
    })
    return response?.data?.Item1?.datatableresponse ?? []
}

/**
 * Save new rider mappings to a product
 */
export async function saveProductRiderMap(
    payload: ISaveProductRiderMapPayload
): Promise<unknown> {
    const response = await apiClient.post(SAVE_RIDER_MAP_ENDPOINT, payload)
    return response?.data
}

/**
 * Save product rider calculation type mappings
 */
export async function saveProductRiderCalcType(
    payload: ISaveProductRiderCalcTypePayload
): Promise<unknown> {
    const response = await apiClient.post(
        '/productconfig/api/SaveProductRiderCalculationType',
        payload
    )
    return response?.data
}

export const addOnManagementService = {
    fetchProductRiderMap,
    fetchRiderMasterProducts,
    saveProductRiderMap,
    fetchProductRiderCalcType,
    saveProductRiderCalcType,
}

export default addOnManagementService
