import type { IPaginationType } from './pagination.types'

// ============================================================================
// TablePagination Props
// ============================================================================

export interface TablePaginationProps {
    /** Visual style of the pagination bar */
    type: IPaginationType
    currentPage: number
    totalPages: number
    pageSize: number
    totalItems: number
    pageSizeOptions: number[]
    /** Whether to show the page-size dropdown */
    showPageSize: boolean
    /**
     * Template string for the 'formatted' type.
     * Supports tokens: {currentPage}, {totalPages}, {startRow}, {endRow}, {totalItems}
     */
    format: string
    onPageChange: (page: number) => void
    onPageSizeChange: (size: number) => void
}
