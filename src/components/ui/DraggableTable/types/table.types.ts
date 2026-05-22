import React from 'react'
import type { IDraggableColumn } from './column.types'
import type { IDraggableTableConfig } from './config.types'
import type { IDraggablePaginationConfig } from './pagination.types'
import type { IMobileConfig } from './mobile.types'

// ============================================================================
// Table Props
// ============================================================================

export interface IDraggableTableProps<T> {
    columns: IDraggableColumn<T>[]
    data?: T[]
    defaultData?: T[]
    keyExtractor: (item: T) => string
    onReorder?: (reorderedItems: T[]) => void
    config?: IDraggableTableConfig
    searchTerm?: string
    onSearchChange?: (term: string) => void
    searchPlaceholder?: string
    searchKeys?: (keyof T)[]
    onUpload?: (file: File) => void
    uploadAccept?: string
    onDownload?: () => void
    onSave?: (items: T[]) => void
    isDirty?: boolean
    loading?: boolean
    emptyMessage?: string
    emptyIcon?: React.ReactNode
    className?: string
    rowClassName?: (item: T) => string
    stickyHeader?: boolean
    disabled?: boolean
    toolbarExtra?: React.ReactNode
    pagination?: IDraggablePaginationConfig
    showTableHeader?: boolean
    /**
     * Render function for expanded row content.
     * `columnKey` identifies what triggered the expand:
     * - A column key string when an `expandable` column cell was clicked
     * - `'__icon__'` when the dedicated expand icon (expandIconPosition) was clicked
     * Use it to render different UI depending on what was clicked.
     */
    renderExpandedRow?: (
        item: T,
        index: number,
        columnKey: string
    ) => React.ReactNode
    /**
     * When provided, the table automatically switches to a card-based mobile
     * view below the configured breakpoint (default 768px).
     * Existing consumers that do NOT pass this prop are completely unaffected.
     */
    mobileConfig?: IMobileConfig<T>
    /** When provided, an "Add Row" button appears in the toolbar. */
    onAddRow?: () => void
    /** When provided, a delete button column is automatically appended to each row. */
    onDeleteRow?: (item: T) => void
    /**
     * Called when DraggableTable internally modifies data (add row, delete row,
     * cell change, upload). When provided along with config flags (enableAddRow,
     * enableDeleteRow, enableUpload, enableDownload), DraggableTable handles
     * these actions automatically — no need to pass onAddRow/onDeleteRow/onUpload/onDownload.
     */
    onDataChange?: (newData: T[]) => void
    /** File name for the Excel download (default: 'table-data.xlsx'). Only used with onDataChange. */
    downloadFileName?: string
    /** When provided, the entire row becomes clickable. Useful for navigation. */
    onRowClick?: (item: T) => void
}
