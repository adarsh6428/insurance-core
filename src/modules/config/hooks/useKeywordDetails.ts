/**
 * useKeywordDetails
 * Business logic for the keyword details configuration page.
 * Encapsulates data fetching, winner computation, filtering, and sorting.
 */

import { useMemo, useCallback } from 'react'
import type {
    ISuggestionMethod,
    ISuggestionGrid,
    ISuggestionSet,
    ISuggestionDetail,
    AddScope,
    IScopeConfig,
    IUseKeywordDetailsReturn,
} from '../types/suggestion.types'
import { useSuggestDetails } from './useSuggestion'

// Module-level pure function — no need to recreate inside useMemo
function getKeywordSortPriority(
    k: ISuggestionDetail,
    winnerIds: Set<string>
): number {
    const active = winnerIds.has(k.prodsuggestdetailid)
    const specific = !!k.suggestcodes
    if (active && specific) return 0 // Active Specific
    if (active) return 1 // Active Grid-wide
    if (!specific) return 2 // Grid-wide (inactive)
    return 3 // Specific (inactive)
}

export function useKeywordDetails(
    set: ISuggestionSet,
    method: ISuggestionMethod,
    grid: ISuggestionGrid,
    searchTerm: string
): IUseKeywordDetailsReturn {
    const { data: keywords = [], isLoading } = useSuggestDetails({
        suggestmethodid: method.prodsuggestmethodid,
        setcodes: set.setcode,
        suggestcodes: set.suggestcode,
        productid: set.productid,
    })

    // Compute the single winning row per keyword name (highest specificity)
    const winnerIds = useMemo(() => {
        const grouped = keywords.reduce<Record<string, ISuggestionDetail[]>>(
            (acc, k) => {
                if (!acc[k.keyword]) acc[k.keyword] = []
                acc[k.keyword].push(k)
                return acc
            },
            {}
        )

        const ids = new Set<string>()
        Object.values(grouped).forEach((rows) => {
            const winner = rows.slice().sort((a, b) => {
                const scoreA = (a.suggestcodes ? 1 : 0) + (a.setcodes ? 1 : 0)
                const scoreB = (b.suggestcodes ? 1 : 0) + (b.setcodes ? 1 : 0)
                return scoreB - scoreA
            })[0]
            if (winner) ids.add(winner.prodsuggestdetailid)
        })
        return ids
    }, [keywords])

    const specificKeywords = useMemo(
        () => keywords.filter((k) => !!k.setcodes || !!k.suggestcodes),
        [keywords]
    )

    const defaultKeywords = useMemo(
        () => keywords.filter((k) => !k.setcodes && !k.suggestcodes),
        [keywords]
    )

    const filteredSpecific = useMemo(() => {
        const filtered = !searchTerm
            ? specificKeywords
            : specificKeywords.filter((k) => {
                  const term = searchTerm.toLowerCase()
                  return (
                      k.keyword.toLowerCase().includes(term) ||
                      k.keywordvalue.toLowerCase().includes(term)
                  )
              })

        return filtered.slice().sort((a, b) => {
            const pa = getKeywordSortPriority(a, winnerIds)
            const pb = getKeywordSortPriority(b, winnerIds)
            if (pa !== pb) return pa - pb
            if (pa <= 1) return a.sequenceno - b.sequenceno // active groups: sort by sequence
            return 0
        })
    }, [specificKeywords, searchTerm, winnerIds])

    const filteredDefault = useMemo(() => {
        if (!searchTerm) return defaultKeywords
        const term = searchTerm.toLowerCase()
        return defaultKeywords.filter(
            (k) =>
                k.keyword.toLowerCase().includes(term) ||
                k.keywordvalue.toLowerCase().includes(term)
        )
    }, [defaultKeywords, searchTerm])

    const hasResults = filteredSpecific.length > 0 || filteredDefault.length > 0

    const getScopeConfig = useCallback(
        (scope: AddScope): IScopeConfig => {
            switch (scope) {
                case 'specific':
                    return {
                        setcodes: set.setcode,
                        suggestcodes: set.suggestcode,
                        label: `This set only (${set.suggestcode})`,
                    }
                case 'allSets':
                    return {
                        setcodes: set.setcode,
                        suggestcodes: undefined,
                        label: `All sets in ${grid.setcode}`,
                    }
                case 'allGrids':
                    return {
                        setcodes: undefined,
                        suggestcodes: undefined,
                        label: `Global default for ${method.displaytext}`,
                    }
            }
        },
        [set, grid, method]
    )

    return {
        keywords,
        isLoading,
        winnerIds,
        filteredSpecific,
        filteredDefault,
        hasResults,
        getScopeConfig,
    }
}
