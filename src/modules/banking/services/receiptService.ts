/**
 * Receipt Service - PAS Transaction API integration
 * Handles all receipt-related API calls
 */
import { API_ENDPOINTS } from '@/constants/api'
import type {
    Receipt,
    InstrumentDetails,
    GetAllReceiptsRequest,
    GetReceiptRequest,
    GetAllReceiptsResponse,
    GetReceiptResponse,
    ReceiptFilterParams,
    ReceiptInfoRequired,
    GetDueReferencesRequest,
    GetDueReferencesResponse,
    DueReference,
    DueReferenceType,
    MapReceiptReferencesRequest,
    MapReceiptReferencesResponse,
    SortByRule,
} from '@/types/receipt.types'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { logger } from '@/utils/logger'

/**
 * Default info required for list view
 */
const DEFAULT_LIST_INFO: ReceiptInfoRequired = {
    RECEIPTDETAILS: {},
    INSTRUMENTDETAILS: {},
    PAYERDETAILS: {},
}

/**
 * Default info required for detail view
 */
const DEFAULT_DETAIL_INFO: ReceiptInfoRequired = {
    RECEIPTDETAILS: {},
    INSTRUMENTDETAILS: {},
    PAYERDETAILS: {},
    RECEIPTMAPPING: {},
    STATEMENT: {},
}

/**
 * Default sort - newest receipts first
 */
const DEFAULT_SORT: SortByRule[] = [{ field: 'receiptid', descending: true }]

/**
 * Get all receipts with filtering and pagination
 */
export async function getAllReceipts(
    filters: ReceiptFilterParams,
    infoRequired: ReceiptInfoRequired = DEFAULT_LIST_INFO,
    sortby: SortByRule[] = DEFAULT_SORT
): Promise<Receipt[]> {
    try {
        const request: GetAllReceiptsRequest = {
            filterparam: filters,
            inforequired: infoRequired,
            sortby,
        }

        const response = await apiClient.post<GetAllReceiptsResponse>(
            API_ENDPOINTS.RECEIPTS.GET_ALL,
            request
        )

        if (response.data.statusCode === 200 && response.data.response) {
            return response.data.response
        }

        return []
    } catch (error) {
        logger.error('Receipt', 'Failed to fetch receipts', error)
        return []
    }
}

/**
 * Get single receipt by ID
 */
export async function getReceiptById(
    receiptId: string,
    infoRequired: ReceiptInfoRequired = DEFAULT_DETAIL_INFO
): Promise<Receipt | null> {
    try {
        const request: GetReceiptRequest = {
            receiptid: receiptId,
            inforequired: infoRequired,
        }

        const response = await apiClient.post<GetReceiptResponse>(
            API_ENDPOINTS.RECEIPTS.GET_BY_ID,
            request
        )

        if (response.data.statusCode === 200 && response.data.response) {
            return response.data.response
        }

        return null
    } catch (error) {
        logger.error('Receipt', 'Failed to fetch receipt by ID', error)
        return null
    }
}

/** Date filter for statement */
export interface StatementDateFilter {
    fromDate?: string
    toDate?: string
}

/**
 * Get receipt statement with optional date filter
 */
export async function getReceiptStatement(
    receiptId: string,
    dateFilter?: StatementDateFilter
): Promise<Receipt['statement']> {
    try {
        const request: GetReceiptRequest = {
            receiptid: receiptId,
            ...(dateFilter?.fromDate || dateFilter?.toDate
                ? {
                      filterparam: {
                          ...(dateFilter.fromDate && {
                              STATEMENTFROMDATE: dateFilter.fromDate,
                          }),
                          ...(dateFilter.toDate && {
                              STATEMENTTODATE: dateFilter.toDate,
                          }),
                      },
                  }
                : {}),
            inforequired: { STATEMENT: {} },
        }

        const response = await apiClient.post<GetReceiptResponse>(
            API_ENDPOINTS.RECEIPTS.GET_BY_ID,
            request
        )

        if (
            response.data.statusCode === 200 &&
            response.data.response?.statement
        ) {
            return response.data.response.statement
        }

        return { openingbalance: 0, closingbalance: 0, entries: [] }
    } catch (error) {
        logger.error('Receipt', 'Failed to fetch receipt statement', error)
        return { openingbalance: 0, closingbalance: 0, entries: [] }
    }
}

/**
 * Get receipts by status
 */
export async function getReceiptsByStatus(
    status: ReceiptFilterParams['status'],
    pagination?: { startFrom?: number; recordCount?: number }
): Promise<Receipt[]> {
    return getAllReceipts({
        status,
        STARTFROM: pagination?.startFrom ?? 0,
        NOOFRECORD: pagination?.recordCount ?? 50,
    })
}

/**
 * Get receipts by date range
 */
export async function getReceiptsByDateRange(
    fromDate: string,
    toDate: string,
    additionalFilters?: Partial<ReceiptFilterParams>
): Promise<Receipt[]> {
    return getAllReceipts({
        fromdate: fromDate,
        todate: toDate,
        ...additionalFilters,
    })
}

/**
 * Get receipts by payer
 */
export async function getReceiptsByPayer(
    payerId: string,
    payerType?: ReceiptFilterParams['payertype']
): Promise<Receipt[]> {
    return getAllReceipts({
        payerid: payerId,
        ...(payerType && { payertype: payerType }),
    })
}

/**
 * Get receipts with minimum balance
 */
export async function getReceiptsWithBalance(
    minBalance: number = 0
): Promise<Receipt[]> {
    return getAllReceipts({
        minbalance: minBalance,
    })
}

/**
 * Search receipts by reference (policy/proposal/endorsement)
 */
export async function searchReceiptsByReference(
    referenceType: 'policy' | 'proposal' | 'endorsement',
    referenceId: string
): Promise<Receipt[]> {
    const filterKey = {
        policy: 'policyid',
        proposal: 'proposalid',
        endorsement: 'endorsementid',
    }[referenceType] as keyof ReceiptFilterParams

    return getAllReceipts({
        [filterKey]: referenceId,
    } as ReceiptFilterParams)
}

/**
 * Format receipt status for display
 */
export function getReceiptStatusLabel(status: string): string {
    const statusLabels: Record<string, string> = {
        SUBM: 'Submitted',
        ACPT: 'Accepted',
        DEPS: 'Deposited',
        RLSD: 'Realised',
        BNCD: 'Bounced',
        CNCL: 'Cancelled',
        REJT: 'Rejected',
        REIS: 'Reissued',
    }
    return statusLabels[status] ?? status
}

/**
 * Format instrument type for display
 */
export function getInstrumentLabel(instrument: string): string {
    const instrumentLabels: Record<string, string> = {
        CASH: 'Cash',
        CHEQ: 'Cheque',
        DD: 'Demand Draft',
        NEFT: 'NEFT',
        EFTP: 'EFTP',
        PYGT: 'Payment Gateway',
        CHDP: 'Cash Deposit',
        BKGT: 'Bank Guarantee',
        CRLN: 'Credit Line',
    }
    return instrumentLabels[instrument] ?? instrument
}

/**
 * Format payer type for display
 */
export function getPayerTypeLabel(payerType: string): string {
    const payerTypeLabels: Record<string, string> = {
        CUST: 'Customer',
        AGNT: 'Agent',
        REIN: 'Reinsurer',
        OTHR: 'Others',
    }
    return payerTypeLabels[payerType] ?? payerType
}

/**
 * Get status color for styling
 */
export function getReceiptStatusColor(status: string): {
    bg: string
    text: string
    darkBg: string
    darkText: string
} {
    const colors: Record<
        string,
        { bg: string; text: string; darkBg: string; darkText: string }
    > = {
        SUBM: {
            bg: 'bg-blue-100',
            text: 'text-blue-700',
            darkBg: 'dark:bg-blue-900',
            darkText: 'dark:text-blue-300',
        },
        ACPT: {
            bg: 'bg-cyan-100',
            text: 'text-cyan-700',
            darkBg: 'dark:bg-cyan-900',
            darkText: 'dark:text-cyan-300',
        },
        DEPS: {
            bg: 'bg-amber-100',
            text: 'text-amber-700',
            darkBg: 'dark:bg-amber-900',
            darkText: 'dark:text-amber-300',
        },
        RLSD: {
            bg: 'bg-emerald-100',
            text: 'text-emerald-700',
            darkBg: 'dark:bg-emerald-900',
            darkText: 'dark:text-emerald-300',
        },
        BNCD: {
            bg: 'bg-red-100',
            text: 'text-red-700',
            darkBg: 'dark:bg-red-900',
            darkText: 'dark:text-red-300',
        },
        CNCL: {
            bg: 'bg-gray-100',
            text: 'text-gray-700',
            darkBg: 'dark:bg-gray-800',
            darkText: 'dark:text-gray-300',
        },
        REJT: {
            bg: 'bg-rose-100',
            text: 'text-rose-700',
            darkBg: 'dark:bg-rose-900',
            darkText: 'dark:text-rose-300',
        },
        REIS: {
            bg: 'bg-purple-100',
            text: 'text-purple-700',
            darkBg: 'dark:bg-purple-900',
            darkText: 'dark:text-purple-300',
        },
        REVR: {
            bg: 'bg-violet-100',
            text: 'text-violet-700',
            darkBg: 'dark:bg-violet-900',
            darkText: 'dark:text-violet-300',
        },
    }
    return (
        colors[status] ?? {
            bg: 'bg-gray-100',
            text: 'text-gray-700',
            darkBg: 'dark:bg-gray-800',
            darkText: 'dark:text-gray-300',
        }
    )
}

/**
 * Get due references for receipt mapping
 * Returns policies, proposals, endorsements with due amounts for a given payer
 */
export async function getDueReferencesForReceipt(
    payerId: string,
    referenceTypes: DueReferenceType[] = ['PROPOSAL', 'POLICY'],
    payerType?: string
): Promise<DueReference[]> {
    // Build inforequired based on requested reference types
    // We map specific purpose codes to general reference categories for this API
    const inforequired: GetDueReferencesRequest['inforequired'] = {}

    const typeMap: Record<string, string> = {
        NWBS: 'PROPOSAL',
        RNWL: 'POLICY',
        REIN: 'POLICY',
        ORPH: 'POLICY',
        ENDR: 'ENDORSEMENT',
        BKGT: 'BANKGUARANTEE',
        CRLN: 'CREDITLINE',
        CHDP: 'CASHDEPOSIT',
        // Fallbacks
        PROPOSAL: 'PROPOSAL',
        POLICY: 'POLICY',
        ENDORSEMENT: 'ENDORSEMENT',
        BANKGUARANTEE: 'BANKGUARANTEE',
        CREDITLINE: 'CREDITLINE',
    }

    referenceTypes.forEach((type) => {
        const key = typeMap[type] || type
        inforequired[key] = {}
    })

    const filterparam =
        payerType === 'CUST' ? { customerid: payerId } : { userid: payerId }

    const request: GetDueReferencesRequest = {
        filterparam,
        inforequired,
        param: {},
        companycode: getSelectedConfig().companycode,
    }

    try {
        const response = await apiClient.post<GetDueReferencesResponse>(
            API_ENDPOINTS.RECEIPTS.GET_DUE_REFERENCES,
            request
        )

        if (response.data.statusCode === 200 && response.data.response) {
            const allReferences: DueReference[] = []
            const apiResponse = response.data.response as Record<
                string,
                DueReference[]
            >

            // Iterate over all possible keys in the response
            Object.entries(apiResponse).forEach(([key, references]) => {
                if (Array.isArray(references)) {
                    // Normalize the type to uppercase for consistency
                    // Handle common plural forms
                    let typeLabel = key.toUpperCase()
                    if (typeLabel.endsWith('IES')) {
                        typeLabel = typeLabel.replace(/IES$/, 'ICY')
                    } else if (typeLabel.endsWith('S')) {
                        typeLabel = typeLabel.replace(/S$/, '')
                    }

                    references.forEach((ref) => {
                        // More robust reference ID extraction with common fallbacks
                        const referenceid =
                            ref.referenceid ||
                            ref.proposalid ||
                            ref.policyid ||
                            ref.endorsementid ||
                            ref.accountnumber ||
                            ref.cashdepositaccountno ||
                            ref.bankguaranteeid ||
                            ref.creditlineid ||
                            (ref as any).creditlineaccountno ||
                            (ref as any).referenceno ||
                            (ref as any).accountno ||
                            (ref as any).utilizationno ||
                            ''

                        // Extract due amount with fallback to premium value for Proposals (New Business)
                        let dueamount =
                            ref.dueamount ?? (ref as any).balanceamount ?? 0

                        // Special handling for Proposal premium from premiumvalue.TOTAL_PAYABLE_PREM[0]
                        if (
                            typeLabel === 'PROPOSAL' &&
                            (ref as any).premiumvalue?.TOTAL_PAYABLE_PREM
                        ) {
                            const premiumObj = (ref as any).premiumvalue
                                .TOTAL_PAYABLE_PREM
                            const premium = premiumObj['0'] ?? premiumObj[0]
                            if (premium !== undefined) {
                                dueamount = premium
                            }
                        }

                        // Extract limit and balance for financial accounts (CCD/BG/CL)
                        const limitamount = (ref as any).limitamount
                        const balanceamount = (ref as any).balanceamount

                        if (referenceid) {
                            // Extract status from various possible field names
                            const status =
                                ref.status ||
                                (ref as any).statuscode ||
                                (ref as any).stagecode ||
                                ''

                            allReferences.push({
                                ...ref,
                                referenceid,
                                dueamount,
                                referencetype: typeLabel,
                                status,
                                // Include limit/balance for CCD/BG/CL validation
                                ...(limitamount !== undefined && {
                                    limitamount,
                                }),
                                ...(balanceamount !== undefined && {
                                    balanceamount,
                                }),
                            })
                        }
                    })
                }
            })

            return allReferences
        }

        return []
    } catch (error) {
        logger.error('Receipt', 'Failed to fetch due references', error)
        return []
    }
}

/**
 * Map receipt to one or more financial references
 */
export async function mapReceiptToReferences(
    request: MapReceiptReferencesRequest
): Promise<boolean> {
    try {
        const response = await apiClient.post<MapReceiptReferencesResponse>(
            API_ENDPOINTS.RECEIPTS.MAP_TO_REFERENCES,
            request
        )

        return response.data.statusCode === 200
    } catch (error) {
        logger.error('Receipt', 'Failed to map receipt to references', error)
        return false
    }
}

/**
 * Map account types to receipt purpose codes
 * Used for Add Funds flow to determine allocation purpose
 */
export const ACCOUNT_TYPE_TO_PURPOSE: Record<string, string> = {
    // Cash Deposit account types
    CCD: 'CHDP',
    ACD: 'CHDP',
    FCD: 'CHDP',
    // Bank Guarantee
    BKGT: 'BKGT',
    BG: 'BKGT',
    // Credit Line
    CRLN: 'CRLN',
    CL: 'CRLN',
}

/**
 * Get the specific property name for identifying a reference type in API payloads
 */
export function getReferenceIdKey(type: string): string {
    const upperType = type.toUpperCase()
    if (upperType.includes('PROPOSAL')) return 'proposalid'
    if (upperType.includes('POLICY')) return 'policyid'
    if (upperType.includes('ENDORSEMENT')) return 'endorsementid'
    if (upperType.includes('CLAIM')) return 'claimid'
    // Bank Guarantee - handle both full name and code
    if (upperType.includes('BANKGUARANTEE') || upperType === 'BKGT')
        return 'bankguaranteeno'
    // Credit Line - handle both full name and code
    if (upperType.includes('CREDITLINE') || upperType === 'CRLN')
        return 'creditlineaccountno'
    // Cash Deposit - handle all variants
    if (upperType.includes('CASHDEPOSIT') || upperType === 'CHDP')
        return 'cashdepositaccountno'
    if (upperType === 'NWBS') return 'proposalid'
    if (upperType === 'RNWL') return 'policyid'
    if (upperType === 'ENDR') return 'endorsementid'

    return 'referenceid'
}

/**
 * Build an allocation entry for a financial account (CD/BG/CL)
 * Used in Add Funds flow to allocate receipt to target account
 */
export function buildAccountAllocation(
    accountType: string,
    accountId: string,
    amount: number
): { referenceid: Record<string, string>; purpose: string; amount: number } {
    const purpose = ACCOUNT_TYPE_TO_PURPOSE[accountType] || accountType
    const refIdKey = getReferenceIdKey(purpose)

    return {
        referenceid: { [refIdKey]: accountId },
        purpose,
        amount,
    }
}

/**
 * Get reference type label for display
 */
export function getReferenceTypeLabel(type: DueReferenceType | string): string {
    const labels: Record<string, string> = {
        PROPOSAL: 'Proposal',
        POLICY: 'Policy',
        ENDORSEMENT: 'Endorsement',
        CLAIM: 'Claim',
        BANKGUARANTEE: 'Bank Guarantee',
        CREDITLINE: 'Credit Line',
        CASHDEPOSIT: 'Cash Deposit',
        NWBS: 'New Business',
        RNWL: 'Renewal',
        ENDR: 'Endorsement',
        CHDP: 'Cash Deposit',
        REFU: 'Refund',
        REIN: 'Reinstatement',
        ORPH: 'Orphan',
    }
    return labels[type] ?? type
}

/**
 * Get the instrument reference number from instrument details based on instrument type.
 * Each instrument type stores its reference in a different nested field.
 */
export function getInstrumentReference(
    instrument: string,
    details?: InstrumentDetails
): string | undefined {
    if (!details) return undefined
    switch (instrument) {
        case 'CHDP':
            return details.cashdepositdetails?.cashdepositaccountno
        case 'BKGT':
            return details.bankguaranteedetails?.bankguaranteeno
        case 'CRLN':
            return details.creditlinedetails?.creditlineaccountno
        default:
            return details.instrumentno
    }
}
