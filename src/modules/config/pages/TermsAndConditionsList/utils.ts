import type {
    ITermConditionMasterResponse,
    TermType,
} from '../../types/termsAndConditions.types'

/** Shared search filter for term items */
export function filterBySearchText(
    items: ITermConditionMasterResponse[],
    searchText: string
): ITermConditionMasterResponse[] {
    if (!searchText) return items
    const lower = searchText.toLowerCase()
    return items.filter(
        (item) =>
            item.termcode?.toLowerCase().includes(lower) ||
            item.description1?.toLowerCase().includes(lower) ||
            item.coveragecode?.toLowerCase().includes(lower)
    )
}

export function sortByDisplayOrder(
    items: ITermConditionMasterResponse[]
): ITermConditionMasterResponse[] {
    return [...items].sort(
        (a, b) => (a.displayorder ?? 999) - (b.displayorder ?? 999)
    )
}

export function groupByType(
    items: ITermConditionMasterResponse[]
): Record<TermType, ITermConditionMasterResponse[]> {
    const groups: Record<TermType, ITermConditionMasterResponse[]> = {
        CLAUSE: [],
        EXCLUSION: [],
        WARRANTY: [],
    }

    for (const item of sortByDisplayOrder(items)) {
        const type = (item.termtype?.toUpperCase() as TermType) || 'CLAUSE'
        if (groups[type]) {
            groups[type].push(item)
        } else {
            groups.CLAUSE.push(item)
        }
    }

    return groups
}
