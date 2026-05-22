/**
 * GTL Proposal Service
 * Proposal create, finalize, submit for STP
 */
import { API_ENDPOINTS } from '@/constants/api'
import { apiClient } from '@/utils/apiClient'

import { GTL_STAGE_CODES, GTL_PRODUCT } from '../constants/gtl'
import { getGTLDemoMode } from '../store/gtlDemoStore'

import { getGTLBaseParams } from './gtlServiceUtils'

/** Create a proposal from a quotation */
export async function createProposal(
    quotationid: string,
    quotationgroupid: string
): Promise<{ proposalid: string }> {
    if (getGTLDemoMode()) {
        return { proposalid: `P_DEMO_${Date.now()}` }
    }
    const params = getGTLBaseParams()
    const response = await apiClient.post(
        API_ENDPOINTS.APPLICATIONS.SAVE_QUOTATION,
        {
            ...params,
            quotationid,
            quotationgroupid,
            stagecode: GTL_STAGE_CODES.FINALIZE_QUOTE,
            processtypecode: GTL_PRODUCT.PROCESS_TYPE_CODE,
        }
    )
    return response.data
}

/** Finalize a quote (marks as ready for policy) */
export async function finalizeQuote(
    quotationid: string,
    quotationgroupid: string
): Promise<unknown> {
    if (getGTLDemoMode()) {
        return { success: true }
    }
    const params = getGTLBaseParams()
    return apiClient.post(API_ENDPOINTS.APPLICATIONS.SAVE_QUOTATION, {
        ...params,
        quotationid,
        quotationgroupid,
        stagecode: GTL_STAGE_CODES.FINALIZE_QUOTE,
        processtypecode: GTL_PRODUCT.PROCESS_TYPE_CODE,
    })
}

/** Save proposal data */
export async function saveProposal(
    quotationid: string,
    quotationgroupid: string,
    proposalData: Record<string, unknown>
): Promise<unknown> {
    if (getGTLDemoMode()) {
        return { success: true }
    }
    const params = getGTLBaseParams()
    return apiClient.post(API_ENDPOINTS.APPLICATIONS.SAVE_QUOTATION, {
        ...params,
        quotationid,
        quotationgroupid,
        ...proposalData,
    })
}

/** Submit quote for STP evaluation */
export async function submitQuoteForSTP(
    quotationid: string,
    quotationgroupid: string
): Promise<{ stpresult: string; wfrequestid: number }> {
    if (getGTLDemoMode()) {
        return { stpresult: 'NEEW', wfrequestid: 99001 }
    }
    const params = getGTLBaseParams()
    const response = await apiClient.post(
        API_ENDPOINTS.APPLICATIONS.SAVE_QUOTATION,
        {
            ...params,
            quotationid,
            quotationgroupid,
            stagecode: GTL_STAGE_CODES.SUBMIT_QUOTE,
            processtypecode: GTL_PRODUCT.PROCESS_TYPE_CODE,
        }
    )
    return response.data
}
