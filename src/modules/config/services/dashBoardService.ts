/**
 * Engagements API Service
 * Handles API calls for engagement and insurer data
 */

import { API_ENDPOINTS } from '@/constants/api'
import apiClient from '@/utils/apiClient'
import {
    CompanyMasterResponse,
    CompanyMasterRequestPayload,
    GetCompanyMasterResponse,
    EngagementRequestPayload,
    EngagementResponse,
    UserTemplateDetailsResponse,
} from '../types/configDashboard.types'

/**
 * Fetch company master data with condition
 */
export const getCompanyMasterWithCondition = async (
    appliedByRegCode: string = 'NVEST'
): Promise<CompanyMasterResponse> => {
    try {
        // Validate input parameters
        if (!appliedByRegCode || appliedByRegCode.trim() === '') {
            throw new Error('appliedByRegCode cannot be null or empty')
        }

        const payload: CompanyMasterRequestPayload = {
            appliedbyregcode: appliedByRegCode,
            templatelist: {
                LICENSECOMPANYLOB: '',
            },
        }

        const response = await apiClient.post(
            API_ENDPOINTS.PRODUCT_CONFIG.INSURER
                .GET_COMPANY_MASTER_WITH_CONDITION,
            payload,
            {
                skipCompanyCode: true,
                skipAppCode: true,
            }
        )

        return response.data
    } catch (error) {
        console.error(' Error fetching company master data:', error)
        throw error
    }
}

/**
 * Fetch engagement details including insurers
 */
export const getEngagementDetails = async (
    companyCode: string = '',
    regCode: string | null = null
): Promise<EngagementResponse> => {
    try {
        const payload: EngagementRequestPayload = {
            filterparam: {
                regcode: regCode,
            },
            inforequired: {
                ENGAGEMENTDETAILS: '',
            },
            companycode: companyCode,
        }
        const response = await apiClient.post(
            API_ENDPOINTS.COMMON.GET_ENGAGEMENT_DETAILS,
            payload
        )

        return response.data
    } catch (error) {
        console.error('Error fetching engagement details:', error)
        throw error
    }
}

/**
 * Fetch company master data (new API)
 */
export const getCompanyMaster = async (
    companyCode: string = ''
): Promise<GetCompanyMasterResponse> => {
    try {
        const payload = {
            inforequired: { INSURERDETAILS: '' },
            companycode: companyCode,
        }
        const response = await apiClient.get(
            API_ENDPOINTS.COMMON.GET_COMPANY_MASTER,
            { data: payload }
        )

        return response.data
    } catch (error) {
        console.error('Error fetching company master data:', error)
        throw error
    }
}

/**
 * Fetch user template details for a specific app module
 */
export const getUserTemplateDetails = async (
    appcode: string,
    regcode: string,
    sourcefilter: string = '{}'
): Promise<UserTemplateDetailsResponse> => {
    try {
        const payload = {
            appcode,
            regcode,
            sourcefilter,
        }
        const response = await apiClient.post(
            API_ENDPOINTS.UICONFIG.GET_USER_TEMPLATE_DETAILS,
            payload,
            {
                skipCompanyCode: true,
                skipAppCode: true,
                headers: {
                    RegCode: regcode || 'DEFAULT',
                },
            }
        )

        return response.data
    } catch (error) {
        console.error('Error fetching user template details:', error)
        throw error
    }
}
