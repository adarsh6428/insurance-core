/**
 * coverageDetail - Shared types and pure utility functions for coverage display
 *
 * Extracted from PlanDetailPanel for reuse in PlanComparisonDrawer.
 * All functions are pure TS (no React).
 */
import { formatCurrency } from '@/constants/currency'
import type { IGHIPlanVariant } from '../../types/ghi.types'

export interface ICoverageItem {
    code: string
    name: string
    enabled: boolean
    values: Record<string, unknown>
    limits: ILimitSummary[]
}

export interface ILimitSummary {
    limitTypes: string[]
    rules: Array<Record<string, unknown>>
    applicability?: Array<Record<string, unknown>>
}

export type CoverageMapEntry = { coveragecode: string; coveragename: string }

/** Format a value for display based on its content */
export function formatValue(value: unknown): string {
    if (value === null || value === undefined || value === '') return '-'
    if (typeof value === 'number') return String(value)
    if (typeof value === 'boolean') return value ? 'Yes' : 'No'
    const str = String(value)
    if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
        try {
            return new Date(str).toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
            })
        } catch {
            return str
        }
    }
    return str
}

/** Format a limit value based on its key name */
export function formatLimitValue(key: string, value: unknown): string {
    if (value === null || value === undefined || value === '') return '-'
    const num = Number(value)
    if (isNaN(num)) return String(value)
    if (key.endsWith('AMT')) return formatCurrency(num)
    if (key.includes('PCT')) return `${(num * 100).toFixed(1)}%`
    if (key.includes('DAYS')) return `${num} days`
    return String(value)
}

/** Convert a LIM_*_* key to a readable column header */
export function formatLimitHeader(key: string, coverageCode: string): string {
    const short = key.replace(`LIM_${coverageCode}_`, '')
    if (short === 'FLATAMT') return 'Flat Amount'
    if (short === 'PCTOFSI') return '% of SI'
    if (short === 'PCTOFCLAIM') return '% of Claim'
    return short.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

/** Result of extracting column keys from limit rules */
export interface ILimitRuleKeys {
    limKeys: string[]
    displayKeys: string[]
}

/** A structured limit display entry (context label + formatted value) */
export interface ILimitDisplayEntry {
    context: string
    value: string
}

/**
 * Extract unique LIM_* value keys and DISPLAY_* context keys from limit rules.
 * Filters out structural keys (_LIST, _LIMITTYPE, _RULE_LIST, _RULE_APPL_LIST).
 */
export function extractLimitRuleKeys(
    rules: Array<Record<string, unknown>>
): ILimitRuleKeys {
    const limKeySet = new Set<string>()
    const limKeyOrder: string[] = []
    const displayKeySet = new Set<string>()

    for (const rule of rules) {
        for (const k of Object.keys(rule)) {
            if (
                k.startsWith('LIM_') &&
                !k.endsWith('_LIST') &&
                !k.endsWith('_LIMITTYPE') &&
                !k.endsWith('_RULE_LIST') &&
                !k.endsWith('_RULE_APPL_LIST')
            ) {
                if (!limKeySet.has(k)) {
                    limKeySet.add(k)
                    limKeyOrder.push(k)
                }
            }
            if (k.startsWith('DISPLAY_')) {
                displayKeySet.add(k)
            }
        }
    }

    return { limKeys: limKeyOrder, displayKeys: Array.from(displayKeySet) }
}

/** Build display text for a single applicability entry */
export function buildApplicabilityEntryText(
    app: Record<string, unknown>
): string {
    const parts: string[] = []
    if (app.PR_SI) parts.push(`SI ${formatCurrency(Number(app.PR_SI))}`)
    if (app.INSUREDRELATIONSHIP) parts.push(String(app.INSUREDRELATIONSHIP))
    if (app.NOLIVES) parts.push(`${app.NOLIVES} lives`)
    for (const [k, v] of Object.entries(app)) {
        if (
            !['PR_SI', 'INSUREDRELATIONSHIP', 'NOLIVES'].includes(k) &&
            v != null &&
            v !== ''
        ) {
            parts.push(`${k.replace(/_/g, ' ')}: ${String(v)}`)
        }
    }
    return parts.join(' \u2022 ')
}

/** Build aggregated applicability text from all limits' applicability entries */
export function buildApplicabilityText(limits: ILimitSummary[]): string {
    const texts: string[] = []
    for (const limit of limits) {
        for (const app of limit.applicability ?? []) {
            const text = buildApplicabilityEntryText(app)
            if (text) texts.push(text)
        }
    }
    return texts.length > 0 ? texts.join('; ') : '-'
}

/** Build structured limit display entries for a LIM_* key from rules */
export function buildLimitDisplayEntries(
    rules: Array<Record<string, unknown>>,
    limKey: string,
    displayKeys: string[]
): ILimitDisplayEntry[] {
    const entries: ILimitDisplayEntry[] = []
    for (const rule of rules) {
        const rawVal = rule[limKey]
        if (rawVal === undefined || rawVal === null || rawVal === '') continue
        const formatted = formatLimitValue(limKey, rawVal)
        const contextParts = displayKeys
            .map((dk) =>
                rule[dk] != null && rule[dk] !== '' ? String(rule[dk]) : ''
            )
            .filter(Boolean)
        entries.push({ context: contextParts.join(' '), value: formatted })
    }
    return entries
}

/** Build coverage list from planVariant's in-memory data */
export function buildCoverageListFromVariant(
    planVariant: IGHIPlanVariant,
    coverageMap?: CoverageMapEntry[]
): ICoverageItem[] {
    const list: ICoverageItem[] = []
    const { coverageSections, coverageValues, limitListData } = planVariant
    const addedCodes = new Set<string>()

    const buildItem = (code: string, enabled: boolean): ICoverageItem => {
        const name =
            coverageMap?.find((c) => c.coveragecode === code)?.coveragename ||
            code
        const prefix = code + '_'

        const values: Record<string, unknown> = {}
        for (const [k, v] of Object.entries(coverageValues)) {
            if (
                k.startsWith(prefix) &&
                !k.endsWith('_FLAG') &&
                !k.endsWith('_REVISEDSI') &&
                v !== null &&
                v !== undefined &&
                v !== ''
            ) {
                const displayKey = k.slice(prefix.length)
                values[displayKey] = v
            }
        }

        const limits: ILimitSummary[] = []
        const limKey = `LIM_${code}_LIST`
        const limData = limitListData[limKey]
        if (Array.isArray(limData)) {
            for (const entry of limData as Array<Record<string, unknown>>) {
                const rawLimitType = entry[`LIM_${code}_LIMITTYPE`]
                const limitTypes: string[] = Array.isArray(rawLimitType)
                    ? rawLimitType
                    : typeof rawLimitType === 'string' && rawLimitType
                      ? rawLimitType
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean)
                      : []
                const rawRules = entry[`LIM_${code}_RULE_LIST`]
                const rules: Array<Record<string, unknown>> = Array.isArray(
                    rawRules
                )
                    ? rawRules
                    : []
                const rawApplicability = entry[`LIM_${code}_RULE_APPL_LIST`]
                const applicability = Array.isArray(rawApplicability)
                    ? rawApplicability
                    : undefined
                if (limitTypes.length > 0 || rules.length > 0) {
                    limits.push({ limitTypes, rules, applicability })
                }
            }
        }

        return { code, name, enabled, values, limits }
    }

    for (const [code, section] of Object.entries(coverageSections)) {
        addedCodes.add(code)
        list.push(buildItem(code, section.enabled))
    }

    for (const key of Object.keys(coverageValues)) {
        if (!key.endsWith('_FLAG')) continue
        const code = key.replace('_FLAG', '')
        if (addedCodes.has(code)) continue
        addedCodes.add(code)
        list.push(buildItem(code, coverageValues[key] === 'Y'))
    }

    list.sort((a, b) => (a.enabled === b.enabled ? 0 : a.enabled ? -1 : 1))
    return list
}

/** Build coverage list from flat UW inputData (splits into shape for buildCoverageListFromVariant) */
export function buildCoverageListFromInputData(
    inputData: Record<string, unknown>,
    coverageMap?: CoverageMapEntry[]
): ICoverageItem[] {
    const coverageValues: Record<string, unknown> = {}
    const limitListData: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(inputData)) {
        if (
            key.startsWith('LIM_') &&
            key.endsWith('_LIST') &&
            Array.isArray(value)
        ) {
            limitListData[key] = value
        } else {
            coverageValues[key] = value
        }
    }
    return buildCoverageListFromVariant(
        {
            coverageValues,
            coverageSections: {},
            limitListData,
        } as IGHIPlanVariant,
        coverageMap
    )
}

/** Build coverage list from API coverage data */
export function buildCoverageListFromAPI(
    coverages: Record<string, unknown>,
    coverageMap?: CoverageMapEntry[]
): ICoverageItem[] {
    const list: ICoverageItem[] = []
    const flagKeys = Object.keys(coverages).filter((k) => k.endsWith('_FLAG'))

    for (const key of flagKeys) {
        const code = key.replace('_FLAG', '')
        const prefix = code + '_'
        const enabled = coverages[key] === 'Y'
        const name =
            coverageMap?.find((c) => c.coveragecode === code)?.coveragename ||
            code
        const values: Record<string, unknown> = {}
        for (const [k, v] of Object.entries(coverages)) {
            if (
                k.startsWith(prefix) &&
                k !== key &&
                v !== null &&
                v !== undefined &&
                v !== ''
            ) {
                const displayKey = k.slice(prefix.length)
                values[displayKey] = v
            }
        }
        list.push({ code, name, enabled, values, limits: [] })
    }

    list.sort((a, b) => (a.enabled === b.enabled ? 0 : a.enabled ? -1 : 1))
    return list
}
