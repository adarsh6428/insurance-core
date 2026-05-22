import React from 'react'
import type { IDraggableColumn } from './column.types'
import type { IDraggableTableConfig } from './config.types'

// ============================================================================
// TableLoadingState Props
// ============================================================================

export interface ITableLoadingStateProps<T> {
    toolbar?: React.ReactNode
    columns: IDraggableColumn<T>[]
    config: Required<IDraggableTableConfig>
    className?: string
    tableStyle?: React.CSSProperties
    stickyHeader: boolean
    totalColWidth: number
}
