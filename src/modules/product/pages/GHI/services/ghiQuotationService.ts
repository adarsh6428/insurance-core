/**
 * GHI Quotation Service
 * Handles Quotation Group, Attribute, Save, Calculate APIs for GHI module
 */
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { getClientConfig } from '@/config/client'
import {
    GHI_PRODUCT,
    GHI_ATTRIBUTE_TYPES,
    GHI_RECORD_STATUS,
    GHI_STAGE_CODES,
    GHI_QUOTATION_TYPES,
    GHI_PLAN_STATUS,
} from '../constants/ghi'
import { getUser } from '@/store/authStore'
import { getGHIBaseParams, getGHIProductParams } from './ghiServiceUtils'
import { getTodayApiFormat } from '@/constants/date'
import type { AxiosResponse } from 'axios'
import type {
    IGHIQuotationGroup,
    IGHICalculationOutput,
    IGHIOverwriteValue,
    IGHIPlanPremiumSummary,
    IGHISTPRule,
} from '../types/ghi.types'
import { getGHIDemoMode } from '../store/ghiDemoStore'
import demoCalcResponseData from './demoData/validateAndCalculateResponse.json'
import demoCalcRequestData from './demoData/validateAndCalculateRequest.json'
import demoQuotationGroupsData from './demoData/quotationGroupsResponse.json'

// ============================================================================
// Types
// ============================================================================

interface SaveQuotationGroupRequest {
    companycode: string
    userid?: string
    effectivedate: string
    quotationgrouplist: Array<{
        lob: string
        sublob: string
        transactioncode: string
        calcstep: string
        productid: number
        customerid?: string
        quotationgroupid?: string
        metadata?: string
    }>
}

interface SaveCustomerDataRequest {
    companycode: string
    userid?: string
    fullname: string
    emailid?: string
    mobileno?: string
    pannumber?: string
}

/** SaveCustomerData returns the customer object directly (flat, no wrapper) */
interface SaveCustomerDataResponse {
    customerid: string
    fullname: string
    emailid?: string | null
    mobileno?: string | null
    pannumber?: string | null
    status?: boolean
}

interface SaveQuotationGroupResponse {
    statusCode: number
    statusMsg: string
    response?: {
        quotationgroupid: string
    }
}

/** A single attribute item for SaveQuotationAttribute */
export interface QuotationAttributeItem {
    attributetype: string
    data: Record<string, unknown>
}

interface SaveQuotationAttributeRequest {
    companycode: string
    userid?: string
    quotationgroupid: string
    quotationid?: string
    effectivedate: string
    quotationattributelist: Array<{
        attributetype: string
        quotationdata: string // JSON string
        isreplace: string // "Y" = replace, "N" = merge — per-item, backend DTO defaults to "Y"
    }>
}

interface SaveQuotationAttributeResponse {
    statusCode: number
    statusMsg: string
    response?: Record<string, unknown>
}

interface GetQuotationGroupRequest {
    lob: string
    filterparam: Record<string, unknown>
    userid?: string
}

interface GetQuotationGroupResponse {
    statusCode: number
    statusMsg: string
    response?:
        | {
              quotationgrouplist: IGHIQuotationGroup[]
          }
        | IGHIQuotationGroup
        | IGHIQuotationGroup[]
}

interface GetQuotationAttributeRequest {
    filterparam: {
        quotationgroupid: string
        quotationid?: string
        attributetype?: string[]
    }
}

interface GetQuotationAttributeResponse {
    statusCode: number
    statusMsg: string
    response?:
        | {
              quotationattributelist: Array<{
                  attributetype: string
                  quotationdata: string
              }>
          }
        | Array<{
              attributetype: string
              quotationdata: string
          }>
}

interface ValidateAndCalculateRequest {
    companycode: string
    userid?: string
    quotationgroupid: string
    quotationid: string
    productid: number
    calcstep: string
    transactioncode: string
    lob: string
    sublob: string
    inputparams?: Record<string, unknown>
}

interface ValidateAndCalculateResponse {
    statusCode: number
    statusMsg: string
    response?: {
        calcoutput?: IGHICalculationOutput
        validationresult?: Array<{
            ruleset: string
            ruleresult: {
                result: boolean
                rulegroup: Array<{
                    rulegroup: string
                    result: boolean
                    metadata?: unknown
                    activestatus: boolean
                    validationrules: Array<{
                        validationcode: string
                        validationresult: boolean
                        errormessage?: string
                    }>
                }>
            }
        }>
    }
}

interface SaveGHIQuotationRequest {
    productid: number
    prodtype: string
    lob: string
    sublob: string
    transactioncode: string
    calcstep: string
    companycode: string
    userid?: string
    quotationid?: string
    quotationgroupid?: string
    quotationtype?: string
    referenceid?: string
    planname?: string
    stagecode?: string
    effectivedate?: string
    inputjson?: string
    outputjson?: string
    status?: string
    mergeinput?: boolean
}

interface SaveGHIQuotationResponse {
    statusCode: number
    statusMsg: string
    response?: {
        quotationid?: string
        proposalid?: string
    }
}

interface GetAllQuotationRequest {
    quotationgroupid?: string
    quotationid?: string
    companycode: string
    source?: string
    inforequired?: Record<string, string>
}

interface GetAllQuotationResponse {
    statusCode: number
    statusMsg: string
    response?: Array<{
        quotationid: string
        quotationtype: string
        productid?: number
        planname?: string
        referenceid?: string
        inputstring?: string
        outputstring?: string
        status: string
        workflowinfo?: Array<{
            wfrequestid: number
            wfrequestmaster?: {
                currentstatecode?: string
                lastactioncategory?: string
                activestatus?: boolean
                currentroles?: Array<{ rolecode: string; rolename?: string }>
                [key: string]: unknown
            }
            allowedactions?: Array<
                | {
                      wfreqallowedactionid: number
                      wfrequestflowid: number
                      actioncode: string
                      actionname?: string
                      actiondescription?: string
                      actioncategory?: string
                      isdisabled?: boolean
                  }
                | string
            >
        }>
        wfstatus?: string
        stpevaluationresponse?: Array<{
            ruleset: string
            ruleresult: {
                result: boolean
                rulegroup: Array<{
                    rulegroup: string
                    result: boolean
                    metadata?: unknown
                    activestatus?: boolean
                    validationrules: Array<{
                        validationcode: string
                        validationresult: boolean
                        errormessage?: string
                    }>
                }>
            }
        }>
    }>
}

export interface ISubmitGHIPlanResponse {
    quotationid?: string
    proposalid?: string
    wfrequestid?: number
    wfstatus?: string
    workflowresponse?: Array<{
        wfrequestid: number
        wfrequestmaster?: {
            lastactioncategory?: string
            activestatus?: boolean
            [key: string]: unknown
        }
        allowedactions?: Array<{
            wfreqallowedactionid: number
            wfrequestflowid: number
            actioncode: string
            actionname?: string
            actiondescription?: string
            actioncategory?: string
            isdisabled?: boolean
        }>
    }>
    stpevaluationresponse?: Array<{
        ruleset: string
        ruleresult: {
            result: boolean
            rulegroup: Array<{
                rulegroup: string
                result: boolean
                metadata?: unknown
                activestatus?: boolean
                validationrules: Array<{
                    validationcode: string
                    validationresult: boolean
                    errormessage?: string
                }>
            }>
        }
    }>
}

// ============================================================================
// Quotation Group APIs
// ============================================================================

/**
 * Create or update a quotation group
 * First step in GHI quote creation - returns quotationgroupid
 */
export async function saveQuotationGroup(
    quotationgroupid?: string,
    customerid?: string,
    metadata?: string
): Promise<AxiosResponse<SaveQuotationGroupResponse>> {
    const base = getGHIBaseParams()
    const request: SaveQuotationGroupRequest = {
        companycode: base.companycode,
        userid: base.userid,
        effectivedate: getTodayApiFormat(),
        quotationgrouplist: [
            {
                lob: base.lob,
                sublob: base.sublob,
                transactioncode: base.transactioncode,
                calcstep: base.calcstep,
                productid: base.productid,
                ...(customerid && { customerid }),
                ...(quotationgroupid && { quotationgroupid }),
                ...(metadata && { metadata }),
            },
        ],
    }

    return apiClient.post(API_ENDPOINTS.GHI.SAVE_QUOTATION_GROUP, request)
}

/**
 * Create a customer record from proposer form data
 * Returns customerid (e.g. "CUST00000001") for use in SaveQuotationGroup
 */
export async function saveCustomerData(
    formData: Record<string, unknown>
): Promise<AxiosResponse<SaveCustomerDataResponse>> {
    const fullname = (formData.PROPOSERNAME as string) || ''
    if (!fullname) {
        throw new Error('PROPOSERNAME is required to create customer')
    }

    const email =
        typeof formData.PROPOSEREMAIL === 'string'
            ? formData.PROPOSEREMAIL
            : undefined
    const mobile =
        typeof formData.PROPOSERCONTACTNUM === 'string'
            ? formData.PROPOSERCONTACTNUM
            : undefined
    const pan =
        typeof formData.PROPOSERPAN === 'string'
            ? formData.PROPOSERPAN
            : undefined

    const request: SaveCustomerDataRequest = {
        companycode: getSelectedConfig().companycode,
        userid: getUser()?.id,
        fullname,
        ...(email && { emailid: email }),
        ...(mobile && { mobileno: mobile }),
        ...(pan && { pannumber: pan }),
    }

    return apiClient.post(API_ENDPOINTS.GHI.SAVE_CUSTOMER_DATA, request)
}

/**
 * Get quotation group details
 * When filters provided (quotationgroupid), returns single group
 * When no filters, returns all groups for the current user
 */
export async function getQuotationGroup(filters?: {
    quotationgroupid?: string
}): Promise<AxiosResponse<GetQuotationGroupResponse>> {
    if (getGHIDemoMode()) {
        return {
            data: demoQuotationGroupsData,
        } as unknown as AxiosResponse<GetQuotationGroupResponse>
    }

    const request: GetQuotationGroupRequest = {
        lob: GHI_PRODUCT.LOB,
        filterparam: filters || {},
        userid: getUser()?.id,
    }

    return apiClient.post(API_ENDPOINTS.GHI.GET_QUOTATION_GROUP, request)
}

// ============================================================================
// Quotation Attribute APIs
// ============================================================================

/**
 * Sanitize COVERSECTION payload before API submission.
 * Centralised here so ALL callers (wizard save, PlansManager, clone, etc.)
 * automatically get clean data without needing per-caller sanitization.
 *
 * Rules:
 * - LIM_*_LIMITTYPE: array → comma-string ("FLATAMT,PCTOFSI")
 * - LIM_*_RULE_LIST: strip DISPLAY_* fields, drop rows with no LIM_* values
 * - LIM_*_RULE_APPL_LIST: strip DISPLAY_* + empty values, omit key if empty (ALL mode)
 * - Top-level DISPLAY_* keys: strip
 */
function sanitizeCoveragePayload(
    data: Record<string, unknown>
): Record<string, unknown> {
    const clean: Record<string, unknown> = {}

    for (const [key, value] of Object.entries(data)) {
        if (key.startsWith('DISPLAY_')) continue

        // Strip stray limit keywords at top level (e.g., LIM_ROOMRENT_FLATAMT, LIM_*_LIMITTYPE)
        // These are intermediate ProductConfig field values — canonical data lives inside LIM_*_LIST arrays
        if (
            key.startsWith('LIM_') &&
            !key.endsWith('_LIST') &&
            !key.endsWith('_FLAG')
        )
            continue

        if (
            key.startsWith('LIM_') &&
            key.endsWith('_LIST') &&
            Array.isArray(value)
        ) {
            clean[key] = sanitizeLimitList(value as Record<string, unknown>[])
            continue
        }

        clean[key] = value
    }

    return clean
}

function sanitizeLimitList(
    entries: Record<string, unknown>[]
): Record<string, unknown>[] {
    return entries.map((entry) => {
        const cleaned: Record<string, unknown> = {}

        for (const [key, value] of Object.entries(entry)) {
            if (key.endsWith('_LIMITTYPE') && Array.isArray(value)) {
                cleaned[key] = value.join(',')
            } else if (
                key.endsWith('_RULE_APPL_LIST') &&
                Array.isArray(value)
            ) {
                const items = (value as Record<string, unknown>[])
                    .map((item) => {
                        const c: Record<string, unknown> = {}
                        for (const [k, v] of Object.entries(item)) {
                            if (k.startsWith('DISPLAY_')) continue
                            if (k === 'NOLIVES' && 'PR_SI' in item) continue
                            if (v === undefined || v === null || v === '')
                                continue
                            c[k] = v
                        }
                        return c
                    })
                    .filter((c) => Object.keys(c).length > 0)
                if (items.length > 0) cleaned[key] = items
            } else if (key.endsWith('_RULE_LIST') && Array.isArray(value)) {
                cleaned[key] = (value as Record<string, unknown>[])
                    .map((item) => {
                        const r: Record<string, unknown> = {}
                        for (const [k, v] of Object.entries(item)) {
                            if (!k.startsWith('DISPLAY_')) r[k] = v
                        }
                        return r
                    })
                    .filter((r) =>
                        Object.entries(r).some(
                            ([k, v]) =>
                                k.startsWith('LIM_') &&
                                v !== null &&
                                v !== undefined
                        )
                    )
            } else {
                cleaned[key] = value
            }
        }

        return cleaned
    })
}

/**
 * Save quotation attribute data for one or more sections
 * Uses quotationattributelist + quotationdata format
 *
 * @param isreplace - When true, replaces existing attribute data for the given types.
 *   When false, data is merged into existing attribute data.
 *   IMPORTANT: Backend DTO defaults to "Y" (replace) when omitted — always send explicitly.
 */
export async function saveQuotationAttribute(
    quotationgroupid: string,
    attributeItems: QuotationAttributeItem[],
    isreplace: boolean = false,
    quotationid?: string
): Promise<AxiosResponse<SaveQuotationAttributeResponse>> {
    const isreplaceValue = isreplace ? 'Y' : 'N'
    const request: SaveQuotationAttributeRequest = {
        companycode: getSelectedConfig().companycode,
        userid: getUser()?.id,
        quotationgroupid,
        ...(quotationid && { quotationid }),
        effectivedate: getTodayApiFormat(),
        quotationattributelist: attributeItems.map((item) => ({
            attributetype: item.attributetype,
            quotationdata: JSON.stringify(
                item.attributetype === GHI_ATTRIBUTE_TYPES.COVERAGE
                    ? sanitizeCoveragePayload(item.data)
                    : item.data
            ),
            isreplace: isreplaceValue,
        })),
    }

    return apiClient.post(API_ENDPOINTS.GHI.SAVE_QUOTATION_ATTRIBUTE, request)
}

/**
 * Get quotation attribute data
 * Uses filterparam format with optional attributetype and quotationid filters.
 *
 * @param quotationid - When provided, returns attributes for a specific quotation
 *   (plan). Required for quotation-level attributes (RISKPAGE, COVERSECTION) when
 *   multiple plans exist — without it the API returns data for the first match.
 */
export async function getQuotationAttribute(
    quotationgroupid: string,
    attributeTypes?: string[],
    quotationid?: string
): Promise<AxiosResponse<GetQuotationAttributeResponse>> {
    const request: GetQuotationAttributeRequest = {
        filterparam: {
            quotationgroupid,
            ...(quotationid && { quotationid }),
            ...(attributeTypes && { attributetype: attributeTypes }),
        },
    }

    return apiClient.post(API_ENDPOINTS.GHI.GET_QUOTATION_ATTRIBUTE, request)
}

// ============================================================================
// Quotation Save/Load APIs
// ============================================================================

/**
 * Save GHI quotation (coverage config + demography as inputjson)
 * Also used for submit (stagecode: SUBMITQUOTE) and finalize (stagecode: FINALIZEQUOTE)
 */
export async function saveGHIQuotation(params: {
    quotationid?: string
    quotationgroupid?: string
    quotationtype?: string
    referenceid?: string
    planname?: string
    stagecode?: string
    effectivedate?: string
    inputData?: Record<string, unknown>
    outputData?: Record<string, unknown>
    status?: string
    mergeinput?: boolean
}): Promise<AxiosResponse<SaveGHIQuotationResponse>> {
    const hasContent = (data?: Record<string, unknown>): boolean =>
        !!data && Object.keys(data).length > 0

    const request: SaveGHIQuotationRequest = {
        ...getGHIBaseParams(),
        quotationid: params.quotationid || undefined,
        quotationgroupid: params.quotationgroupid || undefined,
        quotationtype: params.quotationtype,
        referenceid: params.referenceid,
        planname: params.planname,
        stagecode: params.stagecode,
        effectivedate: params.effectivedate,
        ...(hasContent(params.inputData) && {
            inputjson: JSON.stringify(params.inputData),
        }),
        ...(hasContent(params.outputData) && {
            outputjson: JSON.stringify(params.outputData),
        }),
        status: params.status || GHI_RECORD_STATUS.ACTIVE,
        ...(params.mergeinput !== undefined && {
            mergeinput: params.mergeinput,
        }),
    }

    return apiClient.post(API_ENDPOINTS.APPLICATIONS.SAVE_QUOTATION, request)
}

/** Response shape for getGHIQuotationInfo — shared by Quote + UW flows */
export interface IGHIQuotationInfoResponse {
    quotationid: string
    inputjson?: string
    inputstring?: string
    outputvalues?: Record<string, unknown>
    workflowinfo?: Array<{
        wfrequestid: number
        wfrequestmaster?: {
            currentstatecode?: string
            lastactioncategory?: string
            activestatus?: boolean
            status?: string
            lastactioncode?: string
            lastactionbyrolecode?: string
            lastactionbyuserid?: string
            [key: string]: unknown
        }
        allowedactions?: Array<{
            actioncode: string
            actionname?: string
            actiondescription?: string
            isdisabled?: boolean
        }>
    }>
    stpdetail?: Array<{
        ruleset: string
        ruleresult: {
            result: boolean
            rulegroup: Array<{
                rulegroup: string
                result: boolean
                metadata?: unknown
                activestatus?: boolean
                validationrules: Array<{
                    validationcode: string
                    validationresult: boolean
                    errormessage?: string
                }>
            }>
        }
    }>
}

/**
 * Get quotation info with input/output details
 */
export async function getGHIQuotationInfo(
    quotationid: string,
    includeOutput: boolean = true
): Promise<
    AxiosResponse<{
        statusCode: number
        statusMsg: string
        response?: IGHIQuotationInfoResponse
    }>
> {
    if (getGHIDemoMode()) {
        const calcOutput = (demoCalcResponseData as Record<string, unknown>)
            .response as Record<string, unknown> | undefined
        const outputData = calcOutput?.calcoutput as
            | Record<string, unknown>
            | undefined
        const outputvalues = outputData ?? {}

        // Build mock inputData from output — enables cover flags, lives, and calc method
        const mockInput: Record<string, unknown> = {
            CALCMETHOD: 'PORTFOLIO',
            LOB: GHI_PRODUCT.LOB,
            SUBLOB: GHI_PRODUCT.SUBLOB,
        }
        // Derive TOTAL_LIVES from PR output
        const pr = (outputData?.PR ?? {}) as Record<
            string,
            Record<string, unknown>
        >
        const totalMembers =
            parseFloat(String(pr['TOTALCOUNTOFMEMBERS']?.['0'] ?? '0')) || 0
        if (totalMembers > 0) mockInput['TOTAL_LIVES'] = totalMembers
        // Derive coverage flags from formula metadata — enable all covers that have premiums
        const formulaDetail = ((outputData?.FORMULA as Record<string, unknown>)
            ?.FORMULADETAIL ?? []) as Array<{
            formulakeyword?: string
            metadata?: string
        }>
        for (const fd of formulaDetail) {
            if (!fd.metadata || !fd.formulakeyword) continue
            try {
                const meta = JSON.parse(fd.metadata)
                if (meta.uwCategory === 'cover' && meta.coveragecode) {
                    const premVal =
                        parseFloat(
                            String(pr[fd.formulakeyword]?.['0'] ?? '0')
                        ) || 0
                    if (premVal > 0)
                        mockInput[`${meta.coveragecode}_FLAG`] = 'Y'
                }
            } catch {
                /* skip */
            }
        }

        return {
            data: {
                statusCode: 200,
                statusMsg: 'Success',
                response: {
                    quotationid,
                    inputstring: JSON.stringify(mockInput),
                    outputvalues,
                },
            },
        } as AxiosResponse<{
            statusCode: number
            statusMsg: string
            response?: IGHIQuotationInfoResponse
        }>
    }

    return apiClient.post(API_ENDPOINTS.APPLICATIONS.GET_QUOTATION_INFO, {
        quotationid,
        inforequired: {
            INPUTDETAILS: '',
            ...(includeOutput && { OUTPUTDETAILS: '' }),
            WORKFLOWDETAILS: '',
            STPDETAILS: '',
        },
    })
}

/**
 * Get all quotations in a group
 */
export async function getAllGHIQuotations(
    quotationgroupid: string,
    inforequired?: Record<string, string>
): Promise<AxiosResponse<GetAllQuotationResponse>> {
    const request: GetAllQuotationRequest = {
        quotationgroupid,
        companycode: getSelectedConfig().companycode,
        source: getClientConfig().appCode,
        ...(inforequired && { inforequired }),
    }

    return apiClient.post(
        API_ENDPOINTS.APPLICATIONS.GET_ALL_QUOTATIONS,
        request
    )
}

// ============================================================================
// Plan Management APIs (Multi-Plan)
// ============================================================================

/**
 * Clone a quotation: creates a new plan within the same group
 * The backend creates a new quotationid with the provided planname.
 */
export async function cloneGHIQuotation(params: {
    sourceQuotationId: string
    quotationgroupid: string
    planname: string
}): Promise<AxiosResponse<SaveGHIQuotationResponse>> {
    return saveGHIQuotation({
        quotationgroupid: params.quotationgroupid,
        quotationtype: GHI_QUOTATION_TYPES.PLAN,
        planname: params.planname,
        effectivedate: getTodayApiFormat(),
        inputData: {},
        status: GHI_PLAN_STATUS.DRAFT,
    })
}

/**
 * Deactivate/delete a quotation (soft delete by setting status to INACTV)
 */
export async function deactivateGHIQuotation(
    quotationid: string
): Promise<AxiosResponse<SaveGHIQuotationResponse>> {
    return saveGHIQuotation({
        quotationid,
        inputData: {},
        status: GHI_RECORD_STATUS.INACTIVE,
    })
}

/**
 * Rename a plan (save with updated planname)
 */
export async function renameGHIQuotation(
    quotationid: string,
    planname: string
): Promise<AxiosResponse<SaveGHIQuotationResponse>> {
    return saveGHIQuotation({
        quotationid,
        planname,
        inputData: {},
        mergeinput: true,
    })
}

// ============================================================================
// Submit Plan API
// ============================================================================

/**
 * Submit a GHI plan for workflow processing
 * Uses SUBMITQUOTE stagecode — returns workflow + STP response
 */
export async function submitGHIPlan(
    quotationid: string,
    effectivedate: string
): Promise<ISubmitGHIPlanResponse> {
    const response = await apiClient.post(
        API_ENDPOINTS.APPLICATIONS.SAVE_QUOTATION,
        {
            ...getGHIBaseParams(),
            quotationid,
            stagecode: GHI_STAGE_CODES.SUBMIT_QUOTE,
            effectivedate,
            status: GHI_RECORD_STATUS.ACTIVE,
        }
    )
    return (response.data?.response || response.data) as ISubmitGHIPlanResponse
}

// ============================================================================
// Premium Calculation API
// ============================================================================

/**
 * Validate inputs and calculate premium
 * GHI calculation reads data from saved quotation attributes — no inputparams needed.
 * Only sends standard identification params (quotationgroupid, quotationid, productid, etc.).
 */
export async function validateAndCalculate(
    quotationgroupid: string,
    quotationid: string,
    overwriteValues?: IGHIOverwriteValue[],
    additionalInputParams?: Record<string, unknown>
): Promise<AxiosResponse<ValidateAndCalculateResponse>> {
    // Demo mode: return hardcoded response, or replay captured request
    if (getGHIDemoMode()) {
        if (Object.keys(demoCalcResponseData).length > 0) {
            return {
                data: demoCalcResponseData,
            } as unknown as AxiosResponse<ValidateAndCalculateResponse>
        }
        if (Object.keys(demoCalcRequestData).length > 0) {
            return apiClient.post<ValidateAndCalculateResponse>(
                API_ENDPOINTS.PRODUCT_CONFIG.RULES.EVALUATE_BI,
                demoCalcRequestData
            )
        }
    }

    const request: ValidateAndCalculateRequest = {
        companycode: getSelectedConfig().companycode,
        userid: getUser()?.id,
        quotationgroupid,
        quotationid,
        productid: getGHIProductParams().productid,
        calcstep: GHI_PRODUCT.CALC_STEP,
        transactioncode: GHI_PRODUCT.TRANSACTION_CODE,
        lob: GHI_PRODUCT.LOB,
        sublob: GHI_PRODUCT.SUBLOB,
        ...((overwriteValues?.length ||
            (additionalInputParams &&
                Object.keys(additionalInputParams).length > 0)) && {
            inputparams: {
                ...(overwriteValues?.length && {
                    OVERWRITEVALUE: overwriteValues,
                }),
                ...additionalInputParams,
            },
        }),
    }

    const response = await apiClient.post<ValidateAndCalculateResponse>(
        API_ENDPOINTS.PRODUCT_CONFIG.RULES.EVALUATE_BI,
        request
    )

    return response
}

// ============================================================================
// Shared Parsers — used by both Quote and UW flows
// ============================================================================

/** Parse premium data from outputvalues — shared by Quote + UW flows */
export function parseGHIPremiumFromOutput(
    outputRaw?: string | Record<string, unknown>
): IGHIPlanPremiumSummary | undefined {
    if (!outputRaw) return undefined
    try {
        const output =
            typeof outputRaw === 'string' ? JSON.parse(outputRaw) : outputRaw
        const pr = output?.PR || output?.calcoutput?.PR
        if (!pr) return undefined

        const getValue = (key: string): number => {
            const parsed = parseFloat(String(pr[key]?.['0'] ?? '0'))
            return isNaN(parsed) ? 0 : parsed
        }
        // Extract coverage premiums from FORMULA metadata
        const formula = output?.FORMULA || output?.calcoutput?.FORMULA
        const formulaDetail = ((formula as Record<string, unknown>)
            ?.FORMULADETAIL ?? []) as Array<{
            formulakeyword?: string
            keyword?: string
            metadata?: string
        }>
        const coveragePremiums: Array<{
            coverageCode: string
            coverageName: string
            premium: number
        }> = []
        for (const fd of formulaDetail) {
            if (!fd.metadata || !fd.formulakeyword) continue
            try {
                const meta = JSON.parse(fd.metadata)
                if (meta.uwCategory === 'cover' && meta.coveragecode) {
                    coveragePremiums.push({
                        coverageCode: meta.coveragecode,
                        coverageName: meta.uwLabel || meta.coveragecode,
                        premium: getValue(fd.formulakeyword),
                    })
                }
            } catch {
                /* skip malformed metadata */
            }
        }

        return {
            basePremium: getValue('BASIC_PREM'),
            netPremium: getValue('TOTAL_PREM_BEFORE_TAX'),
            gstAmount: getValue('TAX_AMOUNT'),
            finalPremium: getValue('PREMIUM_WITH_TAX'),
            coveragePremiums,
        }
    } catch {
        return undefined
    }
}

/** Extract workflow data from getGHIQuotationInfo's workflowinfo array */
export function parseWorkflowFromQuotationInfo(
    workflowinfo?: IGHIQuotationInfoResponse['workflowinfo'],
    wfstatus?: string
): {
    wfrequestid?: number
    allowedActions: Array<{ actioncode: string; actionname?: string }>
    wfstatus?: string
    masterStatus?: string
    lastActionCategory?: string
    lastActionCode?: string
} {
    if (!workflowinfo || workflowinfo.length === 0)
        return { allowedActions: [], wfstatus }

    const firstWf = workflowinfo[0]
    const wfrequestid = firstWf.wfrequestid
    const master = firstWf.wfrequestmaster

    // Derive wfstatus: explicit param > wfrequestmaster.currentstatecode
    const resolvedWfstatus = wfstatus || master?.currentstatecode

    // Extract master-level status fields for post-approval detection
    const masterStatus = master?.status
    const lastActionCategory = master?.lastactioncategory
    const lastActionCode = master?.lastactioncode

    const rawActions = (firstWf.allowedactions || []) as Array<
        Record<string, unknown> | string
    >
    const allowedActions = rawActions
        .map((a) =>
            typeof a === 'string'
                ? { actioncode: a }
                : {
                      actioncode: a.actioncode as string,
                      actionname: a.actionname as string | undefined,
                  }
        )
        .filter((a) => a.actioncode)

    return {
        wfrequestid,
        allowedActions,
        wfstatus: resolvedWfstatus,
        masterStatus,
        lastActionCategory,
        lastActionCode,
    }
}

/** Parse STP data from getGHIQuotationInfo's stpdetail (+ optional outputvalues fallback) */
export function parseSTPFromQuotationInfo(
    stpdetail?: IGHIQuotationInfoResponse['stpdetail'],
    outputRaw?: string | Record<string, unknown>
): {
    stpResult?: 'PASS' | 'FAIL'
    stpFailedRules: IGHISTPRule[]
    stpFailedCount: number
} {
    const failedRules: IGHISTPRule[] = []

    // Priority 1: stpdetail from getGHIQuotationInfo
    const stpData = stpdetail ?? parseStpFromOutput(outputRaw)

    if (stpData && stpData.length > 0) {
        for (const item of stpData) {
            for (const group of item.ruleresult?.rulegroup || []) {
                for (const rule of group.validationrules || []) {
                    if (rule.validationresult === false && rule.errormessage) {
                        failedRules.push({
                            code: rule.validationcode,
                            message: rule.errormessage,
                            ruleGroup: group.rulegroup,
                            ruleSet: item.ruleset,
                        })
                    }
                }
            }
        }
        return {
            stpResult: failedRules.length > 0 ? 'FAIL' : 'PASS',
            stpFailedRules: failedRules,
            stpFailedCount: failedRules.length,
        }
    }

    return { stpFailedRules: [], stpFailedCount: 0 }
}

/** Parse workflow action history from workflowinfo for inline timeline */
export function parseWorkflowHistory(
    workflowinfo?: IGHIQuotationInfoResponse['workflowinfo']
): Array<{
    actioncode: string
    actionname: string
    rolecode: string
    remarks?: string
    timestamp: string
    username?: string
}> {
    if (!workflowinfo || workflowinfo.length === 0) return []

    const history: Array<{
        actioncode: string
        actionname: string
        rolecode: string
        remarks?: string
        timestamp: string
        username?: string
    }> = []

    for (const wf of workflowinfo) {
        const master = wf.wfrequestmaster
        if (!master) continue

        // Extract action history from wfrequestmaster fields
        const lastAction = master.lastactioncategory
        const currentState = master.currentstatecode
        // Use lastactionbyrolecode (who acted) instead of currentroles[0] (who acts next)
        const actorRolecode = master.lastactionbyrolecode
        const roles = master.currentroles as
            | Array<{ rolecode: string; rolename?: string }>
            | undefined
        const rolecode = actorRolecode || roles?.[0]?.rolecode || ''
        const username = master.lastactionbyuserid

        if (lastAction) {
            history.push({
                actioncode: lastAction,
                actionname: lastAction,
                rolecode,
                timestamp: new Date().toISOString(),
                username: username || undefined,
            })
        }

        // If wfrequestmaster has actionhistory array, parse it
        const actionHistory = (master as Record<string, unknown>).actionhistory
        if (Array.isArray(actionHistory)) {
            for (const entry of actionHistory) {
                const e = entry as Record<string, unknown>
                history.push({
                    actioncode: String(e.actioncode || ''),
                    actionname: String(e.actionname || e.actioncode || ''),
                    rolecode: String(e.rolecode || ''),
                    remarks: e.remarks ? String(e.remarks) : undefined,
                    timestamp: String(e.actiondate || e.addeddate || ''),
                    username: e.username ? String(e.username) : undefined,
                })
            }
        }

        // Also check allowedactions for state context
        if (currentState && history.length === 0) {
            history.push({
                actioncode: currentState,
                actionname: currentState,
                rolecode,
                timestamp: new Date().toISOString(),
            })
        }
    }

    return history
}

/** Try extracting STP validation data from output (fallback) */
function parseStpFromOutput(
    outputRaw?: string | Record<string, unknown>
): IGHIQuotationInfoResponse['stpdetail'] | undefined {
    if (!outputRaw) return undefined
    try {
        const output =
            typeof outputRaw === 'string' ? JSON.parse(outputRaw) : outputRaw
        const validationresult = output?.validationresult
        if (validationresult && Array.isArray(validationresult)) {
            return validationresult
        }
    } catch {
        /* ignore */
    }
    return undefined
}
