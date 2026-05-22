import React from 'react'
import type { IDraggableColumn } from './column.types'
import type { IDraggableTableConfig } from './config.types'

// ============================================================================
// TableBody Props
// ============================================================================

export interface ITableBodyProps<T> {
    paginatedItems: T[]
    displayItems: T[]
    columns: IDraggableColumn<T>[]
    keyExtractor: (item: T) => string
    config: Required<IDraggableTableConfig>
    itemIds: string[]
    currentPage: number
    pageSize: number
    isReorderDisabled: boolean
    totalColWidth: number
    rowClassName?: (item: T) => string
    formulaValuesMap: Map<string, Record<string, unknown>>
    expandedMap: Map<string, string>
    totalColSpan: number
    onToggleExpand: (itemId: string, columnKey: string) => void
    renderExpandedRow?: (
        item: T,
        index: number,
        columnKey: string
    ) => React.ReactNode
    moveUp: (index: number) => void
    moveDown: (index: number) => void
    moveToPosition: (fromIndex: number, position: number) => void
    /** When provided, the entire row becomes clickable. */
    onRowClick?: (item: T) => void
}
