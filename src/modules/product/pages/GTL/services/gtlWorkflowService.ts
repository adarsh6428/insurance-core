/**
 * GTL Workflow Service
 * Workflow actions + plan management
 */
import { API_ENDPOINTS } from '@/constants/api'
import { apiClient } from '@/utils/apiClient'

import { getGTLDemoMode } from '../store/gtlDemoStore'
import type { IGTLPlanRateTableEntry } from '../types/gtl.types'

import {
    buildDemoPlanList,
    buildDemoWorkflowActions,
    buildDemoRateTable,
} from './demoData/quotationDemoData'
import { getGTLBaseParams, getGTLProductParams } from './gtlServiceUtils'

/** Save a workflow action (approve, reject, refer, etc.) */
export async function saveWorkflowAction(
    actioncode: string,
    rolecode: string,
    quotationrefno: string,
    wfrequestid: number,
    remarks?: string
): Promise<unknown> {
    if (getGTLDemoMode()) {
        return { success: true }
    }
    const params = getGTLBaseParams()
    const response = await apiClient.post(
        API_ENDPOINTS.APPLICATIONS.SAVE_WF_ACTION,
        {
            ...params,
            actioncode,
            rolecode,
            quotationrefno,
            wfrequestid,
            remarks: remarks || '',
        }
    )
    return response.data
}

/** Get available workflow actions for a quotation */
export async function getAvailableActions(
    quotationrefno: string,
    wfrequestid: number
): Promise<
    Array<{ actioncode: string; actionname: string; rolecode: string }>
> {
    if (getGTLDemoMode()) {
        return buildDemoWorkflowActions()
    }
    const params = getGTLProductParams()
    const response = await apiClient.post(
        API_ENDPOINTS.APPLICATIONS.GET_WF_ACTIONS || '',
        {
            ...params,
            quotationrefno,
            wfrequestid,
        }
    )
    return response.data?.actions || []
}

/** Create a plan quotation within a group */
export async function createPlanQuotation(
    quotationgroupid: string,
    planname: string
): Promise<{ quotationid: string }> {
    if (getGTLDemoMode()) {
        return { quotationid: `Q_DEMO_${Date.now()}` }
    }
    const params = getGTLBaseParams()
    const response = await apiClient.post(
        API_ENDPOINTS.GTL.SAVE_QUOTATION_PLAN,
        {
            ...params,
            quotationgroupid,
            planname,
            quotationtype: 'PLAN',
            status: 'ACTV',
        }
    )
    return response.data
}

/** Save plan assignment rules */
export async function savePlanAssignment(
    quotationid: string,
    quotationgroupid: string,
    assignments: Array<{
        propertyname: string
        propertyvalue: string
        comparer: string
    }>
): Promise<unknown> {
    if (getGTLDemoMode()) {
        return { success: true }
    }
    const params = getGTLBaseParams()
    return apiClient.post(API_ENDPOINTS.GTL.SAVE_PLAN_DEFAULT_INPUT, {
        ...params,
        quotationid,
        quotationgroupid,
        planassignment: assignments,
    })
}

/** Save plan default input values */
export async function savePlanDefaultInputs(
    quotationid: string,
    quotationgroupid: string,
    inputs: Array<{
        keyword: string
        keywordvalue: string
        useplanconfigonly: 'Y' | 'N'
    }>
): Promise<unknown> {
    if (getGTLDemoMode()) {
        return { success: true }
    }
    const params = getGTLBaseParams()
    return apiClient.post(API_ENDPOINTS.GTL.SAVE_PLAN_DEFAULT_INPUT, {
        ...params,
        quotationid,
        quotationgroupid,
        defaultinputs: inputs,
    })
}

/** Save plan rate table */
export async function savePlanRateTable(
    quotationgroupid: string,
    quotationid: string,
    entries: IGTLPlanRateTableEntry[]
): Promise<unknown> {
    if (getGTLDemoMode()) {
        return { success: true }
    }
    const params = getGTLBaseParams()
    return apiClient.post(API_ENDPOINTS.GTL.SAVE_PLAN_RATE_TABLE, {
        ...params,
        quotationgroupid,
        quotationid,
        ratetable: entries,
    })
}

/** Get plan rate table */
export async function getPlanRateTable(
    quotationgroupid: string,
    quotationid: string
): Promise<IGTLPlanRateTableEntry[]> {
    if (getGTLDemoMode()) {
        return buildDemoRateTable()
    }
    const params = getGTLProductParams()
    const response = await apiClient.post(
        API_ENDPOINTS.GTL.GET_PLAN_RATE_TABLE,
        {
            ...params,
            quotationgroupid,
            quotationid,
        }
    )
    return response.data?.ratetable || []
}

/** Get plan default inputs */
export async function getPlanDefaultInputs(
    quotationid: string,
    quotationgroupid: string
): Promise<Array<{ keyword: string; keywordvalue: string }>> {
    if (getGTLDemoMode()) {
        return []
    }
    const params = getGTLProductParams()
    const response = await apiClient.post(
        API_ENDPOINTS.GTL.GET_PLAN_DEFAULT_INPUT,
        {
            ...params,
            quotationid,
            quotationgroupid,
        }
    )
    return response.data?.defaultinputs || []
}

/** Get plan list for a quotation group */
export async function getPlanList(
    quotationgroupid: string
): Promise<Array<{ quotationid: string; planname: string; status: string }>> {
    if (getGTLDemoMode()) {
        return buildDemoPlanList()
    }
    const params = getGTLProductParams()
    const response = await apiClient.post(
        API_ENDPOINTS.GTL.GET_QUOTATION_PLAN_LIST,
        {
            ...params,
            quotationgroupid,
        }
    )
    return response.data?.planlist || []
}

/** Save plan rate table V2 (batch) */
export async function savePlanRateTableV2(
    quotationgroupid: string,
    quotationid: string,
    entries: IGTLPlanRateTableEntry[]
): Promise<unknown> {
    if (getGTLDemoMode()) {
        return { success: true }
    }
    const params = getGTLBaseParams()
    return apiClient.post(API_ENDPOINTS.GTL.SAVE_PLAN_RATE_TABLE, {
        ...params,
        quotationgroupid,
        quotationid,
        ratetable: entries,
        version: 'V2',
    })
}

/** Get plan rate table V2 */
export async function getPlanRateTableV2(
    quotationgroupid: string,
    quotationid: string
): Promise<IGTLPlanRateTableEntry[]> {
    if (getGTLDemoMode()) {
        return buildDemoRateTable()
    }
    const params = getGTLProductParams()
    const response = await apiClient.post(
        API_ENDPOINTS.GTL.GET_PLAN_RATE_TABLE,
        {
            ...params,
            quotationgroupid,
            quotationid,
            version: 'V2',
        }
    )
    return response.data?.ratetable || []
}

/** Delete plan rate table entries */
export async function deletePlanRateTable(
    quotationgroupid: string,
    quotationid: string,
    covercode?: string
): Promise<unknown> {
    const params = getGTLBaseParams()
    return apiClient.post(API_ENDPOINTS.GTL.DELETE_PLAN_RATE_TABLE, {
        ...params,
        quotationgroupid,
        quotationid,
        covercode: covercode || '',
    })
}

/** Get endorsement rate */
export async function getEndorsementRate(
    quotationgroupid: string,
    quotationid: string
): Promise<IGTLPlanRateTableEntry[]> {
    const params = getGTLProductParams()
    const response = await apiClient.post(
        API_ENDPOINTS.GTL.GET_ENDORSEMENT_RATE,
        {
            ...params,
            quotationgroupid,
            quotationid,
        }
    )
    return response.data?.ratetable || []
}
