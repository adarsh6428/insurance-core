/**
 * Policy Service - API integration for policy operations
 * Handles policy listing, details, renewals, endorsements, and cancellations
 */
import { apiClient } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { logger } from '@/utils/logger'
import { DEFAULT_SORT, type SortByRule } from '@/types/api.types'
import { isFundLinkedSubLob } from '@/constants/lobConstants'
import type {
    PolicyStatus,
    PolicyListItem,
    PolicyDetail,
    PolicyListParams,
    PolicyRenewalRequest,
    PolicyCancellationRequest,
    PolicyEndorsementRequest,
    PolicyDocument,
    PolicyClaim,
    PremiumScheduleItem,
    PolicyCoverage,
    PolicyFund,
    PolicyFundAllocation,
    PayoutItem,
    PolicyModalDetail,
    PolicyModalPoint,
} from '@/types/policy.types'

// Re-export types for convenience
export type {
    PolicyStatus,
    PolicyListItem,
    PolicyDetail,
    PolicyListParams,
    PolicyRenewalRequest,
    PolicyCancellationRequest,
    PolicyEndorsementRequest,
    PolicyDocument,
    PolicyClaim,
    PremiumScheduleItem,
    PolicyCoverage,
    PolicyFund,
    PolicyFundAllocation,
    PayoutItem,
    PolicyModalDetail,
    PolicyModalPoint,
}

// ===== Info Required Types =====
// Keys must match backend PolicyService.GetAllPolicyInfoAsync
export interface PolicyInfoRequired {
    POLICYDETAILS?: Record<string, unknown>
    QUOTATIONDETAILS?: Record<string, unknown>
    PROPOSALDETAILS?: Record<string, unknown>
    CUSTOMERDETAILS?: {
        BASICDETAILS?: Record<string, never>
        COMMUNICATIONDETAILS?: Record<string, never>
        ADDRESSDETAILS?: Record<string, never>
        BANKDETAILS?: Record<string, never>
    }
    ROLES?: Record<string, unknown>
    RECEIPTS?: Record<string, unknown>
    PREMIUMBREAKUP?: Record<string, unknown>
    PREMIUMSCHEDULE?: Record<string, unknown>
    DUEPREMIUM?: Record<string, unknown>
    NEXTPREMIUM?: Record<string, unknown>
    ENDORSEMENTSERVICES?: Record<string, unknown>
    COVERAGES?: Record<string, unknown>
    FUNDS?: Record<string, unknown> // For ULIP/ILAP policies only
    FUNDALLOCATIONS?: Record<string, unknown> // For ULIP/ILAP policies only
    PAYOUTS?: Record<string, unknown>
    POLICYBASEINPUTOUTPUT?: Record<string, unknown>
    MODALDETAIL?: Record<string, unknown>
    MODALPOINT?: Record<string, unknown>
    ACCOUNTING?: Record<string, unknown>
}

// Default info for listing
const DEFAULT_LIST_INFO: PolicyInfoRequired = {
    POLICYDETAILS: {},
    CUSTOMERDETAILS: { BASICDETAILS: {} },
    MODALDETAIL: {},
}

// Base detail info (always requested)
const BASE_POLICY_INFO: PolicyInfoRequired = {
    POLICYDETAILS: {},
    CUSTOMERDETAILS: {
        BASICDETAILS: {},
        COMMUNICATIONDETAILS: {},
        ADDRESSDETAILS: {},
        BANKDETAILS: {},
    },
    COVERAGES: {},
    PREMIUMSCHEDULE: {},
    PREMIUMBREAKUP: {},
    ENDORSEMENTSERVICES: {},
    RECEIPTS: {},
    PAYOUTS: {},
    MODALDETAIL: {},
    MODALPOINT: {},
    ACCOUNTING: {},
    QUOTATIONDETAILS: {},
}

/**
 * Build infoRequired based on sublob — FUNDS/FUNDALLOCATIONS only for fund-linked LOBs (ULIP, ILAP)
 */
export function buildPolicyInfoRequired(sublob?: string): PolicyInfoRequired {
    const info: PolicyInfoRequired = { ...BASE_POLICY_INFO }
    if (isFundLinkedSubLob(sublob)) {
        info.FUNDS = {}
        info.FUNDALLOCATIONS = {}
    }
    return info
}

// ===== API Functions =====

/**
 * Get all policies with filters
 */
export async function getAllPolicies(
    params: PolicyListParams = {},
    infoRequired: PolicyInfoRequired = DEFAULT_LIST_INFO,
    sortby: SortByRule[] = DEFAULT_SORT.POLICY
): Promise<{ data: PolicyListItem[]; totalcount: number }> {
    try {
        const filterparam: Record<string, unknown> = {}

        if (params.policystatus) filterparam.policystatus = params.policystatus
        if (params.lob) filterparam.lob = params.lob
        if (params.sublob) filterparam.sublob = params.sublob
        if (params.productid) filterparam.productid = params.productid
        if (params.fromdate) filterparam.FROMDATE = params.fromdate
        if (params.todate) filterparam.TODATE = params.todate
        if (params.search) filterparam.policyid = params.search
        if (params.agentcode) filterparam.agentcode = params.agentcode
        if (params.customerid) filterparam.customerid = params.customerid
        if (params.proposalid) filterparam.proposalid = params.proposalid
        if (params.quotationid) filterparam.quotationid = params.quotationid
        // pastransaction uses STARTFROM/NOOFRECORD instead of pagenumber/pagesize
        if (params.pagenumber && params.pagesize) {
            filterparam.STARTFROM = (params.pagenumber - 1) * params.pagesize
            filterparam.NOOFRECORD = params.pagesize
        } else if (params.pagesize) {
            filterparam.STARTFROM = 0
            filterparam.NOOFRECORD = params.pagesize
        }
        if (params.sortby) filterparam.sortby = params.sortby
        if (params.sortdirection)
            filterparam.sortdirection = params.sortdirection

        const response = await apiClient.post(API_ENDPOINTS.POLICIES.GET_ALL, {
            filterparam,
            inforequired: infoRequired,
            sortby,
        })

        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = response.data.response
            if (Array.isArray(data)) {
                return { data, totalcount: data.length }
            }
            if (data.data && Array.isArray(data.data)) {
                return {
                    data: data.data,
                    totalcount: data.totalcount || data.data.length,
                }
            }
            return { data: [data], totalcount: 1 }
        }

        return { data: [], totalcount: 0 }
    } catch (error) {
        logger.error('PolicyService', 'Failed to fetch policies', error)
        return { data: [], totalcount: 0 }
    }
}

/**
 * Get policy by ID with full details
 */
export async function getPolicyById(
    policyId: string,
    infoRequired: PolicyInfoRequired = BASE_POLICY_INFO
): Promise<PolicyDetail | null> {
    try {
        const response = await apiClient.post(
            API_ENDPOINTS.POLICIES.GET_BY_ID,
            {
                policyid: policyId,
                inforequired: infoRequired,
            }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = response.data.response
            return Array.isArray(data) ? data[0] : data
        }

        return null
    } catch (error) {
        logger.error('PolicyService', 'Failed to fetch policy', error)
        return null
    }
}

/**
 * Get policy documents
 */
export async function getPolicyDocuments(
    policyId: string
): Promise<PolicyDocument[]> {
    try {
        const response = await apiClient.post(
            API_ENDPOINTS.POLICIES.GET_DOCUMENTS,
            {
                policyid: policyId,
            }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = response.data.response
            return Array.isArray(data) ? data : [data]
        }

        return []
    } catch (error) {
        logger.error('PolicyService', 'Failed to fetch policy documents', error)
        return []
    }
}

/**
 * Get policy endorsements
 */
export async function getPolicyEndorsements(
    policyId: string
): Promise<EndorsementItem[]> {
    try {
        const response = await apiClient.post(
            API_ENDPOINTS.POLICIES.GET_ENDORSEMENTS,
            {
                policyid: policyId,
            }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = response.data.response
            return Array.isArray(data) ? data : [data]
        }

        return []
    } catch (error) {
        logger.error(
            'PolicyService',
            'Failed to fetch policy endorsements',
            error
        )
        return []
    }
}

/**
 * Get policy claims
 */
export async function getPolicyClaims(
    policyId: string
): Promise<PolicyClaim[]> {
    try {
        const response = await apiClient.post(
            API_ENDPOINTS.POLICIES.GET_CLAIMS,
            {
                policyid: policyId,
            }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = response.data.response
            return Array.isArray(data) ? data : [data]
        }

        return []
    } catch (error) {
        logger.error('PolicyService', 'Failed to fetch policy claims', error)
        return []
    }
}

/**
 * Get premium schedule
 */
export async function getPremiumSchedule(
    policyId: string
): Promise<PremiumScheduleItem[]> {
    try {
        const response = await apiClient.post(
            API_ENDPOINTS.POLICIES.GET_PREMIUM_SCHEDULE,
            {
                policyid: policyId,
            }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = response.data.response
            return Array.isArray(data) ? data : [data]
        }

        return []
    } catch (error) {
        logger.error('PolicyService', 'Failed to fetch premium schedule', error)
        return []
    }
}

/**
 * Renew policy
 */
export async function renewPolicy(
    request: PolicyRenewalRequest
): Promise<{ quotationid: string } | null> {
    try {
        const response = await apiClient.post(
            API_ENDPOINTS.POLICIES.RENEW,
            request
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response
        }

        return null
    } catch (error) {
        logger.error('PolicyService', 'Failed to renew policy', error)
        throw error
    }
}

/**
 * Cancel policy
 */
export async function cancelPolicy(
    request: PolicyCancellationRequest
): Promise<boolean> {
    try {
        const response = await apiClient.post(
            API_ENDPOINTS.POLICIES.CANCEL,
            request
        )
        return response.data?.statusCode === 200
    } catch (error) {
        logger.error('PolicyService', 'Failed to cancel policy', error)
        throw error
    }
}

/**
 * Endorse policy
 */
export async function endorsePolicy(
    request: PolicyEndorsementRequest
): Promise<{ endorsementid: string } | null> {
    try {
        const response = await apiClient.post(
            API_ENDPOINTS.POLICIES.ENDORSE,
            request
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response
        }

        return null
    } catch (error) {
        logger.error('PolicyService', 'Failed to endorse policy', error)
        throw error
    }
}

/**
 * Download policy document
 */
export async function downloadPolicy(policyId: string): Promise<Blob | null> {
    try {
        const response = await apiClient.post(
            API_ENDPOINTS.POLICIES.DOWNLOAD,
            { policyid: policyId },
            { responseType: 'blob' }
        )

        if (response.data) {
            return response.data
        }

        return null
    } catch (error) {
        logger.error('PolicyService', 'Failed to download policy', error)
        throw error
    }
}

// ===== Helper Functions =====

/**
 * Get policy status label
 */
export function getPolicyStatusLabel(status: PolicyStatus): string {
    const labels: Record<PolicyStatus, string> = {
        INFR: 'Inforce',
        LPSD: 'Lapsed',
        CNCL: 'Cancelled',
        PASU: 'Partially Surrendered',
        PDUP: 'Paid-up',
        MATU: 'Matured',
        SURR: 'Surrendered',
        CLMD: 'Claimed',
    }
    return labels[status] || status
}

/**
 * Get policy status color classes
 */
export function getPolicyStatusColor(status: PolicyStatus): {
    bg: string
    text: string
    darkBg: string
    darkText: string
} {
    const colors: Record<
        PolicyStatus,
        { bg: string; text: string; darkBg: string; darkText: string }
    > = {
        INFR: {
            bg: 'bg-emerald-100',
            text: 'text-emerald-700',
            darkBg: 'dark:bg-emerald-900/30',
            darkText: 'dark:text-emerald-400',
        },
        LPSD: {
            bg: 'bg-amber-100',
            text: 'text-amber-700',
            darkBg: 'dark:bg-amber-900/30',
            darkText: 'dark:text-amber-400',
        },
        CNCL: {
            bg: 'bg-rose-100',
            text: 'text-rose-700',
            darkBg: 'dark:bg-rose-900/30',
            darkText: 'dark:text-rose-400',
        },
        PASU: {
            bg: 'bg-orange-100',
            text: 'text-orange-700',
            darkBg: 'dark:bg-orange-900/30',
            darkText: 'dark:text-orange-400',
        },
        PDUP: {
            bg: 'bg-blue-100',
            text: 'text-blue-700',
            darkBg: 'dark:bg-blue-900/30',
            darkText: 'dark:text-blue-400',
        },
        MATU: {
            bg: 'bg-purple-100',
            text: 'text-purple-700',
            darkBg: 'dark:bg-purple-900/30',
            darkText: 'dark:text-purple-400',
        },
        SURR: {
            bg: 'bg-slate-100',
            text: 'text-slate-700',
            darkBg: 'dark:bg-slate-900/30',
            darkText: 'dark:text-slate-400',
        },
        CLMD: {
            bg: 'bg-cyan-100',
            text: 'text-cyan-700',
            darkBg: 'dark:bg-cyan-900/30',
            darkText: 'dark:text-cyan-400',
        },
    }
    return colors[status] || colors.INFR
}

/**
 * Check if policy is active (can perform actions)
 */
export function isPolicyActive(status: PolicyStatus): boolean {
    return status === 'INFR'
}

/**
 * Check if policy can be renewed
 */
export function canRenewPolicy(status: PolicyStatus): boolean {
    return ['INFR', 'LPSD'].includes(status)
}

/**
 * Check if policy can be endorsed
 */
export function canEndorsePolicy(status: PolicyStatus): boolean {
    return status === 'INFR'
}

/**
 * Check if policy can be cancelled
 */
export function canCancelPolicy(status: PolicyStatus): boolean {
    return status === 'INFR'
}

// ===== Dummy Data for Development =====

export const DUMMY_POLICIES: PolicyListItem[] = [
    {
        policyid: 'POL-2025-000001',
        policynumber: 'FIRE/SFSP/2025/000001',
        productid: 40001,
        productname: 'Standard Fire & Special Perils',
        lob: 'FIRE',
        sublob: 'SFSP',
        lobname: 'Fire',
        sublobname: 'Standard Fire & Special Perils',
        customerid: 'CUST00011001',
        customerdetails: {
            customerid: 'CUST00011001',
            basicdetails: {
                fullname: 'Apex Industries Pvt Ltd',
                customertype: 'Customer',
            },
        },
        policystatus: 'INFR',
        policystatusname: 'Inforce',
        suminsured: 50000000,
        totalpremium: 125000,
        inceptiondate: '2025-01-01',
        expirydate: '2026-01-01',
        issuedate: '2024-12-28',
        agentcode: 'AGNT001',
        agentname: 'Priya Sharma',
        createddate: '2024-12-28T10:30:00Z',
    },
    {
        policyid: 'POL-2025-000002',
        policynumber: 'ENGR/CAR/2025/000002',
        productid: 40002,
        productname: 'Contractors All Risk',
        lob: 'ENGR',
        sublob: 'CAR',
        lobname: 'Engineering',
        sublobname: 'Contractors All Risk',
        customerid: 'CUST00011002',
        customerdetails: {
            customerid: 'CUST00011002',
            basicdetails: {
                fullname: 'BuildRight Construction',
                customertype: 'Customer',
            },
        },
        policystatus: 'INFR',
        policystatusname: 'Inforce',
        suminsured: 100000000,
        totalpremium: 450000,
        inceptiondate: '2025-01-15',
        expirydate: '2027-01-15',
        issuedate: '2025-01-10',
        agentcode: 'AGNT002',
        agentname: 'Rahul Verma',
        createddate: '2025-01-10T14:20:00Z',
    },
    {
        policyid: 'POL-2024-000345',
        policynumber: 'FIRE/CPIP/2024/000345',
        productid: 40003,
        productname: 'Commercial Package Insurance',
        lob: 'FIRE',
        sublob: 'CPIP',
        lobname: 'Fire',
        sublobname: 'Commercial Package Insurance',
        customerid: 'CUST00011003',
        customerdetails: {
            customerid: 'CUST00011003',
            basicdetails: {
                fullname: 'Metro Retail Chain',
                customertype: 'Customer',
            },
        },
        policystatus: 'LPSD',
        policystatusname: 'Lapsed',
        suminsured: 25000000,
        totalpremium: 75000,
        inceptiondate: '2024-06-01',
        expirydate: '2025-06-01',
        issuedate: '2024-05-28',
        agentcode: 'AGNT003',
        agentname: 'Anita Gupta',
        createddate: '2024-05-28T09:15:00Z',
    },
    {
        policyid: 'POL-2024-000567',
        policynumber: 'MARN/HULL/2024/000567',
        productid: 40010,
        productname: 'Marine Hull Insurance',
        lob: 'MARN',
        sublob: 'HULL',
        lobname: 'Marine',
        sublobname: 'Hull Insurance',
        customerid: 'CUST00011004',
        customerdetails: {
            customerid: 'CUST00011004',
            basicdetails: {
                fullname: 'Ocean Shipping Co',
                customertype: 'Customer',
            },
        },
        policystatus: 'CNCL',
        policystatusname: 'Cancelled',
        suminsured: 200000000,
        totalpremium: 850000,
        inceptiondate: '2024-03-01',
        expirydate: '2025-03-01',
        issuedate: '2024-02-25',
        agentcode: 'AGNT001',
        agentname: 'Priya Sharma',
        createddate: '2024-02-25T11:45:00Z',
    },
]
