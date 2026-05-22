import type { APIResponse, WorkflowInfoItem, ParsedWorkflowInfo } from '@/types'
import apiClient from '@/utils/apiClient'
import { API_ENDPOINTS, API_HEADERS } from '@/constants/api'
import { getClientConfig } from '@/config/client'
import { getSelectedConfig } from '@/store/authStore'
import { formatApiDate, getTodayApiFormat } from '@/constants/date'
import type { AxiosResponse } from 'axios'
import { validateAPIResponse, logger, safeJsonParse } from '@/utils'
import { parseWorkflowMetadata } from '@/utils/workflowParser'
import type {
    WorkflowInfoEntry,
    QuotationMetadata,
    ParsedQuotationResult,
} from '@/services/productConfig/types'
import {
    parseOutputDataToPremium,
    type GetQuotationResponse,
} from '@/services/productConfig'

export interface ApplicationItem {
    proposalid?: string
    quotationid?: string
    quotationId?: string // Some APIs use camelCase
    quotationgroupid?: string
    productid?: number
    lob?: string
    sublob?: string
    proposername?: string
    name?: string // Quotations use 'name' for customer
    customerid?: string
    prospectid?: string // Fallback if customerid not available
    suminsured?: number
    premium?: number
    totalpremium?: number
    journeystatus?: string
    status?: string
    createddate?: string
    source: 'quotation' | 'proposal'
    id?: string // Legacy field
    wfrequestid?: number // Workflow request ID from API
}

/** Workspace item - quotation/proposal with workflow info */
export interface WorkspaceItem {
    id?: string
    quotationid?: string
    quotationgroupid?: string
    proposalid?: string
    productid?: number
    productname?: string
    lob?: string
    sublob?: string
    proposername?: string
    name?: string
    customerid?: string
    prospectid?: string
    suminsured?: number
    sumInsuredAmount?: number
    premium?: number
    premiumAmount?: number
    totalpremium?: number
    journeystatus?: string
    status?: string
    createddate?: string
    wfrequestid?: number
    wfwfrequestid?: number
    wfstatus?: string
    assignedto?: string
    assignedby?: string
    assignedon?: string
    workflowinfo?: Record<string, unknown>
    wfdetaillevel?: string
}

export interface ApplicationFilters {
    rolecode?: string
    userid?: string
}

export interface PaginationParams {
    pagesize?: number
    pagenumber?: number
    sortby?: string
    sortdirection?: 'ASC' | 'DESC'
}

export interface PaginatedResponse<T> {
    data: T[]
    totalcount?: number
    totalrecords?: number
    pagenumber?: number
    pagesize?: number
}

// Default role code when not provided
const DEFAULT_ROLE_CODE = 'SALES'

// MOTO premium keys to skip when scanning for addon premiums
const MOTOR_SKIP_PREM_KEYS = new Set([
    'NET_OD_PREM',
    'NET_TP_PREM',
    'RTI_NETPREM',
    'EMI_NETPREM',
    'EMI_PREM',
    'TOTAL_PREM_BEFORE_TAX',
    'PREMIUM_WITH_TAX',
])

/**
 * Parse suminsured from API response.
 * API may return a number, a numeric string, or a stringified JSON array (e.g. "[300000, 500000, 1000000]").
 * For arrays, returns the sum of all values.
 */
function parseSumInsured(value: unknown): number {
    if (typeof value === 'number') return value
    if (typeof value !== 'string' || !value) return 0
    const trimmed = value.trim()
    if (trimmed.startsWith('[')) {
        try {
            const arr = JSON.parse(trimmed)
            if (Array.isArray(arr)) {
                return arr.reduce(
                    (sum: number, v: unknown) => sum + (Number(v) || 0),
                    0
                )
            }
        } catch {
            return 0
        }
    }
    return Number(trimmed) || 0
}

/**
 * TEMPORARY: Returns hardcoded LOB filter for specific regcodes.
 * KIWI regcode → only GHI quotes/proposals.
 * Remove this function when no longer needed.
 */
function getRegcodeLOBFilter(): string | undefined {
    const regcode = getSelectedConfig().regcode || getClientConfig().regCode
    if (regcode === 'KIWI') return 'GHI'
    return undefined
}

/**
 * Fetch all proposals/applications from API
 * Filters by usertype: 'owner' to get only logged-in user's data
 * @param filters - Role and user filters
 * @param pagination - Page size and page number for server-side pagination
 */
export async function getAllProposals(
    filters: ApplicationFilters = {},
    pagination?: PaginationParams
): Promise<PaginatedResponse<any>> {
    const requestBody = {
        GETWORKFLOWINFO: true, // Include workflow info for wfrequestid
        // Note: companycode and regcode auto-injected by apiClient interceptor
        rolecode: filters.rolecode || DEFAULT_ROLE_CODE,
        // Filter by logged-in user when userid is provided
        ...(filters.userid && {
            usertype: 'owner',
            userid: filters.userid,
        }),
        // TEMPORARY: Hardcoded LOB filter for KIWI regcode
        ...(getRegcodeLOBFilter() && { lob: getRegcodeLOBFilter() }),
        // Pagination params
        ...(pagination?.pagesize && { pagesize: pagination.pagesize }),
        ...(pagination?.pagenumber && { pagenumber: pagination.pagenumber }),
        // Sorting params
        ...(pagination?.sortby && { sortby: pagination.sortby }),
        ...(pagination?.sortdirection && {
            sortdirection: pagination.sortdirection,
        }),
    }

    const response: AxiosResponse<APIResponse<any>> = await apiClient.post(
        API_ENDPOINTS.APPLICATIONS.GET_ALL_PROPOSALS,
        requestBody,
        {
            headers: API_HEADERS.STANDARD,
        }
    )

    const result = validateAPIResponse(
        response.data,
        'Failed to fetch proposals'
    )

    // Handle different response formats - API may return array or object with data + pagination info
    if (Array.isArray(result)) {
        return { data: result }
    }

    // Extract data array and pagination info from response
    const data = result.data || result.proposals || result.records || []
    return {
        data: Array.isArray(data) ? data : [],
        totalcount: result.totalcount || result.totalrecords || result.total,
        pagenumber: result.pagenumber || result.currentpage,
        pagesize: result.pagesize,
    }
}

/**
 * Fetch all quotations from API
 * Filters by usertype: 'owner' to get only logged-in user's data
 * @param filters - Role and user filters
 * @param pagination - Page size and page number for server-side pagination
 */
export async function getAllQuotations(
    filters: ApplicationFilters = {},
    pagination?: PaginationParams
): Promise<PaginatedResponse<any>> {
    const requestBody = {
        GETPROPOSALINFO: '',
        source: getClientConfig().appCode,
        // Note: companycode and regcode auto-injected by apiClient interceptor
        rolecode: filters.rolecode || DEFAULT_ROLE_CODE,
        // Filter by logged-in user when userid is provided
        ...(filters.userid && {
            usertype: 'owner',
            userid: filters.userid,
        }),
        // TEMPORARY: Hardcoded LOB filter for KIWI regcode
        ...(getRegcodeLOBFilter() && { lob: getRegcodeLOBFilter() }),
        // Pagination params
        ...(pagination?.pagesize && { pagesize: pagination.pagesize }),
        ...(pagination?.pagenumber && { pagenumber: pagination.pagenumber }),
        // Sorting params
        ...(pagination?.sortby && { sortby: pagination.sortby }),
        ...(pagination?.sortdirection && {
            sortdirection: pagination.sortdirection,
        }),
    }

    const response: AxiosResponse<APIResponse<any>> = await apiClient.post(
        API_ENDPOINTS.APPLICATIONS.GET_ALL_QUOTATIONS,
        requestBody,
        {
            headers: API_HEADERS.STANDARD,
        }
    )

    const result = validateAPIResponse(
        response.data,
        'Failed to fetch quotations'
    )

    // Handle different response formats - API may return array or object with data + pagination info
    if (Array.isArray(result)) {
        return { data: result }
    }

    // Extract data array and pagination info from response
    const data = result.data || result.quotations || result.records || []
    return {
        data: Array.isArray(data) ? data : [],
        totalcount: result.totalcount || result.totalrecords || result.total,
        pagenumber: result.pagenumber || result.currentpage,
        pagesize: result.pagesize,
    }
}

/**
 * Fetch all applications (both quotations and proposals) with source tracking
 * @param filters - rolecode and optional userid for user-specific filtering
 */
/**
 * Submit/finalize a quote
 * Calls savequotation API with stagecode (default: SUBMITQUOTE)
 */
export interface SubmitQuoteParams {
    quotationid: string
    userid: string
    effectivedate?: string
    /** Stage code for quote submission: SUBMITQUOTE (initial submit) or FINALIZEQUOTE (after action selection) */
    stagecode?: 'SUBMITQUOTE' | 'FINALIZEQUOTE'
}

export async function submitQuote(params: SubmitQuoteParams): Promise<any> {
    const requestBody = {
        quotationid: params.quotationid,
        userid: params.userid,
        stagecode: params.stagecode || 'SUBMITQUOTE',
        effectivedate:
            formatApiDate(params.effectivedate) || getTodayApiFormat(),
    }

    const response: AxiosResponse<APIResponse<any>> = await apiClient.post(
        API_ENDPOINTS.APPLICATIONS.SAVE_QUOTATION,
        requestBody,
        {
            headers: {
                ...API_HEADERS.STANDARD,
                regcode: getClientConfig().regCode,
            },
        }
    )

    return validateAPIResponse(response.data, 'Failed to submit quote')
}

/**
 * Save proposal data via saveproposal API.
 * Supports multiple stages:
 *   - PROP: Draft save during proposal wizard (proposalformdata = form fields, ispfsubmitted = INPR)
 *   - DECLARATION: Final submission with declaration (ispfsubmitted = CMPL)
 */
export interface SaveProposalParams {
    proposalid: string
    quotationid?: string
    userid?: string
    customerid?: string | null
    /** Proposal form data — generic object, JSON-stringified before sending */
    proposalformdata?: Record<string, unknown>
    /** Stage code for proposal (required) */
    stagecode: string
}

/** Response shape from saveproposal API */
export interface SaveProposalResponse {
    proposalid?: string
    quotationid?: string
}

export async function saveProposal(
    params: SaveProposalParams
): Promise<SaveProposalResponse> {
    if (!params.stagecode) {
        throw new Error('stagecode is required for saveProposal')
    }

    const requestBody: Record<string, unknown> = {
        proposalid: params.proposalid,
        stagecode: params.stagecode,
    }

    // Set ispfsubmitted based on stage
    if (params.stagecode === 'DECLARATION') {
        requestBody.ispfsubmitted = 'CMPL'
    } else if (params.stagecode === 'PROP') {
        requestBody.ispfsubmitted = 'INPR'
    }

    // Add optional fields only if provided
    if (params.quotationid) requestBody.quotationid = params.quotationid
    if (params.userid) requestBody.userid = params.userid
    if (params.customerid) requestBody.customerid = params.customerid
    if (params.proposalformdata)
        requestBody.proposalformdata = JSON.stringify(params.proposalformdata)

    const response: AxiosResponse<APIResponse<SaveProposalResponse>> =
        await apiClient.post(
            API_ENDPOINTS.APPLICATIONS.SAVE_PROPOSAL,
            requestBody,
            {
                headers: {
                    ...API_HEADERS.STANDARD,
                    regcode: getClientConfig().regCode,
                },
            }
        )

    return validateAPIResponse(response.data, 'Failed to save proposal')
}

// ============================================
// SAVE CUSTOMER DATA
// @deprecated — Use saveCustomerData / saveCustomerWithDetails from '@/services/customerService' instead.
// Kept for backward compatibility with GHI/GTL flows.
// ============================================

export interface SaveCustomerDataParams {
    fullname: string
    emailid?: string
    mobileno?: string
    pannumber?: string
}

export interface SaveCustomerDataResponse {
    customerid: string
    fullname: string
    emailid?: string | null
    mobileno?: string | null
    pannumber?: string | null
    status?: boolean
}

/**
 * Create or update a customer record from proposer form data.
 * Builds fullname from PROPOSERFIRSTNAME/LASTNAME or falls back to PROPOSERNAME.
 * Returns customerid for use in saveProposal/saveQuotation.
 */
export async function saveCustomerData(
    formData: Record<string, unknown>
): Promise<SaveCustomerDataResponse> {
    // Build full name from first/middle/last or use PROPOSERNAME fallback
    const firstName = (formData.PROPOSERFIRSTNAME as string) || ''
    const middleName = (formData.PROPOSERMIDDLENAME as string) || ''
    const lastName = (formData.PROPOSERLASTNAME as string) || ''
    const fullname =
        [firstName, middleName, lastName].filter(Boolean).join(' ').trim() ||
        (formData.PROPOSERNAME as string) ||
        ''

    if (!fullname) {
        throw new Error('Proposer name is required to create customer')
    }

    const email =
        typeof formData.PROPOSEREMAIL === 'string'
            ? formData.PROPOSEREMAIL
            : undefined
    const mobile =
        typeof formData.PROPOSERPHONE === 'string'
            ? formData.PROPOSERPHONE
            : typeof formData.PROPOSERCONTACTNUM === 'string'
              ? formData.PROPOSERCONTACTNUM
              : undefined
    const pan =
        typeof formData.PROPOSERPANNUM === 'string'
            ? formData.PROPOSERPANNUM
            : typeof formData.PROPOSERPAN === 'string'
              ? formData.PROPOSERPAN
              : undefined

    const request: SaveCustomerDataParams & {
        companycode: string
        userid?: string
        firstname: string | null
        middlename: string | null
        lastname: string | null
    } = {
        companycode: getSelectedConfig().companycode,
        userid: undefined, // Will be set by caller context
        fullname,
        firstname: firstName || null,
        middlename: middleName || null,
        lastname: lastName || null,
        ...(email && { emailid: email }),
        ...(mobile && { mobileno: mobile }),
        ...(pan && { pannumber: pan }),
    }

    const response: AxiosResponse<SaveCustomerDataResponse> =
        await apiClient.post('customer/api/SaveCustomerData', request)

    return response.data
}

// ============================================
// GET PROPOSAL INFO
// ============================================

/** Response from getproposalinfo API */
export interface GetProposalInfoResponse {
    statusCode: number
    statusMsg: string
    response?: {
        proposalid?: string
        quotationid?: string
        prospectid?: string
        customerid?: string
        /** Proposal submission status: INPR = in progress, CMPL = submitted */
        ispfsubmitted?: string | null
        /** Payment status: CMPL = payment saved */
        ispaymentdone?: string | null
        /** Stage code: POLY = policy issued */
        stagecode?: string | null
        /** Policy ID (populated after policy issuance) */
        policyid?: string | null
        /** Proposal form data as JSON string (null/blank = first time visit) */
        proposalform?: string | null
        /** Workflow info entries */
        workflowinfo?: WorkflowInfoEntry[] | null
        wfstatus?: string | null
        journeystatus?: string | null
        /** Quotation data (when QUOTATION requested in inforequired) — same shape as getquotationinfo response */
        quotation?: GetQuotationResponse['response']
    }
}

/**
 * Get saved proposal data from server.
 * Called on proposal wizard init when proposalId exists.
 * Returns proposalform (JSON string with all saved form data) + workflow details.
 */
export async function getSavedProposal(
    proposalId: string
): Promise<AxiosResponse<GetProposalInfoResponse>> {
    const payload = {
        proposalid: proposalId,
        inforequired: {
            PROPOSALFORM: '',
            WORKFLOWDETAILS: '',
            QUOTATION: '',
        },
    }

    return apiClient.post(API_ENDPOINTS.APPLICATIONS.GET_PROPOSAL_INFO, payload)
}

/**
 * Parse getproposalinfo response into formData + metadata.
 * Proposal stores form data in `proposalform` (JSON string), not `inputjson`.
 * Returns null if proposalform is empty (first-time visit — use AddDefaultValues).
 */
export function parseProposalData(
    response: GetProposalInfoResponse
): ParsedQuotationResult | null {
    if (response.statusCode !== 200 || !response.response) {
        return null
    }

    const data = response.response
    let formData: Record<string, unknown> = {}
    const metadata: QuotationMetadata = {}

    // Parse proposalform JSON string → form fields
    if (data.proposalform) {
        try {
            formData = JSON.parse(data.proposalform)
        } catch (e) {
            logger.error('parseProposalData', 'Failed to parse proposalform', e)
            return null
        }
    }

    // Extract metadata BEFORE checking formData emptiness —
    // even on first-time visit (proposalform empty), the response contains
    // quotation output (premium), IDs, and workflow data that must be preserved.

    // Workflow metadata (shared parser)
    try {
        const workflowFields = parseWorkflowMetadata({
            workflowinfo: data.workflowinfo,
            wfstatus: data.wfstatus,
            journeystatus: data.journeystatus,
        })
        Object.assign(metadata, workflowFields)
    } catch (e) {
        logger.warn('parseProposalData', 'Failed to parse workflow data', e)
    }

    // Extract IDs
    if (data.prospectid) {
        metadata.prospectid = String(data.prospectid)
    }
    if (data.customerid) {
        metadata.customerid = String(data.customerid)
    }

    // Extract premium data from quotation output (always available on the proposal response)
    if (data.quotation) {
        try {
            const quotationAny = data.quotation as Record<string, unknown>
            const rawOutput =
                data.quotation.outputjson ||
                data.quotation.outputstring ||
                quotationAny.output ||
                quotationAny.outputdata ||
                quotationAny.calcoutput ||
                quotationAny.outputvalues ||
                quotationAny.OUTPUTDETAILS

            if (rawOutput) {
                const outputData: Record<string, unknown> =
                    typeof rawOutput === 'string'
                        ? JSON.parse(rawOutput)
                        : (rawOutput as Record<string, unknown>)

                const premiumData = parseOutputDataToPremium(outputData)
                if (premiumData) {
                    metadata.premiumData = premiumData
                    const totalPremium =
                        (premiumData.modalPrem as number) ||
                        (premiumData.totalPayablePremium as number) ||
                        (premiumData.grossPremium as number) ||
                        (premiumData.totalPremium as number)
                    if (totalPremium) {
                        metadata.premiumAmount = Math.ceil(totalPremium)
                    }
                }
            }
        } catch (e) {
            logger.warn(
                'parseProposalData',
                'Failed to parse quotation premium data',
                e
            )
        }
    }

    // proposalform is null/blank → first-time visit, no form data to restore.
    // Return metadata-only result so caller can still use premium/IDs/workflow.
    if (Object.keys(formData).length === 0) {
        // Only return if we actually extracted useful metadata
        const hasMetadata = Object.keys(metadata).length > 0
        return hasMetadata ? { formData: {}, metadata } : null
    }

    // Proposal submitted status: CMPL = fully submitted
    if (data.ispfsubmitted === 'CMPL') {
        formData.proposalSubmitted = true
        formData.declaration = true
        formData.quoteSubmitted = true // Quote is always submitted before proposal
    }

    // Payment status: CMPL = payment recorded on server
    if (data.ispaymentdone === 'CMPL') {
        formData.payment = {
            ...(formData.payment as Record<string, unknown> | undefined),
            paymentStatus: 'success',
        }
    }

    // Policy issuance: stagecode POLY = policy issued
    if (data.stagecode === 'POLY') {
        formData.policyIssuanceStatus = 'success'
        if (data.policyid) {
            formData.policyNumber = data.policyid
            formData.policyId = data.policyid
        }
    }

    return { formData, metadata }
}

/**
 * Execute workflow action on a quote
 * Calls savewfaction API with the specified action code
 * Used for: REFUW, REFHOUW, REFSALE, REJT, SNBKUW, etc.
 */
export interface WorkflowActionParams {
    quotationid: string
    userid: string
    rolecode: string
    /** Action code (REFUW, REFHOUW, REFSALE, REJT, etc.) */
    actioncode: string
    /** Workflow request ID from submit quote response */
    wfrequestid?: number
}

export async function referToUW(params: WorkflowActionParams): Promise<any> {
    // Validate required fields
    if (
        !params.quotationid ||
        !params.userid ||
        !params.rolecode ||
        !params.actioncode
    ) {
        const error = new Error('Missing required fields for workflow action')
        logger.error(
            'ApplicationService',
            'referToUW validation failed - missing required fields',
            {
                quotationid: params.quotationid,
                userid: params.userid,
                rolecode: params.rolecode,
                actioncode: params.actioncode,
            }
        )
        throw error
    }

    const requestBody = {
        actioncode: params.actioncode,
        processtypecode: 'NWBS',
        userid: params.userid,
        rolecode: params.rolecode,
        application: [
            {
                refnotype: 'QUOTATION',
                refno: params.quotationid,
                wfrequestid: params.wfrequestid || null,
            },
        ],
    }

    const response: AxiosResponse<APIResponse<any>> = await apiClient.post(
        API_ENDPOINTS.APPLICATIONS.SAVE_WF_ACTION,
        requestBody,
        {
            headers: {
                ...API_HEADERS.STANDARD,
                regcode: getClientConfig().regCode,
            },
        }
    )

    return validateAPIResponse(
        response.data,
        'Failed to execute workflow action'
    )
}

/**
 * Assign application to a user
 * Calls savewfassignment API
 * Used for: Pool assignment, self-assignment, team member assignment
 */
export interface WorkflowAssignmentParams {
    quotationid?: string
    proposalid?: string
    wfdetaillevel?: string
    /** User making the assignment */
    userid: string
    /** User ID to assign to (can be same as userid for self-assignment) */
    assigntouserid: string
    /** Role of the user being assigned to */
    assigntorolecode: string
    /** Workflow request ID from previous response */
    wfrequestid?: number
}

export async function saveWfAssignment(
    params: WorkflowAssignmentParams
): Promise<any> {
    const isProposalLevel = params.wfdetaillevel === 'PROPOSAL'

    // Validate required fields (assigntouserid can be empty string for pool assignment)
    const refnoMissing = isProposalLevel
        ? !params.proposalid
        : !params.quotationid
    if (
        refnoMissing ||
        !params.userid ||
        params.assigntouserid === undefined ||
        !params.assigntorolecode
    ) {
        const error = new Error('Missing required fields for assignment')
        logger.error(
            'ApplicationService',
            'saveWfAssignment validation failed - missing required fields',
            {
                quotationid: params.quotationid,
                proposalid: params.proposalid,
                wfdetaillevel: params.wfdetaillevel,
                userid: params.userid,
                assigntouserid: params.assigntouserid,
                assigntorolecode: params.assigntorolecode,
            }
        )
        throw error
    }

    const requestBody = {
        userid: params.userid,
        assigntouserid: params.assigntouserid,
        assigntorolecode: params.assigntorolecode,
        application: [
            {
                refno: isProposalLevel
                    ? (params.proposalid ?? params.quotationid)
                    : params.quotationid,
                refnotype: isProposalLevel ? 'PROPOSAL' : 'QUOTATION',
                wfrequestid: params.wfrequestid || null,
            },
        ],
    }

    const response: AxiosResponse<APIResponse<any>> = await apiClient.post(
        API_ENDPOINTS.APPLICATIONS.SAVE_WF_ASSIGNMENT,
        requestBody,
        {
            headers: {
                ...API_HEADERS.STANDARD,
                regcode: getClientConfig().regCode,
            },
        }
    )

    return validateAPIResponse(response.data, 'Failed to assign application')
}

/**
 * Batch assign/release multiple quotations in a single API call.
 * Used for GHI group assignment — when one quotation in a group is assigned,
 * all sibling quotations should be assigned to the same user.
 */
export interface BatchWorkflowAssignmentParams {
    /** User making the assignment */
    userid: string
    /** User ID to assign to (empty string for pool release) */
    assigntouserid: string
    /** Role of the user being assigned to */
    assigntorolecode: string
    /** Multiple quotations to assign */
    applications: Array<{ quotationid: string; wfrequestid?: number }>
}

export async function saveBatchWfAssignment(
    params: BatchWorkflowAssignmentParams
): Promise<unknown> {
    if (
        !params.userid ||
        params.assigntouserid === undefined ||
        !params.assigntorolecode ||
        params.applications.length === 0
    ) {
        const error = new Error('Missing required fields for batch assignment')
        logger.error(
            'ApplicationService',
            'saveBatchWfAssignment validation failed',
            params
        )
        throw error
    }

    const requestBody = {
        userid: params.userid,
        assigntouserid: params.assigntouserid,
        assigntorolecode: params.assigntorolecode,
        application: params.applications.map((app) => ({
            refno: app.quotationid,
            refnotype: 'QUOTATION',
            wfrequestid: app.wfrequestid || null,
        })),
    }

    const response: AxiosResponse<APIResponse<unknown>> = await apiClient.post(
        API_ENDPOINTS.APPLICATIONS.SAVE_WF_ASSIGNMENT,
        requestBody,
        {
            headers: {
                ...API_HEADERS.STANDARD,
                regcode: getClientConfig().regCode,
            },
        }
    )

    return validateAPIResponse(
        response.data,
        'Failed to batch assign applications'
    )
}

/**
 * Save payment info - New API structure
 * Calls SavePaymentInfo API with instrument-specific details
 *
 * IMPORTANT: Structure must match productkeyword hierarchy (TR039)
 * - cashdepositaccountno must be inside cashdepositdetails
 * - bankguaranteeno must be inside bankguaranteedetails
 * - creditlineaccountno must be inside creditlinedetails
 */
export interface PaymentGatewayDetails {
    pygtmethod?: string
    mid?: string
    tid?: string
}

export interface BankDetails {
    accountnumber?: string
    bankname?: string
    branchname?: string
    ifsccode?: string
    micrno?: string
}

export interface ChequeDetails {
    chequedate?: string
    bankdetails?: BankDetails
}

export interface DemandDraftDetails {
    demanddraftdate?: string
    bankdetails?: BankDetails
}

export interface NeftDetails {
    remittancedate?: string
}

export interface CashDepositDetails {
    cashdepositaccountno: string
}

export interface BankGuaranteeDetails {
    bankguaranteeno: string
}

export interface CreditLineDetails {
    creditlineaccountno: string
}

export interface CashDetails {
    denomination?: Record<string, unknown>
}

export interface InstrumentDetails {
    instrumentno?: string
    paymentgatewaydetails?: PaymentGatewayDetails
    chequedetails?: ChequeDetails
    demanddraftdetails?: DemandDraftDetails
    neftdetails?: NeftDetails
    cashdetails?: CashDetails
    cashdepositdetails?: CashDepositDetails
    bankguaranteedetails?: BankGuaranteeDetails
    creditlinedetails?: CreditLineDetails
}

export interface PayerDetails {
    payerid?: string
    payertype?: string
    payername?: string
}

export interface SourceDetails {
    source: 'DIRECT' | 'DIGITAL' | 'IM' | 'BANK'
    branchcode?: string
    intermediaryid?: string
}

export interface SavePaymentInfoParams {
    proposalid: string
    instrument: string // PYGT, CASH, CHEQ, DD, NEFT, CHDP
    currencycode?: string
    paymentamount: number
    effectivedate?: string
    referenceid?: Record<string, unknown>
    instrumentdetails?: InstrumentDetails
    payerdetails?: PayerDetails
    sourcedetails?: SourceDetails
    param?: Record<string, unknown>
    prospectid?: string // Prospect ID to pass in param
    customerid?: string // Customer ID to pass in param
    addedby?: string // User ID who added this payment
}

export async function savePaymentInfo(
    params: SavePaymentInfoParams
): Promise<unknown> {
    // Build param object with prospectid if provided
    const paramObj: Record<string, unknown> = { ...(params.param || {}) }
    if (params.prospectid) {
        paramObj.prospectid = params.prospectid
    }
    if (params.customerid) {
        paramObj.customerid = params.customerid
    }

    const requestBody: Record<string, unknown> = {
        proposalid: params.proposalid,
        instrument: params.instrument,
        currencycode: params.currencycode || 'INR',
        paymentamount: params.paymentamount,
        effectivedate:
            formatApiDate(params.effectivedate) || getTodayApiFormat(),
        referenceid: params.referenceid || {},
        instrumentdetails: params.instrumentdetails || {},
        payerdetails: params.payerdetails || {},
        sourcedetails: params.sourcedetails || { source: 'DIGITAL' },
        param: paramObj,
    }

    // Add addedby if provided
    if (params.addedby) {
        requestBody.addedby = params.addedby
    }

    const response: AxiosResponse<APIResponse<unknown>> = await apiClient.post(
        API_ENDPOINTS.APPLICATIONS.SAVE_PAYMENT_INFO,
        requestBody,
        {
            headers: {
                ...API_HEADERS.STANDARD,
                regcode: getClientConfig().regCode,
            },
            suppressToast: true,
        }
    )

    return validateAPIResponse(response.data, 'Failed to save payment info')
}

/**
 * UW Workspace filter parameters
 * Uses wfrolecode and wfuserid for workflow-specific filtering
 */
export interface WorkspaceFilters {
    /** Filter type: mytasks, pool, team */
    workspacefilter: 'mytasks' | 'pool' | 'team'
    wfrolecode: string
    wfuserid: string
    companycode?: string
    lob?: string
    sublob?: string
    pagesize?: number
    pagenumber?: number
}

/**
 * Fetch UW workspace items based on filter
 * - mytasks: Tasks assigned to current user
 * - pool: Unassigned tasks
 * - team: Tasks assigned to team members
 */
export async function getWorkspaceItems(
    filters: WorkspaceFilters
): Promise<PaginatedResponse<WorkspaceItem>> {
    const requestBody = {
        source: getClientConfig().appCode,
        usertype: 'wf', // Workflow user type for workspace queries
        workspacefilter: filters.workspacefilter,
        wfrolecode: filters.wfrolecode,
        wfuserid: filters.wfuserid,
        // Note: companycode auto-injected by apiClient interceptor if not provided
        ...(filters.companycode && { companycode: filters.companycode }),
        ...(filters.lob && { lob: filters.lob }),
        ...(filters.sublob && { sublob: filters.sublob }),
        ...(filters.pagesize && { pagesize: filters.pagesize }),
        ...(filters.pagenumber && { pagenumber: filters.pagenumber }),
    }

    const response: AxiosResponse<APIResponse<Record<string, unknown>>> =
        await apiClient.post(
            API_ENDPOINTS.APPLICATIONS.GET_ALL_QUOTATIONS,
            requestBody,
            {
                headers: {
                    ...API_HEADERS.STANDARD,
                    regcode: getClientConfig().regCode,
                },
            }
        )

    const result = validateAPIResponse(
        response.data,
        'Failed to fetch workspace items'
    )

    // Normalize wfwfrequestid → wfrequestid so all consumers get a consistent field
    const normalizeWfRequestId = (items: WorkspaceItem[]): WorkspaceItem[] =>
        items.map((item) => ({
            ...item,
            wfrequestid: item.wfrequestid || item.wfwfrequestid,
        }))

    if (Array.isArray(result)) {
        return { data: normalizeWfRequestId(result as WorkspaceItem[]) }
    }

    const resultObj = result as Record<string, unknown>
    const data =
        resultObj.data || resultObj.quotations || resultObj.records || []
    return {
        data: Array.isArray(data)
            ? normalizeWfRequestId(data as WorkspaceItem[])
            : [],
        totalcount: (resultObj.totalcount ||
            resultObj.totalrecords ||
            resultObj.total) as number | undefined,
        pagenumber: (resultObj.pagenumber || resultObj.currentpage) as
            | number
            | undefined,
        pagesize: resultObj.pagesize as number | undefined,
    }
}

export interface ApplicationsQueryParams
    extends ApplicationFilters, PaginationParams {}

export interface ApplicationsResponse {
    data: ApplicationItem[]
    hasMore: boolean
}

export async function getAllApplications(
    params: ApplicationsQueryParams = {}
): Promise<ApplicationsResponse> {
    const {
        rolecode,
        userid,
        pagesize = 10,
        pagenumber = 1,
        sortby,
        sortdirection,
    } = params

    try {
        // Fetch both in parallel with pagination
        const pagination: PaginationParams = {
            pagesize,
            pagenumber,
            sortby,
            sortdirection,
        }

        const [proposalsData, quotationsData] = await Promise.allSettled([
            getAllProposals({ rolecode, userid }, pagination),
            getAllQuotations({ rolecode, userid }, pagination),
        ])

        const allApplications: ApplicationItem[] = []
        let hasMoreProposals = false
        let hasMoreQuotations = false

        // Process proposals - now returns PaginatedResponse with .data
        if (proposalsData.status === 'fulfilled') {
            const proposals = proposalsData.value.data || []
            allApplications.push(
                ...proposals.map((item) => ({
                    ...item,
                    source: 'proposal' as const,
                    wfrequestid: (
                        item as ApplicationItem & { wfwfrequestid?: number }
                    ).wfwfrequestid,
                    suminsured: parseSumInsured(item.suminsured),
                }))
            )
            // Check if there might be more data
            hasMoreProposals = proposals.length >= pagesize
        }

        // Process quotations - now returns PaginatedResponse with .data
        if (quotationsData.status === 'fulfilled') {
            const quotations = quotationsData.value.data || []
            allApplications.push(
                ...quotations.map((item) => ({
                    ...item,
                    source: 'quotation' as const,
                    wfrequestid: (
                        item as ApplicationItem & { wfwfrequestid?: number }
                    ).wfwfrequestid,
                    suminsured: parseSumInsured(item.suminsured),
                }))
            )
            hasMoreQuotations = quotations.length >= pagesize
        }

        return {
            data: allApplications,
            hasMore: hasMoreProposals || hasMoreQuotations,
        }
    } catch (error) {
        logger.error(
            'ApplicationService',
            'Failed to fetch applications:',
            error
        )
        return { data: [], hasMore: false }
    }
}

// ============================================================================
// Quotation Info Types & Service
// ============================================================================

/**
 * Premium output values from calculation engine
 */
export interface PremiumOutputValues {
    BASEPREMIUM?: { [key: string]: number }
    NETPREMIUM?: { [key: string]: number }
    GROSSPREMIUM?: { [key: string]: number }
    TOTALPREMIUM?: { [key: string]: number }
    TOTALPAYABLEPREMIUM?: { [key: string]: number }
    GSTAMOUNT?: { [key: string]: number }
    GSTRATE?: { [key: string]: number }
    TOTALADDONPREMIUM?: { [key: string]: number }
    TOTALDISCOUNTAMT?: { [key: string]: number }
    FINALPREMIUM?: { [key: string]: number }
    // Addon premiums
    CARDEB_PREMIUM?: { [key: string]: number }
    CARTER_PREMIUM?: { [key: string]: number }
    CARPLANT_PREMIUM?: { [key: string]: number }
    CARTPL_PREMIUM?: { [key: string]: number }
    CARESC_PREMIUM?: { [key: string]: number }
    CAREXT_PREMIUM?: { [key: string]: number }
    CARINC_PREMIUM?: { [key: string]: number }
    CARRSD_PREMIUM?: { [key: string]: number }
    CARSUR_PREMIUM?: { [key: string]: number }
    CAREXF_PREMIUM?: { [key: string]: number }
    // Generic for any other premium
    [key: string]: { [key: string]: number } | undefined
}

/**
 * STP validation rule result
 */
export interface StpValidationRule {
    errormessage: string
    wfactioncode: string | null
    validationcode: string
    addlresponsetags: string | null
    validationresult: boolean
}

/**
 * STP rule group
 */
export interface StpRuleGroup {
    result: boolean
    metadata: unknown
    rulegroup: string
    activestatus: boolean
    validationrules: StpValidationRule[]
}

/**
 * STP detail item
 */
export interface StpDetailItem {
    ruleset: string
    ruleresult: {
        result: boolean
        rulegroup: StpRuleGroup[]
    }
}

/**
 * Prospect details from API
 */
export interface ProspectDetails {
    prospectid: string
    basicdetails: {
        title?: string | null
        firstname?: string | null
        middlename?: string | null
        lastname?: string | null
        fullname?: string | null
        holdingtype?: string | null
    }
    communicationdetails: {
        countrycode?: string | null
        mobileno?: string | null
        emailid?: string | null
        altmobile?: string | null
        altemail?: string | null
    }
    addressdetails: {
        iscommunicationaddsame?: string | null
        addresses: unknown[]
    }
    identitydetails: unknown[]
    metadata: Record<string, unknown>
}

/**
 * Quotation info API response
 */
export interface QuotationInfoResponse {
    quotationid: string
    customerid: string | null
    prospectid: string | null
    lob: string
    sublob: string
    transactioncode: string
    productid: number
    productname?: string // Will be added by backend
    inputstring: string // JSON string of input values
    status: string
    journeycode: string
    quotetype: string
    effectivedate: string
    versionid: number
    wfstatus: string
    outputvalues: {
        PR?: PremiumOutputValues
        PR_YEARLY?: PremiumOutputValues
        /** Health LOB stores output under TOTAL instead of PR */
        TOTAL?: PremiumOutputValues
        [key: string]: PremiumOutputValues | undefined
    } | null
    stpdetail: StpDetailItem[] | null
    prospectdetails: ProspectDetails | null
    workflowinfo: WorkflowInfoItem[] | null
    addedby: string | null
    updateby: string | null
    assignedby: string | null
    metadata: unknown | null
}

/**
 * Parsed quotation data for UI consumption
 */
export interface ParsedQuotationInfo {
    // Basic info
    quotationid: string
    /** Present when parsed from a proposal-level API call (e.g. MOTO) */
    proposalid?: string
    prospectid: string | null
    lob: string
    sublob: string
    productid: number
    productname: string
    status: string
    wfstatus: string
    effectivedate: string

    // Proposer info (parsed from inputstring)
    proposer: {
        name: string
        type: string
        email: string
        phone: string
        pan: string
        gstin: string
        address: string
        city: string
        state: string
        pincode: string
    }

    // Site/Location info
    location: {
        address: string
        city: string
        state: string
        pincode: string
    }

    // Premium info
    premium: {
        basePremium: number
        netPremium: number
        grossPremium: number
        totalPremium: number
        /** TOTALPAYABLEPREMIUM - Rounded gross premium for payment */
        totalPayablePremium: number
        gstAmount: number
        gstRate: number
        totalAddonPremium: number
        totalDiscount: number
    }

    // Addon premiums
    addonPremiums: Array<{
        code: string
        name: string
        premium: number
    }>

    // Sum insured
    sumInsured: number
    totalSumInsured: number

    // Dates
    policyStartDate: string
    policyEndDate: string
    policyPeriod: string

    // Contract info (for ENGR)
    contractDescription: string
    principalName: string
    contractorName: string

    // Coverage flags (for ENGR) - key is coverage code, value is Y/N
    coverageFlags: Array<{
        code: string
        name: string
        enabled: boolean
    }>

    // Raw data for advanced use
    rawInputData: Record<string, unknown>
    rawOutputValues: PremiumOutputValues | null
    stpDetails: StpDetailItem[] | null

    // Workflow infos - all workflows from API (filter by role in component)
    workflowInfos: ParsedWorkflowInfo[]
}

/**
 * Get quotation full info from API
 */
export interface GetQuotationInfoParams {
    quotationId: string
    /** Optional filter params (e.g., wfrequestid for UW workspace) */
    filterparam?: {
        wfrequestid?: number
        [key: string]: unknown
    }
}

export async function getQuotationInfo(
    params: GetQuotationInfoParams
): Promise<QuotationInfoResponse> {
    const requestBody: Record<string, unknown> = {
        quotationid: params.quotationId,
        inforequired: {
            INPUTDETAILS: {},
            OUTPUTDETAILS: {},
            PROSPECTDETAILS: {},
            WORKFLOWDETAILS: {},
            STPDETAILS: {},
        },
    }

    // Add filterparam if provided (for UW workspace with wfrequestid)
    if (params.filterparam) {
        requestBody.filterparam = params.filterparam
    }

    const response: AxiosResponse<APIResponse<QuotationInfoResponse>> =
        await apiClient.post(
            API_ENDPOINTS.APPLICATIONS.GET_QUOTATION_INFO,
            requestBody,
            {
                headers: {
                    ...API_HEADERS.STANDARD,
                    regcode: getClientConfig().regCode,
                },
            }
        )

    return validateAPIResponse(response.data, 'Failed to fetch quotation info')
}

/**
 * Get proposal info by proposalid
 * Similar to getQuotationInfo but for proposals after payment
 */
export interface GetProposalInfoParams {
    proposalId: string
}

// ProposalInfoResponse is exported from @/types/proposal.types
export {
    type ProposalInfoResponse,
    extractPremiumPaid,
} from '@/types/proposal.types'
import type { ProposalInfoResponse } from '@/types/proposal.types'

export async function getProposalInfo(
    params: GetProposalInfoParams
): Promise<ProposalInfoResponse> {
    const requestBody = {
        proposalid: params.proposalId,
        inforequired: {
            RECEIPTS: {},
            PROSPECTDETAILS: {},
            CUSTOMERDETAILS: {},
        },
    }

    const response: AxiosResponse<APIResponse<ProposalInfoResponse>> =
        await apiClient.post(
            API_ENDPOINTS.APPLICATIONS.GET_PROPOSAL_INFO,
            requestBody,
            {
                headers: {
                    ...API_HEADERS.STANDARD,
                    regcode: getClientConfig().regCode,
                },
                suppressToast: true, // Handle errors in UI
            }
        )

    return validateAPIResponse(response.data, 'Failed to fetch proposal info')
}

// ─── Shared helpers used by both parseQuotationInfo and parseProposalInfoFull ──

/** Sum values from a premium sub-object (single or multi-key). */
function getPremiumValue(obj: { [key: string]: number } | undefined): number {
    if (!obj) return 0
    const keys = Object.keys(obj)
    if (keys.length === 1) return Number(obj[keys[0]]) || 0
    if (keys.length > 1)
        return keys.reduce((sum, k) => sum + (Number(obj[k]) || 0), 0)
    return 0
}

/** Build a formatted address string from inputData using the given field prefix. */
function buildAddressFromInput(
    inputData: Record<string, unknown>,
    prefix: string
): string {
    const parts = [
        inputData[`${prefix}ADDRESS`],
        inputData[`${prefix}CITY`],
        inputData[`DISPLAY_${prefix}STATE`] || inputData[`${prefix}STATE`],
        inputData[`${prefix}PINCODE`],
    ].filter(Boolean)
    return parts.join(', ')
}

/**
 * Get full proposal info for ApplicationDetail view (MOTO/proposal-level items).
 * Requests QUOTATION (embedded input/output), WORKFLOWDETAILS, STPDETAILS,
 * INSPECTIONDETAILS, and PROSPECTDETAILS in a single call.
 */
export async function getProposalInfoFull(params: {
    proposalId: string
    filterparam?: { wfrequestid?: number; [key: string]: unknown }
}): Promise<ProposalInfoResponse> {
    const requestBody: Record<string, unknown> = {
        proposalid: params.proposalId,
        inforequired: {
            QUOTATION: {},
            WORKFLOWDETAILS: {},
            STPDETAILS: {},
            INSPECTIONDETAILS: {},
            PROSPECTDETAILS: {},
        },
    }

    if (params.filterparam) {
        requestBody.filterparam = params.filterparam
    }

    const response: AxiosResponse<APIResponse<ProposalInfoResponse>> =
        await apiClient.post(
            API_ENDPOINTS.APPLICATIONS.GET_PROPOSAL_INFO,
            requestBody,
            {
                headers: {
                    ...API_HEADERS.STANDARD,
                    regcode: getClientConfig().regCode,
                },
                suppressToast: true,
            }
        )

    return validateAPIResponse(response.data, 'Failed to fetch proposal info')
}

/**
 * Parse full proposal info response into ParsedQuotationInfo.
 * Used by ApplicationDetail for MOTO (proposal-level) items.
 *
 * Premium priority: calcoutput.PR → outputvalues.PR → quotation.outputvalues.PR
 * Input data: from embedded quotation.inputstring
 */
export function parseProposalInfoFull(
    response: ProposalInfoResponse
): ParsedQuotationInfo {
    // Embedded quotation (from QUOTATION inforequired)
    const quotation = response.quotation as QuotationInfoResponse | undefined

    // Parse inputstring from embedded quotation
    let inputData: Record<string, unknown> = {}
    try {
        const inputstring = quotation?.inputstring
        if (typeof inputstring === 'string') {
            inputData = JSON.parse(inputstring)
        }
    } catch (e) {
        logger.error(
            'ApplicationService',
            'parseProposalInfoFull: Failed to parse inputstring:',
            e
        )
    }

    // Extract premium — calcoutput.PR takes priority over outputvalues.PR
    const calcOutput = response.calcoutput as
        | {
              PR?: PremiumOutputValues
              [key: string]: PremiumOutputValues | undefined
          }
        | undefined
    const outputValues = response.outputvalues as
        | {
              PR?: PremiumOutputValues
              [key: string]: PremiumOutputValues | undefined
          }
        | undefined
    const pr: PremiumOutputValues =
        calcOutput?.PR || outputValues?.PR || quotation?.outputvalues?.PR || {}

    const stpdetail = safeJsonParse<StpDetailItem[] | null>(
        response.stpdetail as string | StpDetailItem[] | null,
        null
    )
    const workflowinfo =
        (quotation?.workflowinfo as WorkflowInfoItem[] | null) ||
        (response.workflowinfo as WorkflowInfoItem[] | null) ||
        null

    // MOTO premium keys (proposal-level response uses underscore-separated names)
    const motoOdPrem = getPremiumValue(pr['NET_OD_PREM'])
    const motoTpPrem = getPremiumValue(pr['NET_TP_PREM'])
    const motoNetBeforeTax = getPremiumValue(pr['TOTAL_PREM_BEFORE_TAX'])
    const motoTaxAmount = getPremiumValue(pr['TAX_AMOUNT'])
    const motoTotalWithTax =
        getPremiumValue(pr['PREMIUM_WITH_TAX']) ||
        motoNetBeforeTax + motoTaxAmount

    // Scan all _PREM keys for non-base motor addon premiums (e.g. DEPCVR, EMERTS, KEYREP)
    const motorAddonPremiums = Object.entries(pr as Record<string, unknown>)
        .filter(
            ([key]) => key.endsWith('_PREM') && !MOTOR_SKIP_PREM_KEYS.has(key)
        )
        .map(([key, val]) => ({
            code: key.replace('_PREM', ''),
            name: key.replace('_PREM', '').replace(/_/g, ' '),
            premium: getPremiumValue(
                val as { [key: string]: number } | undefined
            ),
        }))
        .filter((a) => a.premium > 0)

    return {
        quotationid: String(response.quotationid || ''),
        proposalid: response.proposalid as string | undefined,
        prospectid: (response.prospectid as string | undefined) || null,
        lob: String(response.lob || ''),
        sublob: String(response.sublob || ''),
        productid: Number(response.productid) || 0,
        productname:
            (response.productname as string) ||
            `${response.lob || ''} - ${response.sublob || ''}`,
        status: String(response.status || ''),
        wfstatus: String(response.wfstatus || quotation?.wfstatus || ''),
        effectivedate: String(response.effectivedate || ''),

        proposer: {
            name: String(inputData.PROPOSERNAME || ''),
            type: String(
                inputData.DISPLAY_PROPOSERTYPE || inputData.PROPOSERTYPE || ''
            ),
            email: String(inputData.PROPOSEREMAIL || ''),
            phone: String(inputData.PROPOSERMOB || ''),
            pan: String(inputData.PANCARDNUMBER || ''),
            gstin: String(inputData.GSTIN || ''),
            address: buildAddressFromInput(inputData, 'PROPOSER'),
            city: String(inputData.PROPOSERCITY || ''),
            state: String(
                inputData.DISPLAY_PROPOSERSTATE || inputData.PROPOSERSTATE || ''
            ),
            pincode: String(inputData.PROPOSERPINCODE || ''),
        },

        location: {
            address: String(inputData.SITEADDRESS || ''),
            city: String(inputData.SITECITY || ''),
            state: String(
                inputData.DISPLAY_SITESTATE || inputData.SITESTATE || ''
            ),
            pincode: String(inputData.SITEPINCODE || ''),
        },

        premium: {
            basePremium: 0,
            netPremium: motoNetBeforeTax,
            grossPremium: motoTotalWithTax,
            totalPremium: motoNetBeforeTax,
            totalPayablePremium: motoTotalWithTax,
            gstAmount: motoTaxAmount,
            gstRate: getPremiumValue(pr['GST_RATE']),
            totalAddonPremium: motorAddonPremiums.reduce(
                (sum, a) => sum + a.premium,
                0
            ),
            totalDiscount: 0,
        },

        addonPremiums: [
            ...(motoOdPrem > 0
                ? [
                      {
                          code: 'NET_OD',
                          name: 'Own Damage (OD)',
                          premium: motoOdPrem,
                      },
                  ]
                : []),
            ...(motoTpPrem > 0
                ? [
                      {
                          code: 'NET_TP',
                          name: 'Third Party (TP)',
                          premium: motoTpPrem,
                      },
                  ]
                : []),
            ...motorAddonPremiums,
        ],
        sumInsured: Number(inputData.SUMINSURED) || 0,
        totalSumInsured: Number(inputData.TOTALSUMINSURED) || 0,
        policyStartDate: String(inputData.POLICYSTARTDATE || ''),
        policyEndDate: String(inputData.POLICYENDDATE || ''),
        policyPeriod: String(
            inputData.DISPLAY_POLICYPERIOD || inputData.POLICYPERIOD || ''
        ),
        contractDescription: String(inputData.CONTRACTDESCRIPTION || ''),
        principalName: String(inputData.PRINCIPALNAME || ''),
        contractorName: String(inputData.CONTRACTORNAME || ''),
        coverageFlags: [],
        rawInputData: inputData,
        rawOutputValues: pr as PremiumOutputValues,
        stpDetails: stpdetail,

        workflowInfos: (workflowinfo ?? []).map((wf) => ({
            wfrequestid: wf.wfrequestid,
            refnotype: wf.wfrequestmaster?.refnotype ?? '',
            currentStatecode: wf.wfrequestmaster?.currentstatecode ?? '',
            currentRoles: wf.wfrequestmaster?.currentroles ?? [],
            status: wf.wfrequestmaster?.status ?? '',
            lastActionCode: wf.wfrequestmaster?.lastactioncode ?? null,
            lastActionBy: wf.wfrequestmaster?.lastactionbyuserid ?? null,
            allowedActions: wf.allowedactions ?? [],
        })),
    }
}

/**
 * Coverage code to display name mapping
 */
const COVERAGE_NAMES: Record<string, string> = {
    CARDEB: 'Debris Removal',
    CARTER: 'Terrorism Cover',
    CARPLANT: 'Plant & Machinery',
    CARTPL: 'Third Party Liability',
    CARESC: 'Escalation Cover',
    CAREXT: 'Extended Maintenance',
    CARINC: 'Increased Replacement Value',
    CARRSD: 'Removal of Shoring & Debris',
    CARSUR: 'Surrounding Property',
    CAREXF: 'Express Freight',
    CARMD: 'Material Damage',
    CARHDED: 'Higher Deductible',
}

/**
 * Parse quotation info response into UI-friendly format
 */
export function parseQuotationInfo(
    response: QuotationInfoResponse
): ParsedQuotationInfo {
    // Parse inputstring JSON
    let inputData: Record<string, unknown> = {}
    try {
        if (typeof response.inputstring === 'string') {
            inputData = JSON.parse(response.inputstring)
        }
    } catch (e) {
        logger.error('ApplicationService', 'Failed to parse inputstring:', e)
    }

    // Extract premium values — Health uses TOTAL, other LOBs use PR
    const pr = response.outputvalues?.PR || response.outputvalues?.TOTAL || {}

    // Build addon premiums array
    const addonPremiums: Array<{
        code: string
        name: string
        premium: number
    }> = []
    const addonCodes = [
        'CARDEB',
        'CARTER',
        'CARPLANT',
        'CARTPL',
        'CARESC',
        'CAREXT',
        'CARINC',
        'CARRSD',
        'CARSUR',
        'CAREXF',
    ]

    addonCodes.forEach((code) => {
        const premiumKey = `${code}_PREMIUM` as keyof PremiumOutputValues
        const premium = getPremiumValue(
            pr[premiumKey] as { [key: string]: number } | undefined
        )
        if (premium > 0) {
            addonPremiums.push({
                code,
                name: COVERAGE_NAMES[code] || code,
                premium,
            })
        }
    })

    return {
        // Basic info
        quotationid: response.quotationid,
        prospectid: response.prospectid,
        lob: response.lob,
        sublob: response.sublob,
        productid: response.productid,
        productname:
            response.productname || `${response.lob} - ${response.sublob}`,
        status: response.status,
        wfstatus: response.wfstatus,
        effectivedate: response.effectivedate,

        // Proposer
        proposer: {
            name: String(inputData.PROPOSERNAME || ''),
            type: String(
                inputData.DISPLAY_PROPOSERTYPE || inputData.PROPOSERTYPE || ''
            ),
            email: String(inputData.PROPOSEREMAIL || ''),
            phone: String(inputData.PROPOSERMOB || ''),
            pan: String(inputData.PANCARDNUMBER || ''),
            gstin: String(inputData.GSTIN || ''),
            address: buildAddressFromInput(inputData, 'PROPOSER'),
            city: String(inputData.PROPOSERCITY || ''),
            state: String(
                inputData.DISPLAY_PROPOSERSTATE || inputData.PROPOSERSTATE || ''
            ),
            pincode: String(inputData.PROPOSERPINCODE || ''),
        },

        // Location
        location: {
            address: String(inputData.SITEADDRESS || ''),
            city: String(inputData.SITECITY || ''),
            state: String(
                inputData.DISPLAY_SITESTATE || inputData.SITESTATE || ''
            ),
            pincode: String(inputData.SITEPINCODE || ''),
        },

        // Premium
        premium: {
            basePremium: getPremiumValue(pr.BASEPREMIUM),
            netPremium: getPremiumValue(pr.NETPREMIUM),
            grossPremium: getPremiumValue(pr.GROSSPREMIUM),
            totalPremium: getPremiumValue(pr.TOTALPREMIUM),
            totalPayablePremium: getPremiumValue(pr.TOTALPAYABLEPREMIUM),
            gstAmount: getPremiumValue(pr.GSTAMOUNT),
            gstRate: getPremiumValue(pr.GSTRATE),
            totalAddonPremium: getPremiumValue(pr.TOTALADDONPREMIUM),
            totalDiscount: getPremiumValue(pr.TOTALDISCOUNTAMT),
        },

        addonPremiums,

        // Sum insured
        sumInsured: Number(inputData.SUMINSURED) || 0,
        totalSumInsured: Number(inputData.TOTALSUMINSURED) || 0,

        // Dates
        policyStartDate: String(inputData.POLICYSTARTDATE || ''),
        policyEndDate: String(inputData.POLICYENDDATE || ''),
        policyPeriod: String(
            inputData.DISPLAY_POLICYPERIOD || inputData.POLICYPERIOD || ''
        ),

        // Contract info
        contractDescription: String(inputData.CONTRACTDESCRIPTION || ''),
        principalName: String(inputData.PRINCIPALNAME || ''),
        contractorName: String(inputData.CONTRACTORNAME || ''),

        // Coverage flags - reuse addonCodes to check _FLAG fields
        coverageFlags: addonCodes
            .map((code) => {
                const flagKey = `${code}_FLAG`
                const flagValue = inputData[flagKey]
                return {
                    code,
                    name: COVERAGE_NAMES[code] || code,
                    enabled:
                        flagValue === 'Y' ||
                        flagValue === 'YES' ||
                        flagValue === true,
                }
            })
            .filter((flag) => flag.enabled), // Only return enabled coverages

        // Raw data
        rawInputData: inputData,
        rawOutputValues: pr as PremiumOutputValues,
        stpDetails: response.stpdetail,

        // Workflow infos - map all workflows from API
        workflowInfos: (response.workflowinfo ?? []).map((wf) => ({
            wfrequestid: wf.wfrequestid,
            refnotype: wf.wfrequestmaster?.refnotype ?? '',
            currentStatecode: wf.wfrequestmaster?.currentstatecode ?? '',
            currentRoles: wf.wfrequestmaster?.currentroles ?? [],
            status: wf.wfrequestmaster?.status ?? '',
            lastActionCode: wf.wfrequestmaster?.lastactioncode ?? null,
            lastActionBy: wf.wfrequestmaster?.lastactionbyuserid ?? null,
            allowedActions: wf.allowedactions ?? [],
        })),
    }
}
