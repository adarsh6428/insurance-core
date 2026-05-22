/**
 * VirtualTable - High-performance virtualized table for large datasets
 *
 * Features:
 * - Virtual scrolling for 10,000+ rows
 * - Fixed header while scrolling
 * - Row selection with checkbox
 * - Sortable columns
 * - Responsive column hiding
 * - Full keyboard navigation
 * - Dark mode support
 */
import React, { useRef, useState, useCallback, useMemo, useEffect } from 'react'
import { clsx } from 'clsx'
import {
    ChevronUp,
    ChevronDown,
    ChevronsUpDown,
    Check,
    Inbox,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'

export interface VirtualColumn<T> {
    key: string
    header: string
    width?: number | string
    minWidth?: number
    sortable?: boolean
    hideOnMobile?: boolean
    align?: 'left' | 'center' | 'right'
    render?: (value: unknown, row: T, index: number) => React.ReactNode
}

export interface VirtualTableProps<T> {
    /** Data array */
    data: T[]
    /** Column definitions */
    columns: VirtualColumn<T>[]
    /** Unique key extractor for each row */
    keyExtractor: (row: T, index: number) => string | number
    /** Row height in pixels */
    rowHeight?: number
    /** Visible height of the table */
    height?: number | string
    /** Enable row selection */
    selectable?: boolean
    /** Selected row keys */
    selectedKeys?: Set<string | number>
    /** Selection change handler */
    onSelectionChange?: (selectedKeys: Set<string | number>) => void
    /** Row click handler */
    onRowClick?: (row: T, index: number) => void
    /** Current sort column */
    sortColumn?: string
    /** Sort direction */
    sortDirection?: 'asc' | 'desc'
    /** Sort change handler */
    onSortChange?: (column: string, direction: 'asc' | 'desc') => void
    /** Loading state */
    loading?: boolean
    /** Empty state message */
    emptyMessage?: string
    /** Custom class name */
    className?: string
    /** Overscan count (rows to render outside viewport) */
    overscan?: number
}

export function VirtualTable<T>({
    data,
    columns,
    keyExtractor,
    rowHeight = 48,
    height = 600,
    selectable = false,
    selectedKeys = new Set(),
    onSelectionChange,
    onRowClick,
    sortColumn,
    sortDirection,
    onSortChange,
    loading = false,
    emptyMessage,
    className,
    overscan = 5,
}: VirtualTableProps<T>) {
    const { t } = useTranslation()
    const containerRef = useRef<HTMLDivElement>(null)
    const headerRef = useRef<HTMLDivElement>(null)
    const [scrollTop, setScrollTop] = useState(0)
    const [containerHeight, setContainerHeight] = useState(
        typeof height === 'number' ? height : 600
    )

    // Calculate visible range
    const totalHeight = data.length * rowHeight
    const startIndex = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan)
    const endIndex = Math.min(
        data.length,
        Math.ceil((scrollTop + containerHeight) / rowHeight) + overscan
    )
    const visibleData = data.slice(startIndex, endIndex)
    const offsetY = startIndex * rowHeight

    // Handle scroll (vertical + horizontal sync)
    const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
        setScrollTop(e.currentTarget.scrollTop)
        if (headerRef.current) {
            headerRef.current.scrollLeft = e.currentTarget.scrollLeft
        }
    }, [])

    // Update container height on resize
    useEffect(() => {
        if (typeof height === 'number') {
            setContainerHeight(height)
            return
        }

        const updateHeight = () => {
            if (containerRef.current) {
                setContainerHeight(containerRef.current.clientHeight)
            }
        }

        updateHeight()
        window.addEventListener('resize', updateHeight)
        return () => window.removeEventListener('resize', updateHeight)
    }, [height])

    // Selection handlers
    const allSelected = data.length > 0 && selectedKeys.size === data.length
    const someSelected =
        selectedKeys.size > 0 && selectedKeys.size < data.length

    const handleSelectAll = useCallback(() => {
        if (!onSelectionChange) return

        if (allSelected) {
            onSelectionChange(new Set())
        } else {
            const allKeys = new Set(data.map((row, i) => keyExtractor(row, i)))
            onSelectionChange(allKeys)
        }
    }, [data, keyExtractor, allSelected, onSelectionChange])

    const handleSelectRow = useCallback(
        (key: string | number) => {
            if (!onSelectionChange) return

            const newSelection = new Set(selectedKeys)
            if (newSelection.has(key)) {
                newSelection.delete(key)
            } else {
                newSelection.add(key)
            }
            onSelectionChange(newSelection)
        },
        [selectedKeys, onSelectionChange]
    )

    // Sort handler
    const handleSort = useCallback(
        (column: string) => {
            if (!onSortChange) return

            const newDirection =
                sortColumn === column && sortDirection === 'asc'
                    ? 'desc'
                    : 'asc'
            onSortChange(column, newDirection)
        },
        [sortColumn, sortDirection, onSortChange]
    )

    // Filter visible columns for mobile
    const visibleColumns = useMemo(() => {
        // On mobile, filter out columns marked as hideOnMobile
        if (typeof window !== 'undefined' && window.innerWidth < 768) {
            return columns.filter((col) => !col.hideOnMobile)
        }
        return columns
    }, [columns])

    // Render sort icon
    const renderSortIcon = (column: VirtualColumn<T>) => {
        if (!column.sortable) return null

        const isSorted = sortColumn === column.key
        const iconClasses = clsx(
            'w-4 h-4 transition-all duration-200',
            isSorted
                ? 'text-primary-600 dark:text-primary-400'
                : 'text-slate-400 opacity-0 group-hover/header:opacity-100'
        )

        if (!isSorted) return <ChevronsUpDown className={iconClasses} />

        return sortDirection === 'asc' ? (
            <ChevronUp className={iconClasses} />
        ) : (
            <ChevronDown className={iconClasses} />
        )
    }

    // Loading skeleton
    if (loading) {
        return (
            <div
                className={clsx(
                    'overflow-hidden rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 shadow-xs',
                    className
                )}
            >
                <div className="overflow-x-auto bg-slate-100 dark:bg-slate-900">
                    <table className="min-w-full border-separate border-spacing-0">
                        <thead>
                            <tr className="border-b-2 border-slate-200 dark:border-slate-700 bg-linear-to-b from-slate-50 to-slate-100/80 dark:from-slate-800 dark:to-slate-800/80">
                                {selectable && (
                                    <th className="w-10 px-3 py-3">
                                        <div className="w-4 h-4 bg-slate-200 dark:bg-slate-700 rounded" />
                                    </th>
                                )}
                                {visibleColumns.map((col) => (
                                    <th
                                        key={col.key}
                                        className="px-4 py-3 text-left"
                                    >
                                        <div className="h-4 w-20 bg-slate-200 dark:bg-slate-700 rounded" />
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="animate-pulse">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <tr key={i}>
                                    {selectable && (
                                        <td className="w-10 px-3 py-3 bg-white dark:bg-slate-800/50 border-y-4 border-l-4 border-slate-100 dark:border-slate-900 rounded-l-xl">
                                            <div className="w-4 h-4 bg-slate-200 dark:bg-slate-700 rounded" />
                                        </td>
                                    )}
                                    {visibleColumns.map((col, idx) => (
                                        <td
                                            key={col.key}
                                            className={clsx(
                                                'table-cell-preference px-4 bg-white dark:bg-slate-800/50 border-y-4 border-slate-100 dark:border-slate-900',
                                                idx === 0 &&
                                                    !selectable &&
                                                    'border-l-4 rounded-l-xl',
                                                idx ===
                                                    visibleColumns.length - 1 &&
                                                    'border-r-4 rounded-r-xl'
                                            )}
                                        >
                                            <div
                                                className={clsx(
                                                    'h-4 bg-slate-200 dark:bg-slate-700 rounded',
                                                    idx === 0 ? 'w-32' : 'w-24'
                                                )}
                                            />
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        )
    }

    // Empty state
    if (data.length === 0) {
        return (
            <div
                className={clsx(
                    'overflow-hidden rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 shadow-xs',
                    className
                )}
            >
                <div className="overflow-x-auto bg-slate-100 dark:bg-slate-900">
                    <table className="min-w-full border-separate border-spacing-0">
                        <thead>
                            <tr className="border-b-2 border-slate-200 dark:border-slate-700 bg-linear-to-b from-slate-50 to-slate-100/80 dark:from-slate-800 dark:to-slate-800/80">
                                {selectable && (
                                    <th className="w-10 px-3 py-3" />
                                )}
                                {visibleColumns.map((column) => (
                                    <th
                                        key={column.key}
                                        className={clsx(
                                            'px-4 py-3 text-[13px] font-semibold text-slate-600 dark:text-slate-400',
                                            column.align === 'center' &&
                                                'text-center',
                                            column.align === 'right' &&
                                                'text-right'
                                        )}
                                    >
                                        {column.header}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td
                                    colSpan={
                                        visibleColumns.length +
                                        (selectable ? 1 : 0)
                                    }
                                    className="px-4 py-10"
                                >
                                    <div className="flex flex-col items-center justify-center gap-2">
                                        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                                            <Inbox className="w-5 h-5 text-slate-400 dark:text-slate-500" />
                                        </div>
                                        <div className="text-center">
                                            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                                                {t(
                                                    'common.noResults',
                                                    'No results'
                                                )}
                                            </p>
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                                {emptyMessage ||
                                                    t(
                                                        'common.noData',
                                                        'No data available'
                                                    )}
                                            </p>
                                        </div>
                                    </div>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        )
    }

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
            {/* Fixed header */}
            <div
                ref={headerRef}
                className="sticky top-0 z-10 border-b-2 border-slate-200 dark:border-slate-700 bg-linear-to-b from-slate-50 to-slate-100/80 dark:from-slate-800 dark:to-slate-800/80 shadow-xs overflow-hidden"
            >
                <table className="min-w-full table-fixed">
                    <thead>
                        <tr>
                            {selectable && (
                                <th className="w-10 px-3 py-3">
                                    <button
                                        onClick={handleSelectAll}
                                        className={clsx(
                                            'relative w-[18px] h-[18px] rounded-[5px] flex items-center justify-center',
                                            'transition-all duration-200 ease-out',
                                            'border-2',
                                            'focus:outline-hidden focus:ring-2 focus:ring-primary-500-40 focus:ring-offset-1',
                                            'dark:focus:ring-offset-slate-900',
                                            allSelected || someSelected
                                                ? 'bg-secondary-500 border-secondary-500 dark:bg-secondary-400 dark:border-secondary-400'
                                                : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 hover:border-secondary-400 dark:hover:border-secondary-500'
                                        )}
                                        aria-label={
                                            allSelected
                                                ? t('common.deselectAll')
                                                : t('common.selectAll')
                                        }
                                    >
                                        {(allSelected || someSelected) && (
                                            <Check
                                                className="w-3 h-3 text-white"
                                                strokeWidth={3}
                                            />
                                        )}
                                    </button>
                                </th>
                            )}
                            {visibleColumns.map((column) => (
                                <th
                                    key={column.key}
                                    className={clsx(
                                        'px-4 py-3',
                                        'text-[13px] font-semibold',
                                        'text-slate-600 dark:text-slate-400',
                                        'transition-colors duration-150',
                                        column.sortable &&
                                            'cursor-pointer select-none group/header hover:text-slate-700 dark:hover:text-slate-200',
                                        column.align === 'center' &&
                                            'text-center',
                                        column.align === 'right' && 'text-right'
                                    )}
                                    style={{
                                        width: column.width,
                                        minWidth: column.minWidth,
                                    }}
                                    onClick={() =>
                                        column.sortable &&
                                        handleSort(column.key)
                                    }
                                >
                                    <div
                                        className={clsx(
                                            'flex items-center gap-1.5',
                                            column.align === 'center' &&
                                                'justify-center',
                                            column.align === 'right' &&
                                                'justify-end'
                                        )}
                                    >
                                        <span>{column.header}</span>
                                        {renderSortIcon(column)}
                                    </div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                </table>
            </div>

            {/* Scrollable body */}
            <div
                ref={containerRef}
                onScroll={handleScroll}
                className="overflow-auto bg-slate-100 dark:bg-slate-900"
                style={{
                    height: typeof height === 'number' ? height : undefined,
                }}
            >
                <div style={{ height: totalHeight, position: 'relative' }}>
                    <table
                        className="min-w-full table-fixed border-separate border-spacing-0"
                        style={{
                            position: 'absolute',
                            top: offsetY,
                            left: 0,
                        }}
                    >
                        <tbody>
                            {visibleData.map((row, relativeIndex) => {
                                const absoluteIndex = startIndex + relativeIndex
                                const key = keyExtractor(row, absoluteIndex)
                                const isSelected = selectedKeys.has(key)

                                return (
                                    <tr
                                        key={key}
                                        onClick={() =>
                                            onRowClick?.(row, absoluteIndex)
                                        }
                                        className={clsx(
                                            'group/row transition-all duration-150',
                                            onRowClick && 'cursor-pointer',
                                            isSelected &&
                                                'ring-2 ring-secondary-500-30'
                                        )}
                                        style={{ height: rowHeight }}
                                    >
                                        {selectable && (
                                            <td
                                                className={clsx(
                                                    'w-10 px-3 py-2',
                                                    'bg-white dark:bg-slate-800/50',
                                                    'border-y-4 border-l-4 border-slate-100 dark:border-slate-900',
                                                    'rounded-l-xl',
                                                    'group-hover/row:bg-secondary-50 dark:group-hover/row:bg-slate-700',
                                                    isSelected &&
                                                        'bg-secondary-50-50 dark:bg-slate-700'
                                                )}
                                            >
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        handleSelectRow(key)
                                                    }}
                                                    className={clsx(
                                                        'relative w-[18px] h-[18px] rounded-[5px] flex items-center justify-center',
                                                        'transition-all duration-200 ease-out',
                                                        'border-2',
                                                        'focus:outline-hidden focus:ring-2 focus:ring-primary-500-40 focus:ring-offset-1',
                                                        'dark:focus:ring-offset-slate-900',
                                                        isSelected
                                                            ? 'bg-secondary-500 border-secondary-500 dark:bg-secondary-400 dark:border-secondary-400'
                                                            : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 hover:border-secondary-400 dark:hover:border-secondary-500'
                                                    )}
                                                    aria-label={
                                                        isSelected
                                                            ? t(
                                                                  'common.deselect'
                                                              )
                                                            : t('common.select')
                                                    }
                                                >
                                                    {isSelected && (
                                                        <Check
                                                            className="w-3 h-3 text-white"
                                                            strokeWidth={3}
                                                        />
                                                    )}
                                                </button>
                                            </td>
                                        )}
                                        {visibleColumns.map(
                                            (column, colIndex) => {
                                                const value = (
                                                    row as Record<
                                                        string,
                                                        unknown
                                                    >
                                                )[column.key]
                                                const content = column.render
                                                    ? column.render(
                                                          value,
                                                          row,
                                                          absoluteIndex
                                                      )
                                                    : String(value ?? '')

                                                const isFirstCell =
                                                    colIndex === 0 &&
                                                    !selectable
                                                const isLastCell =
                                                    colIndex ===
                                                    visibleColumns.length - 1

                                                return (
                                                    <td
                                                        key={column.key}
                                                        className={clsx(
                                                            'table-cell-preference px-4',
                                                            'text-slate-700 dark:text-slate-200',
                                                            'bg-white dark:bg-slate-800/50',
                                                            'border-y-4 border-slate-100 dark:border-slate-900',
                                                            isFirstCell &&
                                                                'border-l-4 rounded-l-xl',
                                                            isLastCell &&
                                                                'border-r-4 rounded-r-xl',
                                                            'group-hover/row:bg-secondary-50 dark:group-hover/row:bg-slate-700',
                                                            isSelected &&
                                                                'bg-secondary-50-50 dark:bg-slate-700',
                                                            column.align ===
                                                                'center' &&
                                                                'text-center',
                                                            column.align ===
                                                                'right' &&
                                                                'text-right'
                                                        )}
                                                        style={{
                                                            width: column.width,
                                                            minWidth:
                                                                column.minWidth,
                                                        }}
                                                    >
                                                        <div className="truncate">
                                                            {content}
                                                        </div>
                                                    </td>
                                                )
                                            }
                                        )}
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Selection count footer */}
            {selectable && selectedKeys.size > 0 && (
                <div className="px-4 py-2 bg-primary-50 dark:bg-slate-800/50 border-t border-primary-200 dark:border-slate-700">
                    <span className="text-sm font-medium text-primary-700 dark:text-primary-300">
                        {t('common.itemsSelected', {
                            count: selectedKeys.size,
                        })}
                    </span>
                </div>
            )}
        </div>
    )
}

export default VirtualTable
