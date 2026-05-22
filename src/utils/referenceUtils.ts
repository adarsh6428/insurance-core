/**
 * Utility functions for formatting and parsing reference data in finance components
 */

// Parse JSON string safely
export const parseJsonString = (
    jsonStr: string | null | undefined
): Record<string, unknown> => {
    if (!jsonStr || jsonStr === '{}') return {}
    try {
        return JSON.parse(jsonStr)
    } catch {
        return {}
    }
}

// Format reference key to readable label
export const formatRefKey = (key: string): string => {
    return (
        key
            // Handle common compound words (lowercase)
            .replace(/cashdeposit/gi, 'Cash Deposit ')
            .replace(/bankguarantee/gi, 'Bank Guarantee ')
            .replace(/creditline/gi, 'Credit Line ')
            .replace(/stampduty/gi, 'Stamp Duty ')
            .replace(/receipt/gi, 'Receipt ')
            .replace(/stamp/gi, 'Stamp ')
            .replace(/account/gi, 'Account ')
            .replace(/proposal/gi, 'Proposal ')
            .replace(/policy/gi, 'Policy ')
            .replace(/customer/gi, 'Customer ')
            .replace(/transaction/gi, 'Transaction ')
            // Handle suffixes
            .replace(/id$/i, ' ID')
            .replace(/no$/i, ' No')
            // Handle camelCase
            .replace(/([a-z])([A-Z])/g, '$1 $2')
            .replace(/_/g, ' ')
            // Clean up multiple spaces and trim
            .replace(/\s+/g, ' ')
            .trim()
            // Capitalize first letter of each word
            .split(' ')
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ')
    )
}

// Parse reference data from JSON for display
export interface ParsedReference {
    primary: string
    all: Array<{ label: string; value: string }>
}

// Priority order for reference keys (higher = shown first)
const getKeyPriority = (key: string): number => {
    const keyLower = key.toLowerCase()
    if (keyLower.includes('policyid') || keyLower.includes('policyno'))
        return 100
    if (keyLower.includes('proposalid') || keyLower.includes('proposalno'))
        return 90
    if (keyLower.includes('quotationid') || keyLower.includes('quotationno'))
        return 80
    if (keyLower.includes('cashdeposit')) return 70
    if (keyLower.includes('bankguarantee')) return 60
    if (keyLower.includes('creditline')) return 50
    if (keyLower.includes('stampid') || keyLower.includes('stampno')) return -5 // Show before receipt
    if (keyLower.includes('receiptid') || keyLower.includes('receiptno'))
        return -10 // Show last
    return 0 // Default priority for other keys
}

export const parseReferenceData = (
    jsonStr: string | null | undefined
): ParsedReference => {
    const refData = parseJsonString(jsonStr)
    const entries = Object.entries(refData).filter(([, val]) => val != null)

    if (entries.length === 0) {
        return { primary: '-', all: [] }
    }

    // Sort entries by priority (higher priority first)
    const sortedEntries = entries.sort(
        (a, b) => getKeyPriority(b[0]) - getKeyPriority(a[0])
    )

    const all = sortedEntries.map(([key, val]) => ({
        label: formatRefKey(key),
        value: String(val),
    }))

    return {
        primary: all[0].value,
        all,
    }
}
