/**
 * Partner Management Service
 * API service for Partner Configuration CRUD operations
 */

import { API_ENDPOINTS } from '@/constants/api'
import apiClient from '@/utils/apiClient'
import type { ApiResponse } from '../types'
import type {
    IPartnerMaster,
    IPartnerAttribute,
    ICreatePartnerRequest,
    IUpdatePartnerRequest,
    IActivatePartnerRequest,
    IAddUpdateAttributeRequest,
    IGetPartnersParams,
} from '../types/partner.types'

const ENDPOINTS = API_ENDPOINTS.USER_MANAGEMENT

// ============================================================================
// Read Operations
// ============================================================================

/**
 * Get list of partners with optional filters
 */
async function getPartners(
    params?: IGetPartnersParams
): Promise<IPartnerMaster[]> {
    const queryParams = new URLSearchParams()
    if (params?.partnerkey) queryParams.set('partnerkey', params.partnerkey)
    if (params?.isactive !== undefined && params?.isactive !== null)
        queryParams.set('isactive', String(params.isactive))
    if (params?.partnername) queryParams.set('partnername', params.partnername)

    const queryString = queryParams.toString()
    const url = queryString
        ? `${ENDPOINTS.GET_PARTNERS}?${queryString}`
        : ENDPOINTS.GET_PARTNERS

    const response = await apiClient.get<ApiResponse<IPartnerMaster[]>>(url)
    const data = response.data
    // Handle both direct array and wrapped { response: [...] } shapes
    return Array.isArray(data) ? data : (data?.response ?? [])
}

/**
 * Get attributes for a specific partner
 */
async function getPartnerAttributes(
    partnerId: string
): Promise<IPartnerAttribute[]> {
    const response = await apiClient.get<ApiResponse<IPartnerAttribute[]>>(
        `${ENDPOINTS.GET_PARTNER_ATTRIBUTES}/${partnerId}/attributes`
    )
    const data = response.data
    return Array.isArray(data) ? data : (data?.response ?? [])
}

// ============================================================================
// Write Operations
// ============================================================================

/**
 * Create a new partner
 */
async function createPartner(data: ICreatePartnerRequest): Promise<string> {
    const response = await apiClient.post<string>(
        ENDPOINTS.CREATE_PARTNER,
        data
    )
    return response.data
}

/**
 * Update an existing partner
 */
async function updatePartner(data: IUpdatePartnerRequest): Promise<string> {
    const response = await apiClient.post<string>(
        ENDPOINTS.UPDATE_PARTNER,
        data
    )
    return response.data
}

/**
 * Delete a partner by ID
 */
async function deletePartner(partnerId: string): Promise<string> {
    const response = await apiClient.delete<string>(
        `${ENDPOINTS.DELETE_PARTNER}/${partnerId}`
    )
    return response.data
}

/**
 * Mark partner setup as completed
 */
async function setupCompleted(partnerId: string): Promise<string> {
    const response = await apiClient.post<string>(
        `${ENDPOINTS.GET_PARTNERS}/${partnerId}/setup-completed`
    )
    return response.data
}

/**
 * Activate or inactivate a partner
 */
async function activateInactivatePartner(
    data: IActivatePartnerRequest
): Promise<string> {
    const response = await apiClient.post<string>(
        ENDPOINTS.ACTIVATE_PARTNER,
        data
    )
    return response.data
}

/**
 * Add or update a partner attribute (upsert by attributetype)
 */
async function addUpdateAttribute(
    partnerId: string,
    data: IAddUpdateAttributeRequest
): Promise<string> {
    const response = await apiClient.post<string>(
        `${ENDPOINTS.ADD_UPDATE_PARTNER_ATTRIBUTE}/${partnerId}/addupdateattribute`,
        data
    )
    return response.data
}

// ============================================================================
// Export convenience object
// ============================================================================

export const partnerService = {
    getPartners,
    getPartnerAttributes,
    createPartner,
    updatePartner,
    deletePartner,
    setupCompleted,
    activateInactivatePartner,
    addUpdateAttribute,
}
