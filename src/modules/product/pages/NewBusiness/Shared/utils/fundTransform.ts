/**
 * Fund Allocation Data Transformation Utilities
 *
 * Handles bidirectional transformation between:
 * - Form state: FUND_{code}_ALLOC keys (e.g., FUND_MULT1_ALLOC: '70')
 * - API format: FUNDDETAIL array (e.g., [{ fundcode: 'MULT1', fundper: 70 }])
 */

// Constants
export const FUND_ALLOC_PREFIX = 'FUND_'
export const FUND_ALLOC_SUFFIX = '_ALLOC'

// Types
export interface FundDetailItem {
    fundcode: string
    fundper: number
    [key: string]: string | number // Index signature for API compatibility
}

/**
 * Get fund allocation key from fund code
 * @example getFundAllocKey('MULT1') → 'FUND_MULT1_ALLOC'
 */
export const getFundAllocKey = (fundCode: string): string =>
    `${FUND_ALLOC_PREFIX}${fundCode}${FUND_ALLOC_SUFFIX}`

/**
 * Check if a key is a fund allocation key
 */
export const isFundAllocKey = (key: string): boolean =>
    key.startsWith(FUND_ALLOC_PREFIX) && key.endsWith(FUND_ALLOC_SUFFIX)

/**
 * Extract fund code from allocation key
 * @example getFundCodeFromKey('FUND_MULT1_ALLOC') → 'MULT1'
 */
export const getFundCodeFromKey = (key: string): string | null => {
    if (!isFundAllocKey(key)) return null
    return key.slice(FUND_ALLOC_PREFIX.length, -FUND_ALLOC_SUFFIX.length)
}

/**
 * Build FUNDDETAIL array from form data
 * Extracts FUND_*_ALLOC keys and converts to API format
 *
 * @example
 * Input: { FUND_MULT1_ALLOC: '70', FUND_FLEXCAP_ALLOC: '30', OTHER: 'value' }
 * Output: [{ fundcode: 'MULT1', fundper: 70 }, { fundcode: 'FLEXCAP', fundper: 30 }]
 */
export const buildFundDetailArray = (
    formData: Record<string, unknown>
): FundDetailItem[] => {
    const fundDetails: FundDetailItem[] = []

    Object.entries(formData).forEach(([key, value]) => {
        const fundCode = getFundCodeFromKey(key)
        if (fundCode) {
            const percentage = parseFloat(String(value || '0'))
            if (!isNaN(percentage) && percentage > 0) {
                fundDetails.push({ fundcode: fundCode, fundper: percentage })
            }
        }
    })

    return fundDetails
}

/**
 * Parse FUNDDETAIL array to form allocation keys
 *
 * @example
 * Input: [{ fundcode: 'MULT1', fundper: 70 }, { fundcode: 'FLEXCAP', fundper: 30 }]
 * Output: { FUND_MULT1_ALLOC: '70', FUND_FLEXCAP_ALLOC: '30' }
 */
export const parseFundDetailToAllocKeys = (
    fundDetails: FundDetailItem[]
): Record<string, string> => {
    const allocKeys: Record<string, string> = {}

    if (!Array.isArray(fundDetails)) return allocKeys

    fundDetails.forEach((item) => {
        if (!item?.fundcode) return
        const fundper =
            typeof item.fundper === 'number'
                ? item.fundper
                : parseFloat(String(item.fundper || '0'))
        if (!isNaN(fundper) && fundper > 0) {
            allocKeys[getFundAllocKey(item.fundcode)] = String(fundper)
        }
    })

    return allocKeys
}

/**
 * Transform form data for API: replace FUND_*_ALLOC keys with FUNDDETAIL array
 * Returns new object, does not mutate input
 */
export const transformFormDataWithFundDetail = (
    formData: Record<string, unknown>
): Record<string, unknown> => {
    const fundDetails = buildFundDetailArray(formData)

    if (fundDetails.length === 0) return formData

    const transformed: Record<string, unknown> = {}

    // Copy non-fund keys
    Object.entries(formData).forEach(([key, value]) => {
        if (!isFundAllocKey(key)) {
            transformed[key] = value
        }
    })

    // Add FUNDDETAIL array
    transformed['FUNDDETAIL'] = fundDetails

    return transformed
}

/**
 * Parse API response: convert FUNDDETAIL array to FUND_*_ALLOC keys
 * Returns new object, does not mutate input
 */
export const parseResponseWithFundDetail = (
    data: Record<string, unknown>
): Record<string, unknown> => {
    const fundDetails = data.FUNDDETAIL as FundDetailItem[] | undefined

    if (
        !fundDetails ||
        !Array.isArray(fundDetails) ||
        fundDetails.length === 0
    ) {
        return data
    }

    const parsed: Record<string, unknown> = {}

    // Copy all except FUNDDETAIL
    Object.entries(data).forEach(([key, value]) => {
        if (key !== 'FUNDDETAIL') {
            parsed[key] = value
        }
    })

    // Add allocation keys
    Object.assign(parsed, parseFundDetailToAllocKeys(fundDetails))

    return parsed
}
