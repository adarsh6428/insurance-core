/**
 * Bank Master Service
 * CRUD operations for the bank master table
 */
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import type { BankMaster } from '@/hooks/queries/useIfscLookup'

/** Filter params: STARTFROM/NOOFRECORD for pagination, UPPERCASE keys for column filters */
export interface IBankMasterFilterParams {
    STARTFROM?: number
    NOOFRECORD?: number
    BANKNAME?: string
    BRANCHNAME?: string
    IFSCCODE?: string
    STDCODE?: string
    status?: string
}

interface IBankMasterApiResponse {
    statusCode: number
    response?: BankMaster[]
    message?: Array<{ key?: string; value?: string; type?: string | null }>
}

interface IBankMasterSaveResponse {
    statusCode: number
    response?: BankMaster
    message?: Array<{ key?: string; value?: string; type?: string | null }>
}

export async function getAllBankMasters(
    filters?: IBankMasterFilterParams
): Promise<BankMaster[]> {
    const { companycode } = getSelectedConfig()

    const requestBody = {
        companycode,
        filterparam: filters || {},
        selector: [
            'bankname',
            'branchname',
            'ifsccode',
            'micrcode',
            'status',
            'address',
            'stdcode',
            'contactnumber',
            'swiftcode',
            'statename',
            'district',
            'city',
            'pincode',
        ],
    }

    try {
        const response = await apiClient.post<IBankMasterApiResponse>(
            API_ENDPOINTS.BANK_MASTER.GET_ALL,
            requestBody,
            { suppressToast: true }
        )

        const data = response.data
        const responseData = data?.response || data
        return Array.isArray(responseData) ? responseData : []
    } catch (error: unknown) {
        // Backend returns 400 RECORDNOTFOUND when no records match filters — treat as empty result
        const axiosError = error as {
            response?: { data?: IBankMasterApiResponse }
        }
        const apiData = axiosError?.response?.data
        if (apiData?.statusCode === 400) {
            const isNotFound = apiData.message?.some(
                (m) => m.key === 'RECORDNOTFOUND'
            )
            if (isNotFound) {
                return []
            }
        }
        throw error
    }
}

export async function saveBankMaster(
    data: Partial<BankMaster>
): Promise<BankMaster | null> {
    const response = await apiClient.post<IBankMasterSaveResponse>(
        API_ENDPOINTS.BANK_MASTER.SAVE,
        data
    )

    if (response.data.statusCode === 200 && response.data.response) {
        return response.data.response
    }
    return null
}

export async function updateBankMaster(
    data: Partial<BankMaster>
): Promise<BankMaster | null> {
    const response = await apiClient.post<IBankMasterSaveResponse>(
        API_ENDPOINTS.BANK_MASTER.UPDATE,
        data
    )

    if (response.data.statusCode === 200 && response.data.response) {
        return response.data.response
    }
    return null
}

export async function deleteBankMaster(ifsccode: string): Promise<boolean> {
    const response = await apiClient.post(API_ENDPOINTS.BANK_MASTER.DELETE, {
        ifsccode,
    })

    return response.data?.statusCode === 200
}
