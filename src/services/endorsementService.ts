/**
 * Endorsement Service - API integration for endorsement operations
 */
import { API_ENDPOINTS } from '@/constants/api'
import { getProductsList } from '@/services/productService'
import { DEFAULT_SORT, type SortByRule } from '@/types/api.types'
import type {
    EndorsementRequestItem,
    EndorsementFilterParams,
    EndorsementWorkspaceFilters,
    EndorsementInfoRequired,
    EndorsementAssignmentParams,
    EndorsementActionParams,
    EndorsementWorkflowResponse,
    EndorsementTypeOption,
    IPolicyForEndorsement,
    ISubmitEndorsementParams,
    ISubmitEndorsementResponse,
} from '@/types/endorsement.types'
import { apiClient } from '@/utils/apiClient'
import { logger } from '@/utils/logger'

// Default info required for workspace listing
const DEFAULT_WORKSPACE_INFO: EndorsementInfoRequired = {
    ENDORSEMENTDETAILS: {},
    POLICYDETAILS: {},
    CUSTOMERDETAILS: { BASICDETAILS: {} },
    CALCOUTPUTVALUES: {},
    WORKFLOWDETAILS: {
        WFREQUESTMASTER: {},
        ALLOWEDACTIONS: {},
    },
}

// Default info required for detail view
const DEFAULT_DETAIL_INFO: EndorsementInfoRequired = {
    ENDORSEMENTDETAILS: {},
    POLICYDETAILS: {},
    WORKFLOWDETAILS: {
        WFREQUESTMASTER: {},
        ALLOWEDACTIONS: {},
    },
    AUDITDETAILS: {},
}

/**
 * Get all endorsements with filters
 */
export async function getAllEndorsements(
    filters: EndorsementFilterParams = {},
    infoRequired: EndorsementInfoRequired = DEFAULT_WORKSPACE_INFO,
    sortby: SortByRule[] = DEFAULT_SORT.ENDORSEMENT
): Promise<EndorsementRequestItem[]> {
    try {
        const filterparam: Record<string, unknown> = {}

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
        if (filters.endorsementid) {
            filterparam.endorsementid = filters.endorsementid
        }
        if (filters.policyid) {
            filterparam.policyid = filters.policyid
        }
        if (filters.assignedto) {
            filterparam.assignedto = filters.assignedto
        }
        if (filters.wfrequestid) {
            filterparam.wfrequestid = filters.wfrequestid
        }
        if (filters.lob) {
            filterparam.lob = filters.lob
        }
        if (filters.sublob) {
            filterparam.sublob = filters.sublob
        }
        if (filters.productid) {
            filterparam.productid = filters.productid
        }
        if (filters.STARTFROM !== undefined) {
            filterparam.STARTFROM = filters.STARTFROM
        }
        if (filters.NOOFRECORD !== undefined) {
            filterparam.NOOFRECORD = filters.NOOFRECORD
        }

        const response = await apiClient.post(
            API_ENDPOINTS.ENDORSEMENTS.GET_ALL,
            {
                filterparam,
                inforequired: infoRequired,
                sortby,
            }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = response.data.response
            return Array.isArray(data) ? data : [data]
        }

        return []
    } catch (error) {
        logger.error('Endorsement', 'Failed to fetch endorsements', error)
        return []
    }
}

/**
 * Get endorsement by ID
 */
export async function getEndorsementById(
    endorsementId: string,
    infoRequired: EndorsementInfoRequired = DEFAULT_DETAIL_INFO
): Promise<EndorsementRequestItem | null> {
    try {
        const response = await apiClient.post(
            API_ENDPOINTS.ENDORSEMENTS.GET_BY_ID,
            {
                endorsementid: endorsementId,
                inforequired: infoRequired,
            }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = response.data.response
            return Array.isArray(data) ? data[0] : data
        }

        return null
    } catch (error) {
        logger.error('Endorsement', 'Failed to fetch endorsement', error)
        return null
    }
}

/**
 * Get endorsements for pool (unassigned items)
 * Uses workflow parameters for proper filtering
 */
export async function getPoolEndorsements(
    wfrolecode: string,
    wfuserid: string
): Promise<EndorsementRequestItem[]> {
    return getWorkspaceEndorsements({
        usertype: 'wf',
        workspacefilter: 'pool',
        wfrolecode,
        wfuserid,
    })
}

/**
 * Get endorsements assigned to current user
 * Uses workflow parameters for proper filtering
 */
export async function getMyQueueEndorsements(
    wfrolecode: string,
    wfuserid: string
): Promise<EndorsementRequestItem[]> {
    return getWorkspaceEndorsements({
        usertype: 'wf',
        workspacefilter: 'mytasks',
        wfrolecode,
        wfuserid,
    })
}

/**
 * Get workspace endorsements with workflow filters
 */
export async function getWorkspaceEndorsements(
    filters: EndorsementWorkspaceFilters,
    infoRequired: EndorsementInfoRequired = DEFAULT_WORKSPACE_INFO,
    sortby: SortByRule[] = DEFAULT_SORT.ENDORSEMENT
): Promise<EndorsementRequestItem[]> {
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
        // Add endorsement type filter if provided
        if (filters.transactioncode) {
            filterparam.transactioncode = Array.isArray(filters.transactioncode)
                ? filters.transactioncode.join(',')
                : filters.transactioncode
        }

        const response = await apiClient.post(
            API_ENDPOINTS.ENDORSEMENTS.GET_ALL,
            {
                filterparam,
                inforequired: infoRequired,
                sortby,
            }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = response.data.response
            return Array.isArray(data) ? data : [data]
        }

        return []
    } catch (error) {
        logger.error(
            'Endorsement',
            'Failed to fetch workspace endorsements',
            error
        )
        return []
    }
}

/**
 * Assign endorsement to a user or release to pool
 *
 * @param params - Assignment parameters
 * @returns Assignment response with allowed actions
 */
export async function saveEndorsementAssignment(
    params: EndorsementAssignmentParams
): Promise<EndorsementWorkflowResponse[]> {
    try {
        // Validate required fields (assignToUserId can be empty string for pool release)
        if (
            !params.endorsementId ||
            !params.userId ||
            params.assignToUserId === undefined ||
            !params.assignToRoleCode
        ) {
            const error = new Error(
                'Missing required fields for endorsement assignment'
            )
            logger.error(
                'Endorsement',
                'saveEndorsementAssignment validation failed',
                {
                    endorsementId: params.endorsementId,
                    userId: params.userId,
                    assignToUserId: params.assignToUserId,
                    assignToRoleCode: params.assignToRoleCode,
                }
            )
            throw error
        }

        const requestBody = {
            processtypecode: params.processTypeCode || 'ENDR',
            userid: params.userId,
            assigntouserid: params.assignToUserId,
            assigntorolecode: params.assignToRoleCode,
            application: [
                {
                    refnotype: 'ENDORSEMENT',
                    refno: params.endorsementId,
                    wfrequestid: params.wfRequestId,
                },
            ],
            inforequired: {},
            param: {},
        }

        const response = await apiClient.post(
            API_ENDPOINTS.ENDORSEMENTS.SAVE_ASSIGNMENT,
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
        logger.error('Endorsement', 'Failed to assign endorsement', error)
        throw error
    }
}

/**
 * Execute workflow action on an endorsement (approve, reject, hold, etc.)
 *
 * @param params - Action parameters
 * @returns Action response with updated status and allowed actions
 */
export async function saveEndorsementAction(
    params: EndorsementActionParams
): Promise<EndorsementWorkflowResponse[]> {
    try {
        // Validate required fields
        if (!params.endorsementId || !params.userId || !params.actionCode) {
            const error = new Error(
                'Missing required fields for endorsement action'
            )
            logger.error(
                'Endorsement',
                'saveEndorsementAction validation failed',
                {
                    endorsementId: params.endorsementId,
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
        if (params.rejectionReason) {
            paramObj.rejectionreason = params.rejectionReason
        }
        if (params.nextAction) {
            paramObj.nextaction = params.nextAction
        }
        if (params.targetDate) {
            paramObj.targetdate = params.targetDate
        }

        const requestBody = {
            processtypecode: params.processTypeCode || 'ENDR',
            userid: params.userId,
            rolecode: params.roleCode || '',
            actioncode: params.actionCode,
            application: [
                {
                    refnotype: 'ENDORSEMENT',
                    refno: params.endorsementId,
                    wfrequestid: params.wfRequestId || null,
                },
            ],
            inforequired: {},
            param: paramObj,
        }

        const response = await apiClient.post(
            API_ENDPOINTS.ENDORSEMENTS.SAVE_ACTION,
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
            'Endorsement',
            'Failed to execute endorsement action',
            error
        )
        throw error
    }
}

/**
 * Get endorsement transaction types from TransactionMaster
 * Used to enrich endorsement list with transaction names
 */
export async function getEndorsementTransactionTypes(): Promise<
    EndorsementTypeOption[]
> {
    try {
        const response = await apiClient.post(
            API_ENDPOINTS.TRANSACTIONMASTER.GET_ALL,
            {
                filterparam: {
                    STATUS: 'CMPL',
                },
                inforequired: {
                    TRANSACTIONDETAILS: {},
                },
            }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = response.data.response
            const transactions = Array.isArray(data) ? data : [data]
            return transactions.map((t: Record<string, unknown>) => ({
                transactioncode: t.transactioncode as string,
                transactionname: t.transactionname as string,
                financialtype: (t.financialtype as string) || '',
            }))
        }

        return []
    } catch (error) {
        logger.error(
            'Endorsement',
            'Failed to fetch endorsement transaction types',
            error
        )
        return []
    }
}

/**
 * Get endorsement transaction types configured for a specific product
 * Uses GetProductTransactionConfig with PRODUCTTRANSACTIONMAPLIST
 */
export async function getProductEndorsementTypes(params: {
    productid: number
    lob: string
    sublob: string
    effectivedate?: string
}): Promise<EndorsementTypeOption[]> {
    try {
        const response = await apiClient.post(
            API_ENDPOINTS.PRODUCT_CONFIG.TRANSACTION.GET_CONFIG,
            {
                productid: params.productid,
                prodtype: 'PRODUCT',
                lob: params.lob,
                sublob: params.sublob,
                calcstep: 'TRANSACTION',
                effectivedate:
                    params.effectivedate ||
                    new Date().toISOString().split('T')[0],
                inforequired: {
                    PRODUCTTRANSACTIONMAPLIST: {},
                },
            }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = response.data.response
            const transactions = Array.isArray(data) ? data : [data]
            return transactions.map((t: Record<string, unknown>) => {
                // Parse metadata JSON for description
                let description = ''
                if (t.metadata) {
                    try {
                        const meta =
                            typeof t.metadata === 'string'
                                ? JSON.parse(t.metadata)
                                : t.metadata
                        description = (meta?.description as string) || ''
                    } catch {
                        // ignore parse errors
                    }
                }
                return {
                    transactioncode: t.transactioncode as string,
                    transactionname: t.transactionname as string,
                    financialtype: (t.financialtype as string) || '',
                    description,
                }
            })
        }

        return []
    } catch (error) {
        logger.error(
            'Endorsement',
            'Failed to fetch product endorsement types',
            error
        )
        return []
    }
}

/**
 * Get policies available for endorsement (filtered by user)
 * TODO: Replace with actual API endpoint when available
 */
export async function getPoliciesForEndorsement(
    userid: string,
    rolecode: string
): Promise<IPolicyForEndorsement[]> {
    try {
        const role = rolecode.toUpperCase()
        const ROLE_FILTER_KEY: Record<string, string> = {
            SALES: 'userid',
            CUST: 'customerid',
        }

        const filterparam: Record<string, unknown> = {
            policystatus: ['INFR'],
        }

        const filterKey = ROLE_FILTER_KEY[role]
        if (filterKey) {
            filterparam[filterKey] = [userid]
        }

        const [policyResponse, products] = await Promise.all([
            apiClient.post(API_ENDPOINTS.POLICIES.GET_ALL, {
                filterparam,
                inforequired: {
                    POLICYDETAILS: {},
                    CUSTOMERDETAILS: { BASICDETAILS: {} },
                },
            }),
            getProductsList(),
        ])

        if (
            policyResponse.data?.statusCode === 200 &&
            policyResponse.data?.response
        ) {
            const data = policyResponse.data.response
            const policies = Array.isArray(data) ? data : [data]
            // Build productid → productname map for O(1) lookup
            const productMap = new Map(
                products.map((pr) => [pr.productid, pr.productname])
            )
            return policies.map((p: Record<string, unknown>) => {
                const customer = p.customerdetails as
                    | { basicdetails?: { fullname?: string } }
                    | undefined
                return {
                    policyId: p.policyid as string,
                    policyNo: (p.policynumber || p.policyid) as string,
                    productId: p.productid as number,
                    productName: productMap.get(p.productid as number) || '',
                    lob: p.lob as string,
                    sublob: p.sublob as string,
                    proposerName:
                        customer?.basicdetails?.fullname ||
                        (p.customerid as string) ||
                        '-',
                    policystatus: (p.policystatus as string) || '',
                    effectivedate:
                        ((p.effectivedate ||
                            p.policystartdate ||
                            p.inceptiondate) as string) || '',
                    policyenddate:
                        ((p.policyenddate || p.expirydate) as string) || '',
                    suminsured:
                        Number(p.suminsured) || Number(p.sumassured) || 0,
                    totalpremium:
                        Number(p.totalpremium) || Number(p.grosspremium) || 0,
                    agentname:
                        ((p.agentname || p.intermediaryname) as string) || '',
                    issuancedate:
                        ((p.issuancedate || p.issuedate) as string) || '',
                }
            })
        }

        return []
    } catch (error) {
        logger.error(
            'Endorsement',
            'Failed to fetch policies for endorsement',
            error
        )
        return []
    }
}

/**
 * Get endorsement types (transaction codes) available for a policy's product
 * Calls GetProductTransactionConfig with PRODUCTTRANSACTIONMAPLIST
 */
export async function getPolicyEndorsementTypes(params: {
    productid: number
    lob: string
    sublob: string
    effectivedate?: string
}): Promise<EndorsementTypeOption[]> {
    return getProductEndorsementTypes(params)
}

/**
 * Check endorsement eligibility via SubmitEndorsement with onlyeligibilitycheck=true
 * Uses suppressToast so caller can show feedbackModal with all error details
 */
export async function checkEndorsementEligibility(
    params: Omit<ISubmitEndorsementParams, 'onlyeligibilitycheck' | 'request'>
): Promise<ISubmitEndorsementResponse> {
    const response = await apiClient.post(
        API_ENDPOINTS.ENDORSEMENTS.SUBMIT,
        {
            ...params,
            onlyeligibilitycheck: true,
            request: {},
        },
        { suppressToast: true }
    )

    return response.data?.response ?? { iseligible: true }
}

/**
 * Submit endorsement via SubmitEndorsement with onlyeligibilitycheck=false
 * Uses suppressToast so caller can show feedbackModal with all error details
 */
export async function submitEndorsement(
    params: ISubmitEndorsementParams
): Promise<ISubmitEndorsementResponse> {
    const response = await apiClient.post(
        API_ENDPOINTS.ENDORSEMENTS.SUBMIT,
        {
            ...params,
            onlyeligibilitycheck: false,
        },
        { suppressToast: true }
    )

    return response.data?.response ?? {}
}

export interface IExecuteEndorsementParams {
    endorsementid: string
    effectivedate: string
    lob: string
    sublob: string
    transactioncode: string
    companycode?: string
    param?: Record<string, unknown>
}

export interface IExecuteEndorsementResponse {
    endorsementid: string
    executionstatus: boolean
}

/**
 * Execute an approved endorsement (OPS post-UW-approval completion)
 */
export async function executeEndorsement(
    params: IExecuteEndorsementParams
): Promise<IExecuteEndorsementResponse> {
    const response = await apiClient.post(API_ENDPOINTS.ENDORSEMENTS.EXECUTE, {
        ...params,
        param: params.param ?? {},
    })

    const data = response.data
    if (data?.statusCode === 200 && data?.response) {
        return Array.isArray(data.response) ? data.response[0] : data.response
    }

    if (data?.message?.length > 0) {
        const errorMsg = data.message.find(
            (m: { type: string }) => m.type === 'ERROR'
        )
        if (errorMsg) {
            throw new Error(errorMsg.value || 'Failed to execute endorsement')
        }
    }

    throw new Error('Failed to execute endorsement')
}
