import React from 'react'
import type { IDraggableColumn } from './column.types'
import type { IDraggableTableConfig } from './config.types'
import type { IDraggablePaginationConfig } from './pagination.types'
import type { IMobileConfig } from './mobile.types'
import type { IOverflowAction } from '../../OverflowActionsMenu'

// ============================================================================
// MobileDraggableTable Props
// ============================================================================

export interface IMobileDraggableTableProps<T> {
    items: T[]
    paginatedItems: T[]
    columns: IDraggableColumn<T>[]
    keyExtractor: (item: T) => string
    config: Required<IDraggableTableConfig>
    mobileConfig: IMobileConfig<T>
    loading?: boolean
    emptyMessage?: string
    emptyIcon?: React.ReactNode
    disabled?: boolean
    moveUp: (index: number) => void
    moveDown: (index: number) => void
    isSearchActive: boolean
    paginationProp?: IDraggablePaginationConfig
    currentPage: number
    totalPages: number
    pageSize: number
    onPageChange: (page: number) => void
    onPageSizeChange: (size: number) => void
    renderExpandedRow?: (
        item: T,
        index: number,
        columnKey: string
    ) => React.ReactNode
}

// ============================================================================
// FieldPicker Props
// ============================================================================

export interface IFieldPickerProps {
    allFields: { key: string; label: string }[]
    selectedKeys: Set<string>
    onToggle: (key: string) => void
}

// ============================================================================
// MobileReorderControls Props
// ============================================================================

export interface IMobileReorderControlsProps {
    globalIndex: number
    totalItems: number
    moveUp: (index: number) => void
    moveDown: (index: number) => void
}

// ============================================================================
// MobileCardHeader Props
// ============================================================================

export interface IMobileCardHeaderProps {
    titleDisplay: string
    titleLabel: string
    titleKey: string
    isTitleExpandable: boolean
    subtitleValue: React.ReactNode | null
    subtitleLabel: string
    subtitleKey?: string
    isSubtitleExpandable: boolean
    onExpand: (columnKey: string, title: string) => void
}

// ============================================================================
// MobileCard Props
// ============================================================================

export interface IMobileCardProps {
    globalIndex: number
    totalItems: number
    titleDisplay: string
    titleLabel: string
    titleKey: string
    isTitleExpandable: boolean
    subtitleValue: React.ReactNode | null
    subtitleLabel: string
    subtitleKey?: string
    isSubtitleExpandable: boolean
    overflowActions: IOverflowAction[]
    canReorder: boolean
    moveUp: (index: number) => void
    moveDown: (index: number) => void
    onExpand: (columnKey: string, title: string) => void
}
