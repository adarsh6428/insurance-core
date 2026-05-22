import { useMemo } from 'react'

import { GTL_RIDER_LABELS, GTL_RIDER_CODES } from '../constants/gtl'

// =============================================================================
// Types
// =============================================================================

interface ICoverageItem {
    code: string
    name: string
    enabled: boolean
    isBase: boolean
    sumAssured?: number
    ratePerMille?: number
    premium?: number
    linkedToBase: boolean
    additionalConfig: Record<string, unknown>
}

interface ICoverageGroup {
    groupKey: string
    groupLabel: string
    items: ICoverageItem[]
    enabledCount: number
}

export interface IUseUWCoverageDataReturn {
    coverageItems: ICoverageItem[]
    coverageGroups: ICoverageGroup[]
    coverageNameMap: Record<string, string>
    enabledCount: number
    totalCovers: number
}

// =============================================================================
// Helpers
// =============================================================================

const BASE_COVER_CODES = new Set([GTL_RIDER_CODES.BASE])

function buildCoverageListFromInputData(
    inputData: Record<string, unknown>
): ICoverageItem[] {
    const items: ICoverageItem[] = []
    const seenCodes = new Set<string>()

    // Extract coverage items from _FLAG keys
    for (const [key, value] of Object.entries(inputData)) {
        if (!key.endsWith('_FLAG')) continue
        const code = key.replace('_FLAG', '')
        if (seenCodes.has(code)) continue
        seenCodes.add(code)

        const isEnabled = value === 'Y'
        const isBase = BASE_COVER_CODES.has(code)
        const name = GTL_RIDER_LABELS[code] || code.replace(/_/g, ' ')

        // Extract associated values
        const sumAssured =
            parseFloat(
                String(
                    inputData[`${code}_SA`] ||
                        inputData[`${code}_SUMASSURED`] ||
                        '0'
                )
            ) || 0
        const ratePerMille =
            parseFloat(
                String(
                    inputData[`${code}_RATEPERMILLE`] ||
                        inputData[`${code}_RATE`] ||
                        '0'
                )
            ) || 0
        const premium =
            parseFloat(
                String(
                    inputData[`${code}_PREMIUM`] ||
                        inputData[`${code}_PREM`] ||
                        '0'
                )
            ) || 0
        const linkedToBase = inputData[`${code}_LINKED`] === 'Y' || isBase

        // Collect additional config values prefixed with cover code
        const additionalConfig: Record<string, unknown> = {}
        for (const [k, v] of Object.entries(inputData)) {
            if (
                k.startsWith(`${code}_`) &&
                !k.endsWith('_FLAG') &&
                !k.endsWith('_SA') &&
                !k.endsWith('_SUMASSURED') &&
                !k.endsWith('_RATEPERMILLE') &&
                !k.endsWith('_RATE') &&
                !k.endsWith('_PREMIUM') &&
                !k.endsWith('_PREM') &&
                !k.endsWith('_LINKED')
            ) {
                additionalConfig[k] = v
            }
        }

        items.push({
            code,
            name,
            enabled: isEnabled,
            isBase,
            sumAssured,
            ratePerMille,
            premium,
            linkedToBase,
            additionalConfig,
        })
    }

    // Sort: base first, then enabled, then alphabetical
    return items.sort((a, b) => {
        if (a.isBase !== b.isBase) return a.isBase ? -1 : 1
        if (a.enabled !== b.enabled) return a.enabled ? -1 : 1
        return a.name.localeCompare(b.name)
    })
}

// =============================================================================
// Hook
// =============================================================================

export function useUWCoverageData(
    inputData: Record<string, unknown> | undefined
): IUseUWCoverageDataReturn {
    const coverageItems = useMemo<ICoverageItem[]>(() => {
        if (!inputData) return []
        return buildCoverageListFromInputData(inputData)
    }, [inputData])

    const coverageGroups = useMemo<ICoverageGroup[]>(() => {
        const baseItems = coverageItems.filter((c) => c.isBase)
        const addonItems = coverageItems.filter((c) => !c.isBase)

        const groups: ICoverageGroup[] = []
        if (baseItems.length > 0) {
            groups.push({
                groupKey: 'CVGRP_BASE',
                groupLabel: 'Base Cover',
                items: baseItems,
                enabledCount: baseItems.filter((c) => c.enabled).length,
            })
        }
        if (addonItems.length > 0) {
            groups.push({
                groupKey: 'CVGRP_ADDON',
                groupLabel: 'Add-ons / Riders',
                items: addonItems,
                enabledCount: addonItems.filter((c) => c.enabled).length,
            })
        }
        return groups
    }, [coverageItems])

    const coverageNameMap = useMemo<Record<string, string>>(() => {
        const map: Record<string, string> = {}
        for (const item of coverageItems) {
            map[item.code] = item.name
        }
        return map
    }, [coverageItems])

    const enabledCount = useMemo(
        () => coverageItems.filter((c) => c.enabled).length,
        [coverageItems]
    )
    const totalCovers = coverageItems.length

    return {
        coverageItems,
        coverageGroups,
        coverageNameMap,
        enabledCount,
        totalCovers,
    }
}
