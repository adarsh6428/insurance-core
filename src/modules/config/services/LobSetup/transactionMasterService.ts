import { API_ENDPOINTS, API_HEADERS } from '@/constants/api'
import { apiClient } from '@/utils/apiClient'
import { validateAPIResponse } from '@/utils/apiUtils'
import type { APIResponse } from '@/utils/apiUtils'

import {
    TransactionMaster,
    GetMasterKeywordValuesParams,
    MasterKeywordValue,
    SaveProductTransactionPayload,
    SaveProductTransactionResponse,
} from '../../types/LobSetup'

export interface GetAllTransactionInfoParams {
    companycode: string
}

/**
 * Fetch all transaction info using the new GetAllTransactionInfo API.
 * - LOB flow: pass lob and sublob to filter transactions for the selected LOB/Sub-LOB
 * - Product flow: omit lob/sublob to get all transactions
 */
export async function fetchAllTransactionInfo(
    params: GetAllTransactionInfoParams
): Promise<TransactionMaster[]> {
    const filterparam: Record<string, unknown> = { NOOFRECORD: 5000 }

    const payload = {
        filterparam,
        inforequired: {
            FINANCIALDETAILS: true,
        },
        companycode: params.companycode,
    }

    const response = await apiClient.post<APIResponse<TransactionMaster[]>>(
        API_ENDPOINTS.TRANSACTIONMASTER.GET_ALL,
        payload,
        { headers: API_HEADERS.STANDARD }
    )
    return validateAPIResponse(response.data, 'Failed to fetch transactions')
}

/**
 * Fetch master keyword values (financial types)
 */
export async function fetchMasterKeywordValues(
    params: GetMasterKeywordValuesParams
): Promise<MasterKeywordValue[]> {
    const response = await apiClient.post<APIResponse<MasterKeywordValue[]>>(
        API_ENDPOINTS.COMMON.GET_MASTER_KEYWORD_VALUES,
        params
    )
    return validateAPIResponse(response.data, 'Failed to fetch financial types')
}

/**
 * Save product transaction mapping
 */
export async function saveProductTransactionMap(
    data: SaveProductTransactionPayload
): Promise<SaveProductTransactionResponse> {
    const response = await apiClient.post<
        APIResponse<SaveProductTransactionResponse>
    >(API_ENDPOINTS.PRODUCT_CONFIG.TRANSACTION.SAVE_MAP, data)
    return validateAPIResponse(response.data, 'Failed to save transaction map')
}
