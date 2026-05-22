import type { IDraggableColumn } from './column.types'
import type { IDraggableTableConfig } from './config.types'

// ============================================================================
// TableRow Props
// ============================================================================

export interface TableRowProps<T> {
    item: T
    /** Unique string id for this row (from keyExtractor) */
    itemId: string
    /** 0-based global index (accounts for pagination offset) */
    index: number
    /** Total number of rows in the full (filtered) list */
    totalItems: number
    columns: IDraggableColumn<T>[]
    /** Pre-computed formula values keyed by column key */
    formulaValues: Record<string, unknown>
    config: Required<IDraggableTableConfig>
    /** True when reordering should be blocked (disabled prop or search active) */
    isReorderDisabled: boolean
    totalColWidth: number
    rowClassName?: string
    /** Whether this row is currently expanded */
    isExpanded?: boolean
    /** The column key that triggered the current expand (undefined when collapsed) */
    activeExpandKey?: string
    /** Callback to toggle expand/collapse — receives itemId and the column key */
    onToggleExpand?: (itemId: string, columnKey: string) => void
    onMoveUp: (index: number) => void
    onMoveDown: (index: number) => void
    onMoveToPosition: (fromIndex: number, position: number) => void
    /** When provided, the entire row becomes clickable. */
    onRowClick?: (item: T) => void
}
