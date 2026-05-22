import { useQueryClient } from '@tanstack/react-query'
import { useState, useCallback, useMemo, useEffect, useRef } from 'react'

import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import { fetchFormulaMetadata } from '@/services/productConfig/api'
import { logger } from '@/utils/logger'

import {
    GTL_PRODUCT,
    GTL_PRICING_METHOD_ORDER,
    GTL_PRICING_METHOD_LABELS,
} from '../constants/gtl'
import { getGTLQuotationInfo, validateAndCalculate } from '../services/index'
import { getGTLDemoMode } from '../store/gtlDemoStore'
import type { IGTLOverwriteValue } from '../types/gtl.types'
import type {
    IGTLUWQuoteData,
    IGTLUWLoadingItem,
    IGTLUWCoverPremiumItem,
    IGTLUWCoverRateGroup,
    IGTLUWMethodPremium,
    IGTLUWBlendingConfig,
    IGTLUWLimitItem,
    IGTLUWLimitRule,
    IGTLUWLimitOverride,
    IGTLUWFormulaMetadata,
    IGTLUWPremiumPipelineStep,
    GTLPricingMethod,
    GTLLoadingCategory,
} from '../types/gtlUW.types'

import { useGTLQuotationAttribute, gtlQueryKeys } from './queries/useGTLQueries'
import {
    buildEnhancedCoverRateGroups,
    parsePremiumPipeline,
} from './useUWPricingData'

/** Maps GTLPricingMethod -> backend blending weight input keyword */
const BLEND_WEIGHT_KEY: Record<GTLPricingMethod, string> = {
    RATEPERMILLE: 'BLEND_RATEPERMILLE_WT',
    AGEBANDRATING: 'BLEND_AGEBAND_WT',
    EXPERIENCERATING: 'BLEND_EXPERIENCE_WT',
    OCCUPATIONRATING: 'BLEND_OCCUPATION_WT',
}

const PRICING_METHODS_SET = new Set<string>(GTL_PRICING_METHOD_ORDER)

// =============================================================================
// Types
// =============================================================================

interface IUseUWReviewState {
    quoteData: IGTLUWQuoteData | null
    isLoading: boolean

    loadings: IGTLUWLoadingItem[]
    updateLoadingRate: (keyword: string, newRate: number) => void
    updateLoadingPremium: (premKeyword: string, newPremium: number) => void
    resetLoading: (keyword: string) => void
    resetAllLoadings: () => void

    coverRateGroups: IGTLUWCoverRateGroup[]
    updateCoverRateEntry: (compositeKey: string, newValue: number) => void
    resetCoverRateEntry: (compositeKey: string) => void

    coverPremiums: IGTLUWCoverPremiumItem[]
    updateCoverPremium: (coverCode: string, newPremium: number) => void
    resetCoverPremium: (coverCode: string) => void
    updateCoverGroupPremium: (
        coverCode: string,
        premKeyword: string,
        newPremium: number
    ) => void

    premiumPipeline: IGTLUWPremiumPipelineStep[]

    methodPremiums: IGTLUWMethodPremium[]
    updateMethodPremium: (method: GTLPricingMethod, newPremium: number) => void
    updateMethodRiskBase: (method: GTLPricingMethod, newValue: number) => void
    blending: IGTLUWBlendingConfig
    updateBlendWeight: (method: GTLPricingMethod, weight: number) => void
    toggleBlending: (enabled: boolean) => void
    addlDiscount: number
    setAddlDiscount: (value: number) => void
    ratePerMilleOverride: number
    setRatePerMilleOverride: (value: number) => void
    occupationClassLoading: number
    setOccupationClassLoading: (value: number) => void
    experienceRatingFactor: number
    setExperienceRatingFactor: (value: number) => void

    limits: IGTLUWLimitItem[]
    limitOverrides: IGTLUWLimitOverride[]
    updateLimitValue: (override: IGTLUWLimitOverride) => void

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

function extractPRData(
    info: Record<string, unknown>
): Record<string, Record<string, unknown>> {
    const candidates: unknown[] = [
        info.outputvalues,
        info.outputstring,
        info.outputjson,
        info.outputdata,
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
// Metadata Parsers
// =============================================================================

function parseFormulaMetadata(
    formulaDetail: Array<{
        formulakeyword?: string
        keyword?: string
        metadata?: string
    }>
): Map<string, IGTLUWFormulaMetadata> {
    const map = new Map<string, IGTLUWFormulaMetadata>()
    for (const fd of formulaDetail) {
        if (!fd.metadata) continue
        const rawKw = fd.formulakeyword || fd.keyword
        if (!rawKw) continue
        const kw = rawKw.replace(/^\[|\]$/g, '')
        try {
            const meta = JSON.parse(fd.metadata)
            if (meta.uwCategory || meta.uwIsFinalPremium === true) {
                map.set(kw, {
                    uwCategory: meta.uwCategory as
                        | GTLLoadingCategory
                        | undefined,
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
    uwMeta: Map<string, IGTLUWFormulaMetadata>,
    prData: Record<string, Record<string, unknown>>,
    inputData: Record<string, unknown>
): IGTLUWLoadingItem[] {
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

    const items: IGTLUWLoadingItem[] = []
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
                coverCode:
                    meta.uwCategory === 'cover'
                        ? meta.coveragecode || premKeyword.replace('_PREM', '')
                        : undefined,
            })
        }
    }
    return items.filter(
        (l) => l.isEditable || l.originalRate !== 0 || l.originalPremium !== 0
    )
}

function buildCoverPremiumsFromMetadata(
    uwMeta: Map<string, IGTLUWFormulaMetadata>,
    prData: Record<string, Record<string, unknown>>,
    inputData: Record<string, unknown>
): IGTLUWCoverPremiumItem[] {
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

    const items: IGTLUWCoverPremiumItem[] = []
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
    uwMeta: Map<string, IGTLUWFormulaMetadata>
): IGTLUWMethodPremium[] {
    const getValue = (key: string): number => {
        const val = prData[key]
        if (!val) return 0
        return parseFloat(String(val['0'] ?? '0')) || 0
    }

    const methodPremEntries = new Map<
        GTLPricingMethod,
        { keyword: string; meta: IGTLUWFormulaMetadata }
    >()
    for (const [keyword, meta] of uwMeta.entries()) {
        if (meta.uwCategory !== 'method' || !meta.calcmethod) continue
        if (!PRICING_METHODS_SET.has(meta.calcmethod)) continue
        methodPremEntries.set(meta.calcmethod as GTLPricingMethod, {
            keyword,
            meta,
        })
    }

    const riskBaseEntries = new Map<
        GTLPricingMethod,
        { keyword: string; meta: IGTLUWFormulaMetadata }
    >()
    for (const [keyword, meta] of uwMeta.entries()) {
        if (meta.uwCategory !== 'methodRisk' || !meta.calcmethod) continue
        if (!PRICING_METHODS_SET.has(meta.calcmethod)) continue
        riskBaseEntries.set(meta.calcmethod as GTLPricingMethod, {
            keyword,
            meta,
        })
    }

    return GTL_PRICING_METHOD_ORDER.filter((m) => methodPremEntries.has(m)).map(
        (m) => {
            const premEntry = methodPremEntries.get(m)!
            const riskEntry = riskBaseEntries.get(m)
            const premExcl = getValue(premEntry.keyword)
            const riskBase = riskEntry ? getValue(riskEntry.keyword) : 0
            return {
                method: m,
                label: premEntry.meta.uwLabel || GTL_PRICING_METHOD_LABELS[m],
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
    methodPremiums: IGTLUWMethodPremium[]
): IGTLUWBlendingConfig {
    const isBlendingEnabled = inputData['BLENDING_ENABLED'] === 'Y'
    const weights = {} as Record<GTLPricingMethod, number>
    for (const [method, key] of Object.entries(BLEND_WEIGHT_KEY)) {
        weights[method as GTLPricingMethod] =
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
): IGTLUWLimitItem[] {
    const items: IGTLUWLimitItem[] = []
    for (const [key, value] of Object.entries(inputData)) {
        if (
            !key.startsWith('LIM_') ||
            !key.endsWith('_LIST') ||
            !Array.isArray(value)
        )
            continue
        const coverCode = key.slice(4, -5)
        const coverLabel = coverCode.replace(/_/g, ' ')
        const ruleListKey = `LIM_${coverCode}_RULE_LIST`
        const limitTypeKey = `LIM_${coverCode}_LIMITTYPE`

        for (const entry of value as Array<Record<string, unknown>>) {
            const rawType = entry[limitTypeKey]
            const limitType: string[] = Array.isArray(rawType)
                ? (rawType as string[])
                : typeof rawType === 'string' && rawType
                  ? rawType
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean)
                  : []

            const rawRules =
                (entry[ruleListKey] as Array<Record<string, unknown>>) || []
            const rules: IGTLUWLimitRule[] = rawRules.map(
                (rule, ruleIndex) => ({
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
                })
            )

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
    quotationgroupid?: string
): IUseUWReviewState => {
    const queryClient = useQueryClient()
    const { data: riskPageAttrs, isLoading: isLoadingAttrs } =
        useGTLQuotationAttribute(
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
                queryKey: gtlQueryKeys.quotationInfo(quotationId),
            })
        }
        if (quotationgroupid) {
            queryClient.invalidateQueries({
                queryKey: gtlQueryKeys.quotationAttribute(
                    quotationgroupid,
                    ['RISKPAGE', 'COVERSECTION'],
                    quotationId
                ),
            })
        }
        setRefreshCount((c) => c + 1)
    }, [quotationId, quotationgroupid, queryClient])

    const [quoteData, setQuoteData] = useState<IGTLUWQuoteData | null>(null)
    const [loadings, setLoadings] = useState<IGTLUWLoadingItem[]>([])
    const [coverPremiums, setCoverPremiums] = useState<
        IGTLUWCoverPremiumItem[]
    >([])
    const [methodPremiums, setMethodPremiums] = useState<IGTLUWMethodPremium[]>(
        []
    )
    const [blending, setBlending] = useState<IGTLUWBlendingConfig>({
        isBlendingEnabled: false,
        weights: {
            RATEPERMILLE: 0,
            AGEBANDRATING: 0,
            EXPERIENCERATING: 0,
            OCCUPATIONRATING: 0,
        },
        blendedPremiumExclGST: 0,
    })
    const [limits, setLimits] = useState<IGTLUWLimitItem[]>([])
    const [limitOverrides, setLimitOverrides] = useState<IGTLUWLimitOverride[]>(
        []
    )
    const [gstRate, setGstRate] = useState(0.18)
    const [taxAmount, setTaxAmount] = useState(0)
    const [premiumWithTax, setPremiumWithTax] = useState(0)
    const [netPremiumBeforeTax, setNetPremiumBeforeTax] = useState(0)

    const [addlDiscount, setAddlDiscount] = useState(0)
    const [ratePerMilleOverride, setRatePerMilleOverride] = useState(0)
    const [occupationClassLoading, setOccupationClassLoading] = useState(0)
    const [experienceRatingFactor, setExperienceRatingFactor] = useState(0)

    const [coverRateGroups, setCoverRateGroups] = useState<
        IGTLUWCoverRateGroup[]
    >([])
    const [premiumPipeline, setPremiumPipeline] = useState<
        IGTLUWPremiumPipelineStep[]
    >([])

    const [wfrequestid, setWfrequestid] = useState<number | undefined>()
    const [allowedActions, setAllowedActions] = useState<
        Array<{ actioncode: string; actionname?: string }>
    >([])
    const [stpDetail, setStpDetail] =
        useState<IUseUWReviewState['stpDetail']>(undefined)

    const formulaMetadataRef = useRef<Map<string, IGTLUWFormulaMetadata>>(
        new Map()
    )
    const metadataKeysRef = useRef<{
        finalPremKeyword: string
        discountInputKeyword: string
    }>({
        finalPremKeyword: '',
        discountInputKeyword: '',
    })

    const originalDataRef = useRef<{
        loadings: IGTLUWLoadingItem[]
        coverPremiums: IGTLUWCoverPremiumItem[]
        coverRateGroups: IGTLUWCoverRateGroup[]
        limits: IGTLUWLimitItem[]
        blending: IGTLUWBlendingConfig
        methodPremiums: IGTLUWMethodPremium[]
        addlDiscount: number
        ratePerMilleOverride: number
        occupationClassLoading: number
        experienceRatingFactor: number
    } | null>(null)

    // --- Load real API data ---
    useEffect(() => {
        if (!quotationId || isLoadingAttrs) return
        let cancelled = false
        setIsLoading(true)

        const loadData = async () => {
            try {
                const info = await queryClient.fetchQuery({
                    queryKey: gtlQueryKeys.quotationInfo(quotationId),
                    queryFn: async () => {
                        const response = await getGTLQuotationInfo(
                            quotationId,
                            quotationgroupid || ''
                        )
                        return response
                    },
                    staleTime: 0,
                })
                if (!info || cancelled) return

                const infoRecord = info as Record<string, unknown>

                // Build inputData: base from inputstring/inputjson, overlay with attributes
                let inputData: Record<string, unknown> = {}

                const inputRaw =
                    infoRecord.inputstring ||
                    infoRecord.inputjson ||
                    infoRecord.inputdata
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

                if (riskPageAttrs) {
                    for (const attr of riskPageAttrs) {
                        inputData = { ...inputData, ...attr.data }
                    }
                }

                const prData = extractPRData(infoRecord)
                if (Object.keys(prData).length === 0) {
                    logger.warn(
                        'GTLUWReview',
                        'PR data empty — info fields:',
                        Object.keys(infoRecord),
                        'outputdata type:',
                        typeof infoRecord.outputdata
                    )
                }
                const output = (infoRecord.outputvalues ??
                    infoRecord.outputdata ??
                    {}) as Record<string, unknown>

                // Fetch formula metadata from product config API (cached)
                // In demo mode, skip API fetch entirely — demo calcoutput includes FORMULADETAIL with matching keywords
                const formulaMetadataItems: Array<{
                    formulakeyword?: string
                    metadata?: string
                }> = getGTLDemoMode()
                    ? []
                    : await queryClient.fetchQuery({
                          queryKey: queryKeys.productConfig.formulas(
                              GTL_PRODUCT.PRODUCT_ID,
                              GTL_PRODUCT.LOB,
                              GTL_PRODUCT.SUBLOB
                          ),
                          queryFn: () =>
                              fetchFormulaMetadata(
                                  GTL_PRODUCT.PRODUCT_ID,
                                  GTL_PRODUCT.LOB,
                                  GTL_PRODUCT.SUBLOB
                              ),
                          ...CACHE_TIMES.STATIC,
                      })

                const formulaDetail: Array<{
                    formulakeyword?: string
                    metadata?: string
                }> =
                    formulaMetadataItems.length > 0
                        ? formulaMetadataItems
                        : getGTLDemoMode()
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

                // Parse demography
                const demoDetails =
                    (inputData.DEMOGRAPHYDETAILS as Array<
                        Record<string, unknown>
                    >) || []
                const totalLives =
                    getNum('TOTAL_LIVES') ||
                    demoDetails.reduce(
                        (sum, d) =>
                            sum +
                            (parseFloat(String(d.COUNTOFMEMBERS || '0')) || 0),
                        0
                    )
                const totalSA =
                    getNum('TOTAL_SA') ||
                    demoDetails.reduce((sum, d) => {
                        const sa =
                            parseFloat(
                                String(d.SADEMOGRAPHY || d.SUMASSURED || '0')
                            ) || 0
                        const count =
                            parseFloat(String(d.COUNTOFMEMBERS || '0')) || 0
                        return sum + sa * count
                    }, 0)

                // Build occupation class mix from demography
                const occupationClassMix: Record<string, number> = {}
                for (const row of demoDetails) {
                    const occClass = String(row.OCCUPATIONCLASS || '')
                    if (occClass) {
                        occupationClassMix[occClass] =
                            (occupationClassMix[occClass] || 0) +
                            (parseFloat(String(row.COUNTOFMEMBERS || '0')) || 0)
                    }
                }

                // Calculate average age
                let totalWeightedAge = 0
                let totalForAvgAge = 0
                for (const row of demoDetails) {
                    const fromAge =
                        parseFloat(
                            String(row.FROMAGEDEMOGRAPHY || row.FROMAGE || '0')
                        ) || 0
                    const toAge =
                        parseFloat(
                            String(row.TOAGEDEMOGRAPHY || row.TOAGE || '0')
                        ) || 0
                    const count =
                        parseFloat(String(row.COUNTOFMEMBERS || '0')) || 0
                    const midAge = (fromAge + toAge) / 2
                    totalWeightedAge += midAge * count
                    totalForAvgAge += count
                }
                const avgAge =
                    totalForAvgAge > 0 ? totalWeightedAge / totalForAvgAge : 0

                // Calculate average salary
                const avgSalary =
                    getNum('AVG_SALARY') ||
                    (totalLives > 0 ? totalSA / totalLives : 0)

                const quoteDataParsed: IGTLUWQuoteData = {
                    quotationId:
                        (infoRecord.quotationid as string) || quotationId,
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
                    productId: getNum('productid') || GTL_PRODUCT.PRODUCT_ID,
                    lob: getStr('LOB') || GTL_PRODUCT.LOB,
                    sublob: getStr('SUBLOB') || GTL_PRODUCT.SUBLOB,
                    saType: getStr('SATYPE') || getStr('SA_TYPE'),
                    saMultiplier:
                        getNum('SAMULTIPLIER') || getNum('SA_MULTIPLIER'),
                    fundingType: getStr('FUNDINGTYPE'),
                    businessType:
                        getStr('BUSINESSTYPE') || getStr('TYPEOFBUSINESS'),
                    industryType: getStr('INDUSTRYTYPE'),
                    industryCategory: getStr('INDUSTRYCATEGORY'),
                    schemeType: getStr('SCHEMETYPE'),
                    avgSalary,
                    avgAge: Math.round(avgAge * 10) / 10,
                    totalSA,
                    freeCoverLimit: getNum('FREECOVERLIMIT') || getNum('FCL'),
                    occupationClassMix,
                    inputData,
                    outputData: prData,
                    demography: demoDetails.map((d) => ({
                        sumAssured:
                            parseFloat(
                                String(d.SADEMOGRAPHY || d.SUMASSURED || '0')
                            ) || 0,
                        fromAge:
                            parseFloat(
                                String(d.FROMAGEDEMOGRAPHY || d.FROMAGE || '0')
                            ) || 0,
                        toAge:
                            parseFloat(
                                String(d.TOAGEDEMOGRAPHY || d.TOAGE || '0')
                            ) || 0,
                        count: parseFloat(String(d.COUNTOFMEMBERS || '0')) || 0,
                        occupationClass: d.OCCUPATIONCLASS
                            ? String(d.OCCUPATIONCLASS)
                            : undefined,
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
                const commercials = loadingDefs.filter(
                    (l) =>
                        l.category === 'commercial' &&
                        (!l.calcmethod || l.calcmethod === 'RATEPERMILLE')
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
                const wfInfos =
                    (infoRecord.workflowinfo as Array<
                        Record<string, unknown>
                    >) || []
                if (wfInfos.length > 0) {
                    setWfrequestid(wfInfos[0].wfrequestid as number)
                    setAllowedActions(
                        parseAllowedActions(
                            wfInfos[0] as {
                                allowedactions?: Array<{
                                    actioncode: string
                                    actionname?: string
                                    isdisabled?: boolean
                                }>
                            }
                        )
                    )
                }

                // STP detail
                setStpDetail(
                    (infoRecord.stpdetail ??
                        undefined) as IUseUWReviewState['stpDetail']
                )

                if (cancelled) return
                setQuoteData(quoteDataParsed)
                setLoadings(loadingDefs)
                setCoverPremiums(coverPremiumDefs)
                setCoverRateGroups(coverRateGroupDefs)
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

                // Initialize GTL-specific pricing overrides
                const addlDiscountInit = discountInputKeyword
                    ? parseFloat(
                          String(inputData[discountInputKeyword] || '0')
                      ) || 0
                    : 0
                const ratePerMilleInit =
                    parseFloat(
                        String(
                            inputData['RATEPERMILLE_OVERRIDE'] ||
                                inputData['BASE_RATEPERMILLE'] ||
                                '0'
                        )
                    ) || 0
                const occLoadingInit =
                    parseFloat(
                        String(inputData['OCCUPATION_LOADING_PCT'] || '0')
                    ) || 0
                const expRatingInit =
                    parseFloat(
                        String(inputData['EXPERIENCE_RATING_FACTOR'] || '0')
                    ) || 0

                setAddlDiscount(addlDiscountInit)
                setRatePerMilleOverride(ratePerMilleInit)
                setOccupationClassLoading(occLoadingInit)
                setExperienceRatingFactor(expRatingInit)

                // Extract tax/total premium from PR data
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
                    ratePerMilleOverride: ratePerMilleInit,
                    occupationClassLoading: occLoadingInit,
                    experienceRatingFactor: expRatingInit,
                }
            } catch (error) {
                logger.error(
                    'GTLUWReview',
                    'Failed to load quotation data',
                    error
                )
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

    // --- Method premium operations ---
    const updateMethodPremium = useCallback(
        (method: GTLPricingMethod, newPremium: number) => {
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
        (method: GTLPricingMethod, newValue: number) => {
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
        const hasLimitChanges = limitOverrides.length > 0
        const hasMethodPremChanges = methodPremiums.some(
            (m) => m.premiumExclGST !== m.originalPremiumExclGST
        )
        const hasMethodRiskChanges = methodPremiums.some(
            (m) => m.riskBase !== m.originalRiskBase
        )
        const hasAddlDiscountChange =
            addlDiscount !== (originalDataRef.current?.addlDiscount ?? 0)
        const hasRatePerMilleChange =
            ratePerMilleOverride !==
            (originalDataRef.current?.ratePerMilleOverride ?? 0)
        const hasOccLoadingChange =
            occupationClassLoading !==
            (originalDataRef.current?.occupationClassLoading ?? 0)
        const hasExpRatingChange =
            experienceRatingFactor !==
            (originalDataRef.current?.experienceRatingFactor ?? 0)
        const hasBlendingWeightChanges = (() => {
            const origWeights = originalDataRef.current?.blending.weights
            if (!origWeights) return false
            return Object.keys(blending.weights).some(
                (m) =>
                    (blending.weights[m as GTLPricingMethod] ?? 0) !==
                    (origWeights[m as GTLPricingMethod] ?? 0)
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
            hasLimitChanges ||
            hasMethodPremChanges ||
            hasMethodRiskChanges ||
            hasAddlDiscountChange ||
            hasRatePerMilleChange ||
            hasOccLoadingChange ||
            hasExpRatingChange ||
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
        ratePerMilleOverride,
        occupationClassLoading,
        experienceRatingFactor,
        blending,
    ])

    // --- Loading operations ---
    const updateLoadingRate = useCallback(
        (rateKey: string, newRate: number) => {
            setLoadings((prev) =>
                prev.map((l) => {
                    if (l.rateKey !== rateKey) return l
                    let newPremium = l.modifiedPremium
                    if (l.originalRate !== 0) {
                        newPremium =
                            l.originalPremium * (newRate / l.originalRate)
                    }
                    return {
                        ...l,
                        modifiedRate: newRate,
                        modifiedPremium: Math.round(newPremium),
                        lastEditedField: 'rate' as const,
                    }
                })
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
                prev.map((l) => {
                    if (l.premiumKeyword !== premKeyword) return l
                    let newRate = l.modifiedRate
                    if (l.originalPremium !== 0) {
                        newRate =
                            l.originalRate * (newPremium / l.originalPremium)
                    }
                    return {
                        ...l,
                        modifiedPremium: newPremium,
                        modifiedRate: newRate,
                        lastEditedField: 'premium' as const,
                    }
                })
            )
        },
        []
    )

    const resetAllLoadings = useCallback(() => {
        setLoadings((prev) =>
            prev.map((l) => ({
                ...l,
                modifiedRate: l.originalRate,
                modifiedPremium: l.originalPremium,
                lastEditedField: undefined,
            }))
        )
    }, [])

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
        (method: GTLPricingMethod, weight: number) => {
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

    // --- Blended premium ---
    const blendedPremiumExclGST = useMemo(() => {
        if (!blending.isBlendingEnabled) return 0
        return methodPremiums.reduce(
            (sum, mp) =>
                sum +
                mp.premiumExclGST * ((blending.weights[mp.method] ?? 0) / 100),
            0
        )
    }, [blending.isBlendingEnabled, blending.weights, methodPremiums])

    const blendingWithPremiums = useMemo<IGTLUWBlendingConfig>(
        () => ({
            ...blending,
            blendedPremiumExclGST,
        }),
        [blending, blendedPremiumExclGST]
    )

    // --- Limit operations ---
    const updateLimitValue = useCallback((override: IGTLUWLimitOverride) => {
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
            const overwriteValues: IGTLOverwriteValue[] = []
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

            // Build additional input params for GTL-specific overrides
            const additionalInputParams: Record<string, unknown> = {}
            const { discountInputKeyword } = metadataKeysRef.current
            if (
                discountInputKeyword &&
                addlDiscount !== (originalDataRef.current?.addlDiscount ?? 0)
            ) {
                additionalInputParams[discountInputKeyword] = addlDiscount
            }

            // GTL-specific: rate per mille override
            if (
                ratePerMilleOverride !==
                (originalDataRef.current?.ratePerMilleOverride ?? 0)
            ) {
                additionalInputParams['RATEPERMILLE_OVERRIDE'] =
                    ratePerMilleOverride
            }

            // GTL-specific: occupation class loading
            if (
                occupationClassLoading !==
                (originalDataRef.current?.occupationClassLoading ?? 0)
            ) {
                additionalInputParams['OCCUPATION_LOADING_PCT'] =
                    occupationClassLoading
            }

            // GTL-specific: experience rating factor
            if (
                experienceRatingFactor !==
                (originalDataRef.current?.experienceRatingFactor ?? 0)
            ) {
                additionalInputParams['EXPERIENCE_RATING_FACTOR'] =
                    experienceRatingFactor
            }

            // Blending state
            if (blending.isBlendingEnabled) {
                additionalInputParams['BLENDING_ENABLED'] = 'Y'
                for (const [method, key] of Object.entries(BLEND_WEIGHT_KEY)) {
                    additionalInputParams[key] =
                        blending.weights[method as GTLPricingMethod]
                }
            } else if (originalDataRef.current?.blending.isBlendingEnabled) {
                additionalInputParams['BLENDING_ENABLED'] = 'N'
            }

            const response = await validateAndCalculate(
                quotationgroupid,
                quotationId,
                overwriteValues.length > 0 ? overwriteValues : undefined
            )
            const calcOutput = response.data?.response
            const newPR = calcOutput?.PR || {}
            const newFormulaDetail = calcOutput?.FORMULA?.FORMULADETAIL || []
            const newUWMeta =
                newFormulaDetail.length > 0
                    ? parseFormulaMetadata(newFormulaDetail)
                    : formulaMetadataRef.current

            const totalLives = quoteData?.totalLives || 0

            // Rebuild from recalculated output
            setMethodPremiums(
                parseMethodPremiumsFromPR(newPR, totalLives, newUWMeta)
            )
            const { finalPremKeyword: fpKey } = metadataKeysRef.current
            if (fpKey) {
                // Update via PR data if available
                const fpVal =
                    parseFloat(String(newPR[fpKey]?.['0'] ?? '0')) || 0
                if (fpVal > 0) {
                    // Stored for display if needed
                }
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

            // Reset blending + discount + GTL-specific originals so isDirty resets
            if (originalDataRef.current) {
                originalDataRef.current = {
                    ...originalDataRef.current,
                    blending: { ...blending, blendedPremiumExclGST },
                    addlDiscount,
                    ratePerMilleOverride,
                    occupationClassLoading,
                    experienceRatingFactor,
                }
            }
        } catch (error) {
            logger.error('GTLUWReview', 'Recalculation failed', error)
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
        ratePerMilleOverride,
        occupationClassLoading,
        experienceRatingFactor,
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
            setRatePerMilleOverride(
                originalDataRef.current.ratePerMilleOverride
            )
            setOccupationClassLoading(
                originalDataRef.current.occupationClassLoading
            )
            setExperienceRatingFactor(
                originalDataRef.current.experienceRatingFactor
            )
        }
        setLimitOverrides([])
        setRemarks('')
    }, [])

    // --- Final premium ---
    const finalPremiumExclTax = useMemo(() => {
        if (blending.isBlendingEnabled) return blendedPremiumExclGST
        const ratePerMille = methodPremiums.find(
            (m) => m.method === 'RATEPERMILLE'
        )
        return ratePerMille?.premiumExclGST ?? 0
    }, [blending.isBlendingEnabled, blendedPremiumExclGST, methodPremiums])

    return {
        quoteData,
        isLoading,
        loadings,
        updateLoadingRate,
        updateLoadingPremium,
        resetLoading,
        resetAllLoadings,
        coverRateGroups,
        updateCoverRateEntry,
        resetCoverRateEntry,
        coverPremiums,
        updateCoverPremium,
        resetCoverPremium,
        updateCoverGroupPremium,
        premiumPipeline,
        methodPremiums,
        updateMethodPremium,
        updateMethodRiskBase,
        blending: blendingWithPremiums,
        updateBlendWeight,
        toggleBlending,
        addlDiscount,
        setAddlDiscount,
        ratePerMilleOverride,
        setRatePerMilleOverride,
        occupationClassLoading,
        setOccupationClassLoading,
        experienceRatingFactor,
        setExperienceRatingFactor,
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
