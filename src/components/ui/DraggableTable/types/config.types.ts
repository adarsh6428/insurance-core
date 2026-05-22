// ============================================================================
// Table Config
// ============================================================================

export interface IDraggableTableConfig {
    enableDragDrop?: boolean
    enableArrowReorder?: boolean
    enableSequenceInput?: boolean
    enableSearch?: boolean
    enableUpload?: boolean
    enableDownload?: boolean
    enableSave?: boolean
    enablePagination?: boolean
    enableExpandableRows?: boolean
    /** Set to 'start' or 'end' to show a dedicated expand icon column. Leave unset to use column-click only. */
    expandIconPosition?: 'start' | 'end' | null
    /** Enable column header click-to-sort (ascending / descending / none). Only applies to columns with `sortable: true`. */
    enableSort?: boolean
    enableAddRow?: boolean
    enableDeleteRow?: boolean
    /** When set, renders a labeled save button instead of an icon-only button */
    saveButtonLabel?: string
}

export const DEFAULT_CONFIG: Required<IDraggableTableConfig> = {
    enableDragDrop: false,
    enableArrowReorder: false,
    enableSequenceInput: false,
    enableSearch: false,
    enableUpload: false,
    enableDownload: false,
    enableSave: false,
    enablePagination: false,
    enableExpandableRows: false,
    expandIconPosition: null,
    enableSort: false,
    enableAddRow: false,
    enableDeleteRow: false,
    saveButtonLabel: '',
}

// ============================================================================
// Sort Types
// ============================================================================

export type ISortDirection = 'asc' | 'desc'

export interface ISortState {
    columnKey: string
    direction: ISortDirection
}
