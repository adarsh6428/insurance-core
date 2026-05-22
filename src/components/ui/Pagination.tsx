/**
 * Pagination - Premium fintech pagination component
 *
 * Features:
 * - Elegant page number pills with max 5 visible
 * - First/Last page navigation (<<, >>)
 * - Smooth micro-interactions and hover effects
 * - Supports both totalCount and currentPageItemCount modes
 * - Optional page size selector with customizable options
 * - Full dark mode support
 * - i18n ready
 */
import React from 'react'
import {
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import { Select, type SelectValue } from './form-inputs'

/** Default page size options */
const DEFAULT_PAGE_SIZE_OPTIONS = [10, 25, 50, 100]

interface PaginationProps {
    currentPage: number
    pageSize: number
    totalCount?: number
    /** Number of items returned in current page - used to determine if there's a next page when totalCount is unavailable */
    currentPageItemCount?: number
    onPageChange: (page: number) => void
    /** Callback when page size changes - enables the page size selector when provided */
    onPageSizeChange?: (pageSize: number) => void
    /** Available page size options (default: [10, 25, 50, 100]) */
    pageSizeOptions?: number[]
    /** Show/hide page info text (default: true) */
    showPageInfo?: boolean
    className?: string
}

export const Pagination: React.FC<PaginationProps> = ({
    currentPage,
    pageSize,
    totalCount,
    currentPageItemCount = 0,
    onPageChange,
    onPageSizeChange,
    pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
    showPageInfo = true,
    className = '',
}) => {
    const { t } = useTranslation()
    const showPageSizeSelector = !!onPageSizeChange

    const hasTotalCount = totalCount !== undefined && totalCount > 0
    const totalPages = hasTotalCount
        ? Math.ceil(totalCount / pageSize)
        : undefined

    // When no totalCount, determine if there's likely a next page
    const hasNextPage = hasTotalCount
        ? currentPage < (totalPages || 1)
        : currentPageItemCount >= pageSize

    const hasPrevPage = currentPage > 1

    // Generate page numbers for display (max 5 visible)
    const getPageNumbers = (): (
        | number
        | 'ellipsis-start'
        | 'ellipsis-end'
    )[] => {
        if (!totalPages) return []

        const pages: (number | 'ellipsis-start' | 'ellipsis-end')[] = []
        const maxVisible = 5

        if (totalPages <= maxVisible) {
            for (let i = 1; i <= totalPages; i++) {
                pages.push(i)
            }
        } else {
            // Always show first page
            pages.push(1)

            // Calculate the range around current page
            let start = Math.max(2, currentPage - 1)
            let end = Math.min(totalPages - 1, currentPage + 1)

            // Adjust range to always show 3 middle numbers when possible
            if (currentPage <= 3) {
                end = Math.min(4, totalPages - 1)
            } else if (currentPage >= totalPages - 2) {
                start = Math.max(2, totalPages - 3)
            }

            // Add start ellipsis if needed
            if (start > 2) {
                pages.push('ellipsis-start')
            }

            // Add middle pages
            for (let i = start; i <= end; i++) {
                pages.push(i)
            }

            // Add end ellipsis if needed
            if (end < totalPages - 1) {
                pages.push('ellipsis-end')
            }

            // Always show last page
            pages.push(totalPages)
        }

        return pages
    }

    // Don't render if there's only one page
    if (hasTotalCount && totalPages === 1) {
        return null
    }

    // Don't render if it's page 1 and there's no next page
    if (!hasTotalCount && currentPage === 1 && !hasNextPage) {
        return null
    }

    // Shared button styles
    const navButtonClass = clsx(
        'relative flex items-center justify-center',
        'w-8 h-8 rounded-lg',
        'text-slate-500 dark:text-slate-400',
        'hover:text-slate-700 dark:hover:text-slate-200',
        'hover:bg-slate-100 dark:hover:bg-slate-700/50',
        'disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent',
        'transition-all duration-200 ease-out',
        'focus:outline-hidden focus:ring-2 focus:ring-primary-500-30 focus:ring-offset-1 dark:focus:ring-offset-slate-900'
    )

    const pageButtonClass = (isActive: boolean) =>
        clsx(
            'relative flex items-center justify-center',
            'min-w-[32px] h-8 px-2.5 rounded-lg',
            'text-sm font-medium',
            'transition-all duration-200 ease-out',
            'focus:outline-hidden focus:ring-2 focus:ring-primary-500-30 focus:ring-offset-1 dark:focus:ring-offset-slate-900',
            isActive
                ? [
                      'bg-secondary-500 dark:bg-secondary-400',
                      'text-white',
                      'shadow-xs shadow-secondary-500-25 dark:shadow-slate-600',
                  ]
                : [
                      'text-slate-600 dark:text-slate-300',
                      'hover:bg-slate-100 dark:hover:bg-slate-700/50',
                      'hover:text-slate-900 dark:hover:text-white',
                  ]
        )

    // Handle page size change
    const handlePageSizeChange = (value: SelectValue | SelectValue[]) => {
        const newSize = Number(value)
        onPageSizeChange?.(newSize)
        // Reset to page 1 when changing page size
        onPageChange(1)
    }

    return (
        <div
            className={clsx(
                'flex flex-col sm:flex-row items-center justify-between gap-3',
                className
            )}
        >
            {/* Left section: Page size selector and/or page info */}
            <div className="flex items-center gap-4">
                {/* Page size selector */}
                {showPageSizeSelector && (
                    <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                        <span className="hidden sm:inline">
                            {t('pagination.show', 'Show')}
                        </span>
                        <Select
                            value={String(pageSize)}
                            onChange={handlePageSizeChange}
                            options={pageSizeOptions.map((size) => ({
                                value: String(size),
                                label: String(size),
                            }))}
                            size="sm"
                            className="w-16"
                        />
                        <span className="hidden sm:inline whitespace-nowrap">
                            {t('pagination.perPage', 'per page')}
                        </span>
                    </div>
                )}

                {/* Page info */}
                {showPageInfo && (
                    <div className="text-sm text-slate-500 dark:text-slate-400 tabular-nums">
                        {hasTotalCount ? (
                            <span>
                                <span className="text-slate-700 dark:text-slate-200 font-medium">
                                    {(currentPage - 1) * pageSize + 1}
                                </span>
                                <span className="mx-1">–</span>
                                <span className="text-slate-700 dark:text-slate-200 font-medium">
                                    {Math.min(
                                        currentPage * pageSize,
                                        totalCount
                                    )}
                                </span>
                                <span className="mx-1.5">
                                    {t('pagination.of', 'of')}
                                </span>
                                <span className="text-slate-700 dark:text-slate-200 font-medium">
                                    {totalCount?.toLocaleString()}
                                </span>
                            </span>
                        ) : (
                            <span className="flex items-center gap-1.5">
                                <span>{t('pagination.pageLabel', 'Page')}</span>
                                <span className="inline-flex items-center justify-center min-w-[28px] h-6 px-2 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium">
                                    {currentPage}
                                </span>
                            </span>
                        )}
                    </div>
                )}
            </div>

            {/* Pagination controls */}
            <div className="flex items-center gap-0.5">
                {/* First page button - always rendered to avoid CLS, visibility controlled */}
                {hasTotalCount && totalPages && (
                    <button
                        onClick={() => onPageChange(1)}
                        disabled={!hasPrevPage || currentPage <= 3}
                        className={clsx(
                            navButtonClass,
                            currentPage <= 3 && 'opacity-0 pointer-events-none'
                        )}
                        aria-label={t('pagination.firstPage', 'First page')}
                        aria-hidden={currentPage <= 3}
                    >
                        <ChevronsLeft className="w-4 h-4" />
                    </button>
                )}

                {/* Previous button */}
                <button
                    onClick={() => hasPrevPage && onPageChange(currentPage - 1)}
                    disabled={!hasPrevPage}
                    className={navButtonClass}
                    aria-label={t('pagination.previousPage', 'Previous page')}
                >
                    <ChevronLeft className="w-4 h-4" />
                </button>

                {/* Page numbers (when totalCount available) */}
                {hasTotalCount && (
                    <div className="hidden sm:flex items-center gap-0.5 mx-1">
                        {getPageNumbers().map((page) =>
                            typeof page === 'string' ? (
                                <span
                                    key={page}
                                    className="flex items-center justify-center w-8 h-8 text-slate-400 dark:text-slate-500"
                                >
                                    <span className="flex gap-0.5">
                                        <span className="w-1 h-1 rounded-full bg-current" />
                                        <span className="w-1 h-1 rounded-full bg-current" />
                                        <span className="w-1 h-1 rounded-full bg-current" />
                                    </span>
                                </span>
                            ) : (
                                <button
                                    key={page}
                                    onClick={() => onPageChange(page)}
                                    className={pageButtonClass(
                                        page === currentPage
                                    )}
                                    aria-label={t('pagination.goToPage', {
                                        page,
                                    })}
                                    aria-current={
                                        page === currentPage
                                            ? 'page'
                                            : undefined
                                    }
                                >
                                    {page}
                                </button>
                            )
                        )}
                    </div>
                )}

                {/* Mobile page indicator (when totalCount available) */}
                {hasTotalCount && totalPages && (
                    <div className="flex sm:hidden items-center gap-1 mx-2">
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                            {currentPage}
                        </span>
                        <span className="text-sm text-slate-400 dark:text-slate-500">
                            /
                        </span>
                        <span className="text-sm text-slate-500 dark:text-slate-400">
                            {totalPages}
                        </span>
                    </div>
                )}

                {/* Current page indicator (no totalCount mode) */}
                {!hasTotalCount && (
                    <div className="sm:hidden mx-2">
                        <span className="inline-flex items-center justify-center min-w-[32px] h-8 px-3 rounded-lg bg-primary-600 dark:bg-primary-500 text-white text-sm font-medium shadow-xs">
                            {currentPage}
                        </span>
                    </div>
                )}

                {/* Next button */}
                <button
                    onClick={() => hasNextPage && onPageChange(currentPage + 1)}
                    disabled={!hasNextPage}
                    className={navButtonClass}
                    aria-label={t('pagination.nextPage', 'Next page')}
                >
                    <ChevronRight className="w-4 h-4" />
                </button>

                {/* Last page button - always rendered to avoid CLS, visibility controlled */}
                {hasTotalCount && totalPages && (
                    <button
                        onClick={() => onPageChange(totalPages)}
                        disabled={!hasNextPage || totalPages - currentPage <= 2}
                        className={clsx(
                            navButtonClass,
                            totalPages - currentPage <= 2 &&
                                'opacity-0 pointer-events-none'
                        )}
                        aria-label={t('pagination.lastPage', 'Last page')}
                        aria-hidden={totalPages - currentPage <= 2}
                    >
                        <ChevronsRight className="w-4 h-4" />
                    </button>
                )}
            </div>
        </div>
    )
}

export default Pagination
