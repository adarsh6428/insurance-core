import type { IDraggableColumn } from './column.types'

// ============================================================================
// TableCell Props
// ============================================================================

export interface TableCellProps<T> {
    item: T
    column: IDraggableColumn<T>
    /** Row index (0-based) used by custom render functions */
    index: number
    /** Pre-computed value from a column formula, if any */
    computedValue?: unknown
}
