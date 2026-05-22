/**
 * Functions Service
 * API service for function configuration CRUD operations
 */

import { API_ENDPOINTS } from '@/constants/api'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { useAuthStore } from '@/store/authStore'

import type {
    IFunctionItem,
    IFunctionsApiResponse,
    FunctionSettingsRequestData,
} from '../types/functions'

// Custom API URL for functions service
const FUNCTIONS_API_URL = import.meta.env.VITE_FUNCTIONS_API_URL

// ============================================================================
// API Functions
// ============================================================================

/**
 * Get all functions from the database
 * @param servicecode - defaults to 'productconfig', pass 'apiconfig' for API Config context
 */
export async function getFunctions(
    servicecode: string = 'productconfig'
): Promise<IFunctionItem[]> {
    const { companycode } = getSelectedConfig()

    const requestData = {
        req: {
            tablename: 'functionconfigcode',
            conditions: `servicecode='${servicecode}'`,
            filterparam: {
                COMPANYCODE: companycode,
            },
            databasename: 'commonconfig',
        },
        methodname: 'GetData',
    }

    const response = await apiClient.post<IFunctionsApiResponse>(
        API_ENDPOINTS.PRODUCT_CONFIG.FUNCTIONS.GET_ALL_FUNCTIONS,
        requestData,
        { skipCompanyCode: true, skipAppCode: true }
    )

    return response.data.Item1.datatableresponse || []
}

/**
 * Create or update a function
 */
export async function saveFunction(
    functionData: Partial<IFunctionItem>,
    mode: 'create' | 'edit'
): Promise<unknown> {
    const { companycode } = getSelectedConfig()
    const { user } = useAuthStore.getState()
    const requestData = {
        servicecode: 'productconfig',
        ...(mode === 'edit' && {
            functionclasscode: functionData.functionclasscode ?? null,
        }),
        companycode: companycode,
        addedupdatedby: user?.email || '',
        functionname: functionData.functionname,
        ...(mode === 'edit' && { id: functionData.id }),
        lob: functionData.lob,
        sublob: functionData.sublob,
        transactioncode: functionData.transactioncode,
        productid: String(functionData.productid),
    }

    const response = await apiClient.post<unknown>(
        API_ENDPOINTS.PRODUCT_CONFIG.FUNCTIONS.SAVE_FUNCTION,
        requestData,
        { customBaseUrl: FUNCTIONS_API_URL }
    )

    return response.data
}

/**
 * Delete a function
 */
export async function deleteFunction(functionId: string): Promise<unknown> {
    const requestData = {
        req: {
            tablename: 'functionconfigcode',
            conditions: `id=${functionId}`,
            filterparams: {},
            databasename: 'commonconfig',
        },
        methodname: 'DELETEDATA',
        conditions: `id=${functionId}`,
    }

    const response = await apiClient.post<unknown>(
        API_ENDPOINTS.PRODUCT_CONFIG.FUNCTIONS.DELETE_FUNCTION,
        requestData
    )

    return response.data
}

export async function getLobData(): Promise<unknown> {
    const requestData = {
        fieldvaluecode: [
            {
                fieldvaluecode: 'LOBMASTER',
            },
        ],
    }

    const response = await apiClient.post<unknown>(
        API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS,
        requestData
    )

    return response.data
}

export async function getSubLobData(lobValue: string): Promise<unknown> {
    const requestData = {
        fieldvaluecode: [
            {
                fieldvaluecode: 'SUBLOBMASTER',
            },
        ],
        param: {
            lob: lobValue,
        },
    }

    const response = await apiClient.post<unknown>(
        API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS,
        requestData
    )

    return response.data
}

/**
 * Save function settings
 */
export async function saveFunctionSettings(
    settingsData: FunctionSettingsRequestData
): Promise<unknown> {
    const { companycode } = getSelectedConfig()
    const { user } = useAuthStore.getState()

    // Merge settings data with dynamic values and ensure param object
    const requestData = {
        ...settingsData,
        companycode: companycode,
        addedupdatedby: user?.email,
        id: settingsData.id,
        functionname: settingsData.functionname,
        functionclasscode: settingsData.functionclasscode,
    }

    const response = await apiClient.post<unknown>(
        API_ENDPOINTS.PRODUCT_CONFIG.FUNCTIONS.SAVE_SETTINGS,
        requestData,
        { customBaseUrl: FUNCTIONS_API_URL }
    )

    return response.data
}

// ============================================================================
// Service Export
// ============================================================================

export const functionsService = {
    get: getFunctions,
    save: saveFunction,
    delete: deleteFunction,
    saveSettings: saveFunctionSettings,
    getLob: getLobData,
    getSubLob: getSubLobData,
}

export default functionsService
