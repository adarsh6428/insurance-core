/**
 * Policy Types
 * Types for policy listing, details, and related operations
 */
import type { AccountingEntry } from './accounts.types'
import type { CustomerDetails } from './customer.types'
import type { EndorsementRequestItem } from './endorsement.types'
import type { Receipt } from './receipt.types'

// ===== Policy Status =====
export type PolicyStatus =
    | 'INFR' // Inforce - Active policy
    | 'LPSD' // Lapsed - Premium not paid
    | 'CNCL' // Cancelled
    | 'PASU' // Partially Surrendered
    | 'PDUP' // Paid-up
    | 'MATU' // Matured
    | 'SURR' // Surrendered
    | 'CLMD' // Claimed

// Policy status codes for API
export const POLICY_STATUS = {
    INFORCE: 'INFR',
    LAPSED: 'LPSD',
    CANCELLED: 'CNCL',
    PARTIALLY_SURRENDERED: 'PASU',
    PAID_UP: 'PDUP',
    MATURED: 'MATU',
    SURRENDERED: 'SURR',
    CLAIMED: 'CLMD',
} as const

// ===== Policy List Item =====
export interface PolicyListItem {
    policyid: string
    quotationid?: string
    productid: number
    productname?: string
    lob: string
    sublob: string
    lobname?: string
    sublobname?: string

    // Customer Info
    customerid?: string
    customerdetails?: CustomerDetails

    // Policy Details
    policystatus: PolicyStatus
    policystatusname?: string
    suminsured: number
    totalpremium: number

    // Dates
    issuancedate?: string
    riskcommencementdate?: string
    policystartdate?: string
    policyenddate?: string
    maturitydate?: string
    paidtodate?: string
    issuedate?: string
    inceptiondate?: string
    expirydate?: string

    // Identity
    userid?: string
    generatedfrom?: string

    // Agent/Broker
    agentcode?: string
    agentname?: string
    brokercode?: string
    brokername?: string

    // Metadata
    createddate?: string
    modifieddate?: string
    companycode?: string
    regcode?: string

    // Modal details (plan/rider breakdown from polmodaldetail)
    modaldetail?: PolicyModalDetail[]
}

// ===== Policy Detail =====
export interface PolicyDetail extends PolicyListItem {
    // Additional policy details
    applicationnumber?: string
    renewalnumber?: number
    previouspolicyid?: string

    // Premium Breakdown
    basepremium: number
    netpremium: number
    grosspremium: number
    servicetax?: number
    gst?: number
    stampduty?: number

    // Coverage Summary
    coveragecount?: number
    riskcount?: number

    // Payment Info
    paymentmode?: string
    paymentfrequency?: string
    nextpremiumdate?: string

    // Underwriting
    underwriter?: string
    uwdecision?: string
    uwremarks?: string

    // Risk Details (JSON from API)
    riskdetails?: PolicyRiskDetail[]

    // Coverage Details (matches backend policyinforesponse.coverages)
    coverages?: PolicyCoverage[]

    // Premium Schedule
    premiumschedule?: PremiumScheduleItem[]

    // Endorsement History — uses EndorsementRequestItem DTO from endorsement.types
    endorsementdetails?: EndorsementRequestItem[]

    // Claims
    claims?: PolicyClaim[]

    // Documents
    documents?: PolicyDocument[]

    // Receipts — uses Receipt DTO from receipt.types
    receipts?: Receipt[]

    // Payouts — uses PayoutItem DTO from banking service
    payouts?: PayoutItem[]

    // Funds (for linked Life products: ULIP, ILAP)
    funds?: PolicyFund[]

    // Fund Allocations (for linked Life products: ULIP, ILAP)
    fundallocations?: PolicyFundAllocation[]

    // Raw input data for dynamic sections
    inputdata?: Record<string, unknown>

    // Premium breakup JSON
    premiumbreakup?: Record<string, unknown>

    // Due premium items
    duepremium?: PremiumScheduleItem[]

    // Next premium items
    nextpremium?: PremiumScheduleItem[]

    // Modal details (plan/rider breakdown from polmodaldetail)
    modaldetail?: PolicyModalDetail[]

    // Modal point (input/output from polmodalpoint)
    modalpoint?: PolicyModalPoint

    // Accounting entries
    accounting?: AccountingEntry[]
    accountsentryids?: string[]

    // Quotation details (same shape as quotationinfo response)
    quotationdetails?: Record<string, unknown>
}

// ===== Policy Payout (from GetAllPolicyInfo PAYOUTS) =====
// Kept in shared types since PayoutItem in banking module can't be imported cross-module
export interface PayoutItem {
    [key: string]: unknown
    payoutid: string
    payoutsource?: string
    approvalstatus?: string
    paymentstatus?: string
    effectivedate?: string
    payoutamount?: number
    currencycode?: string
    companycode?: string
    referenceid?: Record<string, string>
    payeedetails?: {
        payeename?: string
        payeeid?: string
        [key: string]: unknown
    }
}

// ===== Risk Detail =====
export interface PolicyRiskDetail {
    riskid: string
    riskitemcode: string
    riskitemname: string
    risksequence: number
    suminsured: number
    premium: number

    // Location/Address (for property risks)
    address?: string
    city?: string
    state?: string
    pincode?: string

    // Additional risk info
    riskdata?: Record<string, unknown>
}

// ===== Coverage =====
// Matches backend polcoveragedto - coveragedetails is a JSON object
export interface PolicyCoverage {
    [key: string]: unknown // Index signature for Table compatibility
    polcoverageid: number
    productid?: number
    prodtype?: string
    coveragecode: string
    // Nested JSON objects from backend
    insureddetails?: Record<string, unknown>
    coveragedetails?: CoverageDetails
    claimdetails?: Record<string, unknown>
}

// Flattened coverage details from coveragedetails JSON
export interface CoverageDetails {
    [key: string]: unknown
    coveragename?: string
    coveragegroup?: string
    coveragetype?: string
    suminsured?: number
    premium?: number
    rate?: number
    effectivedate?: string
    expirydate?: string
    deductibletype?: string
    deductiblevalue?: number
    isactive?: boolean
}

// ===== Fund (for linked Life products: ULIP, ILAP) =====
export interface PolicyFund {
    [key: string]: unknown
    fundcode: string
    fundname: string
    nav: number
    units: number
    fundvalue: number
}

// ===== Modal Detail (plan/rider breakdown from polmodaldetail) =====
export interface PolicyModalDetail {
    [key: string]: unknown
    productid?: number
    prodtype?: string
    issuancedate?: string
    riskcommencementdate?: string
    pt?: number
    ppt?: number
    mode?: number
    sa?: number
    totalprem?: number
    currentsa?: number
    basepremium?: number
    loadingdetails?: string
    rate?: number
    status?: string
    iswaived?: boolean
    riderattachdate?: string
    claimstatus?: string
    metadata?: string
}

/** Get the base plan (prodtype=PRODUCT) from modaldetail, falling back to first entry */
export function getBasePlan(
    modaldetail?: PolicyModalDetail[]
): PolicyModalDetail | undefined {
    if (!modaldetail?.length) return undefined
    return modaldetail.find((m) => m.prodtype === 'PRODUCT') || modaldetail[0]
}

/** Coverage count: polcoverage rows if present, otherwise _FLAG=Y count from modalpoint */
export function getCoverageCount(policy: {
    coverages?: unknown[]
    modalpoint?: {
        inputparam?: Record<string, unknown>
        outputparam?: Record<string, unknown>
    }
}): number {
    if (policy.coverages?.length) return policy.coverages.length
    // Use inputparam — contains user-selected coverage _FLAG values
    const params = policy.modalpoint?.inputparam || {}
    let count = 0
    for (const [key, val] of Object.entries(params)) {
        if (!key.toUpperCase().endsWith('_FLAG')) continue
        const v = String(val ?? '').toUpperCase()
        if (v === 'Y' || v === 'YES') count++
    }
    return count
}

// ===== Modal Point (input/output from polmodalpoint) =====
export interface PolicyModalPoint {
    productid?: number
    prodtype?: string
    inputparam?: Record<string, unknown>
    outputparam?: Record<string, unknown>
}

// ===== Fund Allocation (for linked Life products: ULIP, ILAP) =====
export interface PolicyFundAllocation {
    [key: string]: unknown
    polfundallocationid: number
    fundcode: string
    fundname: string
    allocationpercentage: number
    fromeffectivedate: string
    toeffectivedate: string
}

// ===== Premium Schedule =====
export interface PremiumScheduleItem {
    [key: string]: unknown // Index signature for Table compatibility
    polpremiumid: number
    productid: number
    prodtype: string
    policyyear: number
    policymonth: number
    installmentno: number
    haspremiumchanged: boolean
    totalinstallmentpremium: number
    receivedpremium: number
    allocatedpremium: number
    deficitpremium: number
    duedate: string
    duestatus: string // DUE, UPCOMING, PAID, etc.
    premiumdetails?: Record<string, unknown>
    receiveddate?: string | null
}

// ===== Claim =====
export interface PolicyClaim {
    [key: string]: unknown // Index signature for Table compatibility
    claimid: string
    claimnumber: string
    claimtype?: string
    claimtypename?: string

    // Dates
    lossdate: string
    intimationdate: string

    // Amounts
    claimamount: number
    approvedamount?: number
    paidamount?: number

    // Status
    claimstatus: string
    claimstatusname?: string

    // Description
    lossdescription?: string
    losslocation?: string
}

// ===== Document =====
export interface PolicyDocument {
    documentid: string
    documenttype: string
    documenttypename?: string
    documentname: string
    filename: string
    filesize?: number
    mimetype?: string
    uploaddate: string
    uploadedby?: string
    documenturl?: string
}

// ===== API Request/Response Types =====
export interface PolicyListParams {
    pagenumber?: number
    pagesize?: number
    sortby?: string
    sortdirection?: 'ASC' | 'DESC'

    // Filters
    policystatus?: PolicyStatus
    lob?: string
    sublob?: string
    productid?: number
    fromdate?: string
    todate?: string
    search?: string
    agentcode?: string
    customerid?: string
    proposalid?: string
    quotationid?: string
}

export interface PolicyListResponse {
    data: PolicyListItem[]
    totalcount: number
    pagenumber: number
    pagesize: number
}

// ===== Policy Actions =====
export type PolicyAction =
    | 'VIEW'
    | 'RENEW'
    | 'ENDORSE'
    | 'CANCEL'
    | 'CLAIM'
    | 'DOWNLOAD'
    | 'PRINT'

export interface PolicyActionRequest {
    policyid: string
    action: PolicyAction
    remarks?: string
    effectivedate?: string
    additionaldata?: Record<string, unknown>
}

// ===== Renewal Request =====
export interface PolicyRenewalRequest {
    policyid: string
    renewaldate: string
    renewalterm?: number // in months
    premiumadjustment?: number
    remarks?: string
}

// ===== Cancellation Request =====
export interface PolicyCancellationRequest {
    policyid: string
    cancellationdate: string
    cancellationreason: string
    refundamount?: number
    remarks?: string
}

// ===== Endorsement Request =====
export interface PolicyEndorsementRequest {
    policyid: string
    endorsementtype: string
    effectivedate: string
    changes: Record<string, unknown>
    remarks?: string
}
