import { API_ENDPOINTS } from '@/constants/api'
import { apiClient } from '@/utils/apiClient'
import { validateAPIResponse } from '@/utils/apiUtils'
import type { APIResponse } from '@/utils/apiUtils'

import type {
    KeywordGroup,
    GetKeywordGroupParams,
    SaveKeywordGroupPayload,
    GetMappingKeywordGroupParams,
    MappingKeywordGroup,
    SaveKeywordGroupProductMappingPayload,
    DeleteKeywordGroupPayload,
    GetProposalKeywordsParams,
    ProposalKeyword,
} from '../../types/LobSetup'

/**
 * Fetch keyword groups (LOB flow)
 */
export async function fetchKeywordGroups(
    params: GetKeywordGroupParams
): Promise<KeywordGroup[]> {
    const response = await apiClient.post<APIResponse<KeywordGroup[]>>(
        API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.GET_GROUPS,
        params
    )
    return validateAPIResponse(response.data, 'Failed to fetch keyword groups')
}

/**
 * Save/update keyword group (LOB flow - add new or edit)
 */
export async function saveKeywordGroup(
    data: SaveKeywordGroupPayload
): Promise<unknown> {
    const response = await apiClient.post<APIResponse<unknown>>(
        API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.SAVE_GROUP,
        data
    )
    return validateAPIResponse(response.data, 'Failed to save keyword group')
}

/**
 * Delete keyword group (LOB flow)
 * CommonCRUDOperation returns { Item1, Item2, Item3 } format
 */
export async function deleteKeywordGroup(
    data: DeleteKeywordGroupPayload
): Promise<unknown> {
    const response = await apiClient.post<{
        Item1: { result: number; status: string; message: string[] } | string
        Item2: unknown[]
        Item3: number
    }>(API_ENDPOINTS.PRODUCT_CONFIG.FUNCTIONS.DELETE_FUNCTION, data)

    const item1 = response.data?.Item1
    if (typeof item1 === 'string') {
        throw new Error(item1)
    }
    if (item1?.status !== 'Success') {
        throw new Error(item1?.message?.[0] || 'Failed to delete keyword group')
    }
    return item1
}

/**
 * Get existing mapping keyword groups (Product flow)
 */
export async function fetchMappingKeywordGroups(
    params: GetMappingKeywordGroupParams
): Promise<MappingKeywordGroup[]> {
    const response = await apiClient.post<APIResponse<MappingKeywordGroup[]>>(
        API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.GET_MAPPING_KEYWORD_GROUP,
        params
    )
    return validateAPIResponse(
        response.data,
        'Failed to fetch mapping keyword groups'
    )
}

/**
 * Save keyword group product mapping (Product flow)
 */
export async function saveKeywordGroupProductMapping(
    data: SaveKeywordGroupProductMappingPayload
): Promise<unknown> {
    const response = await apiClient.post<APIResponse<unknown>>(
        API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.SAVE_KEYWORD_GROUP_PRODUCT_MAPPING,
        data
    )
    return validateAPIResponse(
        response.data,
        'Failed to save keyword group mapping'
    )
}

/**
 * Fetch proposal keywords for a keyword group (LOB flow - configure)
 */
export async function fetchProposalKeywords(
    params: GetProposalKeywordsParams
): Promise<ProposalKeyword[]> {
    const response = await apiClient.post<APIResponse<ProposalKeyword[]>>(
        API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.GET_LIST,
        params
    )
    return validateAPIResponse(
        response.data,
        'Failed to fetch proposal keywords'
    )
}
