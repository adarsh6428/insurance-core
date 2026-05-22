/**
 * GHI Proposal Service
 * Handles proposal lifecycle for GHI (Group Health Insurance)
 */
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import {
    GHI_QUOTATION_TYPES,
    GHI_RECORD_STATUS,
    GHI_STAGE_CODES,
} from '../constants/ghi'
import { getGHIBaseParams } from './ghiServiceUtils'
import { getUser } from '@/store/authStore'
import type { AxiosResponse } from 'axios'

// ============================================================================
// Types
// ============================================================================

interface CreateProposalResponse {
    statusCode: number
    statusMsg: string
    response?: {
        quotationid: string
    }
}

interface FinalizeQuoteResponse {
    statusCode: number
    statusMsg: string
    response?: Record<string, unknown>
}

interface SaveProposalResponse {
    statusCode: number
    statusMsg: string
    response?: Record<string, unknown>
}

interface SubmitQuoteForSTPResponse {
    statusCode: number
    statusMsg: string
    response?: {
        lastactioncode: string
        wfrequestid?: number
    }
}

// ============================================================================
// Proposal Lifecycle APIs
// ============================================================================

/**
 * Create a new proposal quotation record
 * Initializes a PROPOSAL-type quotation linked to a reference quotation
 */
export async function createProposal(
    quotationid: string,
    referenceid: string
): Promise<AxiosResponse<CreateProposalResponse>> {
    return apiClient.post(API_ENDPOINTS.APPLICATIONS.SAVE_QUOTATION, {
        ...getGHIBaseParams(),
        quotationid,
        quotationtype: GHI_QUOTATION_TYPES.PROPOSAL,
        referenceid,
        status: GHI_RECORD_STATUS.ACTIVE,
    })
}

/**
 * Finalize a quote before proposal submission
 * Transitions quotation to FINALIZEQUOTE stage
 */
export async function finalizeQuote(
    quotationid: string,
    effectivedate: string
): Promise<AxiosResponse<FinalizeQuoteResponse>> {
    return apiClient.post(API_ENDPOINTS.APPLICATIONS.SAVE_QUOTATION, {
        quotationid,
        stagecode: GHI_STAGE_CODES.FINALIZE_QUOTE,
        effectivedate,
        companycode: getSelectedConfig().companycode,
        userid: getUser()?.id,
    })
}

/**
 * Save proposal with stage transition
 * Uses the dedicated save proposal endpoint for proposal-specific persistence
 */
export async function saveProposal(
    quotationid: string,
    stagecode: string,
    ispaymentdone?: string
): Promise<AxiosResponse<SaveProposalResponse>> {
    return apiClient.post(API_ENDPOINTS.APPLICATIONS.SAVE_PROPOSAL, {
        quotationid,
        companycode: getSelectedConfig().companycode,
        stagecode,
        userid: getUser()?.id,
        ...(ispaymentdone && { ispaymentdone }),
    })
}

/**
 * Submit quote for STP (Straight-Through Processing)
 * Transitions to SUBMITQUOTE stage and triggers workflow evaluation
 */
export async function submitQuoteForSTP(
    quotationid: string,
    effectivedate: string
): Promise<AxiosResponse<SubmitQuoteForSTPResponse>> {
    return apiClient.post(API_ENDPOINTS.APPLICATIONS.SAVE_QUOTATION, {
        quotationid,
        stagecode: GHI_STAGE_CODES.SUBMIT_QUOTE,
        effectivedate,
        companycode: getSelectedConfig().companycode,
        userid: getUser()?.id,
    })
}
