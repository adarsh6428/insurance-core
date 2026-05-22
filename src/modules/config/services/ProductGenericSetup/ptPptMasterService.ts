/**
 * PT/PPT Master Service
 * Reuses RateTable endpoints filtered by validationratetype = 'ptpptmaster'
 */

import { API_ENDPOINTS } from '@/constants/api'
import apiClient from '@/utils/apiClient'

import type {
    RateTableRawResponse,
    RateTableData,
    ApiResponse,
} from '../../types'
import { PtPptConfigListParams } from '../../types/ProductGenericSetup/types'

const ENDPOINTS = API_ENDPOINTS.PRODUCT_CONFIG.RATE_TABLE

/**
 * Get PT/PPT config list (filtered from GetRateTableConfigList)
 */
export async function getPtPptConfigList(
    params: PtPptConfigListParams
): Promise<RateTableRawResponse[]> {
    const response = await apiClient.post<ApiResponse<RateTableRawResponse[]>>(
        ENDPOINTS.GET_LIST,
        params
    )

    // Filter by validationratetype = 'ptpptmaster'
    const allData = response?.data?.response ?? []
    const filtered = allData.filter(
        (item) => item?.validationratetype?.toLowerCase() === 'ptpptmaster'
    )
    return filtered
}

/**
 * Get PT/PPT rate table data based on ratetabletypeuid from config list
 */
export async function getPtPptTableData(
    ratetabletypeuid: string | number,
    ratetabledetailuid?: string | number | null
): Promise<{ ratedata: RateTableData[]; totalCount: number }> {
    const response = await apiClient.post<
        ApiResponse<{ ratedata: RateTableData[]; totalCount: number }>
    >(ENDPOINTS.GET_DATA, {
        ratetabletypeuid: String(ratetabletypeuid),
        ratetabledetailuid: ratetabledetailuid
            ? String(ratetabledetailuid)
            : null,
        filterparam: {
            startfrom: 0,
            noofrecord: 500,
        },
    })

    return response?.data?.response
}

export const ptPptMasterService = {
    getConfigList: getPtPptConfigList,
    getTableData: getPtPptTableData,
}

export default ptPptMasterService
