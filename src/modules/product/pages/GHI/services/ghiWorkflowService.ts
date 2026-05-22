/**
 * GHI Workflow Service
 * Handles workflow actions (submit, REFUW, APPR, REJT, REFSALE)
 * and quotation plan management
 */
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { getUser } from '@/store/authStore'
import { API_ENDPOINTS } from '@/constants/api'
import {
    GHI_PRODUCT,
    GHI_QUOTATION_TYPES,
    GHI_RECORD_STATUS,
} from '../constants/ghi'
import { getGHIBaseParams } from './ghiServiceUtils'
import type { AxiosResponse } from 'axios'
import type {
    IGHIWorkflowAction,
    IPlanAssignment,
    IPlanDefaultInput,
    IPlanRateEntry,
    IPlanRateTableEntry,
} from '../types/ghi.types'

// ============================================================================
// Types
// ============================================================================

interface SaveWFActionRequest {
    actioncode: string
    processtypecode: string
    userid: string
    rolecode: string
    companycode: string
    application: Array<{
        refnotype: string
        refno: string
        wfrequestid?: number
    }>
    remarks?: string
}

interface SaveWFActionResponse {
    statusCode: number
    statusMsg: string
    response?: {
        wfrequestid: number
        actionresult: string
    }
}

interface SaveQuotationPlanRequest {
    quotationid: string
    companycode: string
    planassignment: IPlanAssignment[]
}

interface SaveQuotationPlanResponse {
    statusCode: number
    statusMsg: string
    response?: Record<string, unknown>
}

interface SavePlanDefaultInputRequest {
    quotationid: string
    companycode: string
    defaults: IPlanDefaultInput[]
}

interface SavePlanRateTableRequest {
    quotationid: string
    companycode: string
    rates: IPlanRateEntry[]
}

interface GetPlanListResponse {
    statusCode: number
    statusMsg: string
    response?: Array<{
        quotationid: string
        planname: string
        quotationtype: string
        referenceid: string
        status: string
        inputstring?: string
        defaultinput?: IPlanDefaultInput[]
        ratetable?: IPlanRateEntry[]
    }>
}

// ============================================================================
// Workflow Action APIs
// ============================================================================

/**
 * Save workflow action (REFUW, APPR, REJT, REFSALE)
 * Triggers workflow state transitions
 */
export async function saveWorkflowAction(
    actioncode: string,
    rolecode: string,
    quotationRefNo: string,
    wfrequestid?: number,
    remarks?: string
): Promise<AxiosResponse<SaveWFActionResponse>> {
    const user = getUser()
    const request: SaveWFActionRequest = {
        actioncode,
        processtypecode: GHI_PRODUCT.PROCESS_TYPE_CODE,
        userid: user?.id ?? '',
        rolecode,
        companycode: getSelectedConfig().companycode,
        application: [
            {
                refnotype: GHI_QUOTATION_TYPES.QUOTATION,
                refno: quotationRefNo,
                ...(wfrequestid !== undefined && { wfrequestid }),
            },
        ],
        ...(remarks && { remarks }),
    }

    return apiClient.post(API_ENDPOINTS.APPLICATIONS.SAVE_WF_ACTION, request)
}

/**
 * Determine available workflow actions based on current state
 */
export function getAvailableActions(
    currentState: string,
    lastActionCode: string,
    rolecode: string
): IGHIWorkflowAction[] {
    const actions: IGHIWorkflowAction[] = []

    // Agent actions
    if (rolecode === 'AGENT') {
        if (currentState === 'QUOTE-SALES') {
            actions.push({
                actioncode: 'REFUW',
                actionname: 'Refer to Underwriter',
                rolecode: 'AGENT',
            })
            // PRCD only available on STP pass
            if (lastActionCode === 'NEEW') {
                actions.push({
                    actioncode: 'PRCD',
                    actionname: 'Proceed',
                    rolecode: 'AGENT',
                })
            }
        }
    }

    // Underwriter actions
    if (rolecode === 'UW') {
        if (currentState === 'UW-PENDING') {
            actions.push(
                { actioncode: 'APPR', actionname: 'Approve', rolecode: 'UW' },
                { actioncode: 'REJT', actionname: 'Reject', rolecode: 'UW' },
                {
                    actioncode: 'REFSALE',
                    actionname: 'Refer to Sales',
                    rolecode: 'UW',
                }
            )
        }
    }

    return actions
}

// ============================================================================
// Plan Management APIs
// ============================================================================

/**
 * Create a plan quotation (Step 1 of 7-step plan flow)
 * Uses SaveQuotation with quotationtype: PLAN
 */
export async function createPlanQuotation(
    quotationgroupid: string,
    referenceid: string,
    planname: string
): Promise<
    AxiosResponse<{
        statusCode: number
        statusMsg: string
        response?: { quotationid: string }
    }>
> {
    return apiClient.post(API_ENDPOINTS.APPLICATIONS.SAVE_QUOTATION, {
        ...getGHIBaseParams(),
        quotationgroupid,
        quotationtype: GHI_QUOTATION_TYPES.PLAN,
        referenceid,
        planname,
        status: GHI_RECORD_STATUS.ACTIVE,
    })
}

/**
 * Save plan assignment rules (Step 2)
 */
export async function savePlanAssignment(
    quotationid: string,
    planassignment: IPlanAssignment[]
): Promise<AxiosResponse<SaveQuotationPlanResponse>> {
    const request: SaveQuotationPlanRequest = {
        quotationid,
        companycode: getSelectedConfig().companycode,
        planassignment,
    }

    return apiClient.post(API_ENDPOINTS.GHI.SAVE_QUOTATION_PLAN, request)
}

/**
 * Save plan default inputs (Step 3)
 */
export async function savePlanDefaultInputs(
    quotationid: string,
    defaults: IPlanDefaultInput[]
): Promise<AxiosResponse<{ statusCode: number; statusMsg: string }>> {
    const request: SavePlanDefaultInputRequest = {
        quotationid,
        companycode: getSelectedConfig().companycode,
        defaults,
    }

    return apiClient.post(API_ENDPOINTS.GHI.SAVE_PLAN_DEFAULT_INPUT, request)
}

/**
 * Save plan rate table (Step 4)
 */
export async function savePlanRateTable(
    quotationid: string,
    rates: IPlanRateEntry[]
): Promise<AxiosResponse<{ statusCode: number; statusMsg: string }>> {
    const request: SavePlanRateTableRequest = {
        quotationid,
        companycode: getSelectedConfig().companycode,
        rates,
    }

    return apiClient.post(API_ENDPOINTS.GHI.SAVE_PLAN_RATE_TABLE, request)
}

/**
 * Get plan rate table (Step 5)
 */
export async function getPlanRateTable(quotationid: string): Promise<
    AxiosResponse<{
        statusCode: number
        statusMsg: string
        response?: IPlanRateEntry[]
    }>
> {
    return apiClient.post(API_ENDPOINTS.GHI.GET_PLAN_RATE_TABLE, {
        quotationid,
        companycode: getSelectedConfig().companycode,
    })
}

/**
 * Get plan default inputs (Step 6)
 */
export async function getPlanDefaultInputs(quotationid: string): Promise<
    AxiosResponse<{
        statusCode: number
        statusMsg: string
        response?: IPlanDefaultInput[]
    }>
> {
    return apiClient.post(API_ENDPOINTS.GHI.GET_PLAN_DEFAULT_INPUT, {
        quotationid,
        companycode: getSelectedConfig().companycode,
    })
}

/**
 * Get all plans for a quotation group (Step 7)
 * @param quotationgroupid - Group ID
 * @param inforequired - Optional: 'inputstring', 'defaultinput', 'ratetable'
 */
export async function getPlanList(
    quotationgroupid: string,
    inforequired?: string
): Promise<AxiosResponse<GetPlanListResponse>> {
    return apiClient.post(API_ENDPOINTS.GHI.GET_QUOTATION_PLAN_LIST, {
        quotationgroupid,
        companycode: getSelectedConfig().companycode,
        ...(inforequired && { inforequired }),
    })
}

// ============================================================================
// Plan Rate Table APIs (Endorsement Rates)
// ============================================================================

/**
 * Get plan rate table entries with optional filters.
 * API requires userid; supports filterparam.ratecategory and basisofrating.
 */
export async function getPlanRateTableV2(
    quotationid: string,
    options?: {
        ratecategory?: string
        basisofrating?: string
        suppressToast?: boolean
    }
): Promise<
    AxiosResponse<{ statusCode: number; response?: IPlanRateTableEntry[] }>
> {
    const user = getUser()
    return apiClient.post(
        API_ENDPOINTS.GHI.GET_PLAN_RATE_TABLE,
        {
            quotationid,
            userid: user?.id,
            ...(options?.basisofrating && {
                basisofrating: options.basisofrating,
            }),
            ...(options?.ratecategory && {
                filterparam: { ratecategory: options.ratecategory },
            }),
        },
        options?.suppressToast ? { suppressToast: true } : undefined
    )
}

/**
 * Save (UPSERT) plan rate table entries.
 * Natural key = (quotationid, quotationgroupid, baseorincrement, ratecategory, covercode, fromeffectivedate, toeffectivedate).
 */
export async function savePlanRateTableV2(
    rates: IPlanRateTableEntry[]
): Promise<
    AxiosResponse<{
        statusCode: number
        response?: { savedrecords: unknown[]; rejectedrecords: unknown[] }
    }>
> {
    const user = getUser()
    return apiClient.post(API_ENDPOINTS.GHI.SAVE_PLAN_RATE_TABLE, {
        quotationplanratetablelist: rates,
        userid: user?.id,
    })
}

/**
 * Soft-delete plan rate table entries by ID list.
 */
export async function deletePlanRateTable(
    ids: number[]
): Promise<AxiosResponse<{ statusCode: number }>> {
    const user = getUser()
    return apiClient.post(API_ENDPOINTS.GHI.DELETE_PLAN_RATE_TABLE, {
        id: ids,
        addedby: user?.id,
    })
}

/**
 * Calculate endorsement rates from premium output (does NOT save).
 * Returns data shaped for the Save API.
 */
export async function getEndorsementRate(
    quotationid: string,
    basisofrating: string
): Promise<
    AxiosResponse<{
        statusCode: number
        response?: { quotationplanratetablelist: IPlanRateTableEntry[] }
    }>
> {
    const user = getUser()
    return apiClient.post(API_ENDPOINTS.GHI.GET_ENDORSEMENT_RATE, {
        quotationid,
        userid: user?.id,
        basisofrating,
    })
}
