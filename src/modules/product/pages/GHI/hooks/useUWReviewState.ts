import { useQueryClient } from '@tanstack/react-query'
import { useState, useCallback, useMemo, useEffect, useRef } from 'react'

import {
    GHI_PRODUCT,
    PRICING_METHOD_ORDER,
    PRICING_METHOD_LABELS,
} from '../constants/ghi'
import {
    useGHIQuotationAttribute,
    ghiQueryKeys,
} from '../hooks/queries/useGHIQueries'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import { getGHIQuotationInfo, validateAndCalculate } from '../services'
import { fetchFormulaMetadata } from '@/services/productConfig/api'
import { getGHIDemoMode } from '../store/ghiDemoStore'
import type { IGHIOverwriteValue } from '../types/ghi.types'
import type {
    IUWQuoteData,
    IUWLoadingItem,
    IUWCoverPremiumItem,
    IUWCoverRateGroup,
    IUWMethodPremium,
    IUWBlendingConfig,
    IUWLimitItem,
    IUWLimitRule,
    IUWLimitOverride,
    IUWFormulaMetadata,
    IUWRelationshipPremium,
    IUWRelationshipAgeBand,
    IUWPremiumPipelineStep,
    PricingMethod,
    LoadingCategory,
} from '../types/ghiUW.types'
import { logger } from '@/utils/logger'

import {
    buildEnhancedCoverRateGroups,
    parseRelationshipPremiums,
    parseRelationshipAgeBands,
    parsePremiumPipeline,
} from './useUWPricingData'

/** Maps PricingMethod → backend blending weight input keyword */
const BLEND_WEIGHT_KEY: Record<PricingMethod, string> = {
    PORTFOLIOMETHOD: 'BLEND_PORTFOLIO_WT',
    BURN: 'BLEND_RATCHRATE_WT',
    FREQUENCY: 'BLEND_CLAIM_WT',
    PERLIFECOST: 'BLEND_PERLIFE_WT',
}

const PRICING_METHODS_SET = new Set<string>(PRICING_METHOD_ORDER)

// =============================================================================
// Types
// =============================================================================

interface IUseUWReviewState {
    quoteData: IUWQuoteData | null
    isLoading: boolean

    loadings: IUWLoadingItem[]
    updateLoadingRate: (keyword: string, newRate: number) => void
    updateLoadingPremium: (premKeyword: string, newPremium: number) => void
    resetLoading: (keyword: string) => void

    coverRateGroups: IUWCoverRateGroup[]
    updateCoverRateEntry: (compositeKey: string, newValue: number) => void
    resetCoverRateEntry: (compositeKey: string) => void
    updateDimensionalPremium: (
        coverCode: string,
        dimKey: string,
        newPremium: number
    ) => void

    coverPremiums: IUWCoverPremiumItem[]
    updateCoverPremium: (coverCode: string, newPremium: number) => void
    resetCoverPremium: (coverCode: string) => void
    updateCoverGroupPremium: (
        coverCode: string,
        premKeyword: string,
        newPremium: number
    ) => void

    relationshipPremiums: IUWRelationshipPremium[]
    relationshipAgeBands: IUWRelationshipAgeBand[]
    premiumPipeline: IUWPremiumPipelineStep[]

    methodPremiums: IUWMethodPremium[]
    updateMethodPremium: (method: PricingMethod, newPremium: number) => void
    updateMethodRiskBase: (method: PricingMethod, newValue: number) => void
    blending: IUWBlendingConfig
    updateBlendWeight: (method: PricingMethod, weight: number) => void
    toggleBlending: (enabled: boolean) => void
    addlDiscount: number
    setAddlDiscount: (value: number) => void
    portfolioPremExclGST: number

    limits: IUWLimitItem[]
    limitOverrides: IUWLimitOverride[]
    updateLimitValue: (override: IUWLimitOverride) => void

    isRecalculating: boolean
    recalculate: () => Promise<void>

    isDirty: boolean
    resetAllChanges: () => void

    finalPremiumExclTax: number
    gstRate: number
    taxAmount: number
    premiumWithTax: number
    netPremiumBeforeTax: number

    remarks: string
    setRemarks: (value: string) => void

    wfrequestid: number | undefined
    allowedActions: Array<{ actioncode: string; actionname?: string }>

    stpDetail:
        | Array<{
              ruleset: string
              ruleresult: {
                  result: boolean
                  rulegroup: Array<{
                      rulegroup: string
                      result: boolean
                      metadata?: unknown
                      activestatus?: boolean
                      validationrules: Array<{
                          validationcode: string
                          validationresult: boolean
                          errormessage?: string
                      }>
                  }>
              }
          }>
        | undefined

    refreshData: () => void
}

// =============================================================================
// Output Extraction
// =============================================================================

/** Extract PR data from the API response — handles multiple response formats */
function extractPRData(
    info: Record<string, unknown>
): Record<string, Record<string, unknown>> {
    const candidates: unknown[] = [
        info.outputvalues,
        info.outputstring,
        info.outputjson,
    ]

    for (const raw of candidates) {
        if (!raw) continue

        let output: Record<string, unknown> = {}
        if (typeof raw === 'string') {
            try {
                output = JSON.parse(raw) as Record<string, unknown>
            } catch {
                continue
            }
        } else if (typeof raw === 'object') {
            output = raw as Record<string, unknown>
        } else {
            continue
        }

        if (output.PR && typeof output.PR === 'object') {
            return output.PR as Record<string, Record<string, unknown>>
        }

        const calcoutput = output.calcoutput as
            | Record<string, unknown>
            | undefined
        if (calcoutput?.PR && typeof calcoutput.PR === 'object') {
            return calcoutput.PR as Record<string, Record<string, unknown>>
        }
    }

    return {}
}

// =============================================================================
// Metadata Parsers (module-level)
// =============================================================================

function parseFormulaMetadata(
    formulaDetail: Array<{
        formulakeyword?: string
        keyword?: string
        metadata?: string
    }>
): Map<string, IUWFormulaMetadata> {
    const map = new Map<string, IUWFormulaMetadata>()
    for (const fd of formulaDetail) {
        if (!fd.metadata) continue
        const rawKw = fd.formulakeyword || fd.keyword
        if (!rawKw) continue
        // Strip square brackets — API returns "[KEYWORD_PREM]" but PR data keys are "KEYWORD_PREM"
        const kw = rawKw.replace(/^\[|\]$/g, '')
        try {
            const meta = JSON.parse(fd.metadata)
            if (meta.uwCategory || meta.uwIsFinalPremium === true) {
                map.set(kw, {
                    uwCategory: meta.uwCategory as LoadingCategory | undefined,
                    uwLabel: meta.uwLabel || kw,
                    uwRateKeywords:
                        typeof meta.uwRateKeywords === 'string'
                            ? meta.uwRateKeywords.split(',').filter(Boolean)
                            : meta.uwRateKeywords || [],
                    isoverwrite: meta.isoverwrite,
                    coveragecode: meta.coveragecode,
                    calcmethod: meta.calcmethod,
                    uwDimPremKeyword: meta.uwDimPremKeyword,
                    uwIsFinalPremium: meta.uwIsFinalPremium === true,
                    uwDiscountInput: meta.uwDiscountInput,
                })
            }
        } catch {
            /* skip malformed metadata */
        }
    }
    return map
}

function buildLoadingsFromMetadata(
    uwMeta: Map<string, IUWFormulaMetadata>,
    prData: Record<string, Record<string, unknown>>,
    inputData: Record<string, unknown>
): IUWLoadingItem[] {
    const getValueWithRefKey = (
        key: string
    ): { value: number; refKey: string } => {
        const val = prData[key]
        if (!val) return { value: 0, refKey: '0' }
        const refKey = '0' in val ? '0' : Object.keys(val)[0] || '0'
        return {
            value: parseFloat(String(val[refKey] ?? '0')) || 0,
            refKey,
        }
    }

    const items: IUWLoadingItem[] = []
    for (const [premKeyword, meta] of uwMeta.entries()) {
        if (!meta.uwCategory) continue
        const hasMultipleRates = meta.uwRateKeywords.length > 1
        for (const rateKey of meta.uwRateKeywords) {
            const { value: rate, refKey: rateRefKey } =
                getValueWithRefKey(rateKey)
            const inputRate =
                parseFloat(String(inputData[rateKey] || '0')) || rate
            const label = hasMultipleRates
                ? `${meta.uwLabel} (${rateKey
                      .replace(premKeyword.replace('_PREM', '') + '_', '')
                      .replace(/_/g, ' ')
                      .toLowerCase()})`
                : meta.uwLabel
            let { value: origPrem, refKey: premiumRefKey } =
                getValueWithRefKey(premKeyword)
            if (origPrem === 0) {
                const base =
                    meta.coveragecode || premKeyword.replace('_PREM', '')
                const { value: ruleListPrem, refKey: ruleListRefKey } =
                    getValueWithRefKey(`${base}_RULE_LIST_PREM`)
                if (ruleListPrem !== 0) {
                    origPrem = ruleListPrem
                    premiumRefKey = ruleListRefKey
                }
            }
            items.push({
                keyword: premKeyword.replace('_PREM', ''),
                label,
                category: meta.uwCategory,
                originalRate: inputRate,
                modifiedRate: inputRate,
                rateKey,
                rateRefKey,
                premiumKeyword: premKeyword,
                premiumRefKey,
                originalPremium: origPrem,
                modifiedPremium: origPrem,
                isEditable: meta.isoverwrite === 'UW',
                calcmethod: meta.calcmethod,
            })
        }
    }
    return items.filter(
        (l) => l.isEditable || l.originalRate !== 0 || l.originalPremium !== 0
    )
}

function buildCoverPremiumsFromMetadata(
    uwMeta: Map<string, IUWFormulaMetadata>,
    prData: Record<string, Record<string, unknown>>,
    inputData: Record<string, unknown>
): IUWCoverPremiumItem[] {
    const getValueWithRefKey = (
        key: string
    ): { value: number; refKey: string } => {
        const val = prData[key]
        if (!val) return { value: 0, refKey: '0' }
        const refKey = '0' in val ? '0' : Object.keys(val)[0] || '0'
        return {
            value: parseFloat(String(val[refKey] ?? '0')) || 0,
            refKey,
        }
    }

    const items: IUWCoverPremiumItem[] = []
    for (const [premKeyword, meta] of uwMeta.entries()) {
        if (meta.uwCategory !== 'cover') continue
        const coverCode = meta.coveragecode || premKeyword.replace('_PREM', '')
        const flagKey = `${coverCode}_FLAG`
        let { value: premValue, refKey: premiumRefKey } =
            getValueWithRefKey(premKeyword)
        if (premValue === 0) {
            const ruleListKey = `${coverCode}_RULE_LIST_PREM`
            const { value: ruleListValue, refKey: ruleListRefKey } =
                getValueWithRefKey(ruleListKey)
            if (ruleListValue !== 0) {
                premValue = ruleListValue
                premiumRefKey = ruleListRefKey
            }
        }
        items.push({
            coverCode,
            label: meta.uwLabel,
            originalPremium: premValue,
            modifiedPremium: premValue,
            premiumKey: premKeyword,
            premiumRefKey,
            isEnabled: inputData[flagKey] === 'Y',
            isEditable: meta.isoverwrite === 'UW',
        })
    }
    return items.filter((c) => c.isEnabled || c.originalPremium !== 0)
}

function parseMethodPremiumsFromPR(
    prData: Record<string, Record<string, unknown>>,
    totalLives: number,
    uwMeta: Map<string, IUWFormulaMetadata>
): IUWMethodPremium[] {
    const getValue = (key: string): number => {
        const val = prData[key]
        if (!val) return 0
        return parseFloat(String(val['0'] ?? '0')) || 0
    }

    // Collect method premiums from metadata (uwCategory: "method")
    const methodPremEntries = new Map<
        PricingMethod,
        { keyword: string; meta: IUWFormulaMetadata }
    >()
    for (const [keyword, meta] of uwMeta.entries()) {
        if (meta.uwCategory !== 'method' || !meta.calcmethod) continue
        if (!PRICING_METHODS_SET.has(meta.calcmethod)) continue
        methodPremEntries.set(meta.calcmethod as PricingMethod, {
            keyword,
            meta,
        })
    }

    // Collect risk bases from metadata (uwCategory: "methodRisk")
    const riskBaseEntries = new Map<
        PricingMethod,
        { keyword: string; meta: IUWFormulaMetadata }
    >()
    for (const [keyword, meta] of uwMeta.entries()) {
        if (meta.uwCategory !== 'methodRisk' || !meta.calcmethod) continue
        if (!PRICING_METHODS_SET.has(meta.calcmethod)) continue
        riskBaseEntries.set(meta.calcmethod as PricingMethod, { keyword, meta })
    }

    // Build in stable display order, only for methods found in metadata
    return PRICING_METHOD_ORDER.filter((m) => methodPremEntries.has(m)).map(
        (m) => {
            const premEntry = methodPremEntries.get(m)!
            const riskEntry = riskBaseEntries.get(m)
            const premExcl = getValue(premEntry.keyword)
            const riskBase = riskEntry ? getValue(riskEntry.keyword) : 0
            return {
                method: m,
                label: premEntry.meta.uwLabel || PRICING_METHOD_LABELS[m],
                premiumExclGST: premExcl,
                originalPremiumExclGST: premExcl,
                premiumKeyword: premEntry.keyword,
                perLifeCost: totalLives > 0 ? premExcl / totalLives : 0,
                isAvailable: premExcl > 0,
                riskBase,
                originalRiskBase: riskBase,
                riskBaseKeyword: riskEntry?.keyword ?? '',
                isEditable: premEntry.meta.isoverwrite === 'UW',
                isRiskEditable: riskEntry
                    ? riskEntry.meta.isoverwrite === 'UW'
                    : false,
            }
        }
    )
}

function parseBlendingFromInput(
    inputData: Record<string, unknown>,
    methodPremiums: IUWMethodPremium[]
): IUWBlendingConfig {
    const isBlendingEnabled = inputData['BLENDING_ENABLED'] === 'Y'
    const weights = {} as Record<PricingMethod, number>
    for (const [method, key] of Object.entries(BLEND_WEIGHT_KEY)) {
        weights[method as PricingMethod] =
            parseFloat(String(inputData[key] || '0')) || 0
    }
    const blendedPremiumExclGST = isBlendingEnabled
        ? methodPremiums.reduce(
              (sum, mp) =>
                  sum + mp.premiumExclGST * ((weights[mp.method] ?? 0) / 100),
              0
          )
        : 0
    return {
        isBlendingEnabled,
        weights,
        blendedPremiumExclGST,
    }
}

function parseLimitsFromInput(
    inputData: Record<string, unknown>
): IUWLimitItem[] {
    const items: IUWLimitItem[] = []
    for (const [key, value] of Object.entries(inputData)) {
        if (
            !key.startsWith('LIM_') ||
            !key.endsWith('_LIST') ||
            !Array.isArray(value)
        )
            continue
        // Extract cover code: LIM_ROOMRENT_LIST → ROOMRENT
        const coverCode = key.slice(4, -5) // strip 'LIM_' prefix and '_LIST' suffix
        const coverLabel = coverCode.replace(/_/g, ' ')
        const ruleListKey = `LIM_${coverCode}_RULE_LIST`
        const applListKey = `LIM_${coverCode}_RULE_APPL_LIST`
        const limitTypeKey = `LIM_${coverCode}_LIMITTYPE`

        for (const entry of value as Array<Record<string, unknown>>) {
            // Parse limit type — can be array or comma-string
            const rawType = entry[limitTypeKey]
            const limitType: string[] = Array.isArray(rawType)
                ? (rawType as string[])
                : typeof rawType === 'string' && rawType
                  ? rawType
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean)
                  : []

            // Parse rules from nested _RULE_LIST
            const rawRules =
                (entry[ruleListKey] as Array<Record<string, unknown>>) || []
            const rules: IUWLimitRule[] = rawRules.map((rule, ruleIndex) => ({
                ruleIndex,
                fields: Object.entries(rule)
                    .filter(
                        ([k]) =>
                            k.startsWith('LIM_') &&
                            !k.endsWith('_LIST') &&
                            !k.endsWith('_LIMITTYPE') &&
                            !k.endsWith('_RULE_LIST') &&
                            !k.endsWith('_RULE_APPL_LIST')
                    )
                    .map(([k, v]) => ({
                        key: k,
                        label: k
                            .replace(`LIM_${coverCode}_`, '')
                            .replace(/_/g, ' '),
                        value: v,
                        originalValue: v,
                    })),
                applicability: [],
            }))

            // Parse applicability from nested _RULE_APPL_LIST
            const rawAppl =
                (entry[applListKey] as Array<Record<string, unknown>>) || []
            for (const rule of rules) {
                rule.applicability = rawAppl.map((appl) => ({
                    si: parseFloat(String(appl.PR_SI || '0')) || 0,
                    revisedSI:
                        parseFloat(
                            String(appl.PR_REVISED_SI || appl.PR_SI || '0')
                        ) || 0,
                    relationship: String(appl.INSUREDRELATIONSHIP || 'ALL'),
                }))
            }

            if (rules.length > 0 || limitType.length > 0) {
                items.push({ coverCode, coverLabel, limitType, rules })
            }
        }
    }
    return items
}

function parseAllowedActions(wfInfo: {
    allowedactions?: Array<{
        actioncode: string
        actionname?: string
        isdisabled?: boolean
    }>
}): Array<{ actioncode: string; actionname?: string }> {
    if (!wfInfo.allowedactions) return []
    return wfInfo.allowedactions
        .filter((a) => typeof a === 'object' && !a.isdisabled)
        .map((a) => ({
            actioncode: (a as { actioncode: string }).actioncode,
            actionname: (a as { actionname?: string }).actionname,
        }))
}

// =============================================================================
// Hook
// =============================================================================

export const useUWReviewState = (
    quotationId: string,
    quotationgroupid?: string,
    productId = 0
): IUseUWReviewState => {
    const queryClient = useQueryClient()
    const { data: riskPageAttrs, isLoading: isLoadingAttrs } =
        useGHIQuotationAttribute(
            quotationgroupid,
            ['RISKPAGE', 'COVERSECTION'],
            quotationId
        )
    const [isLoading, setIsLoading] = useState(true)
    const [isRecalculating, setIsRecalculating] = useState(false)
    const [remarks, setRemarks] = useState('')
    const [refreshCount, setRefreshCount] = useState(0)

    const refreshData = useCallback(() => {
        if (quotationId) {
            queryClient.invalidateQueries({
                queryKey: ghiQueryKeys.quotationInfo(quotationId),
            })
        }
        if (quotationgroupid) {
            queryClient.invalidateQueries({
                queryKey: ghiQueryKeys.quotationAttribute(
                    quotationgroupid,
                    ['RISKPAGE', 'COVERSECTION'],
                    quotationId
                ),
            })
        }
        setRefreshCount((c) => c + 1)
    }, [quotationId, quotationgroupid, queryClient])

    const [quoteData, setQuoteData] = useState<IUWQuoteData | null>(null)
    const [loadings, setLoadings] = useState<IUWLoadingItem[]>([])
    const [coverPremiums, setCoverPremiums] = useState<IUWCoverPremiumItem[]>(
        []
    )
    const [methodPremiums, setMethodPremiums] = useState<IUWMethodPremium[]>([])
    const [blending, setBlending] = useState<IUWBlendingConfig>({
        isBlendingEnabled: false,
        weights: { PORTFOLIOMETHOD: 0, BURN: 0, FREQUENCY: 0, PERLIFECOST: 0 },
        blendedPremiumExclGST: 0,
    })
    const [limits, setLimits] = useState<IUWLimitItem[]>([])
    const [limitOverrides, setLimitOverrides] = useState<IUWLimitOverride[]>([])
    const [gstRate, setGstRate] = useState(0.18)
    const [taxAmount, setTaxAmount] = useState(0)
    const [premiumWithTax, setPremiumWithTax] = useState(0)
    const [netPremiumBeforeTax, setNetPremiumBeforeTax] = useState(0)

    const [addlDiscount, setAddlDiscount] = useState(0)
    const [portfolioPremExclGST, setPortfolioPremExclGST] = useState(0)

    const [coverRateGroups, setCoverRateGroups] = useState<IUWCoverRateGroup[]>(
        []
    )
    const [relationshipPremiums, setRelationshipPremiums] = useState<
        IUWRelationshipPremium[]
    >([])
    const [relationshipAgeBands, setRelationshipAgeBands] = useState<
        IUWRelationshipAgeBand[]
    >([])
    const [premiumPipeline, setPremiumPipeline] = useState<
        IUWPremiumPipelineStep[]
    >([])

    const [wfrequestid, setWfrequestid] = useState<number | undefined>()
    const [allowedActions, setAllowedActions] = useState<
        Array<{ actioncode: string; actionname?: string }>
    >([])
    const [stpDetail, setStpDetail] =
        useState<IUseUWReviewState['stpDetail']>(undefined)

    // Persist formula metadata for recalculation fallback
    const formulaMetadataRef = useRef<Map<string, IUWFormulaMetadata>>(
        new Map()
    )
    // Metadata-discovered keywords for final premium + discount input
    const metadataKeysRef = useRef<{
        finalPremKeyword: string
        discountInputKeyword: string
    }>({
        finalPremKeyword: '',
        discountInputKeyword: '',
    })

    // Store original data for reset
    const originalDataRef = useRef<{
        loadings: IUWLoadingItem[]
        coverPremiums: IUWCoverPremiumItem[]
        coverRateGroups: IUWCoverRateGroup[]
        limits: IUWLimitItem[]
        blending: IUWBlendingConfig
        methodPremiums: IUWMethodPremium[]
        addlDiscount: number
    } | null>(null)

    // --- Load real API data ---
    useEffect(() => {
        if (!quotationId || isLoadingAttrs || !productId) return
        let cancelled = false
        setIsLoading(true)

        const loadData = async () => {
            try {
                const info = await queryClient.fetchQuery({
                    queryKey: ghiQueryKeys.quotationInfo(quotationId),
                    queryFn: async () => {
                        const response = await getGHIQuotationInfo(quotationId)
                        return response.data?.response
                    },
                    staleTime: 0,
                })
                if (!info || cancelled) return

                // Build inputData: base from inputstring/inputjson (fallback), overlay with attributes (source of truth)
                let inputData: Record<string, unknown> = {}

                // Fallback base: inputstring/inputjson (handles cloned plans, old UW saves, missing attributes)
                const inputRaw = info.inputstring || info.inputjson
                if (inputRaw) {
                    try {
                        const parsed =
                            typeof inputRaw === 'string'
                                ? JSON.parse(inputRaw)
                                : inputRaw
                        if (parsed && typeof parsed === 'object') {
                            inputData = {
                                ...(parsed as Record<string, unknown>),
                            }
                        }
                    } catch {
                        /* skip malformed input */
                    }
                }

                // Primary source: quotation attributes (override fallback — attributes are source of truth)
                if (riskPageAttrs) {
                    for (const attr of riskPageAttrs) {
                        inputData = { ...inputData, ...attr.data }
                    }
                }

                // Extract PR data using robust helper (tries outputvalues, outputstring, outputjson)
                const prData = extractPRData(
                    info as unknown as Record<string, unknown>
                )
                if (Object.keys(prData).length === 0) {
                    logger.warn(
                        'UWReview',
                        'PR data empty — info fields:',
                        Object.keys(info as unknown as Record<string, unknown>),
                        'outputvalues type:',
                        typeof (info as unknown as Record<string, unknown>)
                            .outputvalues
                    )
                }
                const output = ((info as unknown as Record<string, unknown>)
                    .outputvalues ?? {}) as Record<string, unknown>

                // Fetch formula metadata from dedicated product config API (cached)
                const formulaMetadataItems = await queryClient.fetchQuery({
                    queryKey: queryKeys.productConfig.formulas(
                        productId,
                        GHI_PRODUCT.LOB,
                        GHI_PRODUCT.SUBLOB
                    ),
                    queryFn: () =>
                        fetchFormulaMetadata(
                            productId,
                            GHI_PRODUCT.LOB,
                            GHI_PRODUCT.SUBLOB
                        ),
                    ...CACHE_TIMES.STATIC,
                })

                // Only fall back to calcoutput FORMULADETAIL when demo mode is enabled
                const formulaDetail: Array<{
                    formulakeyword?: string
                    metadata?: string
                }> =
                    formulaMetadataItems.length > 0
                        ? formulaMetadataItems
                        : getGHIDemoMode()
                          ? (((
                                (output.FORMULA ??
                                    (
                                        output.calcoutput as Record<
                                            string,
                                            unknown
                                        >
                                    )?.FORMULA) as Record<string, unknown>
                            )?.FORMULADETAIL ?? []) as Array<{
                                formulakeyword?: string
                                metadata?: string
                            }>)
                          : []

                // Build quoteData from inputData + info
                const getNum = (key: string): number =>
                    parseFloat(String(inputData[key] || '0')) || 0
                const getStr = (key: string): string =>
                    String(inputData[key] || '')

                // Parse SI array from demography
                const demoDetails =
                    (inputData.DEMOGRAPHYDETAILS as Array<
                        Record<string, unknown>
                    >) || []
                const prSI = [
                    ...new Set(
                        demoDetails.map(
                            (d) =>
                                parseFloat(String(d.SIDEMOGRAPHY || '0')) || 0
                        )
                    ),
                ].filter((s) => s > 0)
                const totalLives =
                    getNum('TOTAL_LIVES') ||
                    demoDetails.reduce(
                        (sum, d) =>
                            sum +
                            (parseFloat(String(d.COUNTOFMEMBERS || '0')) || 0),
                        0
                    )

                const quoteDataParsed: IUWQuoteData = {
                    quotationId: info.quotationid || quotationId,
                    quotationGroupId:
                        quotationgroupid || getStr('quotationgroupid'),
                    proposerName: getStr('PROPOSERNAME'),
                    contactPersonName: getStr('CONTACTPERSONNAME'),
                    proposerEmail: getStr('PROPOSEREMAIL'),
                    proposerContact: getStr('PROPOSERCONTACTNUM'),
                    status: getStr('journeystatus') || 'UW-PENDING',
                    effectiveDate: getStr('EFFECTIVEDATE'),
                    policyStartDate: getStr('POLICYSTARTDATE'),
                    policyEndDate: getStr('POLICYENDDATE'),
                    totalLives,
                    noEmployees: getNum('NO_EMPLOYEES'),
                    noSpouse: getNum('NO_SPOUSE'),
                    noChildren: getNum('NO_CHILDREN'),
                    noParents: getNum('NO_PARENTS'),
                    productId: productId,
                    lob: getStr('LOB') || GHI_PRODUCT.LOB,
                    sublob: getStr('SUBLOB') || GHI_PRODUCT.SUBLOB,
                    calcMethod: getStr('CALCMETHOD') || 'PORTFOLIO',
                    basisOfRating: getStr('BASISOFRATING'),
                    siType: getStr('SITYPE'),
                    fundingType: getStr('FUNDINGTYPE'),
                    planType: getStr('PLANTYPE'),
                    businessType: getStr('BUSINESSTYPE'),
                    industryType: getStr('INDUSTRYTYPE'),
                    industryCategory: getStr('INDUSTRYCATEGORY'),
                    location: getStr('LOCATION'),
                    renewalCount: getNum('RENEWALCOUNT'),
                    familyDefinition: getStr('FAMILYDEFINITION'),
                    avgSI:
                        prSI.length > 0
                            ? prSI.reduce((a, b) => a + b, 0) / prSI.length
                            : 0,
                    prSI,
                    inputData,
                    outputData: prData,
                    demography: demoDetails.map((d) => ({
                        si: parseFloat(String(d.SIDEMOGRAPHY || '0')) || 0,
                        fromAge:
                            parseFloat(String(d.FROMAGEDEMOGRAPHY || '0')) || 0,
                        toAge:
                            parseFloat(String(d.TOAGEDEMOGRAPHY || '0')) || 0,
                        count: parseFloat(String(d.COUNTOFMEMBERS || '0')) || 0,
                    })),
                    coverageFlags: Object.entries(inputData)
                        .filter(([k]) => k.endsWith('_FLAG'))
                        .map(([k, v]) => ({
                            code: k.replace('_FLAG', ''),
                            label: k.replace('_FLAG', '').replace(/_/g, ' '),
                            isEnabled: v === 'Y',
                        })),
                }

                // Build pricing data from real API output
                const uwMeta = parseFormulaMetadata(
                    formulaDetail as Array<{
                        formulakeyword: string
                        metadata?: string
                    }>
                )
                formulaMetadataRef.current = uwMeta
                const loadingDefs = buildLoadingsFromMetadata(
                    uwMeta,
                    prData,
                    inputData
                )
                const coverPremiumDefs = buildCoverPremiumsFromMetadata(
                    uwMeta,
                    prData,
                    inputData
                )
                const coverRateGroupDefs = buildEnhancedCoverRateGroups(
                    uwMeta,
                    prData,
                    inputData
                )
                const relationshipPremiumDefs =
                    parseRelationshipPremiums(prData)
                const relationshipAgeBandDefs =
                    parseRelationshipAgeBands(prData)
                const commercials = loadingDefs.filter(
                    (l) =>
                        l.category === 'commercial' &&
                        (!l.calcmethod || l.calcmethod === 'PORTFOLIOMETHOD')
                )
                const premiumPipelineDefs = parsePremiumPipeline(
                    prData,
                    coverRateGroupDefs,
                    commercials
                )
                const methodPremiumDefs = parseMethodPremiumsFromPR(
                    prData,
                    totalLives,
                    uwMeta
                )
                const parsedGstRate =
                    parseFloat(String(prData['GST_RATE']?.['0'] ?? '0.18')) ||
                    0.18
                const blendingDef = parseBlendingFromInput(
                    inputData,
                    methodPremiumDefs
                )

                const limitDefs = parseLimitsFromInput(inputData)

                // Workflow info
                const wfInfos = info.workflowinfo || []
                if (wfInfos.length > 0) {
                    setWfrequestid(wfInfos[0].wfrequestid)
                    setAllowedActions(parseAllowedActions(wfInfos[0]))
                }

                // STP detail
                setStpDetail(info.stpdetail ?? undefined)

                if (cancelled) return
                setQuoteData(quoteDataParsed)
                setLoadings(loadingDefs)
                setCoverPremiums(coverPremiumDefs)
                setCoverRateGroups(coverRateGroupDefs)
                setRelationshipPremiums(relationshipPremiumDefs)
                setRelationshipAgeBands(relationshipAgeBandDefs)
                setPremiumPipeline(premiumPipelineDefs)
                setMethodPremiums(methodPremiumDefs)
                setBlending(blendingDef)
                setLimits(limitDefs)
                setLimitOverrides([])
                setGstRate(parsedGstRate)

                let finalPremKeyword = ''
                let discountInputKeyword = ''
                for (const [kw, meta] of uwMeta.entries()) {
                    if (meta.uwIsFinalPremium) {
                        finalPremKeyword = kw
                        discountInputKeyword = meta.uwDiscountInput || ''
                        break
                    }
                }
                metadataKeysRef.current = {
                    finalPremKeyword,
                    discountInputKeyword,
                }

                // Initialize method comparison state using metadata-discovered keywords
                const addlDiscountInit = discountInputKeyword
                    ? parseFloat(
                          String(inputData[discountInputKeyword] || '0')
                      ) || 0
                    : 0
                const portfolioPremInit = finalPremKeyword
                    ? parseFloat(
                          String(prData[finalPremKeyword]?.['0'] ?? '0')
                      ) || 0
                    : 0
                setAddlDiscount(addlDiscountInit)
                setPortfolioPremExclGST(portfolioPremInit)

                // Extract tax/total premium from PR data (API values, not client-computed)
                const getPRValue = (key: string) =>
                    parseFloat(String(prData[key]?.['0'] ?? '0')) || 0
                setTaxAmount(getPRValue('TAX_AMOUNT'))
                setNetPremiumBeforeTax(getPRValue('TOTAL_PREM_BEFORE_TAX'))
                setPremiumWithTax(getPRValue('PREMIUM_WITH_TAX'))

                // Store originals for reset
                originalDataRef.current = {
                    loadings: loadingDefs,
                    coverPremiums: coverPremiumDefs,
                    coverRateGroups: coverRateGroupDefs,
                    limits: limitDefs,
                    blending: blendingDef,
                    methodPremiums: methodPremiumDefs,
                    addlDiscount: addlDiscountInit,
                }
            } catch (error) {
                logger.error('UWReview', 'Failed to load quotation data', error)
            } finally {
                if (!cancelled) setIsLoading(false)
            }
        }

        loadData()
        return () => {
            cancelled = true
        }
    }, [
        quotationId,
        quotationgroupid,
        productId,
        riskPageAttrs,
        isLoadingAttrs,
        refreshCount,
    ])

    // --- Cover rate entry operations ---
    const updateCoverRateEntry = useCallback(
        (compositeKey: string, newValue: number) => {
            setCoverRateGroups((prev) =>
                prev.map((group) => ({
                    ...group,
                    rateEntries: group.rateEntries.map((entry) =>
                        entry.compositeKey === compositeKey
                            ? { ...entry, modifiedValue: newValue }
                            : entry
                    ),
                }))
            )
        },
        []
    )

    const resetCoverRateEntry = useCallback((compositeKey: string) => {
        setCoverRateGroups((prev) =>
            prev.map((group) => ({
                ...group,
                rateEntries: group.rateEntries.map((entry) =>
                    entry.compositeKey === compositeKey
                        ? { ...entry, modifiedValue: entry.value }
                        : entry
                ),
            }))
        )
    }, [])

    // --- Dimensional premium operations ---
    const updateDimensionalPremium = useCallback(
        (coverCode: string, dimKey: string, newPremium: number) => {
            setCoverRateGroups((prev) =>
                prev.map((group) => {
                    if (
                        group.coverCode !== coverCode ||
                        !group.dimensionalPremiums
                    )
                        return group
                    return {
                        ...group,
                        dimensionalPremiums: {
                            ...group.dimensionalPremiums,
                            [dimKey]: newPremium,
                        },
                    }
                })
            )
        },
        []
    )

    // --- Method premium operations ---
    const updateMethodPremium = useCallback(
        (method: PricingMethod, newPremium: number) => {
            setMethodPremiums((prev) =>
                prev.map((m) =>
                    m.method === method
                        ? {
                              ...m,
                              premiumExclGST: newPremium,
                              perLifeCost:
                                  (quoteData?.totalLives ?? 0) > 0
                                      ? newPremium /
                                        (quoteData?.totalLives ?? 1)
                                      : 0,
                          }
                        : m
                )
            )
        },
        [quoteData?.totalLives]
    )

    const updateMethodRiskBase = useCallback(
        (method: PricingMethod, newValue: number) => {
            setMethodPremiums((prev) =>
                prev.map((m) =>
                    m.method === method ? { ...m, riskBase: newValue } : m
                )
            )
        },
        []
    )

    // --- Dirty check ---
    const isDirty = useMemo(() => {
        const hasLoadingRateChanges = loadings.some(
            (l) => l.modifiedRate !== l.originalRate
        )
        const hasLoadingPremChanges = loadings.some(
            (l) => l.modifiedPremium !== l.originalPremium
        )
        const hasCoverChanges = coverPremiums.some(
            (c) => c.modifiedPremium !== c.originalPremium
        )
        const hasCoverRateChanges = coverRateGroups.some((g) =>
            g.rateEntries.some((e) => e.modifiedValue !== e.value)
        )
        const hasCoverGroupPremChanges = coverRateGroups.some(
            (g) => g.premium !== g.originalPremium
        )
        const hasDimPremChanges = coverRateGroups.some((g) => {
            if (!g.dimensionalPremiums || !g.originalDimensionalPremiums)
                return false
            return Object.keys(g.dimensionalPremiums).some(
                (k) =>
                    g.dimensionalPremiums![k] !==
                    g.originalDimensionalPremiums![k]
            )
        })
        const hasLimitChanges = limitOverrides.length > 0
        const hasMethodPremChanges = methodPremiums.some(
            (m) => m.premiumExclGST !== m.originalPremiumExclGST
        )
        const hasMethodRiskChanges = methodPremiums.some(
            (m) => m.riskBase !== m.originalRiskBase
        )
        const hasAddlDiscountChange =
            addlDiscount !== (originalDataRef.current?.addlDiscount ?? 0)
        const hasBlendingWeightChanges = (() => {
            const origWeights = originalDataRef.current?.blending.weights
            if (!origWeights) return false
            return Object.keys(blending.weights).some(
                (m) =>
                    (blending.weights[m as PricingMethod] ?? 0) !==
                    (origWeights[m as PricingMethod] ?? 0)
            )
        })()
        const hasBlendingToggleChange =
            blending.isBlendingEnabled !==
            (originalDataRef.current?.blending.isBlendingEnabled ?? false)
        return (
            hasLoadingRateChanges ||
            hasLoadingPremChanges ||
            hasCoverChanges ||
            hasCoverRateChanges ||
            hasCoverGroupPremChanges ||
            hasDimPremChanges ||
            hasLimitChanges ||
            hasMethodPremChanges ||
            hasMethodRiskChanges ||
            hasAddlDiscountChange ||
            hasBlendingWeightChanges ||
            hasBlendingToggleChange
        )
    }, [
        loadings,
        coverPremiums,
        coverRateGroups,
        limitOverrides,
        methodPremiums,
        addlDiscount,
        blending,
    ])

    // --- Loading operations (match by rateKey for uniqueness across multi-rate covers) ---
    const updateLoadingRate = useCallback(
        (rateKey: string, newRate: number) => {
            setLoadings((prev) =>
                prev.map((l) =>
                    l.rateKey === rateKey ? { ...l, modifiedRate: newRate } : l
                )
            )
        },
        []
    )

    const resetLoading = useCallback((rateKey: string) => {
        setLoadings((prev) =>
            prev.map((l) =>
                l.rateKey === rateKey
                    ? {
                          ...l,
                          modifiedRate: l.originalRate,
                          modifiedPremium: l.originalPremium,
                      }
                    : l
            )
        )
    }, [])

    const updateLoadingPremium = useCallback(
        (premKeyword: string, newPremium: number) => {
            setLoadings((prev) =>
                prev.map((l) =>
                    l.premiumKeyword === premKeyword
                        ? { ...l, modifiedPremium: newPremium }
                        : l
                )
            )
        },
        []
    )

    // --- Cover premium operations ---
    const updateCoverPremium = useCallback(
        (coverCode: string, newPremium: number) => {
            setCoverPremiums((prev) =>
                prev.map((c) =>
                    c.coverCode === coverCode
                        ? { ...c, modifiedPremium: newPremium }
                        : c
                )
            )
        },
        []
    )

    const resetCoverPremium = useCallback((coverCode: string) => {
        setCoverPremiums((prev) =>
            prev.map((c) =>
                c.coverCode === coverCode
                    ? { ...c, modifiedPremium: c.originalPremium }
                    : c
            )
        )
    }, [])

    const updateCoverGroupPremium = useCallback(
        (coverCode: string, _premKeyword: string, newPremium: number) => {
            setCoverRateGroups((prev) =>
                prev.map((g) =>
                    g.coverCode === coverCode
                        ? { ...g, premium: newPremium }
                        : g
                )
            )
            setCoverPremiums((prev) =>
                prev.map((c) =>
                    c.coverCode === coverCode
                        ? { ...c, modifiedPremium: newPremium }
                        : c
                )
            )
        },
        []
    )

    // --- Blending operations ---
    const updateBlendWeight = useCallback(
        (method: PricingMethod, weight: number) => {
            setBlending((prev) => ({
                ...prev,
                weights: { ...prev.weights, [method]: weight },
            }))
        },
        []
    )

    const toggleBlending = useCallback((enabled: boolean) => {
        setBlending((prev) => ({ ...prev, isBlendingEnabled: enabled }))
    }, [])

    // --- Blended premium (single source of truth) ---
    const blendedPremiumExclGST = useMemo(() => {
        if (!blending.isBlendingEnabled) return 0
        return methodPremiums.reduce(
            (sum, mp) =>
                sum +
                mp.premiumExclGST * ((blending.weights[mp.method] ?? 0) / 100),
            0
        )
    }, [blending.isBlendingEnabled, blending.weights, methodPremiums])

    // Keep blending state in sync with derived values
    const blendingWithPremiums = useMemo<IUWBlendingConfig>(
        () => ({
            ...blending,
            blendedPremiumExclGST,
        }),
        [blending, blendedPremiumExclGST]
    )

    // --- Limit operations ---
    const updateLimitValue = useCallback((override: IUWLimitOverride) => {
        setLimitOverrides((prev) => {
            const idx = prev.findIndex(
                (o) =>
                    o.coverCode === override.coverCode &&
                    o.ruleIndex === override.ruleIndex &&
                    o.fieldKey === override.fieldKey
            )
            if (idx >= 0) {
                const next = [...prev]
                next[idx] = override
                return next
            }
            return [...prev, override]
        })

        setLimits((prev) =>
            prev.map((lim) => {
                if (lim.coverCode !== override.coverCode) return lim
                return {
                    ...lim,
                    rules: lim.rules.map((rule) => {
                        if (rule.ruleIndex !== override.ruleIndex) return rule
                        return {
                            ...rule,
                            fields: rule.fields.map((f) => {
                                if (f.key !== override.fieldKey) return f
                                return { ...f, value: override.modifiedValue }
                            }),
                        }
                    }),
                }
            })
        )
    }, [])

    // --- Recalculate (real API) ---
    const recalculate = useCallback(async () => {
        if (!quotationId || !quotationgroupid) return
        setIsRecalculating(true)
        try {
            const overwriteValues: IGHIOverwriteValue[] = []
            for (const loading of loadings) {
                if (loading.modifiedRate !== loading.originalRate) {
                    overwriteValues.push({
                        keyword: loading.rateKey,
                        refkey: loading.rateRefKey,
                        value: loading.modifiedRate,
                    })
                }
                if (loading.modifiedPremium !== loading.originalPremium) {
                    overwriteValues.push({
                        keyword: loading.premiumKeyword,
                        refkey: loading.premiumRefKey,
                        value: loading.modifiedPremium,
                    })
                }
            }
            for (const cover of coverPremiums) {
                if (cover.modifiedPremium !== cover.originalPremium) {
                    overwriteValues.push({
                        keyword: cover.premiumKey,
                        refkey: cover.premiumRefKey,
                        value: cover.modifiedPremium,
                    })
                }
            }
            for (const group of coverRateGroups) {
                for (const entry of group.rateEntries) {
                    if (entry.modifiedValue !== entry.value) {
                        const dimKey = entry.compositeKey.split('::')[1] || '0'
                        overwriteValues.push({
                            keyword: entry.rateKeyword,
                            refkey: dimKey,
                            value: entry.modifiedValue,
                        })
                    }
                }
                // Dimensional premium overwrites
                if (
                    group.dimPremKeyword &&
                    group.dimensionalPremiums &&
                    group.originalDimensionalPremiums
                ) {
                    for (const [dimKey, prem] of Object.entries(
                        group.dimensionalPremiums
                    )) {
                        if (
                            prem !== group.originalDimensionalPremiums[dimKey]
                        ) {
                            overwriteValues.push({
                                keyword: group.dimPremKeyword,
                                refkey: dimKey,
                                value: prem,
                            })
                        }
                    }
                }
            }

            // Collect method premium and risk base overwrites
            for (const mp of methodPremiums) {
                if (
                    mp.isEditable &&
                    mp.premiumExclGST !== mp.originalPremiumExclGST
                ) {
                    overwriteValues.push({
                        keyword: mp.premiumKeyword,
                        refkey: '0',
                        value: mp.premiumExclGST,
                    })
                }
                if (mp.isRiskEditable && mp.riskBase !== mp.originalRiskBase) {
                    overwriteValues.push({
                        keyword: mp.riskBaseKeyword,
                        refkey: '0',
                        value: mp.riskBase,
                    })
                }
            }

            const { finalPremKeyword } = metadataKeysRef.current
            if (
                blending.isBlendingEnabled &&
                finalPremKeyword &&
                blendedPremiumExclGST > 0
            ) {
                overwriteValues.push({
                    keyword: finalPremKeyword,
                    refkey: '0',
                    value: blendedPremiumExclGST,
                })
            }

            // Build additional input params using metadata-discovered discount keyword
            const additionalInputParams: Record<string, unknown> = {}
            const { discountInputKeyword } = metadataKeysRef.current
            if (
                discountInputKeyword &&
                addlDiscount !== (originalDataRef.current?.addlDiscount ?? 0)
            ) {
                additionalInputParams[discountInputKeyword] = addlDiscount
            }

            // Send blending state as input params
            if (blending.isBlendingEnabled) {
                additionalInputParams['BLENDING_ENABLED'] = 'Y'
                for (const [method, key] of Object.entries(BLEND_WEIGHT_KEY)) {
                    additionalInputParams[key] =
                        blending.weights[method as PricingMethod]
                }
            } else if (originalDataRef.current?.blending.isBlendingEnabled) {
                // Blending was on originally but user turned it off — tell the engine
                additionalInputParams['BLENDING_ENABLED'] = 'N'
            }

            const response = await validateAndCalculate(
                quotationgroupid,
                quotationId,
                overwriteValues,
                Object.keys(additionalInputParams).length > 0
                    ? additionalInputParams
                    : undefined
            )
            const calcOutput = response.data?.response?.calcoutput
            const newPR = calcOutput?.PR || {}
            const newFormulaDetail = calcOutput?.FORMULA?.FORMULADETAIL || []
            const newUWMeta =
                newFormulaDetail.length > 0
                    ? parseFormulaMetadata(newFormulaDetail)
                    : formulaMetadataRef.current

            const totalLives = quoteData?.totalLives || 0

            // Rebuild from recalculated output (metadata-driven)
            setMethodPremiums(
                parseMethodPremiumsFromPR(newPR, totalLives, newUWMeta)
            )
            const { finalPremKeyword: fpKey } = metadataKeysRef.current
            if (fpKey) {
                setPortfolioPremExclGST(
                    parseFloat(String(newPR[fpKey]?.['0'] ?? '0')) || 0
                )
            }

            if (newUWMeta.size > 0) {
                setCoverPremiums(
                    buildCoverPremiumsFromMetadata(
                        newUWMeta,
                        newPR,
                        quoteData?.inputData || {}
                    )
                )
            }

            setGstRate(
                parseFloat(String(newPR['GST_RATE']?.['0'] ?? '0.18')) || 0.18
            )

            // Extract tax/total premium from recalculated PR data
            const getVal = (key: string) =>
                parseFloat(String(newPR[key]?.['0'] ?? '0')) || 0
            setTaxAmount(getVal('TAX_AMOUNT'))
            setNetPremiumBeforeTax(getVal('TOTAL_PREM_BEFORE_TAX'))
            setPremiumWithTax(getVal('PREMIUM_WITH_TAX'))

            // Update original rates/premiums to current modified values after successful recalculation
            setLoadings((prev) =>
                prev.map((l) => ({
                    ...l,
                    originalRate: l.modifiedRate,
                    originalPremium: l.modifiedPremium,
                }))
            )
            setCoverRateGroups((prev) =>
                prev.map((g) => ({
                    ...g,
                    originalDimensionalPremiums: g.dimensionalPremiums
                        ? { ...g.dimensionalPremiums }
                        : undefined,
                }))
            )

            // Reset blending + discount originals so isDirty resets
            if (originalDataRef.current) {
                originalDataRef.current = {
                    ...originalDataRef.current,
                    blending: { ...blending, blendedPremiumExclGST },
                    addlDiscount,
                }
            }
        } catch (error) {
            logger.error('UWReview', 'Recalculation failed', error)
        } finally {
            setIsRecalculating(false)
        }
    }, [
        quotationId,
        quotationgroupid,
        loadings,
        coverPremiums,
        coverRateGroups,
        quoteData,
        methodPremiums,
        addlDiscount,
        blending,
        blendedPremiumExclGST,
    ])

    // --- Reset all ---
    const resetAllChanges = useCallback(() => {
        if (originalDataRef.current) {
            setLoadings(originalDataRef.current.loadings)
            setCoverPremiums(originalDataRef.current.coverPremiums)
            setCoverRateGroups(originalDataRef.current.coverRateGroups)
            setLimits(originalDataRef.current.limits)
            setBlending(originalDataRef.current.blending)
            setMethodPremiums(originalDataRef.current.methodPremiums)
            setAddlDiscount(originalDataRef.current.addlDiscount)
        }
        setLimitOverrides([])
        setRemarks('')
    }, [])

    // --- Final premium ---
    const finalPremiumExclTax = useMemo(() => {
        if (blending.isBlendingEnabled) return blendedPremiumExclGST
        const portfolio = methodPremiums.find(
            (m) => m.method === 'PORTFOLIOMETHOD'
        )
        return portfolio?.premiumExclGST ?? 0
    }, [blending.isBlendingEnabled, blendedPremiumExclGST, methodPremiums])

    return {
        quoteData,
        isLoading,
        loadings,
        updateLoadingRate,
        updateLoadingPremium,
        resetLoading,
        coverRateGroups,
        updateCoverRateEntry,
        resetCoverRateEntry,
        updateDimensionalPremium,
        coverPremiums,
        updateCoverPremium,
        resetCoverPremium,
        updateCoverGroupPremium,
        relationshipPremiums,
        relationshipAgeBands,
        premiumPipeline,
        methodPremiums,
        updateMethodPremium,
        updateMethodRiskBase,
        blending: blendingWithPremiums,
        updateBlendWeight,
        toggleBlending,
        addlDiscount,
        setAddlDiscount,
        portfolioPremExclGST,
        limits,
        limitOverrides,
        updateLimitValue,
        isRecalculating,
        recalculate,
        isDirty,
        resetAllChanges,
        finalPremiumExclTax,
        gstRate,
        taxAmount,
        premiumWithTax,
        netPremiumBeforeTax,
        remarks,
        setRemarks,
        wfrequestid,
        allowedActions,
        stpDetail,
        refreshData,
    }
}
