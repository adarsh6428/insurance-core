/**
 * Service Request Service - API integration for service request operations
 */
import { API_ENDPOINTS } from '@/constants/api'
import { apiClient } from '@/utils/apiClient'
import { logger } from '@/utils/logger'

// ===== Types =====
export type ServiceRequestStatus =
    | 'NEEW' // New
    | 'INPR' // In Progress
    | 'CNCL' // Cancelled
    | 'CMPL' // Completed
    | 'ERIP' // Error in processing
export type ServiceRequestType =
    | 'PCHG'
    | 'ADDR'
    | 'BNFC'
    | 'DUPL'
    | 'CANC'
    | 'RENW'
    | 'CLAI'
    | 'OTHR'

/** Workflow request master details */
export interface WFRequestMaster {
    wfrequestid?: number
    refno?: string
    refnotype?: string
    status?: string
    currentstatecode?: string
    processtypecode?: string
    lastactioncode?: string
    lastactioncategory?: string
    lastactionbyuserid?: string
    lastactionbyrolecode?: string
    addeddate?: string
    updateddate?: string
    currentroles?: Array<{
        rolecode: string
        userid?: string[]
    }>
}

/** Allowed action from workflow */
export interface WorkflowAllowedAction {
    wfreqallowedactionid?: number
    wfrequestflowid?: number
    actioncode: string
    actionname: string
}

/** Workflow request flow step - represents a single step in the workflow */
export interface WFRequestFlow {
    wfrequestflowid: number
    wfrequestid: number
    statecode: string
    calcstep?: string
    transactioncode?: string
    actionrighttype?: string
    uirighttype?: string
    triggeringactioncode: string
    parentid?: number
    rolecode?: string
    userid?: string
    actiontakencode?: string
    actionbyrolecode?: string
    actionbyuserid?: string
    preactionstatus: string
    postactionstatus?: string
    isactive: boolean
}

export interface WorkflowInfo {
    wfrequestmaster?: WFRequestMaster
    wfrequestflow?: WFRequestFlow[]
    allowedactions?: WorkflowAllowedAction[]
    // Legacy flat fields (for backward compatibility)
    wfrequestid?: number
    workflowstatus?: string
    assignedto?: string
    assignedby?: string
    assignedon?: string
}

export interface ServiceRequestItem {
    serviceid: string
    status: ServiceRequestStatus
    effectivedate?: string
    referenceid?: string
    transactioncode?: string
    completiondate?: string
    inputstring?: string
    wfstatus?: string
    workflowinfo?: WorkflowInfo | WorkflowInfo[]
}

export interface ServiceRequestFilterParams {
    STARTFROM?: number
    NOOFRECORD?: number
    status?: ServiceRequestStatus | ServiceRequestStatus[]
    transactioncode?: ServiceRequestType | ServiceRequestType[]
    fromdate?: string
    todate?: string
    serviceid?: string
    assignedto?: string
    referenceid?: string
}

/**
 * Workflow filter parameters for service request workspace
 * Similar to NewBusiness workspace filters
 */
export interface ServiceRequestWorkspaceFilters {
    /** User type - 'wf' for workflow */
    usertype: 'wf'
    /** Filter type: mytasks, pool, team */
    workspacefilter: 'mytasks' | 'pool' | 'team'
    /** Workflow role code */
    wfrolecode: string
    /** Workflow user ID */
    wfuserid: string
    /** Optional status filter */
    status?: ServiceRequestStatus | ServiceRequestStatus[]
}

export interface ServiceRequestInfoRequired {
    SERVICEDETAILS?: Record<string, unknown>
    INPUTDETAILS?: Record<string, unknown>
    WORKFLOWDETAILS?: {
        WFREQUESTMASTER?: Record<string, unknown>
        ALLOWEDACTIONS?: Record<string, unknown>
    }
}

// Default info required for workspace listing
const DEFAULT_WORKSPACE_INFO: ServiceRequestInfoRequired = {
    SERVICEDETAILS: {},
    WORKFLOWDETAILS: {
        WFREQUESTMASTER: {},
        ALLOWEDACTIONS: {},
    },
}

/**
 * Get all service requests with filters
 */
export async function getAllServiceRequests(
    filters: ServiceRequestFilterParams = {},
    infoRequired: ServiceRequestInfoRequired = DEFAULT_WORKSPACE_INFO
): Promise<ServiceRequestItem[]> {
    try {
        const filterparam: Record<string, unknown> = {}

        // Pagination params
        if (filters.STARTFROM != null) {
            filterparam.STARTFROM = filters.STARTFROM
        }
        if (filters.NOOFRECORD != null) {
            filterparam.NOOFRECORD = filters.NOOFRECORD
        }

        // Add filters
        if (filters.status) {
            filterparam.status = Array.isArray(filters.status)
                ? filters.status.join(',')
                : filters.status
        }
        if (filters.transactioncode) {
            filterparam.transactioncode = Array.isArray(filters.transactioncode)
                ? filters.transactioncode.join(',')
                : filters.transactioncode
        }
        if (filters.fromdate) {
            filterparam.FROMDATE = filters.fromdate
        }
        if (filters.todate) {
            filterparam.TODATE = filters.todate
        }
        if (filters.serviceid) {
            filterparam.serviceid = filters.serviceid
        }
        if (filters.assignedto) {
            filterparam.assignedto = filters.assignedto
        }
        if (filters.referenceid) {
            filterparam.referenceid = filters.referenceid
        }

        const response = await apiClient.post(
            API_ENDPOINTS.SERVICE_REQUESTS.GET_ALL,
            {
                filterparam,
                inforequired: infoRequired,
            }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = response.data.response
            return Array.isArray(data) ? data : [data]
        }

        return []
    } catch (error) {
        logger.error(
            'ServiceRequest',
            'Failed to fetch service requests',
            error
        )
        return []
    }
}

/**
 * Get service request by ID
 */
export async function getServiceRequestById(
    serviceId: string,
    infoRequired: ServiceRequestInfoRequired = DEFAULT_WORKSPACE_INFO
): Promise<ServiceRequestItem | null> {
    try {
        const response = await apiClient.post(
            API_ENDPOINTS.SERVICE_REQUESTS.GET_BY_ID,
            {
                serviceid: serviceId,
                inforequired: infoRequired,
            }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = response.data.response
            return Array.isArray(data) ? data[0] : data
        }

        return null
    } catch (error) {
        logger.error('ServiceRequest', 'Failed to fetch service request', error)
        return null
    }
}

/**
 * Get service requests for pool (unassigned items)
 * Uses workflow parameters for proper filtering
 */
export async function getPoolServiceRequests(
    wfrolecode: string,
    wfuserid: string
): Promise<ServiceRequestItem[]> {
    return getWorkspaceServiceRequests({
        usertype: 'wf',
        workspacefilter: 'pool',
        wfrolecode,
        wfuserid,
        status: ['INPR'],
    })
}

/**
 * Get service requests assigned to current user
 * Uses workflow parameters for proper filtering
 */
export async function getMyQueueServiceRequests(
    wfrolecode: string,
    wfuserid: string
): Promise<ServiceRequestItem[]> {
    return getWorkspaceServiceRequests({
        usertype: 'wf',
        workspacefilter: 'mytasks',
        wfrolecode,
        wfuserid,
        status: ['INPR'],
    })
}

/**
 * Get workspace service requests with workflow filters
 */
export async function getWorkspaceServiceRequests(
    filters: ServiceRequestWorkspaceFilters,
    infoRequired: ServiceRequestInfoRequired = DEFAULT_WORKSPACE_INFO
): Promise<ServiceRequestItem[]> {
    try {
        // All workflow params go inside filterparam
        const filterparam: Record<string, unknown> = {
            usertype: filters.usertype,
            workspacefilter: filters.workspacefilter,
            wfrolecode: filters.wfrolecode,
            wfuserid: filters.wfuserid,
        }

        // Add status filter if provided
        if (filters.status) {
            filterparam.status = Array.isArray(filters.status)
                ? filters.status.join(',')
                : filters.status
        }

        const response = await apiClient.post(
            API_ENDPOINTS.SERVICE_REQUESTS.GET_ALL,
            {
                filterparam,
                inforequired: infoRequired,
            }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = response.data.response
            return Array.isArray(data) ? data : [data]
        }

        return []
    } catch (error) {
        logger.error(
            'ServiceRequest',
            'Failed to fetch workspace service requests',
            error
        )
        return []
    }
}

/**
 * Helper to get service request status label
 */
export function getServiceRequestStatusLabel(
    status: ServiceRequestStatus
): string {
    const labels: Record<ServiceRequestStatus, string> = {
        NEEW: 'New',
        INPR: 'In Progress',
        CNCL: 'Cancelled',
        CMPL: 'Completed',
        ERIP: 'Error in Processing',
    }
    return labels[status] || status
}

/**
 * Helper to get service type label
 */
export function getServiceTypeLabel(type: ServiceRequestType): string {
    const labels: Record<ServiceRequestType, string> = {
        PCHG: 'Policy Change',
        ADDR: 'Address Update',
        BNFC: 'Beneficiary Update',
        DUPL: 'Duplicate Policy',
        CANC: 'Cancellation',
        RENW: 'Renewal',
        CLAI: 'Claim Assistance',
        OTHR: 'Other',
    }
    return labels[type] || type
}

/**
 * Helper to get status badge color classes
 */
export function getServiceRequestStatusColor(status: ServiceRequestStatus): {
    bg: string
    text: string
    darkBg: string
    darkText: string
} {
    const colors: Record<
        ServiceRequestStatus,
        { bg: string; text: string; darkBg: string; darkText: string }
    > = {
        NEEW: {
            bg: 'bg-blue-100',
            text: 'text-blue-700',
            darkBg: 'dark:bg-blue-900/30',
            darkText: 'dark:text-blue-400',
        },
        INPR: {
            bg: 'bg-amber-100',
            text: 'text-amber-700',
            darkBg: 'dark:bg-amber-900/30',
            darkText: 'dark:text-amber-400',
        },
        CNCL: {
            bg: 'bg-slate-100',
            text: 'text-slate-700',
            darkBg: 'dark:bg-slate-900/30',
            darkText: 'dark:text-slate-400',
        },
        CMPL: {
            bg: 'bg-emerald-100',
            text: 'text-emerald-700',
            darkBg: 'dark:bg-emerald-900/30',
            darkText: 'dark:text-emerald-400',
        },
        ERIP: {
            bg: 'bg-rose-100',
            text: 'text-rose-700',
            darkBg: 'dark:bg-rose-900/30',
            darkText: 'dark:text-rose-400',
        },
    }
    return colors[status] || colors.NEEW
}

/**
 * Save service request assignment
 * Used for assigning to self, team member, or releasing to pool
 */
export interface SaveServiceRequestAssignmentParams {
    serviceRequestId: string
    userId: string
    assignToUserId: string
    assignToRoleCode: string
    wfRequestId: number
}

export async function saveServiceRequestAssignment(
    params: SaveServiceRequestAssignmentParams
): Promise<void> {
    try {
        // Backend expects: savewfrequestassignmentrequestdto
        // - userid: current user
        // - assigntouserid: target user (empty string to release to pool)
        // - assigntorolecode: target role
        // - application[]: list with refno, refnotype, wfrequestid
        const response = await apiClient.post(
            API_ENDPOINTS.SERVICE_REQUESTS.SAVE_ASSIGNMENT,
            {
                userid: params.userId,
                assigntouserid: params.assignToUserId,
                assigntorolecode: params.assignToRoleCode,
                application: [
                    {
                        refno: params.serviceRequestId,
                        refnotype: 'SERVICE',
                        wfrequestid: params.wfRequestId,
                    },
                ],
                inforequired: {
                    WFREQUESTMASTER: {},
                    ALLOWEDACTIONS: {},
                },
            }
        )

        if (response.data?.statusCode !== 200) {
            throw new Error(
                response.data?.message?.[0]?.value || 'Assignment failed'
            )
        }
    } catch (error) {
        logger.error(
            'ServiceRequest',
            'Failed to save service request assignment',
            error
        )
        throw error
    }
}

/**
 * Service request action parameters
 */
export interface ServiceRequestActionParams {
    serviceRequestId: string
    userId: string
    roleCode: string
    actionCode: string
    wfRequestId?: number
    remarks?: string
}

/**
 * Service request action response
 */
export interface ServiceRequestActionResponse {
    serviceid: string
    wfstatus?: string
    actionresponse?: {
        wfrequestmaster?: WFRequestMaster
        allowedactions?: WorkflowAllowedAction[]
    }
}

/**
 * Save service request workflow action (approve, reject, etc.)
 */
export async function saveServiceRequestAction(
    params: ServiceRequestActionParams
): Promise<ServiceRequestActionResponse[]> {
    try {
        // Validate required fields
        if (!params.serviceRequestId || !params.userId || !params.actionCode) {
            const error = new Error(
                'Missing required fields for service request action'
            )
            logger.error(
                'ServiceRequest',
                'saveServiceRequestAction validation failed',
                {
                    serviceRequestId: params.serviceRequestId,
                    userId: params.userId,
                    actionCode: params.actionCode,
                }
            )
            throw error
        }

        const paramObj: Record<string, unknown> = {}
        if (params.remarks) {
            paramObj.remarks = params.remarks
        }

        const requestBody = {
            processtypecode: 'SREQ', // Service request process type
            userid: params.userId,
            rolecode: params.roleCode || '',
            actioncode: params.actionCode,
            application: [
                {
                    refnotype: 'SERVICE',
                    refno: params.serviceRequestId,
                    wfrequestid: params.wfRequestId || null,
                },
            ],
            inforequired: {
                WFREQUESTMASTER: {},
                ALLOWEDACTIONS: {},
            },
            param: paramObj,
        }

        const response = await apiClient.post(
            API_ENDPOINTS.SERVICE_REQUESTS.SAVE_ACTION,
            requestBody
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = response.data.response
            return Array.isArray(data) ? data : [data]
        }

        // Check for error messages
        if (response.data?.message?.length > 0) {
            const errorMsg = response.data.message.find(
                (m: { type: string }) => m.type === 'ERROR'
            )
            if (errorMsg) {
                throw new Error(errorMsg.value || 'Action failed')
            }
        }

        return []
    } catch (error) {
        logger.error(
            'ServiceRequest',
            'Failed to execute service request action',
            error
        )
        throw error
    }
}

/** Common action codes for service requests */
export const SERVICE_REQUEST_ACTION_CODES = {
    NEW: 'NEEW',
    APPROVE: 'APPR',
    REJECT: 'RJCT',
    REFER: 'REFR',
    COMPLETE: 'CMPL',
    CANCEL: 'CNCL',
} as const

/**
 * Create a workflow record for a service request that doesn't have one
 * This is needed when service requests are created without going through the full workflow creation
 */
export interface CreateServiceRequestWorkflowParams {
    serviceRequestId: string
    userId: string
    roleCode: string
}

export async function createServiceRequestWorkflow(
    params: CreateServiceRequestWorkflowParams
): Promise<{ wfRequestId: number } | null> {
    try {
        const response = await saveServiceRequestAction({
            serviceRequestId: params.serviceRequestId,
            userId: params.userId,
            roleCode: params.roleCode,
            actionCode: SERVICE_REQUEST_ACTION_CODES.NEW,
        })

        if (
            response.length > 0 &&
            response[0].actionresponse?.wfrequestmaster?.wfrequestid
        ) {
            return {
                wfRequestId:
                    response[0].actionresponse.wfrequestmaster.wfrequestid,
            }
        }

        return null
    } catch (error) {
        logger.error(
            'ServiceRequest',
            'Failed to create service request workflow',
            error
        )
        return null
    }
}

/**
 * Ensure workflow exists for a service request
 * Creates one if it doesn't exist, returns the wfRequestId
 */
/**
 * Update service request params
 */
export interface UpdateServiceRequestParams {
    serviceid: string
    inputstring: string
}

/**
 * Update a service request's input data
 * Used by reviewers to edit entity data before approval
 */
export async function updateServiceRequest(
    params: UpdateServiceRequestParams
): Promise<ServiceRequestItem | null> {
    try {
        const response = await apiClient.post(
            API_ENDPOINTS.SERVICE_REQUESTS.UPDATE,
            {
                serviceid: params.serviceid,
                submitservicerequeststatus: false,
                inputstring: params.inputstring,
            }
        )

        if (response.data?.statusCode === 200) {
            return response.data.response ?? null
        }

        if (response.data?.message?.length > 0) {
            const errorMsg = response.data.message.find(
                (m: { type: string }) => m.type === 'ERROR'
            )
            if (errorMsg) {
                throw new Error(errorMsg.value || 'Update failed')
            }
        }

        return null
    } catch (error) {
        logger.error(
            'ServiceRequest',
            'Failed to update service request',
            error
        )
        throw error
    }
}

/**
 * Update only the inputstring of a service request
 * Uses the dedicated UpdateServiceRequestInputString endpoint
 */
export interface UpdateServiceRequestInputStringParams {
    serviceid: string
    request: Record<string, unknown>
}

export async function updateServiceRequestInputString(
    params: UpdateServiceRequestInputStringParams
): Promise<string | null> {
    try {
        const response = await apiClient.post(
            API_ENDPOINTS.SERVICE_REQUESTS.UPDATE_INPUT_STRING,
            {
                serviceid: params.serviceid,
                request: params.request,
            }
        )

        if (response.data?.statusCode === 200) {
            return response.data.response ?? null
        }

        if (response.data?.message?.length > 0) {
            const errorMsg = response.data.message.find(
                (m: { type: string }) => m.type === 'ERROR'
            )
            if (errorMsg) {
                throw new Error(errorMsg.value || 'Update failed')
            }
        }

        return null
    } catch (error) {
        logger.error(
            'ServiceRequest',
            'Failed to update service request input string',
            error
        )
        throw error
    }
}

export async function ensureServiceRequestWorkflow(
    serviceRequestId: string,
    existingWfRequestId: number | undefined,
    userId: string,
    roleCode: string
): Promise<number | null> {
    // If workflow already exists, return it
    if (existingWfRequestId) {
        return existingWfRequestId
    }

    // Create new workflow
    const result = await createServiceRequestWorkflow({
        serviceRequestId,
        userId,
        roleCode,
    })

    return result?.wfRequestId || null
}

// ===== Workflow Completion Transaction Executor =====

interface ITransactionExecutorEntry {
    keywords: string[]
    label: string
    execute: (data: Record<string, unknown>) => Promise<unknown>
}

export interface IWorkflowCompletionResult {
    isSuccess: boolean
    entityLabel: string
    error?: string
}

export interface IWorkflowApprovalContext {
    serviceid: string
    approvedby: string
    approvedbyrole: string
    wfrequestid: string
    approvedondate: string
}

const TRANSACTION_EXECUTORS: ITransactionExecutorEntry[] = [
    // Save operations
    {
        keywords: ['savecashdeposit'],
        label: 'Cash Deposit',
        execute: (data) =>
            apiClient.post(API_ENDPOINTS.CASH_DEPOSITS.SAVE, data),
    },
    {
        keywords: ['savebankguarantee'],
        label: 'Bank Guarantee',
        execute: (data) =>
            apiClient.post(API_ENDPOINTS.BANK_GUARANTEES.SAVE, data),
    },
    {
        keywords: ['savecreditline'],
        label: 'Credit Line',
        execute: (data) =>
            apiClient.post(API_ENDPOINTS.CREDIT_LINES.SAVE, data),
    },
    {
        keywords: ['savereceipt'],
        label: 'Receipt',
        execute: (data) => apiClient.post(API_ENDPOINTS.RECEIPTS.SAVE, data),
    },
    // Update operations
    {
        keywords: ['updatecashdeposit'],
        label: 'Cash Deposit',
        execute: (data) =>
            apiClient.post(API_ENDPOINTS.CASH_DEPOSITS.UPDATE, data),
    },
    {
        keywords: ['updatebankguarantee'],
        label: 'Bank Guarantee',
        execute: (data) =>
            apiClient.post(API_ENDPOINTS.BANK_GUARANTEES.UPDATE, data),
    },
    {
        keywords: ['updatecreditline'],
        label: 'Credit Line',
        execute: (data) =>
            apiClient.post(API_ENDPOINTS.CREDIT_LINES.UPDATE, data),
    },
    {
        keywords: ['updatereceipt'],
        label: 'Receipt',
        execute: (data) => apiClient.post(API_ENDPOINTS.RECEIPTS.UPDATE, data),
    },
]

interface ITransactionMasterInfo {
    transactioncode: string
    transactionname: string
}

/**
 * Recursively parse string values that are valid JSON into objects/arrays.
 * The inputstring stored in service requests may contain nested JSON strings
 * (e.g., bankdetails: "{\"bankname\":\"SBI\"}") that the backend expects as
 * Dictionary<string, dynamic> objects.
 */
function deepParseJsonStrings(
    obj: Record<string, unknown>
): Record<string, unknown> {
    const result: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(obj)) {
        if (typeof value === 'string') {
            const trimmed = value.trim()
            if (
                (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
                (trimmed.startsWith('[') && trimmed.endsWith(']'))
            ) {
                try {
                    result[key] = JSON.parse(trimmed)
                    continue
                } catch {
                    // Not valid JSON, keep as string
                }
            }
        }
        result[key] = value
    }
    return result
}

function buildAccountHolderDetails(
    data: Record<string, unknown>
): Record<string, unknown> {
    const existing =
        typeof data.accountholderdetails === 'object' &&
        data.accountholderdetails !== null
            ? (data.accountholderdetails as Record<string, unknown>)
            : {}

    // If accountholderdetails already has customerid/agentid, it's already in backend shape
    if (existing.customerid || existing.agentid || existing.financierid)
        return existing

    // Build from top-level fields (frontend shape)
    const result: Record<string, unknown> = { ...existing }
    const customerDetails =
        typeof data.customerdetails === 'object' &&
        data.customerdetails !== null
            ? (data.customerdetails as Record<string, unknown>)
            : {}

    if (data.customerid) result.customerid = data.customerid
    if (data.customertype) result.customertype = data.customertype
    if (customerDetails.customername || data.customername) {
        result.customername = customerDetails.customername || data.customername
    }
    if (data.agentid) result.agentid = data.agentid
    if (data.agentname || customerDetails.agentname) {
        result.agentname = data.agentname || customerDetails.agentname
    }
    if (data.financierid) result.financierid = data.financierid
    if (data.financiername || customerDetails.financiername) {
        result.financiername =
            data.financiername || customerDetails.financiername
    }

    return result
}

function normalizeForBackend(
    rawData: Record<string, unknown>
): Record<string, unknown> {
    const data = deepParseJsonStrings(rawData)
    data.accountholderdetails = buildAccountHolderDetails(data)

    // Ensure dict fields are objects (backend expects Dictionary<string, dynamic>)
    for (const key of [
        'param',
        'intermediarydetails',
        'bankdetails',
        'creditscoredetails',
        'collateraldetails',
        'payerdetails',
        'instrumentdetails',
        'sourcedetails',
    ]) {
        if (data[key] === undefined || data[key] === null) {
            data[key] = {}
        }
    }
    return data
}

/**
 * After a workflow reaches completion (wfstatus === 'CMPL'), call the
 * transaction-specific save API using the service request's inputstring.
 * Injects approvaldetails from the workflow approval context so the backend
 * knows this entity was already approved via service request workflow.
 * Returns null if no executor is registered for the transaction code.
 */
export async function executeWorkflowCompletionTransaction(
    transactionCode: string,
    inputString: string,
    approvalContext: IWorkflowApprovalContext
): Promise<IWorkflowCompletionResult | null> {
    try {
        // Fetch transaction name for this code
        const response = await apiClient.post<{
            response: ITransactionMasterInfo[]
        }>(API_ENDPOINTS.TRANSACTIONMASTER.GET_ALL, {
            filterparam: { transactioncode: transactionCode },
        })
        const transactionList = response.data?.response || []
        if (transactionList.length === 0) return null

        const transactionName = transactionList[0].transactionname
        if (!transactionName) return null

        // Normalize: "Save Bank Guarantee" -> "savebankguarantee"
        const normalizedName = transactionName.toLowerCase().replace(/\s+/g, '')

        // Find matching executor
        const matchedEntry = TRANSACTION_EXECUTORS.find((entry) =>
            entry.keywords.some(
                (kw) => normalizedName === kw || normalizedName.includes(kw)
            )
        )
        if (!matchedEntry) return null

        // Parse inputstring, deep-parse nested JSON strings, and normalize for backend shape
        const rawData = JSON.parse(inputString) as Record<string, unknown>
        const data = normalizeForBackend(rawData)

        // Derive accounttype for BG/CL if missing (backend requires it)
        if (!data.accounttype) {
            const holder = data.accountholderdetails as
                | Record<string, unknown>
                | undefined
            const isAgent = Boolean(holder?.agentid)
            if (normalizedName.includes('bankguarantee')) {
                data.accounttype = isAgent ? 'ABG' : 'CBG'
            } else if (normalizedName.includes('creditline')) {
                data.accounttype = isAgent ? 'ACL' : 'CCL'
            }
        }

        // Inject approval details from the workflow context
        data.approvaldetails = {
            serviceid: approvalContext.serviceid,
            approvers: [
                {
                    approvedby: approvalContext.approvedby,
                    approvedbyrole: approvalContext.approvedbyrole,
                    wfrequestid: approvalContext.wfrequestid,
                    approvedondate: approvalContext.approvedondate,
                },
            ],
        }

        await matchedEntry.execute(data)

        return { isSuccess: true, entityLabel: matchedEntry.label }
    } catch (error) {
        const message =
            error instanceof Error
                ? error.message
                : 'Transaction execution failed'
        logger.error(
            'ServiceRequest',
            'Workflow completion transaction failed',
            error
        )
        return { isSuccess: false, entityLabel: '', error: message }
    }
}
