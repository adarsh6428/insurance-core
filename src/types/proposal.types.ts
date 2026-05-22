/**
 * Proposal Types
 * Types for proposal info, receipts, and prospect details
 */

// ===== Receipt Types =====
// Matches GetAllReceiptInfoResponse from API
export interface ReceiptMapping {
    receiptmappingid: number
    purpose?: string
    referenceid?: string
    allotedamount?: number
}

export interface Receipt {
    receiptid: string
    receiptstatus?: string
    pendingstatus?: string | null
    effectivedate?: string
    instrument?: string
    receivedamount?: number
    currencycode?: string
    instrumentdetails?: {
        instrumentno?: string
        chequedetails?: {
            chequedate?: string
            bankdetails?: { bankname?: string }
        }
        neftdetails?: { remittancedate?: string }
        paymentgatewaydetails?: { pygtmethod?: string; mid?: string }
        [key: string]: unknown
    }
    payerdetails?: {
        payerid?: string
        payername?: string
        payertype?: string
    }
    sourcedetails?: {
        source?: string
        intermediaryid?: string
        branchcode?: string
    }
    receiptmappings?: ReceiptMapping[]
}

// ===== Prospect Types =====
export interface ProspectBasicDetails {
    title?: string | null
    firstname?: string | null
    middlename?: string | null
    lastname?: string | null
    fullname?: string | null
    prospecttype?: string | null
    status?: string | null
    holdingtype?: string | null
}

export interface ProspectDetails {
    prospectid?: string
    basicdetails?: ProspectBasicDetails
}

// ===== Customer Types =====
export interface CustomerBasicDetails {
    title?: string | null
    firstname?: string | null
    middlename?: string | null
    lastname?: string | null
    fullname?: string | null
    customertype?: string | null
    holdingtype?: string | null
}

export interface CustomerDetails {
    customerid?: string
    basicdetails?: CustomerBasicDetails
}

// ===== Proposal Info Response =====
export interface ProposalInfoResponse {
    proposalid?: string
    quotationid?: string
    policynumber?: string
    policyid?: string
    journeystatus?: string
    status?: string
    receipts?: Receipt[]
    prospectdetails?: ProspectDetails
    customerdetails?: CustomerDetails
    [key: string]: unknown
}

// ===== Utility Functions =====
/**
 * Extract premium paid from receipts
 * Sums allotedamount from receiptmappings where referenceid contains proposalid
 */
export function extractPremiumPaid(
    receipts: Receipt[] | undefined,
    proposalId: string
): number {
    if (!receipts || !proposalId) return 0

    let totalPaid = 0
    for (const receipt of receipts) {
        if (receipt.receiptmappings) {
            for (const mapping of receipt.receiptmappings) {
                // Check if referenceid contains the proposalid
                if (
                    mapping.referenceid &&
                    mapping.referenceid.includes(proposalId)
                ) {
                    totalPaid += mapping.allotedamount || 0
                }
            }
        }
    }
    return totalPaid
}
