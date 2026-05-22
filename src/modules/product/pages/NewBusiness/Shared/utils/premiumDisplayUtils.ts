/**
 * Premium Display Utilities
 *
 * Derives premium display info (mode label, monthly amount, annual savings)
 * from INPUTMODE masterkeyword and backend calc output rawResponse.
 *
 * Used by: StickyPremiumBar, PremiumBreakdown, QuoteSummaryDrawer callers
 */
import type { ProductKeywordValue } from '@/services/productConfig'

// ─── Constants ──────────────────────────────────────────────────────────────

const INPUTMODE_KEYWORD = 'INPUTMODE'
const INPUTMODE_ANNUAL_VALUE = '1'
const INPUTMODE_MONTHLY_VALUE = '4'
const ANNUAL_PREMIUM_KEY = 'TOTALPAYABLEPREMIUM_ANNUALLY'
const MONTHLY_PREMIUM_KEY = 'TOTALPAYABLEPREMIUM_MONTHLY'

/** Map INPUTMODE keywordvalue → number of payment periods per year */
const INPUT_MODE_PERIODS: Record<string, number> = {
    '1': 1, // Annual
    '2': 2, // Semi-Annual
    '3': 4, // Quarterly
    '4': 12, // Monthly
    '5': 1, // Single Pay
}

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Extract a numeric value from calc output rawResponse.
 * Handles:
 *   - Direct number: 1234
 *   - Single-key object: {"0": 1234}
 *   - Multi-key object (per-insured): {"INSURED_0": 5000, "INSURED_1": 3000} → sums all
 */
export function extractRawValue(val: unknown): number {
    if (val === null || val === undefined) return 0
    if (typeof val === 'number') return val
    if (typeof val === 'object') {
        const obj = val as Record<string, unknown>
        const keys = Object.keys(obj)
        if (keys.length === 1) return Number(obj[keys[0]]) || 0
        if (keys.length > 1)
            return keys.reduce((sum, k) => sum + (Number(obj[k]) || 0), 0)
    }
    return Number(val) || 0
}

// ─── Main Derivation ────────────────────────────────────────────────────────

export interface PremiumDisplayInfo {
    /** Display label from INPUTMODE keyword (e.g., "Annual", "Monthly", "Quarterly") */
    premiumModeLabel: string | undefined
    /** Monthly premium from backend — null when mode is already monthly or backend doesn't send it */
    monthlyAmount: number | null
    /** Savings amount if user switches to annual (annualized current cost - annual cost) */
    savingsAmount: number | null
    /** Label for the annual mode (e.g., "Annual") — used with savingsAmount */
    savingsLabel: string | undefined
}

/**
 * Derive premium display info from formData and INPUTMODE keyword options.
 *
 * @param formData - Current form data (needs INPUTMODE value, premiumAmount, premiumData.rawResponse)
 * @param getKeywordOptions - Function to retrieve masterkeyword values for a given keyword
 * @returns PremiumDisplayInfo with mode label, monthly amount, and annual savings
 */
export function derivePremiumDisplayInfo(
    formData: Record<string, unknown>,
    getKeywordOptions: (keyword: string) => ProductKeywordValue[]
): PremiumDisplayInfo {
    // Read INPUTMODE from form
    const inputModeValue = (formData[INPUTMODE_KEYWORD] as string) || ''
    const inputModeOpts = getKeywordOptions(INPUTMODE_KEYWORD)
    const premiumModeLabel = inputModeOpts.find(
        (o) => o.keywordvalue === inputModeValue
    )?.keyworddisplay

    // Extract rawResponse from premiumData
    const premiumData = formData.premiumData as
        | { rawResponse?: Record<string, unknown> }
        | null
        | undefined
    const rawResponse = premiumData?.rawResponse

    // Resolve the total payable premium amount
    const premiumAmount =
        (formData.premiumAmount as number | null | undefined) ?? 0
    const isMonthly = inputModeValue === INPUTMODE_MONTHLY_VALUE
    const isAnnual = inputModeValue === INPUTMODE_ANNUAL_VALUE
    const periods = INPUT_MODE_PERIODS[inputModeValue] || 1

    // Monthly premium — only when not already monthly
    let monthlyAmount: number | null = null
    if (!isMonthly) {
        // Try backend keyword first
        const backendMonthly = rawResponse
            ? extractRawValue(rawResponse[MONTHLY_PREMIUM_KEY])
            : 0
        if (backendMonthly > 0) {
            monthlyAmount = backendMonthly
        } else if (premiumAmount > 0 && periods > 1) {
            // TEMP DEMO: derive monthly = (premiumAmount * periods) / 12 when _MONTHLY keyword missing
            // Remove this fallback once backend sends TOTALPAYABLEPREMIUM_MONTHLY for all products
            monthlyAmount = Math.round((premiumAmount * periods) / 12)
        }
    }

    // Annual savings — only when not already annual
    let savingsAmount: number | null = null
    const savingsLabel = inputModeOpts.find(
        (o) => o.keywordvalue === INPUTMODE_ANNUAL_VALUE
    )?.keyworddisplay

    if (!isAnnual && premiumAmount > 0) {
        const backendAnnual = rawResponse
            ? extractRawValue(rawResponse[ANNUAL_PREMIUM_KEY])
            : 0
        const annualizedCost = premiumAmount * periods
        if (backendAnnual > 0 && annualizedCost > backendAnnual) {
            savingsAmount = Math.round(annualizedCost - backendAnnual)
        }
    }

    return { premiumModeLabel, monthlyAmount, savingsAmount, savingsLabel }
}
