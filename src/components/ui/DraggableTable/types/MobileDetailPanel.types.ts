import type { IDraggableColumn } from './column.types'

// ============================================================================
// MobileDetailPanel Props
// ============================================================================

export interface IMobileDetailPanelProps<T> {
    isOpen: boolean
    onClose: () => void
    item: T | null
    columns: IDraggableColumn<T>[]
    /** All items in the current dataset — passed to column.formula() */
    allItems: T[]
    title?: string
}
