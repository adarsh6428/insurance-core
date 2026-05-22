import { useMemo, useCallback } from 'react'

import { useGHIQuotationAttribute } from '../hooks/queries/useGHIQueries'
import { buildCoverageListFromInputData } from '../NewBusiness/utils/coverageDetail'
import type {
    ICoverageItem,
    CoverageMapEntry,
} from '../NewBusiness/utils/coverageDetail'
import type {
    ProductCoverageMap,
    ProductKeywordValue,
    ProductKeyword,
} from '@/services/productConfig/types'

// =============================================================================
// Types
// =============================================================================

interface IUseUWCoversLimitsDataParams {
    groupId: string | undefined
    quotationId: string | undefined
    coverageMap: ProductCoverageMap[] | undefined
    keywordValues: Record<string, ProductKeywordValue[]> | undefined
    keywords: ProductKeyword[] | undefined
}

interface IUseUWCoversLimitsDataReturn {
    coverageList: ICoverageItem[]
    isLoading: boolean
    enabledCount: number
    disabledCount: number
    resolveDisplayValue: (key: string, value: unknown) => string | null
    resolveLabel: (key: string) => string | null
}

// =============================================================================
// Helpers
// =============================================================================

/**
 * Re-generate DISPLAY_* keys for dimension columns in limit rules.
 * These keys are stripped before API save (sanitizeLimitList) so they must be
 * re-created when loading from API for LimitDisplay to render dimension columns.
 */
function enrichLimitRules(
    rules: Array<Record<string, unknown>>,
    kwValues: Record<string, ProductKeywordValue[]> | undefined,
    kwDefs: ProductKeyword[] | undefined
): Array<Record<string, unknown>> {
    return rules.map((rule) => {
        const enriched: Record<string, unknown> = { ...rule }
        for (const [k, v] of Object.entries(rule)) {
            if (
                k.startsWith('LIM_') ||
                k.startsWith('DISPLAY_') ||
                typeof v !== 'string' ||
                !v
            ) {
                continue
            }
            const caption = kwDefs?.find(
                (kw) => kw.keyword === k
            )?.keywordcaption
            const headerPart = caption
                ? caption.toUpperCase().replace(/\s+/g, '_')
                : k
            const displayKey = `DISPLAY_${headerPart}`
            if (displayKey in enriched) continue
            const resolved = kwValues?.[k]?.find(
                (o) => o.keywordvalue === v
            )?.keyworddisplay
            enriched[displayKey] =
                resolved ??
                v
                    .replace(/_/g, ' ')
                    .toLowerCase()
                    .replace(/\b\w/g, (c) => c.toUpperCase())
        }
        return enriched
    })
}

// =============================================================================
// Hook
// =============================================================================

export function useUWCoversLimitsData({
    groupId,
    quotationId,
    coverageMap,
    keywordValues,
    keywords,
}: IUseUWCoversLimitsDataParams): IUseUWCoversLimitsDataReturn {
    const { data: coverSectionData, isLoading } = useGHIQuotationAttribute(
        groupId,
        ['COVERSECTION'],
        quotationId
    )

    const mapEntries = useMemo<CoverageMapEntry[] | undefined>(
        () =>
            coverageMap?.map((c) => ({
                coveragecode: c.coveragecode,
                coveragename: c.coveragename,
            })),
        [coverageMap]
    )

    const coverageList = useMemo<ICoverageItem[]>(() => {
        if (!coverSectionData) return []
        const coverEntry = coverSectionData.find(
            (item: { attributetype: string; data: Record<string, unknown> }) =>
                item.attributetype === 'COVERSECTION'
        )
        if (!coverEntry?.data) return []
        const rawList = buildCoverageListFromInputData(
            coverEntry.data,
            mapEntries
        )
        return rawList.map((item) => ({
            ...item,
            limits: item.limits.map((limit) => ({
                ...limit,
                rules: enrichLimitRules(limit.rules, keywordValues, keywords),
            })),
        }))
    }, [coverSectionData, mapEntries, keywordValues, keywords])

    const resolveDisplayValue = useCallback(
        (key: string, value: unknown): string | null => {
            if (value === null || value === undefined || value === '')
                return null
            if (!keywordValues) return null
            const options = keywordValues[key]
            if (!options || options.length === 0) return null

            const strValue = String(value)

            if (strValue.includes(',')) {
                const parts = strValue.split(',')
                const resolved = parts.map((part) => {
                    const opt = options.find(
                        (o) => o.keywordvalue === part.trim()
                    )
                    return opt?.keyworddisplay || part.trim()
                })
                return resolved.join(', ')
            }

            const opt = options.find((o) => o.keywordvalue === strValue)
            return opt?.keyworddisplay || null
        },
        [keywordValues]
    )

    const resolveLabel = useCallback(
        (key: string): string | null => {
            if (!keywords) return null
            const kw = keywords.find((k) => k.keyword === key)
            return kw?.keywordcaption || null
        },
        [keywords]
    )

    const enabledCount = useMemo(
        () => coverageList.filter((c) => c.enabled).length,
        [coverageList]
    )
    const disabledCount = useMemo(
        () => coverageList.filter((c) => !c.enabled).length,
        [coverageList]
    )

    return {
        coverageList,
        isLoading,
        enabledCount,
        disabledCount,
        resolveDisplayValue,
        resolveLabel,
    }
}
