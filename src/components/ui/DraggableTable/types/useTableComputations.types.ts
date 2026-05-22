import type { IDraggableColumn } from './column.types'
import type { IDraggableTableConfig } from './config.types'

// ============================================================================
// useTableComputations — Params & Return Types
// ============================================================================

export interface ITableComputationsParams<T> {
    columns: IDraggableColumn<T>[]
    config: Required<IDraggableTableConfig>
    displayItems: T[]
    keyExtractor: (item: T) => string
}

export interface ITableComputationsReturn {
    expandedMap: Map<string, string>
    handleToggleExpand: (itemId: string, columnKey: string) => void
    clearExpanded: () => void
    totalColSpan: number
    formulaValuesMap: Map<string, Record<string, unknown>>
    totalColWidth: number
    hasColWidths: boolean
}
