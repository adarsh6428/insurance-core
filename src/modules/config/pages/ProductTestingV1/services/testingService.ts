/**
 * Testing Service
 * API service for product testing - ValidateAndCalculate
 * Config loading is now handled by ProductConfigProvider.
 */

import { API_ENDPOINTS } from '@/constants/api'
import apiClient from '@/utils/apiClient'

// ============================================================================
// Types
// ============================================================================

export interface ValidateAndCalculateParams {
    lob: string
    sublob: string
    companycode: string
    productid: number | string | null
    inputparams: Record<string, unknown>
    quotationid?: string
    appcode: string
}

export interface ValidateAndCalculateResponse {
    statusCode: number
    response: unknown
    message?: Array<{ key: string; value: string; type?: string | null }>
}

// ============================================================================
// API Calls
// ============================================================================

export async function validateAndCalculate(
    params: ValidateAndCalculateParams
): Promise<ValidateAndCalculateResponse> {
    const response = await apiClient.post<ValidateAndCalculateResponse>(
        API_ENDPOINTS.MOTOR.VALIDATE_AND_CALCULATE,
        params,
        { skipCompanyCode: true, skipAppCode: true }
    )
    return response.data
}
