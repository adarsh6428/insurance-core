/**
 * API Data Filter Utility
 * Filters form data for API calls by removing hidden fields based on keydependency rules
 */
import { isFundAllocKey } from './fundTransform'
import {
    buildFormDataParams,
    getRepeaterChildKeys,
    type InputParamValue,
} from '@/services/quoteCalculationService'
import type { ProductKeyword, ProductConfig } from '@/services/productConfig'

/**
 * Location data structure for Fire LOB
 */
interface FireLocation {
    id: string
    type: 'mandatory' | 'floater'
    coverages: Record<string, boolean>
    coverageData: Record<string, unknown>
    [key: string]: unknown
}

/**
 * Structured data handling:
 * - 'locations': filtered with filterLocations() (coverageData visibility check)
 * - 'repeaters': child fields filtered by keydependency visibility rules
 * - 'claims': passed through as-is (Fire LOB)
 */

/**
 * Fields to skip entirely when saving quotation data
 *
 * ARCHITECTURAL NOTE: With parseQuotationData now returning { formData, metadata },
 * these fields should ideally never be in formData. However, syncWithServer still
 * merges metadata into formData for UI component consumption. This SKIP_FIELDS
 * serves as a safety net to ensure metadata is NEVER saved back to inputjson.
 *
 * Categories:
 * 1. Saved separately via different APIs (documents, termsData)
 * 2. Calculated/output values from backend (premiumData, premiumAmount)
 * 3. Workflow state from GetQuotationString (wfstatus, workflowInfos, etc.)
 * 4. IDs passed via `ids` param, not inputjson
 * 5. Internal UI state (payment, quoteSubmitted)
 */
export const SKIP_FIELDS = [
    // Saved via separate APIs
    'documents',
    'termsData',
    // Calculated/output values from backend - never save back
    'premiumData',
    'premiumAmount',
    // Workflow fields from GetQuotationString metadata - not form data
    'wfstatus',
    'workflowInfos',
    'workflowCurrentRoles',
    'workflowAllowedActions',
    'lastactioncategory',
    'journeystatus',
    // IDs - passed via `ids` param to saveQuotation, not in inputjson
    'quotationid',
    'proposalid',
    'prospectid',
    // Internal UI/workflow state
    'payment',
    'quoteSubmitted',
    'proposalSubmitted',
]

/**
 * Filter coverageData fields inside a location based on visibility
 *
 * @param coverageData - The location's coverageData object
 * @param formValues - Root-level form values for context
 * @param checkFieldVisibility - Visibility check function
 * @returns Filtered coverageData with only visible fields
 */
function filterCoverageData(
    coverageData: Record<string, unknown>,
    formValues: Record<string, string>,
    checkFieldVisibility: (
        keyword: string,
        formValues: Record<string, string>
    ) => boolean
): Record<string, unknown> {
    const filtered: Record<string, unknown> = {}

    // Build combined values for visibility checking:
    // - Root form values (POLICYTYPE, etc.)
    // - CoverageData values (SFSP_STOCKBASIS, etc.)
    const combinedValues: Record<string, string> = { ...formValues }
    Object.entries(coverageData).forEach(([key, value]) => {
        if (typeof value === 'string') {
            combinedValues[key] = value
        }
    })

    Object.entries(coverageData).forEach(([key, value]) => {
        // Skip empty values
        if (value === null || value === undefined || value === '') {
            return
        }

        // For arrays (repeaters) and objects, pass through - they have their own structure
        if (
            Array.isArray(value) ||
            (typeof value === 'object' && value !== null)
        ) {
            filtered[key] = value
            return
        }

        // RISKLOCATION* fields are address fields - always include them regardless of visibility rules
        // Visibility rules are for UI display, not for data persistence
        if (key.startsWith('RISKLOCATION')) {
            filtered[key] = value
            return
        }

        // For other scalar values, check visibility
        if (checkFieldVisibility(key, combinedValues)) {
            filtered[key] = value
        }
    })

    return filtered
}

/**
 * Filter locations array, removing hidden fields from each location's coverageData
 *
 * @param locations - Array of FireLocation objects
 * @param formValues - Root-level form values for context
 * @param checkFieldVisibility - Visibility check function
 * @returns Locations array with filtered coverageData
 */
function filterLocations(
    locations: FireLocation[],
    formValues: Record<string, string>,
    checkFieldVisibility: (
        keyword: string,
        formValues: Record<string, string>
    ) => boolean
): FireLocation[] {
    return locations.map((loc) => ({
        ...loc,
        coverageData: filterCoverageData(
            loc.coverageData || {},
            formValues,
            checkFieldVisibility
        ),
    }))
}

/**
 * Filter repeater child fields by visibility (keydependency rules).
 * Hidden fields (e.g. INSUREDSA hidden by dependency) should not be sent to API.
 * Shared between filterFormDataForApi and getStepFormData.
 */
export function filterRepeatersByVisibility(
    repeaters: Record<string, Array<Record<string, string>>>,
    formValues: Record<string, string>,
    checkFieldVisibility: (
        keyword: string,
        formValues: Record<string, string>
    ) => boolean
): Record<string, Array<Record<string, string>>> {
    const filtered: Record<string, Array<Record<string, string>>> = {}
    Object.entries(repeaters).forEach(([repeaterKey, records]) => {
        if (!Array.isArray(records)) {
            filtered[repeaterKey] = records
            return
        }
        filtered[repeaterKey] = records.map((record) => {
            const filteredRecord: Record<string, string> = {}
            Object.entries(record).forEach(([fieldKey, fieldValue]) => {
                // Always keep the record id
                if (fieldKey === 'id') {
                    filteredRecord[fieldKey] = fieldValue
                    return
                }
                // Check visibility using root form values
                // (repeater child dependencies reference root-level keywords)
                if (checkFieldVisibility(fieldKey, formValues)) {
                    filteredRecord[fieldKey] = fieldValue
                }
            })
            return filteredRecord
        })
    })
    return filtered
}

/**
 * Filter form data for API calls
 * Removes hidden fields based on keydependency visibility rules
 * Note: DOB-derived fields (age) are handled in quoteCalculationService.ts
 *
 * @param formData - The full form data object
 * @param validKeywords - Array of valid keyword names from ProductConfig
 * @param checkFieldVisibility - Function to check if a field is visible based on keydependency
 * @param productKeywords - Optional product keywords for DB-aware repeater child detection
 * @returns Filtered form data with only visible fields
 */
export function filterFormDataForApi(
    formData: Record<string, unknown>,
    validKeywords: string[],
    checkFieldVisibility: (
        keyword: string,
        formValues: Record<string, string>
    ) => boolean,
    productKeywords?: ProductKeyword[]
): Record<string, unknown> {
    const filteredData: Record<string, unknown> = {}
    const formValues = formData as unknown as Record<string, string>

    // Exclude repeater child keys from root-level params (they go inside the repeaters object)
    // Uses both actual keys in repeater records AND DB config (parentkeyword → repeater)
    const repeaterChildKeys = getRepeaterChildKeys(formData)

    // Also exclude fields that the DB config says belong inside a repeater
    // (parentkeyword points to a Repeater keyword). This catches cases where the field
    // is at root level (e.g. from AddDefaultValues API) but not yet in repeater records.
    if (productKeywords) {
        const repeaterKeywords = new Set(
            productKeywords
                .filter((k) => k.keywordtype === 'Repeater')
                .map((k) => k.keyword)
        )
        productKeywords.forEach((k) => {
            if (
                k.parentkeyword &&
                repeaterKeywords.has(k.parentkeyword) &&
                k.keywordtype !== 'Repeater'
            ) {
                repeaterChildKeys.add(k.keyword)
            }
        })
    }

    Object.entries(formData).forEach(([key, value]) => {
        // Skip fields that are saved separately (documents saved with different logic)
        if (SKIP_FIELDS.includes(key)) {
            return
        }

        // Special handling for locations - filter coverageData fields based on visibility
        if (key === 'locations' && Array.isArray(value)) {
            filteredData[key] = filterLocations(
                value as FireLocation[],
                formValues,
                checkFieldVisibility
            )
            return
        }

        // Pass through claims as-is
        if (key === 'claims') {
            filteredData[key] = value
            return
        }

        // Filter repeater child fields by visibility (keydependency rules)
        if (
            key === 'repeaters' &&
            typeof value === 'object' &&
            value !== null
        ) {
            filteredData[key] = filterRepeatersByVisibility(
                value as Record<string, Array<Record<string, string>>>,
                formValues,
                checkFieldVisibility
            )
            return
        }

        // Pass through fund allocation keys (FUND_*_ALLOC) for LIFE/ULIP products
        // These are dynamically generated and transformed to FUNDDETAIL array in saveQuotation
        if (isFundAllocKey(key)) {
            filteredData[key] = value
            return
        }

        // Skip repeater child fields at root level — they're already inside the repeaters object
        // (e.g. INSUREDSA, INSUREDGENDER are inside INSUREDDETAILS repeater)
        if (repeaterChildKeys.has(key)) {
            return
        }

        // IMPORTANT: Only include fields that are valid ProductConfig keywords
        // Unknown fields (backend-added defaults, display params, etc.) are SKIPPED
        // This ensures we only save user-editable form data, not backend-calculated values
        if (!validKeywords.includes(key)) {
            return // Skip unknown fields
        }

        // Skip empty values
        if (value === '' || value === null || value === undefined) {
            return
        }

        // Only include fields that are visible based on keydependency rules.
        // Hidden fields (even with default values) should NOT be sent —
        // if keydependency hides a field, its value is irrelevant to the backend.
        if (checkFieldVisibility(key, formValues)) {
            filteredData[key] = value
        }
    })

    return filteredData
}

/**
 * Transform internal form state → proposal API format (proposalformdata).
 *
 * Internal format:
 *   { repeaters: { INSUREDDETAILS: [...], 'NOMINEEDETAILS:id': [...], BANKREPEATER: [...] }, ...root }
 *
 * API format:
 *   { INSUREDDETAILS: [{ ...fields, NOMINEEDETAILS: [...], APPOINTEEDETAILS: [...] }], BANKREPEATER: [...], ...root }
 *
 * - No `repeaters` wrapper in API format
 * - Scoped repeaters (KEY:parentId) are nested inside their parent INSUREDDETAILS record
 * - Non-scoped repeaters (BANKREPEATER) go at root level
 */
export function transformForProposalSave(
    data: Record<string, unknown>
): Record<string, unknown> {
    const result: Record<string, unknown> = {}
    const repeaters = data.repeaters as
        | Record<string, Array<Record<string, unknown>>>
        | undefined

    // Copy all non-repeater fields
    Object.entries(data).forEach(([key, value]) => {
        if (key !== 'repeaters') {
            result[key] = value
        }
    })

    if (!repeaters) return result

    // Separate scoped repeaters (KEY:parentId) from root repeaters
    const scopedRepeaters = new Map<
        string,
        Map<string, Array<Record<string, unknown>>>
    >()
    const rootRepeaters: Record<string, Array<Record<string, unknown>>> = {}

    Object.entries(repeaters).forEach(([key, records]) => {
        const colonIdx = key.indexOf(':')
        if (colonIdx !== -1) {
            // Scoped repeater: e.g. 'NOMINEEDETAILS:1773496200866_0'
            const repeaterKeyword = key.substring(0, colonIdx)
            const parentId = key.substring(colonIdx + 1)
            if (!scopedRepeaters.has(parentId)) {
                scopedRepeaters.set(parentId, new Map())
            }
            scopedRepeaters.get(parentId)!.set(repeaterKeyword, records)
        } else {
            rootRepeaters[key] = records
        }
    })

    // Process INSUREDDETAILS: merge scoped repeaters into each record
    if (rootRepeaters.INSUREDDETAILS) {
        result.INSUREDDETAILS = rootRepeaters.INSUREDDETAILS.map((record) => {
            const recordId = String(record.id || '')
            const merged: Record<string, unknown> = { ...record }
            // Nest scoped repeaters into this insured record
            const scoped = scopedRepeaters.get(recordId)
            if (scoped) {
                scoped.forEach((records, keyword) => {
                    merged[keyword] = records
                })
            }
            return merged
        })
        delete rootRepeaters.INSUREDDETAILS
    }

    // Place remaining root repeaters directly at root level
    Object.entries(rootRepeaters).forEach(([key, records]) => {
        result[key] = records
    })

    return result
}

/**
 * Transform proposal API format → internal form state.
 * Reverse of transformForProposalSave.
 *
 * - Detects repeater arrays at root level and moves them under `repeaters`
 * - Extracts nested arrays from INSUREDDETAILS records into scoped keys
 */
export function transformFromProposalLoad(
    data: Record<string, unknown>,
    repeaterKeywords: Set<string>
): Record<string, unknown> {
    const result: Record<string, unknown> = {}
    const repeaters: Record<string, Array<Record<string, unknown>>> = {}

    Object.entries(data).forEach(([key, value]) => {
        // Detect repeater arrays at root level
        if (repeaterKeywords.has(key) && Array.isArray(value)) {
            if (key === 'INSUREDDETAILS') {
                // Extract nested scoped repeaters from each insured record
                repeaters[key] = (value as Array<Record<string, unknown>>).map(
                    (record) => {
                        const flatRecord: Record<string, unknown> = {}
                        Object.entries(record).forEach(
                            ([fieldKey, fieldValue]) => {
                                if (Array.isArray(fieldValue)) {
                                    // Nested array = scoped repeater (e.g. NOMINEEDETAILS)
                                    const scopedKey = `${fieldKey}:${record.id || ''}`
                                    repeaters[scopedKey] = fieldValue as Array<
                                        Record<string, unknown>
                                    >
                                } else {
                                    flatRecord[fieldKey] = fieldValue
                                }
                            }
                        )
                        return flatRecord
                    }
                )
            } else {
                repeaters[key] = value as Array<Record<string, unknown>>
            }
        } else {
            result[key] = value
        }
    })

    if (Object.keys(repeaters).length > 0) {
        result.repeaters = repeaters
    }

    return result
}

/**
 * Build filtered API params from formData — shared by premium calculation and suggestions.
 * Applies visibility filtering + keyword validation + type conversion in a single pipeline.
 *
 * @param excludeSections - Optional section codes to exclude (e.g. ['COVERAGESECTION'] for D2C before suggestion)
 */
export function buildFilteredApiParams({
    lob,
    formData,
    productConfig,
    checkFieldVisibility,
    excludeSections,
}: {
    lob: string
    formData: Record<string, unknown>
    productConfig: ProductConfig | null
    checkFieldVisibility: (
        keyword: string,
        formValues: Record<string, string>
    ) => boolean
    excludeSections?: string[]
}): Record<string, InputParamValue> {
    // Filter keywords by section if excludeSections is provided
    const keywords = excludeSections?.length
        ? productConfig?.keywords.filter(
              (k: ProductKeyword) => !excludeSections.includes(k.keywordsection)
          ) || []
        : productConfig?.keywords || []
    const validKeywords = keywords.map((k: ProductKeyword) => k.keyword)
    const filtered = filterFormDataForApi(
        formData,
        validKeywords,
        checkFieldVisibility
    )
    const result = buildFormDataParams({
        lob,
        formData: filtered,
        validKeywords,
        productKeywords: keywords,
    })

    // Explicitly clear fields that are ACTIVELY hidden by dependency rules.
    // When savequote=true, the backend merges new params with previously saved data.
    // Without explicit clearing, hidden fields (e.g., PR_SI hidden when COVERAGETYPE=INFI)
    // persist from a previous save, causing DEPENDENTKEYWORDNOTALLOWED validation errors.
    //
    // We check dependencies from productConfig to distinguish "actively hidden"
    // (controller has a value + rules say hide) from "undetermined" (controller is empty).
    // Sending '' for undetermined fields breaks backend formulas expecting numbers.
    const formValues = formData as unknown as Record<string, string>
    const repeaterChildKeys = getRepeaterChildKeys(formData)
    if (productConfig) {
        const deps =
            productConfig.fieldDependencies?.length > 0
                ? productConfig.fieldDependencies
                : productConfig.dependencies.filter(
                      (d) => !d.actionedkeywordvalue
                  )
        for (const keyword of validKeywords) {
            if (keyword in result || repeaterChildKeys.has(keyword)) continue
            const fieldDeps = deps.filter((d) => d.actionedkeyword === keyword)
            if (fieldDeps.length === 0) continue
            const controllerKeywords = [
                ...new Set(fieldDeps.map((d) => d.changedkeyword)),
            ]
            const hasActiveController = controllerKeywords.some(
                (ck) => !!formValues[ck]
            )
            if (!hasActiveController) continue
            if (!checkFieldVisibility(keyword, formValues)) {
                result[keyword] = ''
            }
        }
    }

    return result
}
