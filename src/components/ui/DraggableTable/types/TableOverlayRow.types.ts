import type { IDraggableColumn } from './column.types'
import type { IDraggableTableConfig } from './config.types'

// ============================================================================
// TableOverlayRow Props
// ============================================================================

export interface TableOverlayRowProps<T> {
    item: T
    /** 0-based row index (used by TableCell render functions) */
    index: number
    columns: IDraggableColumn<T>[]
    /** Pre-computed formula values keyed by column key */
    formulaValues: Record<string, unknown>
    totalColWidth: number
    /** Table config to match column layout with the real rows */
    config: Required<IDraggableTableConfig>
    /** Actual pixel width of the source table so the overlay matches exactly */
    tableWidth?: number
    /** Captured pixel widths of each column from the real table row */
    colWidths?: number[]
}
