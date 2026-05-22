// ============================================================================
// DraggableTable — Public API
// ============================================================================
//
// Import from this folder's index to use the DraggableTable component and
// its types. All consumer imports like:
//
//   import { DraggableTable } from '@/components/ui/DraggableTable'
//   import type { IDraggableColumn } from '@/components/ui/DraggableTable'
//
// ...continue to work unchanged.

// Types & constants
export type {
    IChipVariant,
    ISelectOption,
    IPaginationType,
    IDraggablePaginationConfig,
    DraggableColumn,
    IDraggableColumn,
    IDraggableTableConfig,
    ISortDirection,
    ISortState,
    IDraggableTableProps,
    IMobileConfig,
    IMobileAction,
    // Component prop types
    TableRowProps,
    TableCellProps,
    TableHeaderProps,
    TableToolbarProps,
    TablePaginationProps,
    TableOverlayRowProps,
    TableSkeletonRowProps,
    SequenceInputProps,
    IMobileDraggableTableProps,
    IFieldPickerProps,
    IMobileDetailPanelProps,
    ITableLoadingStateProps,
    ITableEmptyStateProps,
    ITableBodyProps,
    ITableComputationsParams,
    ITableComputationsReturn,
} from './types/index'
export {
    DEFAULT_CONFIG,
    CHIP_STYLES,
    PAGINATION_TYPE_DEFAULTS,
} from './types/index'

// Utilities
export { formatValue, getColumnStyle, getPageNumbers } from './utils'

// Hooks
export { useDraggableTable } from './useDraggableTable'
export { useTableComputations } from './useTableComputations'
export { useDraggableTableActions } from './useDraggableTableActions'

// Sub-components (exported for advanced / custom usage)
export { TableCell } from './TableCell'
export { SequenceInput } from './SequenceInput'
export { TableHeader } from './TableHeader'
export { TableRow } from './TableRow'
export { TableOverlayRow } from './TableOverlayRow'
export { TableSkeletonRow } from './TableSkeletonRow'
export { TableToolbar } from './TableToolbar'
export { TablePagination } from './TablePagination'
export { TableBody } from './TableBody'
export { TableLoadingState } from './TableLoadingState'
export { TableEmptyState } from './TableEmptyState'

// Mobile components
export { MobileDraggableTable } from './MobileDraggableTable'
export { MobileDetailPanel } from './MobileDetailPanel'

// Main component
export { DraggableTable } from './DraggableTable'
