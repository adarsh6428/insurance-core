import React, { useMemo, useCallback, useState, useEffect } from 'react'
import { clsx } from 'clsx'
import {
    ChevronUp,
    ChevronDown,
    ChevronsUpDown,
    ChevronLeft,
    ChevronRight,
    Loader2,
    Inbox,
    Check,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Select } from './form-inputs'

/**
 * Type-safe property accessor for table data
 * Allows accessing properties by string key on any object type
 */
function getProperty<T>(obj: T, key: string): unknown {
    if (!key.includes('.')) return (obj as Record<string, unknown>)[key]
    return key.split('.').reduce<unknown>((acc, part) => {
        if (acc == null) return undefined
        return (acc as Record<string, unknown>)[part]
    }, obj)
}

/**
 * Hook to detect mobile viewport (< md breakpoint = 768px)
 */
const useIsMobile = (breakpoint: number = 768): boolean => {
    const [isMobile, setIsMobile] = useState(() =>
        typeof window !== 'undefined' ? window.innerWidth < breakpoint : false
    )

    useEffect(() => {
        if (typeof window === 'undefined') return

        const mediaQuery = window.matchMedia(`(max-width: ${breakpoint - 1}px)`)
        const handleChange = (e: MediaQueryListEvent | MediaQueryList) =>
            setIsMobile(e.matches)

        // Set initial value
        handleChange(mediaQuery)

        // Listen for changes
        mediaQuery.addEventListener('change', handleChange)
        return () => mediaQuery.removeEventListener('change', handleChange)
    }, [breakpoint])

    return isMobile
}

/** Export configuration for a column */
export interface ColumnExportConfig<T> {
    /** Data property key/path for export - defaults to column `key` */
    key?: keyof T | string
    /** Column header for export - defaults to column `header` */
    header?: string
    /** Custom formatter - returns plain text/number for CSV/Excel */
    value?: (item: T) => string | number | null | undefined
    /** Set to true to exclude this column from export */
    exclude?: boolean
}

export interface Column<T> {
    key: string
    header: string | React.ReactNode
    sortable?: boolean
    /** Data property to sort by — defaults to `key` if not provided */
    sortKey?: string
    render?: (item: T) => React.ReactNode
    className?: string
    align?: 'left' | 'center' | 'right'
    width?: string
    /** Hide this column on mobile */
    hideOnMobile?: boolean
    /** Export configuration - grouped settings for CSV/Excel export */
    export?: ColumnExportConfig<T>
}

export interface PaginationProps {
    currentPage: number
    totalPages: number
    totalItems: number
    pageSize: number
    pageSizeOptions?: number[]
    onPageChange: (page: number) => void
    onPageSizeChange?: (pageSize: number) => void
}

/** Props for mobile card render function */
export interface MobileCardRenderProps<T> {
    item: T
    index: number
    isSelected?: boolean
    onSelect?: () => void
    onClick?: () => void
}

interface TableProps<T> {
    columns: Column<T>[]
    data: T[]
    keyField: keyof T
    onRowClick?: (item: T) => void
    sortBy?: string
    sortOrder?: 'asc' | 'desc'
    onSort?: (key: string) => void
    loading?: boolean
    emptyMessage?: string
    variant?: 'default' | 'striped' | 'bordered' | 'minimal'
    size?: 'sm' | 'md' | 'lg'
    stickyHeader?: boolean
    hoverable?: boolean
    className?: string
    pagination?: PaginationProps
    /** Enable row selection with checkboxes */
    selectable?: boolean
    /** Selected row keys */
    selectedKeys?: Set<string | number>
    /** Callback when selection changes */
    onSelectionChange?: (selectedKeys: Set<string | number>) => void
    /** Show chevron arrow on clickable rows */
    showRowArrow?: boolean
    /**
     * Custom render function for mobile card view.
     * When provided, displays cards instead of table on mobile (< 768px).
     * Return null to use default card layout.
     */
    mobileCardRender?: (props: MobileCardRenderProps<T>) => React.ReactNode
    /** Custom breakpoint for mobile view (default: 768) */
    mobileBreakpoint?: number
    /**
     * Client-side search term for filtering displayed data.
     * Works with getSearchableValue to filter rows.
     */
    clientSearch?: string
    /**
     * Function to extract searchable string from an item.
     * Used with clientSearch for client-side filtering.
     * Should return a concatenated string of all searchable fields.
     */
    getSearchableValue?: (item: T) => string
    /**
     * Set of expanded row keys. When provided, rows with matching keys will show expanded content.
     * Used with renderExpandedContent.
     */
    expandedRows?: Set<string | number>
    /**
     * Render function for expanded row content.
     * Returns a React node to display below the expanded row.
     * Use with expandedRows prop to control which rows are expanded.
     */
    renderExpandedContent?: (item: T) => React.ReactNode
}

/**
 * Premium Checkbox Component
 */
const TableCheckbox: React.FC<{
    checked: boolean
    indeterminate?: boolean
    onChange: (checked: boolean) => void
    'aria-label'?: string
}> = ({ checked, indeterminate, onChange, 'aria-label': ariaLabel }) => {
    return (
        <button
            type="button"
            role="checkbox"
            aria-checked={indeterminate ? 'mixed' : checked}
            aria-label={ariaLabel}
            onClick={(e) => {
                e.stopPropagation()
                onChange(!checked)
            }}
            className={clsx(
                'relative w-[18px] h-[18px] rounded-[5px] flex items-center justify-center',
                'transition-all duration-200 ease-out',
                'border-2',
                'focus:outline-hidden focus:ring-2 focus:ring-primary-500-40 focus:ring-offset-1',
                'dark:focus:ring-offset-slate-900',
                checked || indeterminate
                    ? 'bg-secondary-500 border-secondary-500 dark:bg-secondary-400 dark:border-secondary-400'
                    : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 hover:border-secondary-400 dark:hover:border-secondary-500'
            )}
        >
            {(checked || indeterminate) && (
                <Check className="w-3 h-3 text-white" strokeWidth={3} />
            )}
        </button>
    )
}

/**
 * Premium Row Arrow Component
 */
const RowArrow: React.FC<{ className?: string }> = ({ className }) => (
    <ChevronRight
        className={clsx(
            'w-5 h-5 text-slate-400 dark:text-slate-500',
            'transition-all duration-200',
            'group-hover/row:text-secondary-600 dark:group-hover/row:text-secondary-400',
            'group-hover/row:translate-x-0.5',
            className
        )}
    />
)

/**
 * Generate page numbers with ellipsis
 */
function getPageNumbers(
    currentPage: number,
    totalPages: number
): (number | 'ellipsis')[] {
    const pages: (number | 'ellipsis')[] = []
    const showEllipsisThreshold = 7

    if (totalPages <= showEllipsisThreshold) {
        for (let i = 1; i <= totalPages; i++) {
            pages.push(i)
        }
    } else {
        pages.push(1)
        if (currentPage > 3) pages.push('ellipsis')
        const start = Math.max(2, currentPage - 1)
        const end = Math.min(totalPages - 1, currentPage + 1)
        for (let i = start; i <= end; i++) pages.push(i)
        if (currentPage < totalPages - 2) pages.push('ellipsis')
        if (totalPages > 1) pages.push(totalPages)
    }

    return pages
}

/**
 * Premium Pagination Component
 */
const TablePagination: React.FC<PaginationProps> = ({
    currentPage,
    totalPages,
    totalItems: _totalItems,
    pageSize,
    pageSizeOptions = [10, 25, 50, 100],
    onPageChange,
    onPageSizeChange,
}) => {
    const { t } = useTranslation()
    const pageNumbers = getPageNumbers(currentPage, totalPages)
    const canGoPrev = currentPage > 1
    const canGoNext = currentPage < totalPages

    return (
        <div className="flex items-center justify-between px-3 py-2 sm:px-4 border-t border-slate-200/80 dark:border-slate-700/80 bg-slate-50/50 dark:bg-slate-800/50">
            {/* Page numbers - Left side */}
            <nav
                className="flex items-center gap-0.5"
                aria-label={t('ui.table.pagination', 'Pagination')}
            >
                <button
                    type="button"
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={!canGoPrev}
                    className={clsx(
                        'w-8 h-8 flex items-center justify-center rounded-md',
                        'text-slate-500 dark:text-slate-400',
                        'hover:bg-slate-100 dark:hover:bg-slate-700',
                        'transition-colors duration-150',
                        'disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent'
                    )}
                    aria-label={t('ui.table.previousPage', 'Previous page')}
                >
                    <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-0.5 mx-1">
                    {pageNumbers.map((page, index) =>
                        page === 'ellipsis' ? (
                            <span
                                key={`ellipsis-${index}`}
                                className="w-8 h-8 flex items-center justify-center text-slate-400 dark:text-slate-500 text-sm"
                            >
                                ···
                            </span>
                        ) : (
                            <button
                                key={page}
                                type="button"
                                onClick={() => onPageChange(page)}
                                className={clsx(
                                    'min-w-[32px] h-8 px-2 rounded-md text-sm font-medium',
                                    'transition-all duration-150',
                                    page === currentPage
                                        ? 'bg-primary-600 dark:bg-primary-500 text-white shadow-xs'
                                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                                )}
                                aria-current={
                                    page === currentPage ? 'page' : undefined
                                }
                            >
                                {page}
                            </button>
                        )
                    )}
                </div>

                <button
                    type="button"
                    onClick={() => onPageChange(currentPage + 1)}
                    disabled={!canGoNext}
                    className={clsx(
                        'w-8 h-8 flex items-center justify-center rounded-md',
                        'text-slate-500 dark:text-slate-400',
                        'hover:bg-slate-100 dark:hover:bg-slate-700',
                        'transition-colors duration-150',
                        'disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent'
                    )}
                    aria-label={t('ui.table.nextPage', 'Next page')}
                >
                    <ChevronRight className="w-4 h-4" />
                </button>
            </nav>

            {/* Items per page - Right side */}
            {onPageSizeChange && (
                <div className="flex items-center gap-2">
                    <Select
                        value={String(pageSize)}
                        onChange={(value) => onPageSizeChange(Number(value))}
                        options={pageSizeOptions.map((size) => ({
                            value: String(size),
                            label: String(size),
                        }))}
                        size="sm"
                        className="w-16"
                    />
                    <span className="text-sm text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {t('table.itemsPerPage', 'Items Per Page')}
                    </span>
                </div>
            )}
        </div>
    )
}

/**
 * Premium Table Component with Fintech Aesthetic
 * Supports responsive mobile card view
 */
function TableComponent<T>({
    columns,
    data,
    keyField,
    onRowClick,
    sortBy: controlledSortBy,
    sortOrder: controlledSortOrder,
    onSort,
    loading,
    emptyMessage,
    variant = 'default',
    size = 'md',
    stickyHeader = false,
    hoverable = true,
    className,
    pagination,
    selectable = false,
    selectedKeys = new Set(),
    onSelectionChange,
    showRowArrow = false,
    mobileCardRender,
    mobileBreakpoint = 768,
    clientSearch,
    getSearchableValue,
    expandedRows,
    renderExpandedContent,
}: TableProps<T>) {
    const { t } = useTranslation()
    const defaultEmptyMessage = emptyMessage || t('common.noDataAvailable')
    const isMobile = useIsMobile(mobileBreakpoint)
    const showMobileCards = isMobile && mobileCardRender

    // Internal selection state if not controlled
    const [internalSelected, setInternalSelected] = useState<
        Set<string | number>
    >(new Set())
    const selected = onSelectionChange ? selectedKeys : internalSelected
    const setSelected = onSelectionChange || setInternalSelected

    // Internal sorting state (used when not controlled)
    const [internalSortBy, setInternalSortBy] = useState<string | undefined>(
        undefined
    )
    const [internalSortOrder, setInternalSortOrder] = useState<'asc' | 'desc'>(
        'desc'
    )

    // Use controlled or internal sorting state
    const isControlledSort = onSort !== undefined
    const sortBy = isControlledSort ? controlledSortBy : internalSortBy
    const sortOrder = isControlledSort ? controlledSortOrder : internalSortOrder

    // Handle sort - either call external handler or update internal state
    const handleSort = useCallback(
        (key: string) => {
            if (isControlledSort) {
                onSort?.(key)
            } else {
                if (internalSortBy === key) {
                    setInternalSortOrder((prev) =>
                        prev === 'asc' ? 'desc' : 'asc'
                    )
                } else {
                    setInternalSortBy(key)
                    setInternalSortOrder('desc')
                }
            }
        },
        [isControlledSort, onSort, internalSortBy]
    )

    // Client-side filtering
    const filteredData = useMemo(() => {
        if (!clientSearch?.trim() || !getSearchableValue) return data

        const searchLower = clientSearch.toLowerCase().trim()
        return data.filter((item) => {
            const searchableValue = getSearchableValue(item)
            return searchableValue.toLowerCase().includes(searchLower)
        })
    }, [data, clientSearch, getSearchableValue])

    // Sort data internally when not controlled
    const sortedData = useMemo(() => {
        const dataToSort = filteredData
        if (isControlledSort || !sortBy || !dataToSort.length) return dataToSort

        // Resolve sortKey from column definition (allows sorting by a different property than the column key)
        const sortColumn = columns.find((c) => c.key === sortBy)
        const resolvedSortKey = sortColumn?.sortKey || sortBy

        return [...dataToSort].sort((a, b) => {
            const aVal = getProperty(a, resolvedSortKey)
            const bVal = getProperty(b, resolvedSortKey)

            if (aVal === null || aVal === undefined) return 1
            if (bVal === null || bVal === undefined) return -1

            // Handle dates
            if (typeof aVal === 'string' && typeof bVal === 'string') {
                // Try to parse as date
                const aDate = Date.parse(aVal)
                const bDate = Date.parse(bVal)
                if (!isNaN(aDate) && !isNaN(bDate)) {
                    return sortOrder === 'asc' ? aDate - bDate : bDate - aDate
                }
                // String comparison
                return sortOrder === 'asc'
                    ? aVal.localeCompare(bVal)
                    : bVal.localeCompare(aVal)
            }

            // Handle numbers
            if (typeof aVal === 'number' && typeof bVal === 'number') {
                return sortOrder === 'asc' ? aVal - bVal : bVal - aVal
            }

            return 0
        })
    }, [filteredData, sortBy, sortOrder, isControlledSort, columns])

    // Check if all/some items are selected
    const allSelected =
        data.length > 0 &&
        data.every((item) => selected.has(String(item[keyField])))
    const someSelected = data.some((item) =>
        selected.has(String(item[keyField]))
    )

    // Handle select all
    const handleSelectAll = useCallback(() => {
        if (allSelected) {
            setSelected(new Set())
        } else {
            setSelected(new Set(data.map((item) => String(item[keyField]))))
        }
    }, [allSelected, data, keyField, setSelected])

    // Handle single row select
    const handleSelectRow = useCallback(
        (itemKey: string | number) => {
            const newSelected = new Set(selected)
            if (newSelected.has(itemKey)) {
                newSelected.delete(itemKey)
            } else {
                newSelected.add(itemKey)
            }
            setSelected(newSelected)
        },
        [selected, setSelected]
    )

    // Size styles - uses CSS variables for preference-based density
    // The --ui-table-cell-padding CSS variable is set by uiPreferencesStore
    const sizeStyles = useMemo(
        () => ({
            sm: { header: 'px-3 py-1.5', cell: 'table-cell-preference px-3' },
            md: { header: 'px-4 py-2', cell: 'table-cell-preference px-4' },
            lg: { header: 'px-5 py-2.5', cell: 'table-cell-preference px-5' },
        }),
        []
    )

    // Keyboard handlers
    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent, key: string, sortable?: boolean) => {
            if (sortable && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault()
                handleSort(key)
            }
        },
        [handleSort]
    )

    const handleRowKeyDown = useCallback(
        (e: React.KeyboardEvent, item: T) => {
            if (onRowClick && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault()
                onRowClick(item)
            }
        },
        [onRowClick]
    )

    // Sort indicator
    const renderSortIndicator = useCallback(
        (colKey: string, sortable?: boolean) => {
            if (!sortable) return null
            const isSorted = sortBy === colKey
            const iconClasses = clsx(
                'w-4 h-4 transition-all duration-200',
                isSorted
                    ? 'text-primary-600 dark:text-primary-400'
                    : 'text-slate-400 opacity-0 group-hover/header:opacity-100'
            )

            if (!isSorted) return <ChevronsUpDown className={iconClasses} />
            return sortOrder === 'asc' ? (
                <ChevronUp className={iconClasses} />
            ) : (
                <ChevronDown className={iconClasses} />
            )
        },
        [sortBy, sortOrder]
    )

    // Skeleton row for loading state
    const SkeletonRow = () => (
        <tr className="animate-pulse">
            {selectable && (
                <td className="w-10 px-3 py-3">
                    <div className="w-4 h-4 bg-slate-200 dark:bg-slate-700 rounded" />
                </td>
            )}
            {columns.map((col, idx) => (
                <td
                    key={col.key}
                    className={clsx(
                        sizeStyles[size].cell,
                        col.hideOnMobile && 'hidden sm:table-cell'
                    )}
                >
                    <div
                        className={clsx(
                            'h-4 bg-slate-200 dark:bg-slate-700 rounded',
                            idx === 0
                                ? 'w-32'
                                : idx === columns.length - 1
                                  ? 'w-16'
                                  : 'w-24'
                        )}
                    />
                    {idx === 0 && (
                        <div className="h-3 w-20 bg-slate-100 dark:bg-slate-800 rounded mt-1.5" />
                    )}
                </td>
            ))}
            {(showRowArrow || onRowClick) && (
                <td className="w-12 pr-4">
                    <div className="w-5 h-5 bg-slate-200 dark:bg-slate-700 rounded" />
                </td>
            )}
        </tr>
    )

    // Loading state - skeleton rows
    const renderLoading = () => (
        <>
            {[...Array(5)].map((_, idx) => (
                <SkeletonRow key={idx} />
            ))}
        </>
    )

    // Empty state - compact
    const renderEmpty = () => (
        <tr>
            <td
                colSpan={
                    columns.length +
                    (selectable ? 1 : 0) +
                    (showRowArrow || onRowClick ? 1 : 0)
                }
                className="px-4 py-10"
            >
                <div className="flex flex-col items-center justify-center gap-2">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                        <Inbox className="w-5 h-5 text-slate-400 dark:text-slate-500" />
                    </div>
                    <div className="text-center">
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                            {t('common.noResults')}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {defaultEmptyMessage}
                        </p>
                    </div>
                </div>
            </td>
        </tr>
    )

    // Alignment class
    const getAlignmentClass = (align?: 'left' | 'center' | 'right') => {
        switch (align) {
            case 'center':
                return 'text-center'
            case 'right':
                return 'text-right'
            default:
                return 'text-left'
        }
    }

    // Mobile card view loading state
    const renderMobileLoading = () => (
        <div className="flex flex-col items-center justify-center py-12 gap-3">
            <div className="relative">
                <div className="w-10 h-10 rounded-full border-2 border-slate-200 dark:border-slate-700" />
                <Loader2 className="absolute inset-0 w-10 h-10 text-primary-600 dark:text-primary-400 animate-spin" />
            </div>
            <span className="text-sm text-slate-500 dark:text-slate-400">
                {t('common.loading', 'Loading...')}
            </span>
        </div>
    )

    // Mobile card view empty state
    const renderMobileEmpty = () => (
        <div className="flex flex-col items-center justify-center py-12 gap-3">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                <Inbox className="w-7 h-7 text-slate-400 dark:text-slate-500" />
            </div>
            <div className="text-center">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                    {t('common.noResults')}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {defaultEmptyMessage}
                </p>
            </div>
        </div>
    )

    // Render mobile card view
    if (showMobileCards) {
        return (
            <div
                className={clsx(
                    'overflow-hidden rounded-xl',
                    'bg-white dark:bg-slate-900',
                    'border border-slate-200/80 dark:border-slate-700/80',
                    'shadow-xs',
                    className
                )}
            >
                {/* Mobile header with select all */}
                {selectable && data.length > 0 && !loading && (
                    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200/80 dark:border-slate-700/80 bg-slate-50/80 dark:bg-slate-800/80">
                        <div className="flex items-center gap-3">
                            <TableCheckbox
                                checked={allSelected}
                                indeterminate={someSelected && !allSelected}
                                onChange={handleSelectAll}
                                aria-label={t('table.selectAll', 'Select all')}
                            />
                            <span className="text-sm text-slate-600 dark:text-slate-400">
                                {selected.size > 0
                                    ? t(
                                          'table.selectedCount',
                                          '{{count}} selected',
                                          { count: selected.size }
                                      )
                                    : t('table.selectAll', 'Select all')}
                            </span>
                        </div>
                    </div>
                )}

                {/* Mobile cards container */}
                <div className="p-3 space-y-2 bg-slate-100 dark:bg-slate-900">
                    {loading
                        ? renderMobileLoading()
                        : data.length === 0
                          ? renderMobileEmpty()
                          : sortedData.map((item, index) => {
                                const itemKey = String(item[keyField])
                                const isSelected = selected.has(itemKey)

                                return (
                                    <div
                                        key={itemKey}
                                        className={clsx(
                                            'rounded-xl transition-all duration-150',
                                            'hover:bg-secondary-50 dark:hover:bg-slate-700',
                                            'hover:shadow-md'
                                        )}
                                    >
                                        {mobileCardRender({
                                            item,
                                            index,
                                            isSelected,
                                            onSelect: selectable
                                                ? () => handleSelectRow(itemKey)
                                                : undefined,
                                            onClick: onRowClick
                                                ? () => onRowClick(item)
                                                : undefined,
                                        })}
                                    </div>
                                )
                            })}
                </div>

                {/* Pagination for mobile */}
                {pagination && pagination.totalPages > 0 && (
                    <TablePagination {...pagination} />
                )}
            </div>
        )
    }

    // Desktop table view
    return (
        <div
            className={clsx(
                'overflow-hidden rounded-xl',
                'bg-white dark:bg-slate-900',
                'border border-slate-200/80 dark:border-slate-700/80',
                'shadow-xs',
                className
            )}
        >
            <div className="overflow-x-auto bg-slate-100 dark:bg-slate-900">
                <table className="min-w-full border-separate border-spacing-0">
                    {/* Header */}
                    <thead
                        className={clsx(stickyHeader && 'sticky top-0 z-10')}
                    >
                        <tr
                            className={clsx(
                                'border-b-2 border-slate-200 dark:border-slate-700',
                                'bg-linear-to-b from-slate-50 to-slate-100/80 dark:from-slate-800 dark:to-slate-800/80',
                                stickyHeader && 'shadow-xs'
                            )}
                        >
                            {/* Selection checkbox header */}
                            {selectable && (
                                <th scope="col" className="w-10 px-3 py-3">
                                    <TableCheckbox
                                        checked={allSelected}
                                        indeterminate={
                                            someSelected && !allSelected
                                        }
                                        onChange={handleSelectAll}
                                        aria-label={t(
                                            'ui.table.selectAllRows',
                                            'Select all rows'
                                        )}
                                    />
                                </th>
                            )}

                            {/* Column headers */}
                            {columns.map((col) => (
                                <th
                                    key={col.key}
                                    scope="col"
                                    tabIndex={col.sortable ? 0 : undefined}
                                    className={clsx(
                                        sizeStyles[size].header,
                                        'py-3',
                                        getAlignmentClass(col.align),
                                        'text-[13px] font-semibold',
                                        'text-slate-600 dark:text-slate-400',
                                        'transition-colors duration-150',
                                        col.sortable &&
                                            'cursor-pointer select-none group/header hover:text-slate-700 dark:hover:text-slate-200',
                                        col.hideOnMobile &&
                                            'hidden sm:table-cell',
                                        col.className
                                    )}
                                    style={{ width: col.width }}
                                    onClick={() =>
                                        col.sortable && handleSort(col.key)
                                    }
                                    onKeyDown={(e) =>
                                        handleKeyDown(e, col.key, col.sortable)
                                    }
                                >
                                    <div
                                        className={clsx(
                                            'flex items-center gap-1.5',
                                            col.align === 'center' &&
                                                'justify-center',
                                            col.align === 'right' &&
                                                'justify-end'
                                        )}
                                    >
                                        <span>{col.header}</span>
                                        {renderSortIndicator(
                                            col.key,
                                            col.sortable
                                        )}
                                    </div>
                                </th>
                            ))}

                            {/* Arrow column header (for clickable rows) */}
                            {(showRowArrow || onRowClick) && (
                                <th scope="col" className="w-12" />
                            )}
                        </tr>
                    </thead>

                    {/* Body */}
                    <tbody>
                        {loading
                            ? renderLoading()
                            : data.length === 0
                              ? renderEmpty()
                              : sortedData.map((item, index) => {
                                    const itemKey = String(item[keyField])
                                    const isSelected = selected.has(itemKey)
                                    const isExpanded =
                                        expandedRows?.has(itemKey) ||
                                        expandedRows?.has(
                                            item[keyField] as string | number
                                        )

                                    return (
                                        <React.Fragment key={itemKey}>
                                            <tr
                                                tabIndex={
                                                    onRowClick ? 0 : undefined
                                                }
                                                className={clsx(
                                                    'group/row transition-all duration-150',
                                                    onRowClick &&
                                                        'cursor-pointer'
                                                )}
                                                onClick={() =>
                                                    onRowClick?.(item)
                                                }
                                                onKeyDown={(e) =>
                                                    handleRowKeyDown(e, item)
                                                }
                                            >
                                                {/* Selection checkbox */}
                                                {selectable && (
                                                    <td
                                                        className={clsx(
                                                            'w-10 px-3 py-2',
                                                            'bg-white dark:bg-slate-800/50',
                                                            'border-y-4 border-l-4 border-slate-100 dark:border-slate-900',
                                                            'rounded-l-xl',
                                                            hoverable &&
                                                                'group-hover/row:bg-secondary-50 dark:group-hover/row:bg-slate-700'
                                                        )}
                                                    >
                                                        <TableCheckbox
                                                            checked={isSelected}
                                                            onChange={() =>
                                                                handleSelectRow(
                                                                    itemKey
                                                                )
                                                            }
                                                            aria-label={`Select row ${index + 1}`}
                                                        />
                                                    </td>
                                                )}

                                                {/* Data cells */}
                                                {columns.map(
                                                    (col, colIndex) => {
                                                        const isFirstCell =
                                                            colIndex === 0 &&
                                                            !selectable
                                                        const isLastCell =
                                                            colIndex ===
                                                                columns.length -
                                                                    1 &&
                                                            !showRowArrow &&
                                                            !onRowClick

                                                        return (
                                                            <td
                                                                key={col.key}
                                                                className={clsx(
                                                                    sizeStyles[
                                                                        size
                                                                    ].cell,
                                                                    getAlignmentClass(
                                                                        col.align
                                                                    ),
                                                                    'text-slate-700 dark:text-slate-200',
                                                                    // Row styling on cells
                                                                    'bg-white dark:bg-slate-800/50',
                                                                    'border-y-4 border-slate-100 dark:border-slate-900',
                                                                    isFirstCell &&
                                                                        'border-l-4 rounded-l-xl',
                                                                    isLastCell &&
                                                                        'border-r-4 rounded-r-xl',
                                                                    hoverable &&
                                                                        'group-hover/row:bg-secondary-50 dark:group-hover/row:bg-slate-700',
                                                                    variant ===
                                                                        'striped' &&
                                                                        index %
                                                                            2 ===
                                                                            1 &&
                                                                        'bg-slate-50/50 dark:bg-slate-800/30',
                                                                    col.hideOnMobile &&
                                                                        'hidden sm:table-cell',
                                                                    col.className
                                                                )}
                                                            >
                                                                {col.render
                                                                    ? col.render(
                                                                          item
                                                                      )
                                                                    : String(
                                                                          getProperty(
                                                                              item,
                                                                              col.key
                                                                          ) ??
                                                                              ''
                                                                      )}
                                                            </td>
                                                        )
                                                    }
                                                )}

                                                {/* Row arrow */}
                                                {(showRowArrow ||
                                                    onRowClick) && (
                                                    <td
                                                        className={clsx(
                                                            'w-12 pr-4',
                                                            'bg-white dark:bg-slate-800/50',
                                                            'border-y-4 border-r-4 border-slate-100 dark:border-slate-900',
                                                            'rounded-r-xl',
                                                            hoverable &&
                                                                'group-hover/row:bg-secondary-50 dark:group-hover/row:bg-slate-700'
                                                        )}
                                                    >
                                                        <RowArrow />
                                                    </td>
                                                )}
                                            </tr>
                                            {/* Expanded content row */}
                                            {isExpanded &&
                                                renderExpandedContent &&
                                                renderExpandedContent(item)}
                                        </React.Fragment>
                                    )
                                })}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            {pagination && pagination.totalPages > 0 && (
                <TablePagination {...pagination} />
            )}
        </div>
    )
}

// Memoize the Table component
export const Table = React.memo(TableComponent) as typeof TableComponent
;(Table as React.FC).displayName = 'Table'

// ============================================
// CELL HELPER COMPONENTS
// Premium pre-styled components for common cell patterns
// ============================================

/**
 * Two-line cell with title and subtitle - compact
 */
export const TableCellTwoLine: React.FC<{
    title: React.ReactNode
    subtitle?: React.ReactNode
    icon?: React.ReactNode
    className?: string
}> = ({ title, subtitle, icon, className }) => (
    <div className={clsx('flex items-center gap-2', className)}>
        {icon && <div className="shrink-0">{icon}</div>}
        <div className="min-w-0">
            <div className="text-body font-semibold text-slate-900 dark:text-slate-100 truncate">
                {title}
            </div>
            {subtitle && (
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {subtitle}
                </div>
            )}
        </div>
    </div>
)

/**
 * Amount cell with currency formatting - compact
 */
export const TableCellAmount: React.FC<{
    amount: number | string
    subtitle?: React.ReactNode
    currency?: string
    className?: string
}> = ({ amount, subtitle, currency = '₹', className }) => (
    <div className={className}>
        <div className="text-body font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {currency}
            {typeof amount === 'number'
                ? amount.toLocaleString('en-IN')
                : amount}
        </div>
        {subtitle && (
            <div className="text-xs text-slate-500 dark:text-slate-400">
                {subtitle}
            </div>
        )}
    </div>
)

/**
 * Status badge component - compact
 */
export const TableBadge: React.FC<{
    children: React.ReactNode
    variant?:
        | 'default'
        | 'primary'
        | 'info'
        | 'success'
        | 'warning'
        | 'danger'
        | 'purple'
        | 'amber'
    className?: string
}> = ({ children, variant = 'default', className }) => {
    const variantStyles = {
        default:
            'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
        primary:
            'bg-primary-100 text-primary-700 dark:bg-slate-600 dark:text-primary-300',
        info: 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300',
        success:
            'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
        warning:
            'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300',
        danger: 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300',
        purple: 'bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300',
        amber: 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300',
    }

    return (
        <span
            className={clsx(
                'inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold uppercase tracking-wide',
                variantStyles[variant],
                className
            )}
        >
            {children}
        </span>
    )
}

/**
 * Status indicator with icon - compact
 */
export const TableStatusIndicator: React.FC<{
    icon: React.ReactNode
    status?: 'warning' | 'success' | 'danger' | 'info' | 'default'
    className?: string
}> = ({ icon, status = 'default', className }) => {
    const statusStyles = {
        default:
            'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400',
        warning:
            'bg-amber-100 text-amber-600 dark:bg-amber-900/50 dark:text-amber-400',
        success:
            'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/50 dark:text-emerald-400',
        danger: 'bg-rose-100 text-rose-600 dark:bg-rose-900/50 dark:text-rose-400',
        info: 'bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-400',
    }

    return (
        <div
            className={clsx(
                'w-6 h-6 rounded-md flex items-center justify-center shrink-0',
                statusStyles[status],
                className
            )}
        >
            {icon}
        </div>
    )
}

/**
 * Instrument/Payment type cell with status indicator - compact
 */
export const TableCellInstrument: React.FC<{
    type: string
    reference: string
    status?: 'warning' | 'success' | 'danger' | 'info' | 'default'
    icon?: React.ReactNode
    className?: string
}> = ({ type, reference, status = 'warning', icon, className }) => (
    <div className={clsx('flex items-center gap-2', className)}>
        <TableStatusIndicator
            icon={icon || <span className="text-xs font-bold">!</span>}
            status={status}
        />
        <div className="min-w-0">
            <div className="text-body font-semibold text-slate-900 dark:text-slate-100">
                {type}
            </div>
            <div className="flex items-center gap-1">
                <svg
                    className="w-3 h-3 text-amber-500"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                >
                    <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z"
                        clipRule="evenodd"
                    />
                </svg>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                    {reference}
                </span>
            </div>
        </div>
    </div>
)

// ============================================
// MOBILE LIST CARD COMPONENT
// Reusable card component for mobile table views
// ============================================

export interface MobileListCardProps {
    /** Primary identifier (e.g., Receipt ID, Payout ID) */
    id: React.ReactNode
    /** Click handler for the ID */
    onIdClick?: () => void
    /** Main title/name */
    title?: React.ReactNode
    /** Secondary title/subtitle line */
    subtitle?: React.ReactNode
    /** Status badge element */
    statusBadge?: React.ReactNode
    /** Type/category badge */
    typeBadge?: React.ReactNode
    /** Key-value info rows */
    infoItems?: Array<{
        label: string
        value: React.ReactNode
        icon?: React.ReactNode
    }>
    /** Primary amount display */
    amount?: React.ReactNode
    /** Secondary amount (e.g., balance) */
    secondaryAmount?: React.ReactNode
    /** Action buttons */
    actions?: React.ReactNode
    /** Selection checkbox */
    selectable?: boolean
    isSelected?: boolean
    onSelect?: () => void
    /** Click handler for the entire card */
    onClick?: () => void
    /** Additional class names */
    className?: string
}

/**
 * MobileListCard - Premium card component for mobile table views
 * Provides consistent layout for listing cards with dark mode and theme support
 */
export const MobileListCard: React.FC<MobileListCardProps> = ({
    id,
    onIdClick,
    title,
    subtitle,
    statusBadge,
    typeBadge,
    infoItems,
    amount,
    secondaryAmount,
    actions,
    selectable,
    isSelected,
    onSelect,
    onClick,
    className,
}) => {
    const { t } = useTranslation()
    return (
        <div
            className={clsx(
                'p-4 rounded-xl',
                'bg-white dark:bg-slate-800/50',
                'border border-slate-200/60 dark:border-slate-700/50',
                'shadow-xs',
                'transition-colors duration-150',
                onClick &&
                    'cursor-pointer active:bg-slate-50 dark:active:bg-slate-700/50',
                className
            )}
            onClick={onClick}
        >
            <div className="flex gap-3">
                {/* Selection checkbox */}
                {selectable && (
                    <div className="shrink-0 pt-0.5">
                        <TableCheckbox
                            checked={isSelected || false}
                            onChange={() => onSelect?.()}
                            aria-label={t('ui.table.selectItem', 'Select item')}
                        />
                    </div>
                )}

                {/* Main content */}
                <div className="flex-1 min-w-0">
                    {/* Header: ID + Badges */}
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        {onIdClick ? (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation()
                                    onIdClick()
                                }}
                                className="font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 hover:underline text-sm"
                            >
                                {id}
                            </button>
                        ) : (
                            <span className="font-semibold text-primary-600 dark:text-primary-400 text-sm">
                                {id}
                            </span>
                        )}
                        {typeBadge}
                        {statusBadge}
                    </div>

                    {/* Title + Subtitle */}
                    {(title || subtitle) && (
                        <div className="mb-2">
                            {title && (
                                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                                    {title}
                                </p>
                            )}
                            {subtitle && (
                                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                    {subtitle}
                                </p>
                            )}
                        </div>
                    )}

                    {/* Info items */}
                    {infoItems && infoItems.length > 0 && (
                        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                            {infoItems.map((item, idx) => (
                                <div
                                    key={idx}
                                    className="flex items-center gap-1.5"
                                >
                                    {item.icon}
                                    <span className="text-slate-400 dark:text-slate-500">
                                        {item.label}:
                                    </span>
                                    <span className="text-slate-600 dark:text-slate-300">
                                        {item.value}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Right side: Amount + Actions */}
                <div className="flex flex-col items-end justify-between shrink-0">
                    {/* Amount */}
                    {(amount || secondaryAmount) && (
                        <div className="text-right mb-2">
                            {amount && (
                                <div className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                                    {amount}
                                </div>
                            )}
                            {secondaryAmount && (
                                <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                                    {secondaryAmount}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Actions */}
                    {actions && (
                        <div
                            className="flex items-center gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {actions}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
