import { useCallback, useMemo, useState } from 'react'
import type {
    ITableComputationsParams,
    ITableComputationsReturn,
} from './types/useTableComputations.types'

// ============================================================================
// useTableComputations — derived state extracted from DraggableTable
// ============================================================================

/**
 * Encapsulates expanded-row state, column span computation, formula pre-computation,
 * and total column width calculation. These are pure derived values extracted from
 * DraggableTable to keep the main component lean.
 */
export function useTableComputations<T>({
    columns,
    config,
    displayItems,
    keyExtractor,
}: ITableComputationsParams<T>): ITableComputationsReturn {
    // Expanded rows state: Map<itemId, columnKey>
    // columnKey tracks which column (or icon) triggered the expand
    const [expandedMap, setExpandedMap] = useState<Map<string, string>>(
        new Map()
    )
    const handleToggleExpand = useCallback(
        (itemId: string, columnKey: string) => {
            setExpandedMap((prev) => {
                const next = new Map(prev)
                const current = next.get(itemId)
                if (current === columnKey) {
                    // Same trigger clicked again → collapse
                    next.delete(itemId)
                } else {
                    // Different trigger or first click → expand/switch content
                    next.set(itemId, columnKey)
                }
                return next
            })
        },
        []
    )

    const EMPTY_MAP = useMemo(() => new Map<string, string>(), [])
    const clearExpanded = useCallback(() => {
        setExpandedMap(EMPTY_MAP)
    }, [EMPTY_MAP])

    // Compute the total number of columns (for expanded row colspan)
    const totalColSpan = useMemo(() => {
        let count = columns.length
        if (config.enableDragDrop) count += 1
        count += 1 // sequence column (always present)
        if (config.enableArrowReorder) count += 1
        // Icon column only exists when expandIconPosition is explicitly set
        if (config.enableExpandableRows && config.expandIconPosition) count += 1
        return count
    }, [
        columns.length,
        config.enableDragDrop,
        config.enableArrowReorder,
        config.enableExpandableRows,
        config.expandIconPosition,
    ])

    // Pre-compute formula values for all visible rows in one pass
    const formulaValuesMap = useMemo(() => {
        const map = new Map<string, Record<string, unknown>>()
        const hasFormulas = columns.some((col) => col.formula)
        if (!hasFormulas) return map

        displayItems.forEach((item) => {
            const key = keyExtractor(item)
            const values: Record<string, unknown> = {}
            columns.forEach((col) => {
                if (col.formula) {
                    values[col.key] = col.formula(item, displayItems)
                }
            })
            map.set(key, values)
        })
        return map
    }, [displayItems, columns, keyExtractor])

    const totalColWidth = useMemo(
        () => columns.reduce((sum, col) => sum + (col.colWidth ?? 0), 0),
        [columns]
    )
    const hasColWidths = totalColWidth > 0

    return {
        expandedMap,
        handleToggleExpand,
        clearExpanded,
        totalColSpan,
        formulaValuesMap,
        totalColWidth,
        hasColWidths,
    }
}
