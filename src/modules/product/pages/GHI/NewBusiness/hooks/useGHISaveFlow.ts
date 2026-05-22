/**
 * useGHISaveFlow - Step-wise save orchestration for GHI quotations
 *
 * Exports a single `handleStepSave` callback matching BaseQuoteWizard's `onStepSave` signature.
 *
 * GHI save flow:
 * 1. Create Quotation Group → get quotationgroupid
 * 2. Create DRAFT Quotation immediately after group → get quotationid (both IDs available from step 1)
 * 3. Save step data via SaveQuotationAttribute with attributetype = original keywordsection
 * 4. Attribute-level ID routing: RISKPAGE/COVERSECTION saved with quotationid (separate API call);
 *    all other types saved with quotationgroupid only (no quotationid in request)
 * 5. Save full quotation via SaveQuotation at Review step (with quotationgroupid + full inputjson)
 */
import React, { useCallback, useRef } from 'react'
import { useUIStore } from '@/store'
import { useGHIStore } from '../../store/ghiStore'
import { useTranslation } from '@/context/LanguageContext'
import {
    saveQuotationGroup,
    saveCustomerData,
    saveQuotationAttribute,
    saveGHIQuotation,
} from '../../services'
import type { QuotationAttributeItem } from '../../services'
import {
    GHI_ATTRIBUTE_TYPES,
    GHI_WIZARD_STEPS,
    GHI_RECORD_STATUS,
    GHI_PLAN_STATUS,
} from '../../constants/ghi'
import type {
    IGHIFormData,
    IGHICoverageSectionState,
    IDemographyRow,
} from '../../types/ghi.types'
import type { StepDefinition } from '@nvest-solutions/common-react-components'
import type { ProductConfig } from '@/services/productConfig/types'
import type { BaseFormData } from '@/types'
import { createWizardMeta } from '@modules/product/pages/NewBusiness/Shared/utils'
import { logger } from '@/utils'
import { storage } from '@/hooks/useStorage'
import { getTodayApiFormat } from '@/constants/date'
import { parseKeywordMetadata } from '@/services/productConfig/fieldUtils'
import { checkFieldVisibility } from '@/services/productConfig/dependencies'
import { isLimitListKeyword } from '../steps/components/LimitListEditor/limitListSchema'

// ============================================================================
// uisection → original keywordsection mapping
// For fields where apiKeywordsection is not set (non-GHI or no metadata override),
// the field's keywordsection IS the correct API section.
// ============================================================================

/** Map of uisection (UI display) → original keywordsection (API save) for sections that differ */
export const UI_TO_API_SECTION: Record<string, string> = {
    COVERAGE_DATA: 'COVERSECTION',
    POLICYCONFIG: 'RISKPAGE',
    FAMILYCONFIG: 'RISKPAGE',
    DEMOGRAPHY_DETAIL: 'RISKPAGE',
    INSTALLMENTDETAIL: 'RISKPAGE',
    CLAIMSHISTORY: 'PREVIOUSPOLICYSECTION',
    LIVESCONFIG: 'PREVIOUSPOLICYSECTION',
    SICONFIG: 'PREVIOUSPOLICYSECTION',
    GSTDETAIL: 'CLIENTDETAIL',
    ADDRESSDETAIL: 'CLIENTDETAIL',
    CONTACTDETAIL: 'CLIENTDETAIL',
    BANKINGDETAIL: 'CLIENTDETAIL',
    MULTIBROKER: 'MULTIPLEBROKERSECTION',
}

/** API sections deferred to a specific wizard step.
 *  Non-owner steps skip these; the owner step expands to gather ALL keywords. */
const DEFERRED_API_SECTIONS: Record<string, string> = {
    PREVIOUSPOLICYSECTION: GHI_WIZARD_STEPS.HISTORY,
}

/** Attribute types that are quotation-level (saved with quotationid).
 *  All other types are group-level (saved with quotationgroupid only). */
const QUOTATION_LEVEL_ATTR_TYPES: Set<string> = new Set([
    GHI_ATTRIBUTE_TYPES.RISK_PAGE, // 'RISKPAGE'
    GHI_ATTRIBUTE_TYPES.COVERAGE, // 'COVERSECTION'
])

// ============================================================================
// Multiselect value conversion for API
// UI stores multiselect as comma-separated strings (e.g., "SELF,SPOUSE").
// API expects typed arrays: string[] or number[] depending on keyworddatatype.
// ============================================================================

export interface MultiselectInfo {
    multiselectFields: Set<string>
    numericFields: Set<string>
}

/**
 * Scan ProductConfig keywords to identify multiselect fields and their datatypes.
 * Multiselect: metadata contains ISMULTISELECT=Y
 * Numeric: keyworddatatype is integer/decimal/number
 */
export function getMultiselectKeywords(
    productConfig: ProductConfig
): MultiselectInfo {
    const multiselectFields = new Set<string>()
    const numericFields = new Set<string>()

    for (const kw of productConfig.keywords) {
        const meta = parseKeywordMetadata(kw)
        if (meta.ISMULTISELECT === 'Y' || meta.ismultiselect === 'Y') {
            multiselectFields.add(kw.keyword)
            const dt = (kw.keyworddatatype ?? '').toLowerCase()
            if (dt === 'integer' || dt === 'decimal' || dt === 'number') {
                numericFields.add(kw.keyword)
            }
        }
    }

    return { multiselectFields, numericFields }
}

/**
 * Convert a single multiselect value to a typed array for API.
 *
 * Handles all possible input shapes:
 * - comma-string "A,B,C" → ["A","B","C"]  or  "100,200" → [100,200]
 * - single string "A"    → ["A"]           or  "100"     → [100]
 * - already array         → pass through (coerce to number[] if numeric)
 * - single number         → [number]
 */
export function toMultiselectArray(
    value: unknown,
    isNumeric: boolean
): unknown[] {
    // Already an array — ensure correct element types
    if (Array.isArray(value)) {
        return isNumeric ? value.map(Number).filter((n) => !isNaN(n)) : value
    }

    // String — split on comma (works for both single and multi)
    if (typeof value === 'string') {
        const parts = value
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        return isNumeric ? parts.map(Number).filter((n) => !isNaN(n)) : parts
    }

    // Single number — wrap
    if (typeof value === 'number' && !isNaN(value)) {
        return [value]
    }

    // Fallback — wrap as single-element array
    return value != null ? [value] : []
}

/**
 * Normalize FLAG/YESNO keyword values to API-expected 'Y'/'N' strings.
 * YesNoToggle (used by DynamicSectionRenderer) stores 'true'/'false' strings;
 * the API expects 'Y'/'N' for FLAG/YESNO keyword types.
 */
function normalizeFlagValue(
    value: unknown,
    keywordType?: string | null
): unknown {
    const type = keywordType?.toUpperCase()
    if (type === 'FLAG' || type === 'YESNO') {
        if (value === true || value === 'true') return 'Y'
        if (value === false || value === 'false') return 'N'
    }
    return value
}

/**
 * Build set of keyword names that are hidden (should not be sent to API).
 * Combines static (defaultuibehavior=HIDE) and dynamic (dependency-based) hidden fields.
 */
export function getHiddenKeywords(
    productConfig: ProductConfig,
    formData: Record<string, string>
): Set<string> {
    const hidden = new Set<string>()
    for (const kw of productConfig.keywords) {
        if (kw.defaultuibehavior?.toUpperCase() === 'HIDE') {
            hidden.add(kw.keyword)
        } else if (!checkFieldVisibility(productConfig, kw.keyword, formData)) {
            hidden.add(kw.keyword)
        }
    }
    return hidden
}

/**
 * Helper to safely access nested coverage sections
 */
function getCoverageSections(
    formData: IGHIFormData
): Record<string, IGHICoverageSectionState> {
    const sections = (formData as Record<string, unknown>).coverageSections
    return sections && typeof sections === 'object'
        ? (sections as Record<string, IGHICoverageSectionState>)
        : {}
}

/**
 * Helper to safely access a specific property from formData
 */
function getFormDataProperty(formData: IGHIFormData, key: string): unknown {
    return (formData as Record<string, unknown>)[key]
}

/**
 * Build coverage attribute data for COVERSECTION attribute type.
 * Coverage data includes limitList arrays that are NOT ProductConfig keywords.
 *
 * Key rules:
 * - Skip limit keywords (LIM_*) from flat keyword loop — they are managed by LimitListEditor
 * - Skip keywords belonging to disabled coverages (only send _FLAG: 'N')
 * - Read limit list from formData[LIM_*_LIST] (where LimitListEditor stores it)
 * - Sanitize limit lists before API send (strip DISPLAY_*, auto-derived NOLIVES, etc.)
 * - Skip hidden fields (static defaultuibehavior or dynamic dependency-based)
 */
export function buildCoverageAttributeData(
    formData: IGHIFormData,
    productConfig: ProductConfig
): Record<string, unknown> {
    const coverageData: Record<string, unknown> = {}
    const msInfo = getMultiselectKeywords(productConfig)
    const formRecord = formData as Record<string, string>

    // Build keyword lookup for quick visibility checks on coverage state.values keys
    const keywordMap = new Map(
        productConfig.keywords.map((kw) => [kw.keyword, kw])
    )

    // Build set of enabled coverage codes for filtering
    const coverageSections = getCoverageSections(formData)
    const enabledCoverages = new Set(
        Object.entries(coverageSections)
            .filter(([, state]) => state.enabled)
            .map(([code]) => code)
    )

    // 1. Add flat ProductConfig keywords from COVERAGE_DATA section
    //    Skip: limit keywords (managed by LimitListEditor), disabled coverage keywords, hidden fields
    const coverageKeywords = productConfig.keywords.filter(
        (kw) => kw.keywordsection === 'COVERAGE_DATA'
    )
    coverageKeywords.forEach((kw) => {
        // Skip limit keywords — they would appear as stray top-level keys
        if (isLimitListKeyword(kw.keyword)) return
        // Skip keywords belonging to disabled coverages
        if (kw.coveragecode && !enabledCoverages.has(kw.coveragecode)) return
        // Skip hidden fields (static defaultuibehavior or dynamic dependency-based)
        if (kw.defaultuibehavior?.toUpperCase() === 'HIDE') return
        if (!checkFieldVisibility(productConfig, kw.keyword, formRecord)) return
        // Skip System/Output fields — they are not rendered on the UI and should not be saved
        const io = kw.inputoroutput?.toUpperCase()
        if (io && io !== 'I' && io !== 'INPUT') return

        let value = (formData as Record<string, unknown>)[kw.keyword]
        if (value === undefined || value === null || value === '') return
        if (msInfo.multiselectFields.has(kw.keyword)) {
            value = toMultiselectArray(
                value,
                msInfo.numericFields.has(kw.keyword)
            )
        }
        coverageData[kw.keyword] = normalizeFlagValue(value, kw.keywordtype)
    })

    // 2. Add coverage section states (flags, field values, AND limitList arrays)
    if (Object.keys(coverageSections).length > 0) {
        Object.entries(coverageSections).forEach(([sectionKey, state]) => {
            if (state.enabled) {
                coverageData[`${sectionKey}_FLAG`] = 'Y'
                // Add field values (apply multiselect conversion, skip hidden fields)
                Object.entries(state.values).forEach(([k, v]) => {
                    if (v === undefined || v === null || v === '') return
                    // Skip hidden fields — check keyword definition if it exists in ProductConfig
                    const kwDef = keywordMap.get(k)
                    if (kwDef) {
                        if (kwDef.defaultuibehavior?.toUpperCase() === 'HIDE')
                            return
                        if (!checkFieldVisibility(productConfig, k, formRecord))
                            return
                        const io = kwDef.inputoroutput?.toUpperCase()
                        if (io && io !== 'I' && io !== 'INPUT') return
                    }
                    coverageData[k] = msInfo.multiselectFields.has(k)
                        ? toMultiselectArray(v, msInfo.numericFields.has(k))
                        : normalizeFlagValue(v, kwDef?.keywordtype)
                })
                // Add limit lists from formData (where LimitListEditor stores them)
                const limitListKey = `LIM_${sectionKey}_LIST`
                const limitList = (formData as Record<string, unknown>)[
                    limitListKey
                ]
                if (Array.isArray(limitList) && limitList.length > 0) {
                    coverageData[limitListKey] = limitList
                }
            } else {
                // Disabled coverage: only send flag — no child keyword values
                coverageData[`${sectionKey}_FLAG`] = 'N'
            }
        })
    }

    return coverageData
}

/**
 * Determine the step the user should resume at after saving.
 *
 * - Sub-step save, NOT last sub-step → same step (user still within this step)
 * - Last sub-step or no sub-steps → next step from stepsRef
 * - No next step (last wizard step) → current step
 */
function getResumeStep(
    stepDef: StepDefinition,
    activeSubStep: number | undefined,
    stepsRef: React.RefObject<StepDefinition[]>
): { id: number; key: string | undefined } {
    const subStepsCount = stepDef.subSteps?.length ?? 0
    const isLastSubStep =
        subStepsCount === 0 ||
        (activeSubStep !== undefined && activeSubStep >= subStepsCount - 1)

    if (!isLastSubStep) {
        // Still within this step — resume here
        return { id: stepDef.id, key: stepDef.key }
    }

    // Find next step in the current steps array
    const steps = stepsRef.current ?? []
    const currentIndex = steps.findIndex((s) => s.id === stepDef.id)
    const nextStep =
        currentIndex >= 0 && currentIndex < steps.length - 1
            ? steps[currentIndex + 1]
            : undefined

    if (nextStep) {
        return { id: nextStep.id, key: nextStep.key }
    }

    // Last wizard step — stay on current
    return { id: stepDef.id, key: stepDef.key }
}

/**
 * Hook for step-wise GHI save flow
 * Returns handleStepSave callback matching onStepSave signature
 *
 * @param stepsRef - Ref to the current wizard steps array. Used to compute the
 *   resume step (the step AFTER the one being saved). A ref avoids callback churn.
 */
export function useGHISaveFlow(stepsRef: React.RefObject<StepDefinition[]>) {
    const { showToast } = useUIStore()
    const { t } = useTranslation()
    const groupIdRef = useRef<string | null>(null)
    const customerIdRef = useRef<string | null>(null)
    const quotationIdRef = useRef<string | null>(null)

    /**
     * Ensure customer record exists (create once, cache ID)
     * Returns null if PROPOSERNAME not yet available (early sub-steps)
     */
    const ensureCustomerId = useCallback(
        async (formData: IGHIFormData): Promise<string | null> => {
            if (customerIdRef.current) {
                return customerIdRef.current
            }

            // Skip customer creation if proposer name not yet filled (e.g., RM/IMD sub-step)
            const proposerName = getFormDataProperty(
                formData,
                'PROPOSERNAME'
            ) as string
            if (!proposerName || !proposerName.trim()) {
                logger.info(
                    'GHI',
                    'Skipping customer creation - PROPOSERNAME not set'
                )
                return null
            }

            const response = await saveCustomerData(
                formData as Record<string, unknown>
            )
            const customerId = response.data.customerid
            if (!customerId) {
                throw new Error('No customer ID returned from SaveCustomerData')
            }
            customerIdRef.current = customerId
            storage.updateObject('selectedConfig', { customerid: customerId })
            return customerId
        },
        []
    )

    /**
     * Ensure quotation group exists (create if needed)
     */
    const ensureQuotationGroup = useCallback(
        async (
            existingGroupId?: string,
            customerid?: string
        ): Promise<string> => {
            if (existingGroupId) {
                groupIdRef.current = existingGroupId
                return existingGroupId
            }

            if (groupIdRef.current) {
                return groupIdRef.current
            }

            const response = await saveQuotationGroup(undefined, customerid)
            const responseData = response.data
            logger.info(
                'GHI',
                `SaveQuotationGroup response: ${JSON.stringify(responseData)}`
            )

            // Handle multiple response formats robustly
            let groupId = responseData.response?.quotationgroupid
            // If response is an array, take first element
            if (!groupId && Array.isArray(responseData.response)) {
                groupId = responseData.response[0]?.quotationgroupid
            }
            // Try flat response (some APIs return quotationgroupid at root level)
            if (!groupId) {
                const flatResponse = response.data as unknown as Record<
                    string,
                    unknown
                >
                groupId = flatResponse.quotationgroupid as string | undefined
            }
            if (!groupId) {
                throw new Error('No quotation group ID returned')
            }
            groupIdRef.current = groupId
            return groupId
        },
        []
    )

    /**
     * Group fields from formData by their apiKeywordsection
     * Uses ProductConfig keywords to determine which section each field belongs to
     */
    const groupFieldsByApiSection = useCallback(
        (
            formData: IGHIFormData,
            stepSections: string[],
            productConfig: ProductConfig,
            skipApiSections?: Set<string>,
            expandApiSections?: Set<string>
        ): Map<string, Record<string, unknown>> => {
            const grouped = new Map<string, Record<string, unknown>>()
            const msInfo = getMultiselectKeywords(productConfig)
            const formRecord = formData as unknown as Record<string, string>

            // Get keywords where keywordsection (=uisection) is in step.sections
            // Owner step: also pull in keywords from OTHER sections that map to expanded API sections
            const stepKeywords = productConfig.keywords.filter((kw) => {
                if (stepSections.includes(kw.keywordsection)) return true
                if (expandApiSections) {
                    const api =
                        kw.apiKeywordsection ||
                        UI_TO_API_SECTION[kw.keywordsection] ||
                        kw.keywordsection
                    return expandApiSections.has(api)
                }
                return false
            })

            // Pre-compute set of repeater parent keywords for efficient child detection
            const repeaterParents = new Set(
                stepKeywords
                    .filter((kw) => kw.keywordtype === 'Repeater')
                    .map((kw) => kw.keyword)
            )

            // Group by apiKeywordsection (=original keywordsection for API save)
            stepKeywords.forEach((kw) => {
                // ── Repeater parent: read array from formData.repeaters, strip UI-only 'id' ──
                if (kw.keywordtype === 'Repeater') {
                    const records = (formData as BaseFormData).repeaters?.[
                        kw.keyword
                    ]
                    if (!records || records.length === 0) return
                    const apiRecords = records
                        .map(({ id, ...fields }: Record<string, string>) =>
                            Object.fromEntries(
                                Object.entries(fields).filter(
                                    ([, v]) =>
                                        v !== undefined &&
                                        v !== null &&
                                        v !== ''
                                )
                            )
                        )
                        .filter(
                            (r: Record<string, unknown>) =>
                                Object.keys(r).length > 0
                        )
                    if (apiRecords.length === 0) return
                    const apiSection =
                        kw.apiKeywordsection ||
                        UI_TO_API_SECTION[kw.keywordsection] ||
                        kw.keywordsection
                    if (skipApiSections?.has(apiSection)) return
                    if (!grouped.has(apiSection)) grouped.set(apiSection, {})
                    grouped.get(apiSection)![kw.keyword] = apiRecords
                    return
                }

                // ── Skip children of repeaters — their data is inside the repeater array above ──
                if (kw.parentkeyword && repeaterParents.has(kw.parentkeyword))
                    return

                // Skip hidden fields (static defaultuibehavior or dynamic dependency-based)
                if (kw.defaultuibehavior?.toUpperCase() === 'HIDE') return
                if (
                    !checkFieldVisibility(productConfig, kw.keyword, formRecord)
                )
                    return
                // Skip System/Output fields — they are not rendered on the UI and should not be saved
                const io = kw.inputoroutput?.toUpperCase()
                if (io && io !== 'I' && io !== 'INPUT') return

                let value = (formData as Record<string, unknown>)[kw.keyword]
                if (value === undefined || value === null || value === '')
                    return

                // Convert multiselect comma-strings to typed arrays for API
                if (msInfo.multiselectFields.has(kw.keyword)) {
                    value = toMultiselectArray(
                        value,
                        msInfo.numericFields.has(kw.keyword)
                    )
                }

                // Use apiKeywordsection if set (GHI override), otherwise use keywordsection
                const apiSection =
                    kw.apiKeywordsection ||
                    UI_TO_API_SECTION[kw.keywordsection] ||
                    kw.keywordsection
                if (skipApiSections?.has(apiSection)) return

                if (!grouped.has(apiSection)) {
                    grouped.set(apiSection, {})
                }
                grouped.get(apiSection)![kw.keyword] = normalizeFlagValue(
                    value,
                    kw.keywordtype
                )
            })

            return grouped
        },
        []
    )

    /**
     * Save step attributes (steps 1-4, data steps only)
     * Groups form data by apiKeywordsection and saves as attribute items
     *
     * @param sectionsOverride - Caller-resolved sections to save. If undefined, uses all stepDef.sections.
     *   Branch A (incremental): current sub-tab sections only
     *   Branch C (first save): accumulated sections from sub-steps 0..activeSubStep
     * @param isreplace - When true, replaces existing attribute data. When false, merges.
     *   Backend DTO defaults to "Y" (replace) when omitted — always send explicitly.
     */
    const saveStepAttributes = useCallback(
        async (
            stepDef: StepDefinition,
            formData: IGHIFormData,
            groupId: string,
            productConfig: ProductConfig,
            sectionsOverride?: string[],
            isreplace: boolean = false,
            quotationid?: string,
            skipApiSections?: Set<string>,
            expandApiSections?: Set<string>
        ): Promise<void> => {
            const attributeItems: QuotationAttributeItem[] = []

            // Step 4 (Coverage) needs explicit handling for limitList
            const isCoverageStep = stepDef.sections?.includes('COVERAGE_DATA')

            if (isCoverageStep) {
                const coverageData = buildCoverageAttributeData(
                    formData,
                    productConfig
                )
                if (Object.keys(coverageData).length > 0) {
                    attributeItems.push({
                        attributetype: GHI_ATTRIBUTE_TYPES.COVERAGE,
                        data: coverageData,
                    })
                }
            } else {
                // Use caller-provided sections or fall back to all step sections
                const sectionsToSave =
                    sectionsOverride || stepDef.sections || []
                logger.info(
                    'GHI',
                    `Saving sections: ${JSON.stringify(sectionsToSave)}`
                )

                // Steps 1-3: Use ProductConfig-based field grouping by apiKeywordsection
                const grouped = groupFieldsByApiSection(
                    formData,
                    sectionsToSave,
                    productConfig,
                    skipApiSections,
                    expandApiSections
                )

                grouped.forEach((data, apiSection) => {
                    if (Object.keys(data).length > 0) {
                        attributeItems.push({
                            attributetype: apiSection,
                            data,
                        })
                    }
                })

                // Step 3 (Policy Setup): Add demography data to RISKPAGE
                if (
                    getFormDataProperty(formData, 'demography') &&
                    Array.isArray(
                        getFormDataProperty(formData, 'demography')
                    ) &&
                    (
                        getFormDataProperty(
                            formData,
                            'demography'
                        ) as IDemographyRow[]
                    ).length > 0 &&
                    sectionsToSave.includes('DEMOGRAPHY_DETAIL')
                ) {
                    const existingRiskPage = attributeItems.find(
                        (item) =>
                            item.attributetype === GHI_ATTRIBUTE_TYPES.RISK_PAGE
                    )
                    const demographyPayload = {
                        DEMOGRAPHYDETAILS: (
                            getFormDataProperty(
                                formData,
                                'demography'
                            ) as IDemographyRow[]
                        ).map((row: IDemographyRow) => ({
                            FROMAGEDEMOGRAPHY: row.fromAge,
                            TOAGEDEMOGRAPHY: row.toAge,
                            SIDEMOGRAPHY: row.sumInsured,
                            COUNTOFMEMBERS: row.countOfMembers,
                        })),
                    }
                    if (existingRiskPage) {
                        Object.assign(existingRiskPage.data, demographyPayload)
                    } else {
                        attributeItems.push({
                            attributetype: GHI_ATTRIBUTE_TYPES.RISK_PAGE,
                            data: demographyPayload,
                        })
                    }
                }
            }

            if (attributeItems.length > 0) {
                // Split items by attribute level: quotation-level (RISKPAGE, COVERSECTION) vs group-level.
                // SaveQuotationAttribute has quotationid at the request level, so mixed types need separate calls.
                const quotationLevelItems = attributeItems.filter((i) =>
                    QUOTATION_LEVEL_ATTR_TYPES.has(i.attributetype)
                )
                const groupLevelItems = attributeItems.filter(
                    (i) => !QUOTATION_LEVEL_ATTR_TYPES.has(i.attributetype)
                )

                const calls: Promise<unknown>[] = []
                if (groupLevelItems.length > 0) {
                    calls.push(
                        saveQuotationAttribute(
                            groupId,
                            groupLevelItems,
                            isreplace
                        )
                    )
                }
                if (quotationLevelItems.length > 0) {
                    calls.push(
                        saveQuotationAttribute(
                            groupId,
                            quotationLevelItems,
                            isreplace,
                            quotationid
                        )
                    )
                }
                await Promise.all(calls)

                // Multi-plan RISKPAGE duplication: When saving Policy Setup (RISKPAGE),
                // also save to all other plan quotationids so the calc engine can read them.
                const riskPageItems = quotationLevelItems.filter(
                    (i) => i.attributetype === GHI_ATTRIBUTE_TYPES.RISK_PAGE
                )
                if (riskPageItems.length > 0) {
                    const planVariants = useGHIStore.getState().planVariants
                    if (planVariants.length > 1) {
                        const otherPlanIds = planVariants
                            .map((p) => p.quotationid)
                            .filter((id) => id !== quotationid)
                        const riskPageCopyCalls = otherPlanIds.map((pid) =>
                            saveQuotationAttribute(
                                groupId,
                                riskPageItems,
                                isreplace,
                                pid
                            )
                        )
                        await Promise.all(riskPageCopyCalls)
                        logger.info(
                            'GHI',
                            `RISKPAGE duplicated to ${otherPlanIds.length} other plan(s)`
                        )
                    }
                }
            }
        },
        [groupFieldsByApiSection]
    )

    /**
     * Save full quotation (at Review step or forceFullSave)
     * GHI does NOT send inputparams in SaveQuotation — all data is stored via SaveQuotationAttribute.
     * SaveQuotation only updates the quotation record status (ACTV).
     */
    const saveFullQuotation = useCallback(
        async (
            _formData: IGHIFormData,
            groupId: string,
            ids: { quotationid?: string; proposalid?: string }
        ): Promise<{ quotationid?: string; proposalid?: string } | null> => {
            const response = await saveGHIQuotation({
                quotationid: ids.quotationid,
                quotationgroupid: groupId,
                inputData: {},
                status: GHI_RECORD_STATUS.ACTIVE,
            })

            if (response.data?.statusCode === 200 && response.data.response) {
                return response.data.response
            }

            return null
        },
        []
    )

    /**
     * Resolve which sections to save for the current sub-step (incremental)
     * Returns undefined if no sub-step info → caller uses all step sections
     */
    const resolveCurrentSubStepSections = (
        stepDef: StepDefinition,
        activeSubStep?: number
    ): string[] | undefined => {
        if (
            activeSubStep === undefined ||
            !stepDef.subSteps ||
            !stepDef.subStepSections
        ) {
            return undefined
        }
        const subStepName = stepDef.subSteps[activeSubStep]
        return subStepName ? stepDef.subStepSections[subStepName] : undefined
    }

    /**
     * Resolve accumulated sections from sub-steps 0..activeSubStep (first save)
     * Returns undefined if no sub-step info → caller uses all step sections
     */
    const resolveAccumulatedSections = (
        stepDef: StepDefinition,
        activeSubStep?: number
    ): string[] | undefined => {
        if (
            activeSubStep === undefined ||
            !stepDef.subSteps ||
            !stepDef.subStepSections
        ) {
            return undefined
        }
        const accumulated: string[] = []
        for (let i = 0; i <= activeSubStep; i++) {
            const name = stepDef.subSteps[i]
            const subSections = name ? stepDef.subStepSections[name] : undefined
            if (subSections) accumulated.push(...subSections)
        }
        return accumulated.length > 0 ? accumulated : undefined
    }

    /**
     * Persist wizard resume metadata in quotation group's metadata (JSONB) field.
     * Called after attribute saves — NOT as an attribute type (WIZARDMETA is not a valid KEYWORDSECTION).
     */
    const saveWizardMeta = useCallback(
        async (
            groupId: string,
            stepId: number,
            stepKey?: string,
            typeOfBusiness?: string
        ): Promise<void> => {
            const wizardMeta = {
                ...createWizardMeta(stepId, stepKey),
                ...(typeOfBusiness ? { typeOfBusiness } : {}),
            }
            await saveQuotationGroup(
                groupId,
                customerIdRef.current || undefined,
                JSON.stringify(wizardMeta)
            )
        },
        []
    )

    /**
     * Create a DRAFT quotation record to establish quotationid.
     * Called before the first RISKPAGE attribute save (Policy Setup step).
     * Sends no input data — only standard params (productid, lob, sublob, companycode, userid, etc.).
     * Throws on failure to prevent saving RISKPAGE without quotationid.
     */
    const createDraftQuotation = useCallback(
        async (groupId: string): Promise<string> => {
            logger.info('GHI', 'Creating DRAFT quotation (empty inputjson)')
            const response = await saveGHIQuotation({
                quotationgroupid: groupId,
                effectivedate: getTodayApiFormat(),
                inputData: {},
                status: GHI_PLAN_STATUS.DRAFT,
            })

            const quotationid = response.data?.response?.quotationid
            if (!quotationid) {
                throw new Error(
                    `DRAFT quotation creation failed — no quotationid returned. Response: ${JSON.stringify(response.data)}`
                )
            }
            logger.info('GHI', `DRAFT quotation created: ${quotationid}`)
            useGHIStore.getState().addFreshDraftId(quotationid)
            return quotationid
        },
        []
    )

    /**
     * Ensure a quotationid exists (create DRAFT if needed, cache in ref).
     * Called early in both Branch A and C so quotationid is available from step 1.
     */
    const ensureQuotationId = useCallback(
        async (groupId: string, existingId?: string): Promise<string> => {
            if (existingId) {
                quotationIdRef.current = existingId
                return existingId
            }
            if (quotationIdRef.current) return quotationIdRef.current
            const id = await createDraftQuotation(groupId)
            quotationIdRef.current = id
            return id
        },
        [createDraftQuotation]
    )

    /**
     * Main save handler matching BaseQuoteWizard's onStepSave signature
     *
     * Three-branch structure based on group existence:
     *   A: Group exists → incremental save (current sub-tab sections only)
     *   B: Group doesn't exist, no customer available → skip save (RM/IMD tab)
     *   C: Group doesn't exist, customer available → first save (accumulated sections)
     *
     * Quotation-level attributes (QUOTATION_LEVEL_ATTR_TYPES):
     *   RISKPAGE and COVERSECTION are saved with quotationid (per-quotation).
     *   All other attribute types are saved with quotationgroupid only (per-group).
     *   quotationid is established immediately after group creation via ensureQuotationId.
     *   saveStepAttributes splits items into separate API calls by attribute level.
     */
    const handleStepSave = useCallback(
        async (params: {
            stepDef: StepDefinition | undefined
            formData: IGHIFormData
            ids: {
                quotationid?: string
                proposalid?: string
                prospectid?: string
            }
            isFullSave: boolean
            productConfig: ProductConfig | null
            activeSubStep?: number
        }): Promise<{ quotationid?: string; proposalid?: string } | null> => {
            const {
                stepDef,
                formData,
                ids,
                isFullSave,
                productConfig,
                activeSubStep,
            } = params

            const resolvedFormData =
                formData ??
                ({
                    demography: [],
                    coverageSections: {},
                    repeaters: {},
                } as IGHIFormData)
            // Compute which API sections to skip/expand based on deferred ownership
            const computeDeferral = (stepKey?: string) => {
                const skip = new Set<string>()
                const expand = new Set<string>()
                for (const [apiSection, ownerKey] of Object.entries(
                    DEFERRED_API_SECTIONS
                )) {
                    if (stepKey === ownerKey) expand.add(apiSection)
                    else skip.add(apiSection)
                }
                return {
                    skip: skip.size > 0 ? skip : undefined,
                    expand: expand.size > 0 ? expand : undefined,
                }
            }

            try {
                logger.info(
                    'GHI',
                    `handleStepSave: step="${stepDef?.key}", subStep=${activeSubStep}, isFullSave=${isFullSave}`
                )

                const existingGroupId =
                    typeof resolvedFormData.quotationgroupid === 'string'
                        ? resolvedFormData.quotationgroupid
                        : groupIdRef.current || undefined
                const isReviewStep = stepDef?.key === 'review'
                const shouldDoFullSave = isReviewStep || isFullSave

                // ════════════════════════════════════════════════════════════
                // BRANCH A: Group already exists → incremental save
                // Covers: Documents tab, back-navigation edits, steps 2-4
                // ════════════════════════════════════════════════════════════
                if (existingGroupId) {
                    groupIdRef.current = existingGroupId

                    // ── Ensure quotationid early (available from step 1 onward) ──
                    // DRAFT quotation is created right after group so both IDs are available.
                    // saveStepAttributes splits items by QUOTATION_LEVEL_ATTR_TYPES for routing.
                    const effectiveQuotationId = await ensureQuotationId(
                        existingGroupId,
                        ids.quotationid
                    )

                    if (shouldDoFullSave) {
                        return await saveFullQuotation(
                            formData,
                            existingGroupId,
                            { ...ids, quotationid: effectiveQuotationId }
                        )
                    }

                    if (stepDef && productConfig && stepDef.sections?.length) {
                        // ── Save step attributes ──
                        const sectionsToSave = resolveCurrentSubStepSections(
                            stepDef,
                            activeSubStep
                        )
                        // Branch A = group already exists = data was previously saved.
                        // Always merge (isreplace=N): update fields being sent, preserve fields
                        // from other sub-steps that share the same attributetype.
                        // (Branch C uses isreplace=true for first save on a fresh group.)
                        const shouldReplace = false

                        const { skip: skipA, expand: expandA } =
                            computeDeferral(stepDef.key)
                        logger.info(
                            'GHI',
                            `Branch A (incremental): sections=${JSON.stringify(sectionsToSave || stepDef.sections)}, isreplace=${shouldReplace}, quotationid=${effectiveQuotationId || 'none'}`
                        )
                        await saveStepAttributes(
                            stepDef,
                            formData,
                            existingGroupId,
                            productConfig,
                            sectionsToSave,
                            shouldReplace,
                            effectiveQuotationId,
                            skipA,
                            expandA
                        )
                        const resumeA = getResumeStep(
                            stepDef,
                            activeSubStep,
                            stepsRef
                        )
                        const bizTypeA = getFormDataProperty(
                            formData,
                            'TYPEOFBUSINESS'
                        ) as string | undefined
                        await saveWizardMeta(
                            existingGroupId,
                            resumeA.id,
                            resumeA.key,
                            bizTypeA
                        )

                        // Return new quotationid if DRAFT was just created
                        if (
                            effectiveQuotationId &&
                            effectiveQuotationId !== ids.quotationid
                        ) {
                            return {
                                quotationid: effectiveQuotationId,
                                proposalid: ids.proposalid,
                            }
                        }
                    } else if (
                        stepDef?.key === GHI_WIZARD_STEPS.PLANS_MANAGER
                    ) {
                        // Plans step: coverage data is saved per-plan internally by PlansManagerStep.
                        // No attribute save here — just save wizard meta for session resume.
                        const resumeP = getResumeStep(
                            stepDef,
                            activeSubStep,
                            stepsRef
                        )
                        const bizTypeP = getFormDataProperty(
                            formData,
                            'TYPEOFBUSINESS'
                        ) as string | undefined
                        await saveWizardMeta(
                            existingGroupId,
                            resumeP.id,
                            resumeP.key,
                            bizTypeP
                        )
                    }
                    return {
                        quotationid: effectiveQuotationId || ids.quotationid,
                        proposalid: ids.proposalid,
                    }
                }

                // ════════════════════════════════════════════════════════════
                // Group doesn't exist → attempt customer creation first
                // ensureCustomerId is ONLY called here (never when group exists)
                // ════════════════════════════════════════════════════════════

                // RM/IMD sub-step (0): skip save — client data not collected yet.
                // Customer creation should only happen from Client Details (sub-step 1) onward.
                // Cannot rely on PROPOSERNAME being empty because BaseQuoteWizard applies
                // ProductConfig defaults to formData on mount (before user visits Client Details).
                if (activeSubStep !== undefined && activeSubStep < 1) {
                    logger.info(
                        'GHI',
                        'Skipping save on RM/IMD sub-step — waiting for Client Details'
                    )
                    return {
                        quotationid: ids.quotationid,
                        proposalid: ids.proposalid,
                    }
                }

                const customerId = await ensureCustomerId(formData)

                // ════════════════════════════════════════════════════════════
                // BRANCH B: No customer → skip save (RM/IMD tab, PROPOSERNAME empty)
                // ════════════════════════════════════════════════════════════
                if (!customerId) {
                    logger.info(
                        'GHI',
                        'Branch B: Skipping save — customer not yet available (PROPOSERNAME empty)'
                    )
                    return {
                        quotationid: ids.quotationid,
                        proposalid: ids.proposalid,
                    }
                }

                // ════════════════════════════════════════════════════════════
                // BRANCH C: Customer created, group new → first save
                // Covers: Client Details tab (first time)
                // Saves accumulated sections: RM + IMD + Client
                // ════════════════════════════════════════════════════════════
                const groupId = await ensureQuotationGroup(
                    undefined,
                    customerId
                )
                storage.updateObject('selectedConfig', {
                    quotationgroupid: groupId,
                })

                // ── Ensure quotationid right after group creation ──
                const effectiveQuotationId = await ensureQuotationId(
                    groupId,
                    ids.quotationid
                )

                if (shouldDoFullSave) {
                    return await saveFullQuotation(formData, groupId, {
                        ...ids,
                        quotationid: effectiveQuotationId,
                    })
                }

                if (stepDef && productConfig && stepDef.sections?.length) {
                    // First save: accumulate ALL sections from sub-steps 0..activeSubStep
                    // Always replace on first save (fresh group, no existing data)
                    const sectionsToSave = resolveAccumulatedSections(
                        stepDef,
                        activeSubStep
                    )
                    const { skip: skipC, expand: expandC } = computeDeferral(
                        stepDef.key
                    )
                    logger.info(
                        'GHI',
                        `Branch C (first save): accumulated sections=${JSON.stringify(sectionsToSave || stepDef.sections)}, isreplace=true, quotationid=${effectiveQuotationId || 'none'}`
                    )
                    await saveStepAttributes(
                        stepDef,
                        formData,
                        groupId,
                        productConfig,
                        sectionsToSave,
                        true,
                        effectiveQuotationId,
                        skipC,
                        expandC
                    )
                    const resumeC = getResumeStep(
                        stepDef,
                        activeSubStep,
                        stepsRef
                    )
                    const bizTypeC = getFormDataProperty(
                        formData,
                        'TYPEOFBUSINESS'
                    ) as string | undefined
                    await saveWizardMeta(
                        groupId,
                        resumeC.id,
                        resumeC.key,
                        bizTypeC
                    )
                }
                return {
                    quotationid: effectiveQuotationId,
                    proposalid: ids.proposalid,
                }
            } catch (error) {
                logger.error('GHI', 'handleStepSave failed', error)
                showToast(
                    t('quoteWizard.failedToSave', 'Failed to save'),
                    'error'
                )
                return null
            }
        },
        [
            ensureCustomerId,
            ensureQuotationGroup,
            ensureQuotationId,
            saveStepAttributes,
            saveFullQuotation,
            saveWizardMeta,
            showToast,
            t,
        ]
    )

    return {
        handleStepSave,
    }
}
