// ============================================================================
// DraggableTable Types — Barrel Export
// ============================================================================
//
// All types are split into focused files for readability.
// This index re-exports everything so that existing imports like:
//
//   import type { IDraggableColumn } from './types'
//   import { CHIP_STYLES } from './types'
//
// ...continue to work unchanged.

export type { IChipVariant } from './chip.types'
export { CHIP_STYLES } from './chip.types'

export type {
    ISelectOption,
    DraggableColumn,
    IDraggableColumn,
} from './column.types'

export type {
    IDraggableTableConfig,
    ISortDirection,
    ISortState,
} from './config.types'
export { DEFAULT_CONFIG } from './config.types'

export type {
    IPaginationType,
    IDraggablePaginationConfig,
} from './pagination.types'
export { PAGINATION_TYPE_DEFAULTS } from './pagination.types'

export type { IMobileConfig, IMobileAction } from './mobile.types'

export type { IDraggableTableProps } from './table.types'

// Component prop types
export type { TableRowProps } from './TableRow.types'
export type { TableCellProps } from './TableCell.types'
export type { TableHeaderProps } from './TableHeader.types'
export type { TableToolbarProps } from './TableToolbar.types'
export type { TablePaginationProps } from './TablePagination.types'
export type { TableOverlayRowProps } from './TableOverlayRow.types'
export type { TableSkeletonRowProps } from './TableSkeletonRow.types'
export type { SequenceInputProps } from './SequenceInput.types'
export type {
    IMobileDraggableTableProps,
    IFieldPickerProps,
} from './MobileDraggableTable.types'
export type { IMobileDetailPanelProps } from './MobileDetailPanel.types'

// New extracted component/hook types
export type { ITableLoadingStateProps } from './TableLoadingState.types'
export type { ITableEmptyStateProps } from './TableEmptyState.types'
export type { ITableBodyProps } from './TableBody.types'
export type {
    ITableComputationsParams,
    ITableComputationsReturn,
} from './useTableComputations.types'
