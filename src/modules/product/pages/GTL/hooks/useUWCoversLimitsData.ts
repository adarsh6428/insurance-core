import { useMemo, useCallback } from 'react'

import { GTL_RIDER_LABELS } from '../constants/gtl'
import type {
    IGTLUWLimitItem,
    IGTLUWLimitRule,
    IGTLUWLimitField,
} from '../types/gtlUW.types'

import { useGTLQuotationAttribute } from './queries/useGTLQueries'

// =============================================================================
// Types
// =============================================================================

interface IKeywordValueEntry {
    keywordvalue: string
    keyworddisplay: string
}

interface IKeywordDef {
    keyword: string
    keywordcaption?: string
}

interface IUseUWCoversLimitsDataParams {
    groupId: string | undefined
    quotationId: string | undefined
    keywordValues: Record<string, IKeywordValueEntry[]> | undefined
    keywords: IKeywordDef[] | undefined
}

interface ICoverLimitItem {
    code: string
    name: string
    enabled: boolean
    isBase: boolean
    maxSA?: number
    maxAge?: number
    minAge?: number
    occupationRestrictions?: string[]
    limits: IGTLUWLimitItem[]
}

interface IUseUWCoversLimitsDataReturn {
    coverLimitItems: ICoverLimitItem[]
    isLoading: boolean
    enabledCount: number
    disabledCount: number
    resolveDisplayValue: (key: string, value: unknown) => string | null
    resolveLabel: (key: string) => string | null
}

// =============================================================================
// Helpers
// =============================================================================

function enrichLimitRules(
    rules: Array<Record<string, unknown>>,
    kwValues: Record<string, IKeywordValueEntry[]> | undefined,
    kwDefs: IKeywordDef[] | undefined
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

function buildCoverLimitItems(
    coverData: Record<string, unknown>,
    kwValues: Record<string, IKeywordValueEntry[]> | undefined,
    kwDefs: IKeywordDef[] | undefined
): ICoverLimitItem[] {
    const items: ICoverLimitItem[] = []

    for (const [key, value] of Object.entries(coverData)) {
        if (!key.endsWith('_FLAG')) continue
        const code = key.replace('_FLAG', '')
        const isEnabled = value === 'Y'
        const name = GTL_RIDER_LABELS[code] || code.replace(/_/g, ' ')
        const isBase = code === 'BASEGTL'

        // Extract age/SA limits
        const maxSA =
            parseFloat(
                String(
                    coverData[`${code}_MAX_SA`] ||
                        coverData[`${code}_MAXSA`] ||
                        '0'
                )
            ) || undefined
        const maxAge =
            parseFloat(
                String(
                    coverData[`${code}_MAX_AGE`] ||
                        coverData[`${code}_MAXAGE`] ||
                        '0'
                )
            ) || undefined
        const minAge =
            parseFloat(
                String(
                    coverData[`${code}_MIN_AGE`] ||
                        coverData[`${code}_MINAGE`] ||
                        '0'
                )
            ) || undefined

        // Parse occupation restrictions
        const rawOccRestrictions = coverData[`${code}_OCCRESTRICTION`]
        const occupationRestrictions =
            typeof rawOccRestrictions === 'string' && rawOccRestrictions
                ? rawOccRestrictions
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean)
                : undefined

        // Parse limit rules
        const limits: IGTLUWLimitItem[] = []
        const limListKey = `LIM_${code}_LIST`
        const limListData = coverData[limListKey]

        if (Array.isArray(limListData)) {
            for (const entry of limListData as Array<Record<string, unknown>>) {
                const ruleListKey = `LIM_${code}_RULE_LIST`
                const limitTypeKey = `LIM_${code}_LIMITTYPE`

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
                const enrichedRules = enrichLimitRules(
                    rawRules,
                    kwValues,
                    kwDefs
                )

                const rules: IGTLUWLimitRule[] = enrichedRules.map(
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
                            .map(
                                ([k, v]): IGTLUWLimitField => ({
                                    key: k,
                                    label: k
                                        .replace(`LIM_${code}_`, '')
                                        .replace(/_/g, ' '),
                                    value: v,
                                    originalValue: v,
                                })
                            ),
                    })
                )

                if (rules.length > 0 || limitType.length > 0) {
                    limits.push({
                        coverCode: code,
                        coverLabel: name,
                        limitType,
                        rules,
                    })
                }
            }
        }

        items.push({
            code,
            name,
            enabled: isEnabled,
            isBase,
            maxSA,
            maxAge,
            minAge,
            occupationRestrictions,
            limits,
        })
    }

    // Sort: enabled first, base first, then alphabetical
    return items.sort((a, b) => {
        if (a.isBase !== b.isBase) return a.isBase ? -1 : 1
        if (a.enabled !== b.enabled) return a.enabled ? -1 : 1
        return a.name.localeCompare(b.name)
    })
}

// =============================================================================
// Hook
// =============================================================================

export function useUWCoversLimitsData({
    groupId,
    quotationId,
    keywordValues,
    keywords,
}: IUseUWCoversLimitsDataParams): IUseUWCoversLimitsDataReturn {
    const { data: coverSectionData, isLoading } = useGTLQuotationAttribute(
        groupId,
        ['COVERSECTION'],
        quotationId
    )

    const coverLimitItems = useMemo<ICoverLimitItem[]>(() => {
        if (!coverSectionData) return []
        const coverEntry = coverSectionData.find(
            (item: { attributetype: string; data: Record<string, unknown> }) =>
                item.attributetype === 'COVERSECTION'
        )
        if (!coverEntry?.data) return []
        return buildCoverLimitItems(coverEntry.data, keywordValues, keywords)
    }, [coverSectionData, keywordValues, keywords])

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
        () => coverLimitItems.filter((c) => c.enabled).length,
        [coverLimitItems]
    )
    const disabledCount = useMemo(
        () => coverLimitItems.filter((c) => !c.enabled).length,
        [coverLimitItems]
    )

    return {
        coverLimitItems,
        isLoading,
        enabledCount,
        disabledCount,
        resolveDisplayValue,
        resolveLabel,
    }
}
