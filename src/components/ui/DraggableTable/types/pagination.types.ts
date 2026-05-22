// ============================================================================
// Pagination
// ============================================================================

export type IPaginationType = 'arrow' | 'page' | 'formatted' | 'arrowpage'

export interface IDraggablePaginationConfig {
    type?: IPaginationType
    pageSize?: number
    pageSizeOptions?: number[]
    showPageSize?: boolean
    format?: string
    /**
     * Total item count from server. When provided, enables server-batched pagination —
     * totalPages is derived from totalItems / pageSize. Must be used with `batchSize`.
     */
    totalItems?: number
    /**
     * Number of records fetched per API call (e.g. 500).
     * When set alongside `totalItems`, the table internally tracks which batch
     * is needed and calls `onBatchChange` when the user navigates beyond the
     * current batch. The client-side slice is automatically offset.
     */
    batchSize?: number
    /**
     * Called when the user navigates to a page that falls in a different API batch.
     * The consumer should fetch data for the given batch page (1-based).
     * Example: `onBatchChange={(batch) => setApiBatchPage(batch)}`
     */
    onBatchChange?: (batchPage: number) => void
    onPageChange?: (page: number) => void
    onPageSizeChange?: (size: number) => void
}

export const PAGINATION_TYPE_DEFAULTS: Record<
    IPaginationType,
    { pageSizeOptions: number[]; showPageSize: boolean; format: string }
> = {
    arrow: {
        pageSizeOptions: [10, 25, 50, 100],
        showPageSize: false,
        format: '',
    },
    page: {
        pageSizeOptions: [10, 25, 50, 100],
        showPageSize: true,
        format: '',
    },
    formatted: {
        pageSizeOptions: [10, 25, 50, 100],
        showPageSize: true,
        format: 'Page {page} of {totalPages} ({totalItems} items)',
    },
    arrowpage: {
        pageSizeOptions: [10, 25, 50, 100],
        showPageSize: true,
        format: '',
    },
}
