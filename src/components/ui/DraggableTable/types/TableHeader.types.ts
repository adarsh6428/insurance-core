import type { IDraggableColumn } from './column.types'
import type { IDraggableTableConfig, ISortState } from './config.types'

// ============================================================================
// TableHeader Props
// ============================================================================

export interface TableHeaderProps<T> {
    columns: IDraggableColumn<T>[]
    config: Required<IDraggableTableConfig>
    totalColWidth: number
    stickyHeader?: boolean
    sortState?: ISortState | null
    onSort?: (columnKey: string) => void
}
