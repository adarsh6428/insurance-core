/**
 * Quote Calculation Service
 * Calls ValidateAndCalculate API to get premium breakdown
 */
import axios from 'axios'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import {
    getValidationErrors,
    getAllValidationErrors,
    hasValidationErrors,
    type ValidationError,
} from '@/utils/validationResultUtils'
import type { StpDetailItem } from '@/types/stpRules.types'
import type { ProductKeyword } from './productConfig/types'
import {
    isFundAllocKey,
    buildFundDetailArray,
} from '@/pages/NewBusiness/Shared/utils/fundTransform'

// Type-safe value types for API inputparams
export type InputParamValue =
    | string
    | number
    | boolean
    | Array<Record<string, unknown>>

/**
 * Determine if a field should have numeric value based on keywordtype or keyworddatatype
 * keywordtype values: List, String, Integer, Decimal, Date, DateRange, YesNo, Repeater, Textarea
 * keyworddatatype overrides for List fields whose values are numeric (e.g., INSUREDSA is List but Decimal)
 */
export function isNumericField(field: ProductKeyword): boolean {
    const kwType = (field.keywordtype ?? '').toLowerCase()
    const kwDataType = (field.keyworddatatype ?? '').toLowerCase()
    return (
        kwType === 'integer' ||
        kwType === 'decimal' ||
        kwDataType === 'integer' ||
        kwDataType === 'decimal'
    )
}

/**
 * Determine if a field is an integer type (vs decimal)
 */
export function isIntegerField(field: ProductKeyword): boolean {
    const kwType = (field.keywordtype ?? '').toLowerCase()
    const kwDataType = (field.keyworddatatype ?? '').toLowerCase()
    return kwType === 'integer' || kwDataType === 'integer'
}

/**
 * Convert a value to the appropriate type based on field definition
 * - Integer fields: convert to integer number
 * - Decimal fields: convert to float number
 * - Other fields: keep as string
 *
 * @param value - The raw value (usually string from form)
 * @param field - The ProductKeyword field definition (optional)
 * @returns Typed value (number or string)
 */
export function convertToTypedValue(
    value: unknown,
    field?: ProductKeyword
): string | number {
    // Handle null/undefined
    if (value === null || value === undefined) {
        return ''
    }

    const strValue = String(value)

    // If no field info, return as string
    if (!field) {
        return strValue
    }

    // Check if numeric field
    if (isNumericField(field)) {
        // Handle empty string - return 0 or empty string based on context
        if (strValue === '') {
            return ''
        }

        // Parse as number - remove any currency formatting (commas, spaces)
        const cleanValue = strValue.replace(/[,\s]/g, '')
        const numValue = parseFloat(cleanValue)

        // If not a valid number, return as string
        if (isNaN(numValue)) {
            return strValue
        }

        // Integer vs Decimal
        if (isIntegerField(field)) {
            return Math.round(numValue)
        }
        return numValue
    }

    // Non-numeric fields - return as string
    return strValue
}

/**
 * Build a keyword lookup map from ProductKeyword array
 */
export function buildKeywordMap(
    keywords: ProductKeyword[]
): Map<string, ProductKeyword> {
    const map = new Map<string, ProductKeyword>()
    keywords.forEach((k) => map.set(k.keyword, k))
    return map
}

/**
 * Convert values in a record based on field types
 * Used for nested structures like RISK_COVERAGE items and repeater records
 */
function convertRecordValues(
    record: Record<string, unknown>,
    keywordMap: Map<string, ProductKeyword>
): Record<string, unknown> {
    const converted: Record<string, unknown> = {}

    Object.entries(record).forEach(([key, value]) => {
        // Skip null/undefined/empty
        if (value === null || value === undefined || value === '') {
            return
        }

        // Handle nested arrays (e.g., SFSP_BUILDINGDETAILS within RISK_COVERAGE)
        if (Array.isArray(value)) {
            const convertedArray = (value as Array<Record<string, unknown>>)
                .map((item) => convertRecordValues(item, keywordMap))
                .filter((r) => Object.keys(r).length > 0)
            if (convertedArray.length > 0) {
                converted[key] = convertedArray
            }
            return
        }

        // Handle nested objects (shouldn't normally happen, but handle defensively)
        if (typeof value === 'object') {
            converted[key] = value
            return
        }

        // Get field definition and convert value
        const field = keywordMap.get(key)
        converted[key] = convertToTypedValue(value, field)
    })

    return converted
}

/**
 * Collect all field keys present in repeater records (excluding 'id').
 * Used by both save and calculate pipelines to prevent repeater child fields
 * from duplicating at root level (e.g., INSUREDSA should only exist inside
 * INSUREDDETAILS repeater, not also as a flat root-level key).
 */
export function getRepeaterChildKeys(
    formData: Record<string, unknown>
): Set<string> {
    const childKeys = new Set<string>()
    const repeaters = formData.repeaters as
        | Record<string, Array<Record<string, string>>>
        | undefined
    if (repeaters && typeof repeaters === 'object') {
        Object.values(repeaters).forEach((records) => {
            if (!Array.isArray(records)) return
            records.forEach((record) => {
                Object.keys(record).forEach((fieldKey) => {
                    if (fieldKey !== 'id') childKeys.add(fieldKey)
                })
            })
        })
    }
    return childKeys
}

/**
 * Build API inputparams from formData.
 * Shared by calculateQuote and getProductSuggestion — single source of truth for param building.
 *
 * Handles: scalars, repeaters, Fire locations/claims, LIFE fund details,
 * type conversion, parentkeyword filtering, validKeywords filtering.
 */
interface BuildParamsOptions {
    lob: string
    formData: Record<string, unknown>
    validKeywords?: string[]
    productKeywords?: ProductKeyword[]
}

export function buildFormDataParams({
    lob,
    formData,
    validKeywords,
    productKeywords,
}: BuildParamsOptions): Record<string, InputParamValue> {
    const validKeywordSet = validKeywords ? new Set(validKeywords) : null

    // Build exclusion set for keywords that have a parent (ALL LOBs)
    const isDobKeyword = (keyword: string): boolean => {
        const upper = keyword.toUpperCase()
        return upper.endsWith('DOB') || upper.includes('DATEOFBIRTH')
    }

    const parentedKeywords = new Set<string>()
    const derivedFromDob = new Set<string>()
    if (productKeywords) {
        productKeywords
            .filter((k) => k.parentkeyword)
            .forEach((k) => {
                if (isDobKeyword(k.parentkeyword!)) {
                    derivedFromDob.add(k.keyword)
                } else {
                    parentedKeywords.add(k.keyword)
                }
            })
    }

    const keywordMap = productKeywords
        ? buildKeywordMap(productKeywords)
        : new Map<string, ProductKeyword>()

    const params: Record<string, InputParamValue> = {}

    // Exclude repeater child keys from flat params (they go inside the repeater array)
    const repeaterChildKeys = getRepeaterChildKeys(formData)

    Object.entries(formData).forEach(([key, value]) => {
        // Handle Fire LOB locations
        if (key === 'locations' && Array.isArray(value) && lob === 'FIRE') {
            const locations = value as FireLocationData[]
            if (locations.length > 0) {
                const transformed = transformFireLocations(locations)
                params['RISK_COVERAGE'] = transformed.RISK_COVERAGE.map(
                    (item) => convertRecordValues(item, keywordMap)
                )
                if (transformed.FLOATER_ADDRESS) {
                    params['FLOATER_ADDRESS'] = transformed.FLOATER_ADDRESS.map(
                        (item) => convertRecordValues(item, keywordMap)
                    )
                }
            }
            return
        }

        // Handle repeaters — convert to array of cleaned records
        if (
            key === 'repeaters' &&
            typeof value === 'object' &&
            value !== null
        ) {
            const repeaters = value as Record<
                string,
                Array<Record<string, string>>
            >
            Object.entries(repeaters).forEach(([repeaterKeyword, records]) => {
                if (!Array.isArray(records) || records.length === 0) return
                const apiRecords = records
                    .map((record) => {
                        const cleaned: Record<string, unknown> = {}
                        Object.entries(record).forEach(
                            ([fieldKey, fieldValue]) => {
                                if (fieldKey === 'id') return
                                if (fieldValue && fieldValue !== '') {
                                    cleaned[fieldKey] = fieldValue
                                }
                            }
                        )
                        return convertRecordValues(cleaned, keywordMap)
                    })
                    .filter((r) => Object.keys(r).length > 0)

                if (apiRecords.length > 0) {
                    params[repeaterKeyword] = apiRecords
                }
            })
            return
        }

        // Handle claims array for Fire LOB
        if (key === 'claims' && Array.isArray(value) && lob === 'FIRE') {
            if (value.length > 0) {
                const claimRecords = value
                    .map((claim: Record<string, unknown>) => {
                        const apiClaim: Record<string, unknown> = {}
                        Object.entries(claim).forEach(
                            ([claimKey, claimValue]) => {
                                if (claimKey === 'id') return
                                if (
                                    claimValue !== null &&
                                    claimValue !== undefined &&
                                    claimValue !== ''
                                ) {
                                    apiClaim[claimKey] = claimValue
                                }
                            }
                        )
                        return convertRecordValues(apiClaim, keywordMap)
                    })
                    .filter((c) => Object.keys(c).length > 0)

                if (claimRecords.length > 0) {
                    params['CLAIMSHISTORY'] = claimRecords
                }
            }
            return
        }

        // Skip other complex objects and arrays
        if (typeof value === 'object' && value !== null) return
        if (value === undefined || value === null) return
        if (value === '') return
        // validKeywords filter
        if (
            validKeywordSet &&
            !validKeywordSet.has(key) &&
            !derivedFromDob.has(key)
        )
            return
        // Skip keywords that have a parent — they belong inside their parent structure
        if (parentedKeywords.has(key)) return
        // Skip repeater child fields — already sent inside repeater arrays (e.g. INSUREDDETAILS)
        if (repeaterChildKeys.has(key)) return
        // Skip fund allocation keys — sent as FUNDDETAIL array
        if (isFundAllocKey(key)) return
        // Convert to appropriate type
        const field = keywordMap.get(key)
        params[key] = convertToTypedValue(value, field)
    })

    // Build FUNDDETAIL array from fund allocation keys (LIFE/ULIP)
    const fundDetails = buildFundDetailArray(formData)
    if (fundDetails.length > 0) {
        params['FUNDDETAIL'] = fundDetails
    }

    return params
}

// Quote API calls use the shared apiClient (single source of truth for headers:
// RegCode, auth, companycode, appcode). Callers pass suppressToast to handle
// 400 validation responses themselves instead of the interceptor showing toasts.

// API Response Types
export interface QuoteCalculationRequest {
    lob: string
    sublob: string
    companycode: string
    productid: number
    quotationid?: string
    prospectid?: string
    inputparams: Record<string, InputParamValue>
}

export interface PremiumBreakdownItem {
    keyword: string
    caption: string
    value: number
}

export interface CoverageBreakdown {
    coverageCode: string
    coverageName: string
    sumInsured: number
    rate: number
    premium: number
}

export interface TaxBreakdown {
    taxType: string
    taxRate: number
    taxAmount: number
}

// Calc output value format: {"0": value}
type CalcValue = { [key: string]: number } | number

// Calc output structure from API
// PR = standard LOBs (Fire, Motor, Life), TOTAL = Health LOB (nested: TOTAL.TOTAL has premium values)
interface CalcOutput {
    PR?: Record<string, CalcValue>
    TOTAL?: Record<string, CalcValue> & {
        TOTAL?: Record<string, CalcValue>
        PR?: Record<string, CalcValue>
    }
    PR_YEARLY?: Record<string, CalcValue>
    [key: string]: Record<string, CalcValue> | undefined
}

// Validation types from shared utils (via stpRules.types)
// ValidationRule, RuleGroup, RuleResult, StpDetailItem (= ValidationResultItem)

export interface QuoteCalculationResponse {
    statusCode: number
    statusMsg: string
    response: {
        result?: boolean
        calcoutput?: CalcOutput
        validationresult?: StpDetailItem[]
        message?: Array<{ key: string; value: string }>
    } | null
    message: Array<{
        key: string
        value: string
        type?: string | null
    }>
}

// Parsed premium data for UI display
export interface ParsedPremiumData {
    // Base premium
    basePremium: number

    // Addon premiums / Section-wise premiums
    addonPremiums: Array<{
        code: string
        name: string
        premium: number
    }>
    totalAddonPremium: number
    /** FIRE CPIP uses TOTALSECTIONSPREM for section-wise premium total */
    totalSectionsPremium: number

    // Total Premium (Base + Addons) and discounts
    /** TOTALPREMIUM - Base + Addons */
    totalPremium: number
    discounts: Array<{
        name: string
        amount: number
    }>
    totalDiscount: number

    // Manual UW adjustments
    /** Base net premium before manual loading/discount */
    baseNetPremium?: number
    /** Manual loading amount applied by underwriter */
    manualLoadingAmt?: number
    /** Manual discount amount applied by underwriter */
    manualDiscountAmt?: number

    // Net and taxes
    netPremium: number
    taxes: Array<{
        name: string
        rate?: number
        amount: number
    }>
    totalTax: number

    // Min/Max premium adjustments
    /** Minimum premium threshold - if netPremium < minPremium, minPremium is applied */
    minPremium?: number
    /** Maximum premium cap - final premium cannot exceed this */
    maxPremiumCap?: number
    /** Which adjustment was applied: 'min' | 'max' | null */
    premiumAdjustment?: 'min' | 'max' | null

    // Final
    stampDuty: number
    /** FINALPREMIUM - After min/max adjustments */
    finalPremium: number
    /** GROSSPREMIUM - After taxes (finalPremium + taxes) */
    grossPremium: number
    /** TOTALPAYABLEPREMIUM - Rounded gross premium for payment */
    totalPayablePremium: number
    /** MODAL_PREM - Modal premium for ULIP products (used as payable premium) */
    // TODO: TEMP - MODAL_PREM is temporarily used for ULIP until backend standardizes premium fields
    modalPrem?: number

    // Raw response for additional data
    rawResponse: Record<string, unknown>
}

/**
 * Coverage map from API (productcoveragemap)
 */
export interface CoverageMapItem {
    coveragecode: string
    coveragename: string
    addontype?: string
}

/**
 * Fire location data structure from UI
 * All field values are stored in coverageData using actual API keyword names
 */
interface FireLocationData {
    id: string
    type: 'mandatory' | 'floater'
    coverages: Record<string, boolean>
    coverageData: Record<string, unknown>
    // Legacy fields (may exist for backwards compatibility)
    [key: string]: unknown
}

/**
 * Clean a record by removing internal 'id' field and empty values
 */
function cleanRecord(record: Record<string, unknown>): Record<string, unknown> {
    const cleanedRecord: Record<string, unknown> = {}
    Object.entries(record).forEach(([key, value]) => {
        if (key === 'id') return // Skip internal ID
        if (value === null || value === undefined || value === '') return
        cleanedRecord[key] = value
    })
    return cleanedRecord
}

/**
 * Clean an array of records
 */
function cleanRecordArray(
    records: Array<Record<string, unknown>>
): Array<Record<string, unknown>> {
    return records
        .map((record) => cleanRecord(record))
        .filter((r) => Object.keys(r).length > 0)
}

/**
 * Extract coverage data from location into flat structure for RISK_COVERAGE
 */
function extractCoverageData(loc: FireLocationData): Record<string, unknown> {
    const result: Record<string, unknown> = {}

    // Add coverage flags (Y/N)
    Object.entries(loc.coverages).forEach(([coverageKey, isSelected]) => {
        result[coverageKey] = isSelected ? 'Y' : 'N'
    })

    // Add all data from coverageData
    Object.entries(loc.coverageData).forEach(([key, value]) => {
        if (value === null || value === undefined || value === '') return

        // Handle nested repeater data (arrays)
        if (Array.isArray(value)) {
            const cleanRecords = cleanRecordArray(
                value as Array<Record<string, unknown>>
            )
            if (cleanRecords.length > 0) {
                result[key] = cleanRecords
            }
        } else if (typeof value === 'object' && value !== null) {
            // Handle nested objects (coverage section data) - flatten into parent level
            Object.entries(value as Record<string, unknown>).forEach(
                ([nestedKey, nestedValue]) => {
                    if (
                        nestedValue === null ||
                        nestedValue === undefined ||
                        nestedValue === ''
                    )
                        return

                    if (Array.isArray(nestedValue)) {
                        const cleanNestedRecords = cleanRecordArray(
                            nestedValue as Array<Record<string, unknown>>
                        )
                        if (cleanNestedRecords.length > 0) {
                            result[nestedKey] = cleanNestedRecords
                        }
                    } else {
                        result[nestedKey] = nestedValue
                    }
                }
            )
        } else {
            // Simple value - use as-is
            result[key] = value
        }
    })

    return result
}

/**
 * Transform Fire LOB locations to RISK_COVERAGE and FLOATER_ADDRESS arrays
 *
 * FIRE LOB SPECIFIC LOGIC:
 * - MANDATORY locations: Each becomes a separate RISK_COVERAGE entry with all details
 *   (address + coverage flags + section data + repeaters)
 * - FLOATER locations:
 *   - Location addresses go into FLOATER_ADDRESS repeater array
 *   - All coverage/section data combines into ONE RISK_COVERAGE entry with COVERAGETYPE: "FLOATER"
 *
 * This function is ONLY called for FIRE LOB (see calculateQuote function condition)
 *
 * @returns Object with RISK_COVERAGE array and optional FLOATER_ADDRESS array
 */
function transformFireLocations(locations: FireLocationData[]): {
    RISK_COVERAGE: Array<Record<string, unknown>>
    FLOATER_ADDRESS?: Array<Record<string, unknown>>
} {
    const riskCoverageArray: Array<Record<string, unknown>> = []
    const floaterAddresses: Array<Record<string, unknown>> = []
    let floaterCoverageData: Record<string, unknown> | null = null

    // Separate mandatory and floater locations
    const mandatoryLocations = locations.filter(
        (loc) => loc.type === 'mandatory'
    )
    const floaterLocations = locations.filter((loc) => loc.type === 'floater')

    // Process MANDATORY locations - each becomes a separate RISK_COVERAGE entry
    mandatoryLocations.forEach((loc) => {
        const riskCoverage: Record<string, unknown> = {
            COVERAGETYPE: 'MANDATORY',
        }

        // Extract and add all coverage data (flags, fields, repeaters)
        const coverageData = extractCoverageData(loc)
        Object.assign(riskCoverage, coverageData)

        riskCoverageArray.push(riskCoverage)
    })

    // Process FLOATER locations
    // - Addresses go to FLOATER_ADDRESS array
    // - Coverage data merges into ONE RISK_COVERAGE entry
    if (floaterLocations.length > 0) {
        // Collect all floater addresses
        floaterLocations.forEach((loc) => {
            const addressData: Record<string, unknown> = {}

            // Extract address fields from coverageData (RISKLOCATION* fields)
            Object.entries(loc.coverageData).forEach(([key, value]) => {
                if (
                    key.startsWith('RISKLOCATION') &&
                    value !== null &&
                    value !== undefined &&
                    value !== ''
                ) {
                    addressData[key] = value
                }
            })

            if (Object.keys(addressData).length > 0) {
                floaterAddresses.push(addressData)
            }
        })

        // Merge all floater coverage data into one RISK_COVERAGE entry
        // For sections/repeaters, we combine arrays from all floater locations
        floaterCoverageData = {
            COVERAGETYPE: 'FLOATER',
        }

        floaterLocations.forEach((loc) => {
            const coverageData = extractCoverageData(loc)

            Object.entries(coverageData).forEach(([key, value]) => {
                // Skip address fields (they go to FLOATER_ADDRESS)
                if (key.startsWith('RISKLOCATION')) return

                if (Array.isArray(value)) {
                    // For arrays (repeaters), concatenate records from all floater locations
                    const existingArray =
                        (floaterCoverageData![key] as Array<
                            Record<string, unknown>
                        >) || []
                    floaterCoverageData![key] = [
                        ...existingArray,
                        ...(value as Array<Record<string, unknown>>),
                    ]
                } else if (
                    typeof value === 'string' &&
                    (value === 'Y' || value === 'N')
                ) {
                    // For Y/N flags, use OR logic (Y if any location has Y)
                    const existing = floaterCoverageData![key]
                    if (existing !== 'Y') {
                        floaterCoverageData![key] = value
                    }
                } else {
                    // For other values, use the last one (or first non-empty)
                    if (
                        !floaterCoverageData![key] ||
                        floaterCoverageData![key] === ''
                    ) {
                        floaterCoverageData![key] = value
                    }
                }
            })
        })

        riskCoverageArray.push(floaterCoverageData)
    }

    const result: {
        RISK_COVERAGE: Array<Record<string, unknown>>
        FLOATER_ADDRESS?: Array<Record<string, unknown>>
    } = {
        RISK_COVERAGE: riskCoverageArray,
    }

    // Add FLOATER_ADDRESS if there are floater locations
    if (floaterAddresses.length > 0) {
        result.FLOATER_ADDRESS = floaterAddresses
    }

    return result
}

/**
 * Calculate quote and get premium breakdown
 * @param inputparams - Pre-built API input parameters (from buildFilteredApiParams / buildFormDataParams)
 * @param quotationid - Optional quotation ID for existing quotes
 * @param prospectid - Optional prospect ID (customer ID) for the quote
 */
export async function calculateQuote(
    lob: string,
    sublob: string,
    productId: number,
    inputparams: Record<string, InputParamValue>,
    quotationid?: string,
    prospectid?: string
): Promise<QuoteCalculationResponse> {
    const request: QuoteCalculationRequest = {
        lob,
        sublob,
        companycode: getSelectedConfig().companycode,
        productid: productId,
        // Always include savequote flag for ValidateAndCalculate
        inputparams: { ...inputparams, savequote: 'true' },
    }

    // Add quotationid at root level if provided (for existing quotes)
    if (quotationid) {
        request.quotationid = quotationid
    }

    // Add prospectid at root level if provided
    if (prospectid) {
        request.prospectid = prospectid
    }

    try {
        const response = await apiClient.post<QuoteCalculationResponse>(
            API_ENDPOINTS.PRODUCT_CONFIG.RULES.EVALUATE_BI,
            request,
            { suppressToast: true }
        )
        return response.data
    } catch (error) {
        // Handle axios error - extract response data if available (for 400 errors with validation messages)
        if (axios.isAxiosError(error) && error.response?.data) {
            // Return the error response so caller can parse the validation messages
            return error.response.data as QuoteCalculationResponse
        }
        // Re-throw other errors
        throw error
    }
}

/**
 * Extract numeric value from calc output format.
 * Handles:
 *   - Direct number: 1234
 *   - Single-key object (policyyear): {"0": 1234}
 *   - Multi-key object (per-insured): {"INSURED_0": 5000, "INSURED_1": 4000} → sums all
 */
function extractValue(val: CalcValue | undefined): number {
    if (val === null || val === undefined) return 0
    if (typeof val === 'number') return val
    if (typeof val === 'object') {
        const keys = Object.keys(val)
        if (keys.length === 1) {
            return Number(val[keys[0]]) || 0
        }
        if (keys.length > 1) {
            // Multiple entries (e.g. INSURED_0, INSURED_1) — sum all values
            return keys.reduce((sum, k) => sum + (Number(val[k]) || 0), 0)
        }
    }
    return 0
}

/**
 * Parse API response into structured premium data for UI
 * Uses coverageMap from API for coverage codes and names
 * @param response - Quote calculation API response
 * @param coverageMap - Coverage map from ProductConfig API (required for addon breakdown)
 */
/**
 * Resolve premium data from raw output values (any nesting format).
 * Handles all LOB output structures:
 *   - PR: { BASEPREMIUM, GROSSPREMIUM, ... }           (Fire, Engineering, etc.)
 *   - TOTAL: { TOTAL: { BASEPREMIUM, ... }, PR: {...} } (Health — nested wrapper)
 *   - Root-level: { BASEPREMIUM, GROSSPREMIUM, ... }    (some products)
 *
 * Single source of truth — used by parsePremiumResponse (live calc) and
 * parseOutputDataToPremium (saved quotation/proposal).
 */
export function resolveOutputPremiumData(
    outputData: Record<string, unknown>,
    coverageMap?: CoverageMapItem[]
): ParsedPremiumData | null {
    const hasKeys = (obj: unknown) =>
        obj && typeof obj === 'object' && Object.keys(obj as object).length > 0

    // Health: TOTAL is a wrapper containing { PR: {...}, TOTAL: { BASEPREMIUM, ... } }
    const totalWrapper = outputData.TOTAL as
        | (Record<string, CalcValue> & {
              TOTAL?: Record<string, CalcValue>
              PR?: Record<string, CalcValue>
          })
        | undefined

    const prData = hasKeys(outputData.PR)
        ? outputData.PR
        : hasKeys(totalWrapper?.TOTAL)
          ? totalWrapper!.TOTAL
          : null

    // Try parsing from PR / TOTAL.TOTAL first
    if (prData) {
        const result = parsePremiumFromCalcOutput(
            prData as Record<string, number | { [key: string]: number }>,
            coverageMap
        )
        if (result) return result
    }

    // Fallback: try root-level output (some products put keys at root)
    return parsePremiumFromCalcOutput(
        outputData as unknown as Record<
            string,
            number | { [key: string]: number }
        >,
        coverageMap
    )
}

export function parsePremiumResponse(
    response: QuoteCalculationResponse,
    coverageMap?: CoverageMapItem[]
): ParsedPremiumData | null {
    const calcoutput = response.response?.calcoutput
    if (!calcoutput) return null
    return resolveOutputPremiumData(calcoutput, coverageMap)
}

/**
 * Parsed message with type for UI display
 */
export interface ParsedMessage {
    type: 'error' | 'warning' | 'info' | 'success'
    title: string
    message: string
    details?: string[]
}

/**
 * Parse API response messages grouped by type
 * Handles mixed message types (ERROR, WARNING, INFO, SUCCESS)
 */
export function parseResponseMessages(
    response: QuoteCalculationResponse
): ParsedMessage[] {
    const messages: ParsedMessage[] = []

    response.message?.forEach((msg) => {
        // Normalize type to lowercase, default to 'error'
        const rawType = (msg.type ?? 'ERROR').toUpperCase()
        const type: ParsedMessage['type'] =
            rawType === 'WARNING'
                ? 'warning'
                : rawType === 'INFO'
                  ? 'info'
                  : rawType === 'SUCCESS'
                    ? 'success'
                    : 'error'

        // Try to parse JSON value for detailed errors
        if (msg.key === 'ErrorDetails' && msg.value) {
            try {
                const errorDetails = JSON.parse(msg.value)
                const details = Object.entries(errorDetails).map(
                    ([key, value]) => `${key}: ${value}`
                )
                messages.push({
                    type,
                    title:
                        type === 'error'
                            ? 'Validation Failed'
                            : type === 'warning'
                              ? 'Warning'
                              : type === 'info'
                                ? 'Information'
                                : 'Success',
                    message: `${details.length} field(s) require attention`,
                    details,
                })
            } catch {
                messages.push({
                    type,
                    title: msg.key,
                    message: msg.value,
                })
            }
        } else if (msg.value) {
            // Regular message
            messages.push({
                type,
                title: msg.key,
                message: msg.value,
            })
        }
    })

    return messages
}

/**
 * Calculation validation error — re-exported from shared utils
 */
export type CalculationValidationError = ValidationError

/**
 * Extract calculation validation errors from response
 * Delegates to shared getValidationErrors utility
 */
export function getCalculationValidationErrors(
    response: QuoteCalculationResponse
): CalculationValidationError[] {
    return getValidationErrors(response.response?.validationresult ?? [])
}

/**
 * Extract ALL validation errors including onerror:"continue" groups.
 * Fallback when calculation returns no premium data — soft errors explain
 * why calculation produced nothing.
 */
export function getAllCalculationValidationErrors(
    response: QuoteCalculationResponse
): CalculationValidationError[] {
    return getAllValidationErrors(response.response?.validationresult ?? [])
}

/**
 * Check if response has calculation validation errors
 */
export function hasCalculationErrors(
    response: QuoteCalculationResponse
): boolean {
    return hasValidationErrors(response.response?.validationresult ?? [])
}

/**
 * Parse output values from saved quotation into ParsedPremiumData format
 * Used to pre-populate premium summary when loading quotes from workflow/retrieval journey
 *
 * @param outputData - Parsed output JSON from getQuotationInfo OUTPUTDETAILS
 * @param coverageMap - Optional coverage map for addon names
 * @returns ParsedPremiumData or null if no valid premium data
 */
export function parseOutputToPremiumData(
    outputData: Record<string, unknown>,
    coverageMap?: CoverageMapItem[]
): ParsedPremiumData | null {
    // Check for PR section (most LOBs) or TOTAL.TOTAL section (Health)
    // Skip empty objects (e.g., PR: {} when keywords aren't configured)
    const nonEmpty = (obj: unknown) =>
        obj && typeof obj === 'object' && Object.keys(obj as object).length > 0
    // Health: outputData.TOTAL is a wrapper containing { PR: {...}, TOTAL: {...} }
    // The actual premium values are in outputData.TOTAL.TOTAL
    const totalWrapper = outputData?.TOTAL as
        | (Record<string, unknown> & { TOTAL?: Record<string, unknown> })
        | undefined
    const prData = (
        nonEmpty(outputData?.PR)
            ? outputData.PR
            : nonEmpty(totalWrapper?.TOTAL)
              ? totalWrapper!.TOTAL
              : undefined
    ) as Record<string, unknown> | undefined
    if (!prData) {
        // Try to find premium values at root level (some responses may not have PR/TOTAL wrapper)
        const rootHasPremium =
            outputData?.FINALPREMIUM ||
            outputData?.GROSSPREMIUM ||
            outputData?.BASEPREMIUM
        if (!rootHasPremium) return null
        // Use outputData directly if premium values are at root
        return parsePremiumFromCalcOutput(
            outputData as Record<string, number | { [key: string]: number }>,
            coverageMap
        )
    }

    return parsePremiumFromCalcOutput(
        prData as Record<string, number | { [key: string]: number }>,
        coverageMap
    )
}

/**
 * Internal function to parse premium data from calc output format
 * Handles both {"0": value} wrapper format and direct number values
 */
export function parsePremiumFromCalcOutput(
    prData: Record<string, number | { [key: string]: number }>,
    coverageMap?: CoverageMapItem[]
): ParsedPremiumData | null {
    const getValue = (key: string): number => extractValue(prData[key])
    // Check if we have any meaningful premium data
    const finalPremium = getValue('FINALPREMIUM')
    const grossPremium = getValue('GROSSPREMIUM')
    const basePremium = getValue('BASEPREMIUM')

    if (!finalPremium && !grossPremium && !basePremium) {
        return null
    }

    // Parse addon premiums — match coverageMap codes first, then scan for _PREMIUM/_PREM keys
    const addonPremiums: ParsedPremiumData['addonPremiums'] = []
    const covMapByCode = new Map(
        (coverageMap || []).map((c) => [c.coveragecode.toUpperCase(), c])
    )
    const addedCodes = new Set<string>()

    // 1. From coverageMap (has proper display names)
    covMapByCode.forEach((cov) => {
        const premKeyShort = `${cov.coveragecode}_PREM`
        const premKeyLong = `${cov.coveragecode}_PREMIUM`
        const premium = getValue(premKeyShort) || getValue(premKeyLong)
        if (premium > 0) {
            addonPremiums.push({
                code: cov.coveragecode,
                name:
                    cov.coveragename ||
                    cov.coveragecode
                        .replace(/_/g, ' ')
                        .replace(/\b\w/g, (c) => c.toUpperCase()),
                premium,
            })
            addedCodes.add(cov.coveragecode.toUpperCase())
        }
    })

    // 2. Scan calc output for _PREMIUM/_PREM keys not already covered by coverageMap
    const premSuffixes = ['_PREMIUM', '_PREM']
    const skipKeys = new Set([
        'BASEPREMIUM',
        'GROSSPREMIUM',
        'FINALPREMIUM',
        'NETPREMIUM',
        'TOTALPREMIUM',
        'TOTALPAYABLEPREMIUM',
        'TOTALPAYABLEPREMIUM_MONTHLY',
        'ADDON_PREMIUM',
        'TOTAL_PREMIUM',
    ])
    for (const key of Object.keys(prData)) {
        const upper = key.toUpperCase()
        if (skipKeys.has(upper)) continue
        for (const suffix of premSuffixes) {
            if (!upper.endsWith(suffix)) continue
            const code = upper.slice(0, -suffix.length)
            if (!code || addedCodes.has(code)) break
            const premium = getValue(key)
            if (premium > 0) {
                // Use coverageMap name if available, otherwise format code as title case
                const mapEntry = covMapByCode.get(code)
                const name =
                    mapEntry?.coveragename ||
                    code
                        .replace(/_/g, ' ')
                        .replace(/\b\w/g, (c) => c.toUpperCase())
                addonPremiums.push({ code, name, premium })
                addedCodes.add(code)
            }
            break
        }
    }

    // Parse discounts
    const discounts: ParsedPremiumData['discounts'] = []
    const volumeDiscount = getValue('VOLUMEDISCOUNTAMT')
    const ncbDiscount = getValue('NCBDISCOUNTAMT')
    const deductibleCredit = getValue('DEDUCTIBLECREDITAMT')

    if (volumeDiscount > 0) {
        discounts.push({ name: 'Volume Discount', amount: volumeDiscount })
    }
    if (ncbDiscount > 0) {
        discounts.push({ name: 'No Claim Bonus', amount: ncbDiscount })
    }
    if (deductibleCredit > 0) {
        discounts.push({
            name: 'Higher Deductible Credit',
            amount: deductibleCredit,
        })
    }

    // Parse taxes
    const taxes: ParsedPremiumData['taxes'] = []
    const gstAmount = getValue('GSTAMOUNT')
    const cgst = getValue('CGST')
    const sgst = getValue('SGST')
    const igst = getValue('IGST')
    const gstRate = getValue('GSTRATE')

    if (cgst > 0 && sgst > 0) {
        const rate = gstRate ? (gstRate * 100) / 2 : 9
        taxes.push({ name: 'CGST', rate, amount: cgst })
        taxes.push({ name: 'SGST', rate, amount: sgst })
    } else if (igst > 0) {
        const rate = gstRate ? gstRate * 100 : 18
        taxes.push({ name: 'IGST', rate, amount: igst })
    } else if (gstAmount > 0) {
        const rate = gstRate ? gstRate * 100 : 18
        taxes.push({ name: 'GST', rate, amount: gstAmount })
    }

    const totalTax = taxes.reduce((sum, t) => sum + t.amount, 0)

    // Get min/max premium values
    const netPremium = getValue('NETPREMIUM')
    const minPremium = getValue('MINPREMIUM')
    const maxPremiumCap = getValue('MAXPREMIUMCAP')

    // Determine which adjustment was applied
    let premiumAdjustment: 'min' | 'max' | null = null
    if (minPremium > 0 && netPremium < minPremium) premiumAdjustment = 'min'
    else if (maxPremiumCap > 0 && finalPremium === maxPremiumCap)
        premiumAdjustment = 'max'

    // totalAddonPremium - read from API, fallback to sum of discovered addons
    const apiAddonPremium = getValue('TOTALADDONPREMIUM')
    const totalAddonPremium =
        apiAddonPremium > 0
            ? apiAddonPremium
            : addonPremiums.reduce((sum, a) => sum + a.premium, 0)

    // totalSectionsPremium - for FIRE CPIP, calculate from array if API doesn't provide it
    const apiTotalSectionsPrem = getValue('TOTALSECTIONSPREM')
    const calculatedSectionPremium = addonPremiums.reduce(
        (sum, addon) => sum + addon.premium,
        0
    )
    const totalSectionsPremium =
        apiTotalSectionsPrem > 0
            ? apiTotalSectionsPrem
            : calculatedSectionPremium

    // Manual UW adjustments (loading/discount applied by underwriter)
    const manualLoadingAmt = getValue('MANUALLOADINGAMT')
    const manualDiscountAmt = getValue('MANUALDISCOUNTAMT')
    const baseNetPremium = getValue('BASENETPREMIUM')

    return {
        basePremium,
        addonPremiums,
        totalAddonPremium,
        totalSectionsPremium,
        // TOTALPREMIUM = Base + Addons
        totalPremium: getValue('TOTALPREMIUM'),
        discounts,
        totalDiscount: getValue('TOTALDISCOUNTAMT'),
        // Manual UW adjustments
        baseNetPremium: baseNetPremium > 0 ? baseNetPremium : undefined,
        manualLoadingAmt: manualLoadingAmt > 0 ? manualLoadingAmt : undefined,
        manualDiscountAmt:
            manualDiscountAmt > 0 ? manualDiscountAmt : undefined,
        netPremium,
        taxes,
        totalTax,
        minPremium: minPremium > 0 ? minPremium : undefined,
        maxPremiumCap: maxPremiumCap > 0 ? maxPremiumCap : undefined,
        premiumAdjustment,
        stampDuty: getValue('STAMPDUTY'),
        finalPremium,
        // GROSSPREMIUM = After taxes (finalPremium + taxes)
        grossPremium,
        // TOTALPAYABLEPREMIUM = Rounded gross premium for payment
        totalPayablePremium: getValue('TOTALPAYABLEPREMIUM'),
        // TODO: TEMP - MODAL_PREM for ULIP sublob
        modalPrem: getValue('MODAL_PREM') || undefined,
        rawResponse: prData as Record<string, unknown>,
    }
}

// ─── Product Suggestion Types & Service ─────────────────────────────────

export interface SuggestionDetail {
    keyword: string
    keywordvalue: string
    keyworddisplay?: string
}

/** Raw API shape — suggestiondetail and calcoutput are inside suggestionoutput */
interface RawSuggestedProduct {
    setcode?: string
    suggestioncode: string
    suggestionname?: string
    suggestionoutput?: {
        suggestiondetail?: SuggestionDetail[]
        calcoutput?: Record<string, Record<string, number>>
    }
    /** Flat shape (some APIs return it this way) */
    suggestiondetail?: SuggestionDetail[]
    calcoutput?: Record<string, Record<string, number>>
}

/** Normalized shape consumed by UI */
export interface SuggestedProduct {
    suggestioncode: string
    suggestionname: string
    suggestiondetail: SuggestionDetail[]
    calcoutput?: Record<string, Record<string, number>>
}

export interface ProductSuggestionRequest {
    productid: number
    riderid: number
    lob: string
    sublob: string
    calcstep: string
    suggestionmethod: string
    companycode: string
    param: Record<string, InputParamValue>
}

export interface ProductSuggestionResponse {
    statusCode: number
    statusMsg: string
    response: {
        SuggestedProductList?: RawSuggestedProduct[]
    } | null
    message?: Array<{ key: string; value: string; type?: string }>
}

export interface ProductSuggestionResult {
    suggestions: SuggestedProduct[]
    messages: Array<{ key: string; value: string; type?: string }>
}

/**
 * Get product suggestions based on customer inputs.
 * Used in D2C (CUST role) flow to recommend plans with pre-calculated premiums.
 */
export async function getProductSuggestion(
    request: ProductSuggestionRequest
): Promise<ProductSuggestionResult> {
    const response = await apiClient.post<ProductSuggestionResponse>(
        API_ENDPOINTS.PRODUCT_CONFIG.SUGGESTION.GET_PRODUCT_SUGGESTION,
        request,
        { suppressToast: true }
    )

    const data = response.data
    if (data.statusCode !== 200) {
        throw new Error(data.statusMsg || 'Failed to get product suggestions')
    }

    // Normalize: flatten suggestionoutput into top-level fields
    const rawList = data.response?.SuggestedProductList || []
    const suggestions: SuggestedProduct[] = rawList.map((raw) => ({
        suggestioncode: raw.suggestioncode,
        suggestionname: raw.suggestionname || raw.suggestioncode,
        suggestiondetail:
            raw.suggestiondetail ||
            raw.suggestionoutput?.suggestiondetail ||
            [],
        calcoutput: raw.calcoutput || raw.suggestionoutput?.calcoutput,
    }))

    return {
        suggestions,
        messages: data.message || [],
    }
}

// ─── Coverage Master ─────────────────────────────────────────────────────────

/**
 * Fetch coverage master data for a given LOB/sub-LOB.
 * Returns coverage descriptions and metadata for UI display.
 */
export async function getCoverageMaster(
    lob: string,
    sublob: string
): Promise<import('./productConfig/types').CoverageMasterDTO[]> {
    const response = await apiClient.post(
        API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.GET_MASTER,
        { lob, sublob }
    )

    return response.data?.response || []
}

/**
 * Fetch coverage group master from GetCoverageGroupMaster API.
 * Returns group codes and display names for coverage sections.
 */
export async function getCoverageGroupMaster(
    lob: string,
    sublob: string
): Promise<import('./productConfig/types').CoverageGroupMasterDTO[]> {
    const response = await apiClient.post(
        API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.GET_GROUPS,
        { lob, sublob }
    )

    return response.data?.response || []
}
