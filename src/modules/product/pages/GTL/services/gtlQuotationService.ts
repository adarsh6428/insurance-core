/**
 * GTL Quotation Service
 * Group CRUD, attributes, save/load, calculation, clone, submit, parsers
 */
import { API_ENDPOINTS } from '@/constants/api'
import { apiClient } from '@/utils/apiClient'
import { logger } from '@/utils/logger'

import {
    GTL_PRODUCT,
    GTL_RECORD_STATUS,
    GTL_QUOTATION_TYPES,
    GTL_STAGE_CODES,
} from '../constants/gtl'
import { getGTLDemoMode } from '../store/gtlDemoStore'
import type {
    IGTLQuotationGroup,
    IGTLQuotationAttribute,
    GTLAttributeType,
    IGTLCalculationOutput,
    IGTLFormulaDetail,
    IGTLWorkflowAction,
    GTLSTPResult,
    IGTLWorkflowHistoryEntry,
    IGTLPlanPremiumSummary,
} from '../types/gtl.types'

import {
    buildDemoCalcResponse,
    buildDemoQuotationGroups,
    buildDemoQuotationGroup,
    buildDemoQuotationInfo,
    buildDemoQuotationAttribute,
    buildDemoGroupQuotations,
} from './demoData/quotationDemoData'
import { getGTLBaseParams, getGTLProductParams } from './gtlServiceUtils'

// ============================================================================
// Types
// ============================================================================

export interface QuotationAttributeItem {
    attributetype: GTLAttributeType
    quotationdata: string
}

export interface IGTLQuotationInfoResponse {
    quotationid: string
    quotationgroupid: string
    status: string
    quotationrefno?: string
    wfrequestid?: number
    wfstatus?: string
    allowedactions?: Array<{
        actioncode: string
        actionname?: string
        rolecode?: string
    }>
    stpresult?: string
    inputdata?: Record<string, unknown>
    outputdata?: Record<string, Record<string, unknown>>
    formuladetail?: IGTLFormulaDetail[]
}

export interface ISubmitGTLPlanResponse {
    success: boolean
    quotationrefno?: string
    wfrequestid?: number
    stpresult?: string
    message?: string
}

// ============================================================================
// Quotation Group CRUD
// ============================================================================

/** Create or update a quotation group */
export async function saveQuotationGroup(
    groupData: Partial<IGTLQuotationGroup>
): Promise<{ quotationgroupid: string }> {
    if (getGTLDemoMode()) {
        return { quotationgroupid: `QG_DEMO_${Date.now()}` }
    }
    const params = getGTLBaseParams()
    const payload = {
        ...params,
        ...groupData,
        lob: GTL_PRODUCT.LOB,
        sublob: GTL_PRODUCT.SUBLOB,
        productid: GTL_PRODUCT.PRODUCT_ID,
        status: groupData.status || GTL_RECORD_STATUS.ACTIVE,
    }

    const response = await apiClient.post(
        API_ENDPOINTS.GTL.SAVE_QUOTATION_GROUP,
        payload
    )
    return response.data
}

/** Save customer data for a quotation */
export async function saveCustomerData(
    customerData: Record<string, unknown>
): Promise<unknown> {
    if (getGTLDemoMode()) {
        return { success: true }
    }
    const response = await apiClient.post(
        API_ENDPOINTS.GTL.SAVE_CUSTOMER_DATA,
        customerData
    )
    return response.data
}

/** Get a quotation group by ID */
export async function getQuotationGroup(
    quotationgroupid: string
): Promise<IGTLQuotationGroup> {
    if (getGTLDemoMode()) {
        return buildDemoQuotationGroup(
            quotationgroupid
        ) as unknown as IGTLQuotationGroup
    }
    const params = getGTLProductParams()
    const response = await apiClient.post(
        API_ENDPOINTS.GTL.GET_QUOTATION_GROUP,
        {
            ...params,
            quotationgroupid,
        }
    )
    return response.data
}

// ============================================================================
// Quotation Attributes
// ============================================================================

/** Save quotation attributes (coverage, risk page, member data, etc.) */
export async function saveQuotationAttribute(
    quotationgroupid: string,
    attributes: QuotationAttributeItem[],
    isreplace: 'Y' | 'N',
    quotationid?: string
): Promise<unknown> {
    if (getGTLDemoMode()) {
        return { success: true }
    }
    const params = getGTLBaseParams()
    const payload = {
        ...params,
        quotationgroupid,
        quotationid: quotationid || '',
        isreplace,
        quotationattributedata: attributes,
    }

    const response = await apiClient.post(
        API_ENDPOINTS.GTL.SAVE_QUOTATION_ATTRIBUTE,
        payload
    )
    return response.data
}

/** Get quotation attributes by type */
export async function getQuotationAttribute(
    quotationgroupid: string,
    attributetype: GTLAttributeType,
    quotationid?: string
): Promise<IGTLQuotationAttribute[]> {
    if (getGTLDemoMode()) {
        return buildDemoQuotationAttribute(
            attributetype
        ) as unknown as IGTLQuotationAttribute[]
    }
    const params = getGTLProductParams()
    const response = await apiClient.post(
        API_ENDPOINTS.GTL.GET_QUOTATION_ATTRIBUTE,
        {
            ...params,
            quotationgroupid,
            quotationid: quotationid || '',
            attributetype,
        }
    )
    return response.data?.quotationattributedata || []
}

// ============================================================================
// Quotation CRUD
// ============================================================================

/** Save a GTL quotation (plan) */
export async function saveGTLQuotation(
    quotationgroupid: string,
    quotationData: Record<string, unknown>,
    quotationid?: string
): Promise<{ quotationid: string }> {
    if (getGTLDemoMode()) {
        return { quotationid: quotationid || `Q_DEMO_${Date.now()}` }
    }
    const params = getGTLBaseParams()
    const payload = {
        ...params,
        quotationgroupid,
        quotationid: quotationid || '',
        quotationtype: GTL_QUOTATION_TYPES.PLAN,
        status: GTL_RECORD_STATUS.ACTIVE,
        ...quotationData,
    }

    const response = await apiClient.post(
        API_ENDPOINTS.GTL.SAVE_QUOTATION_PLAN,
        payload
    )
    return response.data
}

/** Get quotation info (includes workflow state, calc output) */
export async function getGTLQuotationInfo(
    quotationid: string,
    quotationgroupid: string
): Promise<IGTLQuotationInfoResponse> {
    if (getGTLDemoMode()) {
        return buildDemoQuotationInfo(quotationid) as IGTLQuotationInfoResponse
    }
    const params = getGTLProductParams()
    const response = await apiClient.post(
        API_ENDPOINTS.APPLICATIONS.GET_QUOTATION_INFO,
        {
            ...params,
            quotationid,
            quotationgroupid,
            inforequired: 'ALL',
        }
    )
    return response.data
}

/**
 * Get all quotations.
 * Without groupId: returns group-level listing (workspace).
 * With groupId: returns plan-level quotations within that group (UW review).
 */
export async function getAllGTLQuotations(
    groupId?: string
): Promise<IGTLQuotationGroup[]> {
    if (getGTLDemoMode()) {
        if (groupId) {
            return buildDemoGroupQuotations(
                groupId
            ) as unknown as IGTLQuotationGroup[]
        }
        return buildDemoQuotationGroups() as unknown as IGTLQuotationGroup[]
    }
    const params = getGTLBaseParams()
    const payload: Record<string, unknown> = { ...params }
    if (groupId) {
        payload.quotationgroupid = groupId
    }
    const response = await apiClient.post(
        API_ENDPOINTS.APPLICATIONS.GET_ALL_QUOTATIONS,
        payload
    )
    const data = response.data
    // Normalize V2 vs legacy format
    const list = data?.quotationgrouplist || data?.quotationlist || data || []
    return Array.isArray(list) ? list : []
}

// ============================================================================
// Calculation
// ============================================================================

/** Validate and calculate premium */
export async function validateAndCalculate(
    quotationgroupid: string,
    quotationid: string,
    overwriteValues?: Array<{ keyword: string; refkey: string; value: number }>
): Promise<{ data: { response: IGTLCalculationOutput } }> {
    if (getGTLDemoMode()) {
        return { data: buildDemoCalcResponse(undefined, overwriteValues) } as {
            data: { response: IGTLCalculationOutput }
        }
    }
    const params = getGTLBaseParams()
    const payload = {
        ...params,
        quotationgroupid,
        quotationid,
        overwriteValues: overwriteValues || [],
    }

    const response = await apiClient.post(
        API_ENDPOINTS.PRODUCT_CONFIG.RULES.EVALUATE_BI,
        payload
    )
    return response
}

// ============================================================================
// Plan Operations
// ============================================================================

/** Clone a GTL quotation/plan */
export async function cloneGTLQuotation(params: {
    sourceQuotationId: string
    quotationgroupid: string
    planname: string
}): Promise<{ quotationid: string }> {
    if (getGTLDemoMode()) {
        return { quotationid: `Q_DEMO_${Date.now()}` }
    }
    const baseParams = getGTLBaseParams()
    const response = await apiClient.post(
        API_ENDPOINTS.GTL.SAVE_QUOTATION_PLAN,
        {
            ...baseParams,
            quotationgroupid: params.quotationgroupid,
            sourcequotationid: params.sourceQuotationId,
            planname: params.planname,
            quotationtype: GTL_QUOTATION_TYPES.PLAN,
            status: GTL_RECORD_STATUS.ACTIVE,
        }
    )
    return response.data
}

/** Deactivate (soft-delete) a quotation */
export async function deactivateGTLQuotation(
    quotationid: string,
    quotationgroupid: string
): Promise<unknown> {
    if (getGTLDemoMode()) {
        return { success: true }
    }
    const params = getGTLBaseParams()
    return apiClient.post(API_ENDPOINTS.GTL.SAVE_QUOTATION_PLAN, {
        ...params,
        quotationid,
        quotationgroupid,
        status: GTL_RECORD_STATUS.INACTIVE,
    })
}

/** Rename a quotation */
export async function renameGTLQuotation(
    quotationid: string,
    quotationgroupid: string,
    planname: string
): Promise<unknown> {
    if (getGTLDemoMode()) {
        return { success: true }
    }
    const params = getGTLBaseParams()
    return apiClient.post(API_ENDPOINTS.GTL.SAVE_QUOTATION_PLAN, {
        ...params,
        quotationid,
        quotationgroupid,
        planname,
    })
}

/** Submit a plan for STP evaluation */
export async function submitGTLPlan(
    quotationid: string,
    quotationgroupid: string
): Promise<ISubmitGTLPlanResponse> {
    if (getGTLDemoMode()) {
        return {
            success: true,
            stpresult: 'NEEW',
            wfrequestid: 99001,
            quotationrefno: `GTL-DEMO-${Date.now()}`,
        }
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

// ============================================================================
// Parsers
// ============================================================================

/** Parse premium from calculation output */
export function parseGTLPremiumFromOutput(
    output: IGTLCalculationOutput
): IGTLPlanPremiumSummary | null {
    try {
        const pr = output?.PR
        if (!pr) return null

        const basePremium = Number(pr?.['BASEGTL']?.['BASEGTL_PREMIUM'] || 0)
        const riderPremiums: IGTLPlanPremiumSummary['riderPremiums'] = []

        const riderMap: Record<string, string> = {
            ADB: 'Accidental Death Benefit',
            ATPD: 'Accidental Total & Permanent Disability',
            CI: 'Critical Illness',
            TI: 'Terminal Illness',
            WOP: 'Waiver of Premium',
            SPOUSECOVER: 'Spouse Cover',
            CHILDEDU: 'Children Education Benefit',
        }

        for (const [code, name] of Object.entries(riderMap)) {
            const premium = Number(pr?.[code]?.[`${code}_PREMIUM`] || 0)
            if (premium > 0) {
                riderPremiums.push({
                    riderCode: code,
                    riderName: name,
                    premium,
                })
            }
        }

        const totalRiderPremium = riderPremiums.reduce(
            (sum, r) => sum + r.premium,
            0
        )
        const netPremium = basePremium + totalRiderPremium
        const gstAmount = Number(
            pr?.['TAX']?.['TAX_AMOUNT'] || Math.round(netPremium * 0.18)
        )
        const finalPremium = netPremium + gstAmount
        const ratePerMille = Number(
            pr?.['BASEGTL']?.['BASEGTL_RATEPERMILLE'] || 0
        )
        const totalSA = Number(pr?.['SUMMARY']?.['TOTAL_SA'] || 0)
        const totalLives = Number(pr?.['SUMMARY']?.['TOTAL_LIVES'] || 0)

        return {
            basePremium,
            riderPremiums,
            totalRiderPremium,
            netPremium,
            gstAmount,
            finalPremium,
            ratePerMille,
            totalSA,
            totalLives,
        }
    } catch (error) {
        logger.error('Failed to parse GTL premium output', error)
        return null
    }
}

/** Parse workflow state from quotation info response */
export function parseWorkflowFromQuotationInfo(
    info: IGTLQuotationInfoResponse
): {
    wfrequestid: number
    currentState: string
    allowedActions: IGTLWorkflowAction[]
    stpResult: GTLSTPResult
} {
    return {
        wfrequestid: info.wfrequestid || 0,
        currentState: info.wfstatus || '',
        allowedActions: (info.allowedactions || []).map((a) => ({
            actioncode: a.actioncode,
            actionname: a.actionname || a.actioncode,
            rolecode: ((a as Record<string, unknown>).rolecode as string) || '',
        })),
        stpResult: (info.stpresult as GTLSTPResult) || null,
    }
}

/** Parse STP result from quotation info */
export function parseSTPFromQuotationInfo(
    info: IGTLQuotationInfoResponse
): GTLSTPResult {
    return (info.stpresult as GTLSTPResult) || null
}

/** Parse workflow history from quotation info */
export function parseWorkflowHistory(
    historyData: unknown[]
): IGTLWorkflowHistoryEntry[] {
    if (!Array.isArray(historyData)) return []
    return historyData.map((entry: Record<string, unknown>) => ({
        actioncode: String(entry.actioncode || ''),
        actionname: String(entry.actionname || entry.actioncode || ''),
        rolecode: String(entry.rolecode || ''),
        remarks: entry.remarks ? String(entry.remarks) : undefined,
        timestamp: String(entry.addeddate || entry.timestamp || ''),
        username: entry.addedby ? String(entry.addedby) : undefined,
    }))
}
