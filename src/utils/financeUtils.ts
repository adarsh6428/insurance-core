import type { FinancialAccountBlock } from '@/types/financialInstruments.types';

/**
 * Calculates total blocked amount from an array of financial account blocks.
 * Only sums blocks with status 'BLKD' (active blocks).
 */
export function calculateTotalBlockedAmount(blocks: FinancialAccountBlock[]): number {
    if (!blocks || blocks.length === 0) return 0;
    return blocks
        .filter(b => b.status === 'BLKD')
        .reduce((sum, b) => sum + (b.blockamount || 0), 0);
}

/**
 * Parses a reference ID string that might be JSON.
 */
export function parseReferenceId(refId: string): Record<string, string> {
    if (!refId || refId === '-') return {};
    try {
        const parsed = JSON.parse(refId);
        if (typeof parsed === 'object' && parsed !== null) {
            return parsed;
        }
        return { id: refId };
    } catch {
        return { id: refId };
    }
}

/**
 * Formats a reference object into a human-readable string.
 * Example: { receiptid: 'REC1' } -> "Receipt ID: REC1"
 */
export function formatReference(refId: string): string {
    const details = parseReferenceId(refId);
    const entries = Object.entries(details);

    if (entries.length === 0) return refId || '-';

    // If only one entry and it's an ID, just show the value to save space
    if (entries.length === 1) {
        const [key, value] = entries[0];
        if (key.toLowerCase().endsWith('id')) {
            return value;
        }
    }

    return entries
        .map(([key, value]) => {
            // Capitalize key and add space before capital letters (camelCase to Title Case)
            const formattedKey = key
                .replace(/([A-Z])/g, ' $1')
                .replace(/^./, (str) => str.toUpperCase())
                .replace(/Id$/i, 'ID');
            return `${formattedKey}: ${value}`;
        })
        .join(', ');
}

/**
 * Normalizes RM details to always return an array.
 * Handles both array and single object formats from the API.
 */
export function normalizeRmDetails(
    rmdetails?: Array<{ rmid: string; rmname: string }> | { rmid?: string; rmname?: string }
): Array<{ rmid: string; rmname: string }> {
    if (!rmdetails) return [];

    // If it's already an array, filter out empty entries
    if (Array.isArray(rmdetails)) {
        return rmdetails.filter(rm => rm.rmid);
    }

    // If it's an object with rmid, convert to array
    if (rmdetails.rmid) {
        return [{ rmid: rmdetails.rmid, rmname: rmdetails.rmname || '' }];
    }

    return [];
}

/**
 * Payer/Payee types used in receipts and refunds
 */
export type PayerType = 'CUST' | 'AGNT' | 'FNCO' | 'OTHR';

/**
 * Payer details extracted from account holder
 */
export interface PayerDetails {
    payertype: PayerType;
    payerid: string;
    payername: string;
}

/**
 * Account holder details structure from CD/BG/CL
 */
export interface AccountHolderDetails {
    customerid?: string;
    customername?: string;
    customertype?: string;
    agentid?: string;
    agentname?: string;
    financierid?: string;
    financiername?: string;
}

/**
 * Extract payer details from account holder details based on account type.
 * Used for prefilling payer in receipt (utilise flow) and payee in refund.
 *
 * @param accountType - The account type (ACD, CCD, FCD for CD; BKGT for BG; CRLN for CL)
 * @param accountHolderDetails - The account holder details from the financial account
 * @returns PayerDetails with type, id, and name
 */
export function extractPayerFromAccountHolder(
    accountType: string,
    accountHolderDetails?: AccountHolderDetails | null
): PayerDetails {
    if (!accountHolderDetails) {
        return { payertype: 'OTHR', payerid: '', payername: '' };
    }

    switch (accountType) {
        case 'ACD':
            return {
                payertype: 'AGNT',
                payerid: accountHolderDetails.agentid || '',
                payername: accountHolderDetails.agentname || '',
            };
        case 'CCD':
            return {
                payertype: 'CUST',
                payerid: accountHolderDetails.customerid || '',
                payername: accountHolderDetails.customername || '',
            };
        case 'FCD':
            return {
                payertype: 'FNCO',
                payerid: accountHolderDetails.financierid || '',
                payername: accountHolderDetails.financiername || '',
            };
        case 'BKGT':
        case 'BG':
            return {
                payertype: 'CUST',
                payerid: accountHolderDetails.customerid || '',
                payername: accountHolderDetails.customername || '',
            };
        case 'CRLN':
        case 'CL':
            return {
                payertype: 'CUST',
                payerid: accountHolderDetails.customerid || '',
                payername: accountHolderDetails.customername || '',
            };
        default:
            return { payertype: 'OTHR', payerid: '', payername: '' };
    }
}
