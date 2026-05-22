import type { APIResponse } from '@/types'
import type {
    RawTermItem,
    AdditionalTermsResponse,
    TermsAndConditionsSubmitForm,
    TermsData,
    TermConditionDto,
    SaveTermConditionResponse,
} from '@/types/TermsAndConditions.types'
// Note: companycode auto-injected by apiClient interceptor
import apiClient from '@/utils/apiClient'
import { API_ENDPOINTS, API_HEADERS } from '@/constants/api'
import type { AxiosResponse } from 'axios'
import { validateAPIResponse } from '@/utils'
import { queryClient, queryKeys } from '@/lib/queryClient'

/** Parameters for fetching terms and conditions */
export interface GetTermsAndConditionsParams {
    companycode: string
    rolecode: string
    lob?: string
    sublob?: string
    productid?: number
}

/**
 * Fetch terms and conditions from API
 */
export async function getTermsAndConditions(
    params: GetTermsAndConditionsParams
): Promise<RawTermItem[]> {
    const { companycode, rolecode, lob, sublob, productid } = params

    const requestBody: Record<string, unknown> = {
        companycode,
        filterparam: {}, // Keep as empty object per API requirement
        rolecode,
    }

    // Add optional filters at top level (outside filterparam)
    if (lob) requestBody.lob = lob
    if (sublob) requestBody.sublob = sublob
    if (productid) requestBody.productid = productid

    const response: AxiosResponse<APIResponse<RawTermItem[]>> =
        await apiClient.post(
            API_ENDPOINTS.PRODUCT_CONFIG.GET_TERMS_CONDITIONS_MASTER,
            requestBody,
            {
                headers: API_HEADERS.STANDARD,
            }
        )

    return validateAPIResponse(
        response.data,
        'Failed to fetch terms and conditions'
    )
}

/**
 * Fetch additional terms and conditions from second API
 */
export async function GetQuotPolTermCondition(
    companycode: string,
    quotationid: string,
    filterparam: {
        rolecode: string
    },
    userid: string
): Promise<AdditionalTermsResponse[]> {
    const requestBody = {
        companycode,
        quotationid,
        filterparam,
        userid,
    }

    const response: AxiosResponse<APIResponse<AdditionalTermsResponse[]>> =
        await apiClient.post(
            API_ENDPOINTS.APPLICATIONS.GET_TERMS_CONDITIONS,
            requestBody,
            {
                headers: API_HEADERS.STANDARD,
            }
        )

    return validateAPIResponse(response.data, 'Failed to fetch quotation terms')
}

/**
 * Save terms and conditions (raw API call)
 */
export async function SaveQuotPolTermCondition(
    payload: TermsAndConditionsSubmitForm
): Promise<SaveTermConditionResponse> {
    const response: AxiosResponse<APIResponse<SaveTermConditionResponse>> =
        await apiClient.post(
            API_ENDPOINTS.APPLICATIONS.SAVE_TERMS_CONDITIONS,
            payload,
            {
                headers: API_HEADERS.STANDARD,
            }
        )

    return validateAPIResponse(
        response.data,
        'Failed to save terms and conditions'
    )
}

/**
 * Build TermConditionDto payload from sections data.
 * Shared between standalone save (TermsAndConditions component) and wizard save (saveTermsFromFormData).
 */
export function buildTermConditionPayload(params: {
    quotationId: string
    sections: TermsData['sections']
    existingTermsConditionId?: string | null
    userRole: string
    userId: string
}): TermConditionDto {
    const {
        quotationId,
        sections,
        existingTermsConditionId,
        userRole,
        userId,
    } = params
    return {
        quotationid: quotationId,
        quotationgroupid: null,
        termsconditionid: existingTermsConditionId
            ? parseInt(existingTermsConditionId, 10)
            : undefined,
        termjson: JSON.stringify(
            sections.map((section) => ({
                termtype: section.type,
                termdetails: section.items.map((item) => ({
                    termcode: item.termcode,
                    termcategory: item.termcategory || 'master',
                    coveragecode: item.coveragecode,
                    coveragename: item.coveragename,
                    isdefaultselected: item.isdefaultselected,
                    isvisible: item.isvisible,
                    ...(item.termsconditionid
                        ? { termsconditionid: item.termsconditionid }
                        : {}),
                    description1: item.description1,
                })),
            }))
        ),
        rolecode: userRole,
        addedby: userId,
    }
}

/**
 * Save terms and conditions from TermsData (for wizard flow)
 *
 * This is a pure function that doesn't depend on React component lifecycle.
 * Call this from BaseQuoteWizard after saveQuotation succeeds.
 *
 * @param quotationId - The quotation ID (required)
 * @param termsData - Terms data from formData
 * @param userId - User email
 * @param userRole - User role code
 */
export async function saveTermsFromFormData(
    quotationId: string,
    termsData: TermsData,
    userId: string,
    userRole: string
): Promise<void> {
    // Skip if no data or not loaded
    if (!termsData || !termsData.isLoaded) {
        return
    }

    // Skip if no sections or all sections are empty
    const hasItems = termsData.sections.some(
        (section) => section.items.length > 0
    )
    if (!hasItems) {
        return
    }

    const termcondition = buildTermConditionPayload({
        quotationId,
        sections: termsData.sections,
        existingTermsConditionId: termsData.existingTermsConditionId,
        userRole,
        userId,
    })

    const payload: TermsAndConditionsSubmitForm = {
        termcondition,
        userid: userId,
        // companycode auto-injected by apiClient interceptor
    }

    await SaveQuotPolTermCondition(payload)

    // Invalidate cached terms for this quotation so next fetch gets fresh data
    queryClient.invalidateQueries({
        queryKey: queryKeys.termsAndConditions.all,
    })
}
