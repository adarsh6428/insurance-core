import type { IDraggableTableConfig } from './config.types'

// ============================================================================
// TableSkeletonRow Props
// ============================================================================

export interface TableSkeletonRowProps {
    /** Number of data columns to render placeholder bars for */
    colCount: number
    /** Row index used to offset the width cycle so rows look different */
    rowIndex: number
    /** Table config to match column layout with the real rows */
    config: Required<IDraggableTableConfig>
}
