/**
 * Payout Service - API integration for payout operations
 */
import { API_ENDPOINTS } from '@/constants/api'
import { DEFAULT_SORT, type SortByRule } from '@/types/api.types'
import { apiClient } from '@/utils/apiClient'
import { logger } from '@/utils/logger'

// ===== Types =====
// Approval status (workflow lifecycle)
export type PayoutApprovalStatus = 'DRFT' | 'APPR' | 'REJT' | 'HOLD' | 'ESCL'
// Payment status (payment processing lifecycle)
export type PayoutPaymentStatus =
    | 'DRFT'
    | 'NA'
    | 'PYIP'
    | 'PAID'
    | 'BREJ'
    | 'PFAL'
    | 'REIS'
export type PayoutSource =
    | 'RFND'
    | 'SUSP'
    | 'CANC'
    | 'NGEN'
    | 'CLAI'
    | 'COMM'
    | 'REIN'
    | 'ACLO'

/** Penny drop verification details from API */
export interface PennyDropDetailsApi {
    status?: string // VRFD, FAIL, PEND etc.
    dateofexecution?: string
    accountholdername?: string
    referenceid?: string
    remarks?: string
}

export interface BankDetails {
    accountnumber?: string
    bankname?: string
    branchname?: string
    ifsccode?: string
    swiftcode?: string
    accounttype?: string
    micrno?: string
    isprimary?: boolean
    pennydropdetails?: PennyDropDetailsApi
}

export interface PayeeDetails {
    payeeid?: string
    payeetype?: string
    payeename?: string
    paymentmethod?: string
    // Bank details can be a single object or array of objects
    bankdetails?: BankDetails | BankDetails[]
}

/** Basic allowed action info from workflow details */
export interface WorkflowAllowedAction {
    wfreqallowedactionid?: number
    wfrequestflowid?: number
    actioncode: string
    actionname: string
}

export interface WorkflowDetails {
    wfrequestid?: number
    workflowstatus?: string
    assignedto?: string
    assignedby?: string
    assignedon?: string
    activestatus?: boolean
    allowedactions?: WorkflowAllowedAction[]
    wfrequestmaster?: {
        currentroles?: { rolecode: string }[]
    }
}

/** Status detail entry for approval/payment status history */
export interface PayoutStatusDetail {
    status?: string
    updatedby: string | null
    updateddate: string
    executionstatus?: string
    reason?: string
    sequence?: number
}

export interface PayoutItem {
    payoutid: string
    payoutsource: PayoutSource
    approvalstatus?: string
    paymentstatus?: string
    approvalstatusdetails?:
        | PayoutStatusDetail[]
        | Record<string, PayoutStatusDetail>
    paymentstatusdetails?:
        | PayoutStatusDetail[]
        | Record<string, PayoutStatusDetail>
    effectivedate?: string
    payoutamount?: number
    currencycode?: string
    lob?: string
    sublob?: string
    referenceid?: Record<string, string>
    payeedetails?: PayeeDetails
    workflowdetails?: WorkflowDetails | WorkflowDetails[]
    amountsplit?: Record<string, number | string>
    auditdetails?: {
        addeddate?: string
        addedby?: string
        updateddate?: string
        updatedby?: string
    }
    // Source details (dynamic JSON from backend)
    sourcedetails?: Record<string, unknown>
    // Payment execution details
    paymentdetails?: {
        utrno?: string
        receiptid?: string
        transferdate?: string
        paymentmethod?: string
        [key: string]: unknown
    }
    // Accounting entries from GetAccountingBinding API
    accounting?: import('@/types/accounts.types').AccountingEntry[]
    accountsentryids?: string[]
}

export interface PayoutFilterParams {
    approvalstatus?: PayoutApprovalStatus | PayoutApprovalStatus[]
    paymentstatus?: PayoutPaymentStatus | PayoutPaymentStatus[]
    payoutsource?: PayoutSource | PayoutSource[]
    fromdate?: string
    todate?: string
    payoutid?: string
    assignedto?: string
    wfrequestid?: number
    /** Pagination - start index (0-based) */
    STARTFROM?: number
    /** Pagination - number of records per page */
    NOOFRECORD?: number
    gensource?: Record<string, string>
}

/**
 * Workflow filter parameters for payout workspace
 * Similar to NewBusiness workspace filters
 */
export interface PayoutWorkspaceFilters {
    /** User type - 'wf' for workflow */
    usertype: 'wf'
    /** Filter type: mytasks, pool, team */
    workspacefilter: 'mytasks' | 'pool' | 'team'
    /** Workflow role code */
    wfrolecode: string
    /** Workflow user ID */
    wfuserid: string
    /** Optional approval status filter */
    approvalstatus?: PayoutApprovalStatus | PayoutApprovalStatus[]
    /** Optional payment status filter */
    paymentstatus?: PayoutPaymentStatus | PayoutPaymentStatus[]
    /** Filter by payout ID */
    payoutid?: string
    /** Filter by payee name */
    payeename?: string
    /** Filter by payout source type */
    payoutsource?: PayoutSource
    /** Date range - from date */
    fromdate?: string
    /** Date range - to date */
    todate?: string
    /** Pagination - start index (0-based) */
    STARTFROM?: number
    /** Pagination - number of records per page */
    NOOFRECORD?: number
}

export interface PayoutInfoRequired {
    PAYOUTDETAILS?: Record<string, unknown>
    PAYEEDETAILS?: Record<string, unknown>
    AMOUNTSPLIT?: Record<string, unknown>
    STATUSDETAILS?: Record<string, unknown>
    PAYMENTDETAILS?: Record<string, unknown>
    WORKFLOWDETAILS?: {
        WFREQUESTMASTER?: Record<string, unknown>
        ALLOWEDACTIONS?: Record<string, unknown>
    }
    AUDITDETAILS?: Record<string, unknown>
    ACCOUNTING?: Record<string, unknown>
    SOURCEDETAILS?: Record<string, unknown>
}

// Default info required for workspace listing
const DEFAULT_WORKSPACE_INFO: PayoutInfoRequired = {
    PAYOUTDETAILS: {},
    PAYEEDETAILS: {},
    WORKFLOWDETAILS: {
        WFREQUESTMASTER: {},
        ALLOWEDACTIONS: {},
    },
}

/**
 * Get all payouts with filters
 */
export async function getAllPayouts(
    filters: PayoutFilterParams = {},
    infoRequired: PayoutInfoRequired = DEFAULT_WORKSPACE_INFO,
    sortby: SortByRule[] = DEFAULT_SORT.PAYOUT
): Promise<PayoutItem[]> {
    try {
        const filterparam: Record<string, unknown> = {}

        // Add filters
        if (filters.approvalstatus) {
            filterparam.approvalstatus = Array.isArray(filters.approvalstatus)
                ? filters.approvalstatus.join(',')
                : filters.approvalstatus
        }
        if (filters.paymentstatus) {
            filterparam.paymentstatus = Array.isArray(filters.paymentstatus)
                ? filters.paymentstatus.join(',')
                : filters.paymentstatus
        }
        if (filters.payoutsource) {
            filterparam.payoutsource = Array.isArray(filters.payoutsource)
                ? filters.payoutsource.join(',')
                : filters.payoutsource
        }
        if (filters.fromdate) {
            filterparam.FROMDATE = filters.fromdate
        }
        if (filters.todate) {
            filterparam.TODATE = filters.todate
        }
        if (filters.payoutid) {
            filterparam.payoutid = filters.payoutid
        }
        if (filters.assignedto) {
            filterparam.assignedto = filters.assignedto
        }
        if (filters.wfrequestid) {
            filterparam.wfrequestid = filters.wfrequestid
        }
        if (filters.STARTFROM !== undefined) {
            filterparam.STARTFROM = filters.STARTFROM
        }
        if (filters.NOOFRECORD !== undefined) {
            filterparam.NOOFRECORD = filters.NOOFRECORD
        }
        if (filters.gensource && Object.keys(filters.gensource).length > 0) {
            filterparam.gensource = filters.gensource
        }

        const response = await apiClient.post(API_ENDPOINTS.PAYOUTS.GET_ALL, {
            filterparam,
            inforequired: infoRequired,
            sortby,
        })

        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = response.data.response
            return Array.isArray(data) ? data : [data]
        }

        return []
    } catch (error) {
        logger.error('Payout', 'Failed to fetch payouts', error)
        return []
    }
}

/**
 * Get payout by ID
 */
export async function getPayoutById(
    payoutId: string,
    infoRequired: PayoutInfoRequired = DEFAULT_WORKSPACE_INFO
): Promise<PayoutItem | null> {
    try {
        const response = await apiClient.post(API_ENDPOINTS.PAYOUTS.GET_BY_ID, {
            payoutid: payoutId,
            inforequired: infoRequired,
        })

        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = response.data.response
            return Array.isArray(data) ? data[0] : data
        }

        return null
    } catch (error) {
        logger.error('Payout', 'Failed to fetch payout', error)
        return null
    }
}

/**
 * Get payouts for pool (unassigned items)
 * Uses workflow parameters for proper filtering
 */
export async function getPoolPayouts(
    wfrolecode: string,
    wfuserid: string
): Promise<PayoutItem[]> {
    const result = await getWorkspacePayouts({
        usertype: 'wf',
        workspacefilter: 'pool',
        wfrolecode,
        wfuserid,
        approvalstatus: ['DRFT'],
    })
    return result.items
}

/**
 * Get payouts assigned to current user
 * Uses workflow parameters for proper filtering
 */
export async function getMyQueuePayouts(
    wfrolecode: string,
    wfuserid: string
): Promise<PayoutItem[]> {
    const result = await getWorkspacePayouts({
        usertype: 'wf',
        workspacefilter: 'mytasks',
        wfrolecode,
        wfuserid,
        approvalstatus: ['DRFT'],
    })
    return result.items
}

/**
 * Get workspace payouts with workflow filters
 */
export interface PayoutWorkspaceResult {
    items: PayoutItem[]
    totalCount: number
}

export async function getWorkspacePayouts(
    filters: PayoutWorkspaceFilters,
    infoRequired: PayoutInfoRequired = DEFAULT_WORKSPACE_INFO,
    sortby: SortByRule[] = DEFAULT_SORT.PAYOUT
): Promise<PayoutWorkspaceResult> {
    try {
        // All workflow params go inside filterparam
        const filterparam: Record<string, unknown> = {
            usertype: filters.usertype,
            workspacefilter: filters.workspacefilter,
            wfrolecode: filters.wfrolecode,
            wfuserid: filters.wfuserid,
        }

        // Add status filters if provided
        if (filters.approvalstatus) {
            filterparam.approvalstatus = Array.isArray(filters.approvalstatus)
                ? filters.approvalstatus.join(',')
                : filters.approvalstatus
        }
        if (filters.paymentstatus) {
            filterparam.paymentstatus = Array.isArray(filters.paymentstatus)
                ? filters.paymentstatus.join(',')
                : filters.paymentstatus
        }
        // Search filters
        if (filters.payoutid) {
            filterparam.payoutid = filters.payoutid
        }
        if (filters.payeename) {
            filterparam.payeename = filters.payeename
        }
        if (filters.payoutsource) {
            filterparam.payoutsource = filters.payoutsource
        }
        if (filters.fromdate) {
            filterparam.fromdate = filters.fromdate
        }
        if (filters.todate) {
            filterparam.todate = filters.todate
        }
        // Pagination
        if (filters.STARTFROM !== undefined) {
            filterparam.STARTFROM = filters.STARTFROM
        }
        if (filters.NOOFRECORD !== undefined) {
            filterparam.NOOFRECORD = filters.NOOFRECORD
        }

        const response = await apiClient.post(API_ENDPOINTS.PAYOUTS.GET_ALL, {
            filterparam,
            inforequired: infoRequired,
            sortby,
        })

        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = response.data.response
            const items = Array.isArray(data)
                ? data
                : data?.data
                  ? data.data
                  : [data]
            return { items, totalCount: items.length }
        }

        return { items: [], totalCount: 0 }
    } catch (error) {
        logger.error('Payout', 'Failed to fetch workspace payouts', error)
        return { items: [], totalCount: 0 }
    }
}

/**
 * Helper to get payout approval status label
 */
export function getPayoutApprovalStatusLabel(status: string): string {
    const labels: Record<string, string> = {
        DRFT: 'Draft',
        APPR: 'Approved',
        REJT: 'Rejected',
        HOLD: 'On Hold',
        ESCL: 'Escalated',
    }
    return labels[status] || status
}

/**
 * Helper to get payout payment status label
 */
export function getPayoutPaymentStatusLabel(status: string): string {
    const labels: Record<string, string> = {
        DRFT: 'Draft',
        NA: 'Not Applicable',
        PYIP: 'Payment Initiated',
        PAID: 'Paid',
        BREJ: 'Bank Rejected',
        PFAL: 'Payment Failed',
        REIS: 'Reissued',
    }
    return labels[status] || status
}

/**
 * Helper to get payout source label
 */
export function getPayoutSourceLabel(source: PayoutSource): string {
    const labels: Record<PayoutSource, string> = {
        RFND: 'Refund',
        SUSP: 'Suspense',
        CANC: 'Cancellation',
        NGEN: 'Neg. Endorsement',
        CLAI: 'Claim',
        COMM: 'Commission',
        REIN: 'Reinsurance',
        ACLO: 'Account Closure',
    }
    return labels[source] || source
}

/**
 * Helper to get approval status badge color classes
 */
export function getPayoutApprovalStatusColor(status: string) {
    const colors: Record<
        string,
        {
            bg: string
            text: string
            darkBg: string
            darkText: string
            dot: string
            darkDot: string
        }
    > = {
        DRFT: {
            bg: 'bg-slate-100',
            text: 'text-slate-700',
            darkBg: 'dark:bg-slate-900/30',
            darkText: 'dark:text-slate-400',
            dot: 'bg-slate-400',
            darkDot: 'dark:bg-slate-500',
        },
        APPR: {
            bg: 'bg-emerald-100',
            text: 'text-emerald-700',
            darkBg: 'dark:bg-emerald-900/30',
            darkText: 'dark:text-emerald-400',
            dot: 'bg-emerald-500',
            darkDot: 'dark:bg-emerald-400',
        },
        REJT: {
            bg: 'bg-rose-100',
            text: 'text-rose-700',
            darkBg: 'dark:bg-rose-900/30',
            darkText: 'dark:text-rose-400',
            dot: 'bg-rose-500',
            darkDot: 'dark:bg-rose-400',
        },
        ESCL: {
            bg: 'bg-orange-100',
            text: 'text-orange-700',
            darkBg: 'dark:bg-orange-900/30',
            darkText: 'dark:text-orange-400',
            dot: 'bg-orange-500',
            darkDot: 'dark:bg-orange-400',
        },
        HOLD: {
            bg: 'bg-yellow-100',
            text: 'text-yellow-700',
            darkBg: 'dark:bg-yellow-900/30',
            darkText: 'dark:text-yellow-400',
            dot: 'bg-yellow-500',
            darkDot: 'dark:bg-yellow-400',
        },
    }
    return colors[status] || colors.DRFT
}

/**
 * Helper to get payment status badge color classes
 */
export function getPayoutPaymentStatusColor(status: string) {
    const colors: Record<
        string,
        {
            bg: string
            text: string
            darkBg: string
            darkText: string
            dot: string
            darkDot: string
        }
    > = {
        DRFT: {
            bg: 'bg-slate-100',
            text: 'text-slate-700',
            darkBg: 'dark:bg-slate-900/30',
            darkText: 'dark:text-slate-400',
            dot: 'bg-slate-400',
            darkDot: 'dark:bg-slate-500',
        },
        NA: {
            bg: 'bg-gray-100',
            text: 'text-gray-600',
            darkBg: 'dark:bg-gray-900/30',
            darkText: 'dark:text-gray-400',
            dot: 'bg-gray-400',
            darkDot: 'dark:bg-gray-500',
        },
        PYIP: {
            bg: 'bg-purple-100',
            text: 'text-purple-700',
            darkBg: 'dark:bg-purple-900/30',
            darkText: 'dark:text-purple-400',
            dot: 'bg-purple-500',
            darkDot: 'dark:bg-purple-400',
        },
        PAID: {
            bg: 'bg-emerald-100',
            text: 'text-emerald-700',
            darkBg: 'dark:bg-emerald-900/30',
            darkText: 'dark:text-emerald-400',
            dot: 'bg-emerald-500',
            darkDot: 'dark:bg-emerald-400',
        },
        BREJ: {
            bg: 'bg-red-100',
            text: 'text-red-700',
            darkBg: 'dark:bg-red-900/30',
            darkText: 'dark:text-red-400',
            dot: 'bg-red-500',
            darkDot: 'dark:bg-red-400',
        },
        PFAL: {
            bg: 'bg-rose-100',
            text: 'text-rose-700',
            darkBg: 'dark:bg-rose-900/30',
            darkText: 'dark:text-rose-400',
            dot: 'bg-rose-500',
            darkDot: 'dark:bg-rose-400',
        },
        REIS: {
            bg: 'bg-amber-100',
            text: 'text-amber-700',
            darkBg: 'dark:bg-amber-900/30',
            darkText: 'dark:text-amber-400',
            dot: 'bg-amber-500',
            darkDot: 'dark:bg-amber-400',
        },
    }
    return colors[status] || colors.DRFT
}

// ===== Workflow Assignment & Action Types =====

/** Allowed action from workflow */
export interface PayoutAllowedAction {
    wfreqallowedactionid: number
    wfrequestflowid: number
    actioncode: string
    actionname: string
}

/** Response from assignment/action APIs */
export interface PayoutWorkflowResponse {
    payoutid: string
    approvalstatus?: PayoutApprovalStatus
    paymentstatus?: PayoutPaymentStatus
    wfrequestid: number | null
    allowedactions: PayoutAllowedAction[]
}

/** Assignment request parameters */
export interface PayoutAssignmentParams {
    /** Payout ID to assign */
    payoutId: string
    /** User making the assignment */
    userId: string
    /** User ID to assign to (empty string = release to pool) */
    assignToUserId: string
    /** Role code of the user being assigned to */
    assignToRoleCode: string
    /** Workflow request ID (required) */
    wfRequestId: number
}

/** Action request parameters */
export interface PayoutActionParams {
    /** Payout ID */
    payoutId: string
    /** User executing the action */
    userId: string
    /** Role code of the user */
    roleCode: string
    /** Action code (APPR, REJT, HOLD, etc.) */
    actionCode: string
    /** Workflow request ID (optional) */
    wfRequestId?: number
    /** Optional remarks/reason */
    remarks?: string
    /** Optional rejection reason */
    rejectionReason?: string
}

/**
 * Assign payout to a user or release to pool
 * Similar to NewBusiness saveWfAssignment
 *
 * @param params - Assignment parameters
 * @returns Assignment response with allowed actions
 */
export async function savePayoutAssignment(
    params: PayoutAssignmentParams
): Promise<PayoutWorkflowResponse[]> {
    try {
        // Validate required fields (assignToUserId can be empty string for pool release)
        if (
            !params.payoutId ||
            !params.userId ||
            params.assignToUserId === undefined ||
            !params.assignToRoleCode
        ) {
            const error = new Error(
                'Missing required fields for payout assignment'
            )
            logger.error('Payout', 'savePayoutAssignment validation failed', {
                payoutId: params.payoutId,
                userId: params.userId,
                assignToUserId: params.assignToUserId,
                assignToRoleCode: params.assignToRoleCode,
            })
            throw error
        }

        const requestBody = {
            userid: params.userId,
            assigntouserid: params.assignToUserId,
            assigntorolecode: params.assignToRoleCode,
            application: [
                {
                    refnotype: 'PAYOUT',
                    refno: params.payoutId,
                    wfrequestid: params.wfRequestId,
                },
            ],
            inforequired: {},
            param: {},
        }

        const response = await apiClient.post(
            API_ENDPOINTS.PAYOUTS.SAVE_ASSIGNMENT,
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
                throw new Error(errorMsg.value || 'Assignment failed')
            }
        }

        return []
    } catch (error) {
        logger.error('Payout', 'Failed to assign payout', error)
        throw error
    }
}

/**
 * Execute workflow action on a payout (approve, reject, hold, etc.)
 * Similar to NewBusiness referToUW
 *
 * @param params - Action parameters
 * @returns Action response with updated status and allowed actions
 */
export async function savePayoutAction(
    params: PayoutActionParams
): Promise<PayoutWorkflowResponse[]> {
    try {
        // Validate required fields
        if (!params.payoutId || !params.userId || !params.actionCode) {
            const error = new Error('Missing required fields for payout action')
            logger.error('Payout', 'savePayoutAction validation failed', {
                payoutId: params.payoutId,
                userId: params.userId,
                actionCode: params.actionCode,
            })
            throw error
        }

        const paramObj: Record<string, unknown> = {}
        if (params.remarks) {
            paramObj.remarks = params.remarks
        }
        if (params.rejectionReason) {
            paramObj.rejectionreason = params.rejectionReason
        }

        const requestBody = {
            processtypecode: 'PYOT', // Payout process type
            userid: params.userId,
            rolecode: params.roleCode || '',
            actioncode: params.actionCode,
            application: [
                {
                    refnotype: 'PAYOUT',
                    refno: params.payoutId,
                    wfrequestid: params.wfRequestId || null,
                },
            ],
            inforequired: {},
            param: paramObj,
        }

        const response = await apiClient.post(
            API_ENDPOINTS.PAYOUTS.SAVE_ACTION,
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
        logger.error('Payout', 'Failed to execute payout action', error)
        throw error
    }
}

/** Payout action codes for workflow */
export const PAYOUT_ACTION_CODES = {
    APPROVE: 'APPR',
    REJECT: 'REJT',
    HOLD: 'HOLD',
    RESUME: 'RSME',
    SEND_BACK: 'SNBK',
    REASSIGN: 'RESG',
    REFER_L1: 'REFL1',
    REFER_L2: 'REFL2',
    REFER_HO: 'REFHO',
    REFER_UW: 'REFUW',
    REFER_RI: 'REFRI',
    PROCEED: 'PRCD',
    ESCALATE: 'ESCL',
    RETURN_TO_POOL: 'RTPL',
    SUBMIT: 'SBMT',
    CANCEL: 'CNCL',
} as const

export type PayoutActionCode =
    (typeof PAYOUT_ACTION_CODES)[keyof typeof PAYOUT_ACTION_CODES]
