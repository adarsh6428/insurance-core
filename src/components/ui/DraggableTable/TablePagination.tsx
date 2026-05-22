import React, { useMemo } from 'react'
import { clsx } from 'clsx'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button, IconButton } from '../Button'
import { Select } from '../form-inputs'
import type { TablePaginationProps } from './types/TablePagination.types'
import { getPageNumbers } from './utils'
import { useTranslation } from '@/context/LanguageContext'

// ============================================================================
// TablePagination
// ============================================================================

/**
 * Pagination bar rendered below the table.
 *
 * Supported types:
 * - `arrow`     — previous/next + "2 / 10" text
 * - `page`      — previous/next + number buttons
 * - `arrowpage` — previous/next + number buttons (default)
 * - `formatted` — previous/next + a custom format string
 */
function TablePaginationComponent({
    type,
    currentPage,
    totalPages,
    pageSize,
    totalItems,
    pageSizeOptions,
    showPageSize,
    format,
    onPageChange,
    onPageSizeChange,
}: TablePaginationProps) {
    const { t } = useTranslation()
    const canGoPrev = currentPage > 1
    const canGoNext = currentPage < totalPages
    const startRow = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1
    const endRow = Math.min(currentPage * pageSize, totalItems)

    const pageNumbers = useMemo(
        () => getPageNumbers(currentPage, totalPages),
        [currentPage, totalPages]
    )

    // ── Shared sub-elements ─────────────────────────────────────────────────

    const prevButton = (
        <IconButton
            variant="ghost"
            size="sm"
            icon={<ChevronLeft />}
            onClick={() => onPageChange(currentPage - 1)}
            disabled={!canGoPrev}
            aria-label={t('ui.table.previousPage', 'Previous page')}
            className="w-8! h-8!"
        />
    )

    const nextButton = (
        <IconButton
            variant="ghost"
            size="sm"
            icon={<ChevronRight />}
            onClick={() => onPageChange(currentPage + 1)}
            disabled={!canGoNext}
            aria-label={t('ui.table.nextPage', 'Next page')}
            className="w-8! h-8!"
        />
    )

    const pageNumbersUI = (
        <div className="flex items-center gap-0.5 mx-1">
            {pageNumbers.map((page, index) =>
                page === 'ellipsis' ? (
                    <span
                        key={`ellipsis-${index}`}
                        className="w-8 h-8 flex items-center justify-center text-slate-400 text-sm"
                    >
                        ···
                    </span>
                ) : (
                    <Button
                        key={page}
                        variant={page === currentPage ? 'primary' : 'ghost'}
                        size="sm"
                        onClick={() => onPageChange(page)}
                        className={clsx(
                            'min-w-8! h-8! px-2! rounded-md! text-sm! font-medium!',
                            page === currentPage && 'shadow-xs!',
                            page !== currentPage &&
                                'text-slate-600! dark:text-slate-300!'
                        )}
                        aria-current={page === currentPage ? 'page' : undefined}
                    >
                        {page}
                    </Button>
                )
            )}
        </div>
    )

    const formattedText = format
        .replace('{currentPage}', String(currentPage))
        .replace('{totalPages}', String(totalPages))
        .replace('{startRow}', String(startRow))
        .replace('{endRow}', String(endRow))
        .replace('{totalItems}', String(totalItems))

    const pageSizeSelector = showPageSize ? (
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
    ) : null

    const wrapperClass =
        'flex items-center justify-between px-3 py-2 sm:px-4 border-t border-slate-200/80 dark:border-slate-700/80 bg-slate-50/50 dark:bg-slate-900/50'

    // ── Layout variants ─────────────────────────────────────────────────────

    switch (type) {
        case 'arrow':
            return (
                <div className={wrapperClass}>
                    <nav
                        className="flex items-center gap-0.5"
                        aria-label="Pagination"
                    >
                        {prevButton}
                        <span className="text-sm text-slate-500 dark:text-slate-400 mx-2">
                            {currentPage} / {totalPages}
                        </span>
                        {nextButton}
                    </nav>
                    {pageSizeSelector}
                </div>
            )

        case 'page':
            return (
                <div className={wrapperClass}>
                    <nav
                        className="flex items-center gap-0.5"
                        aria-label="Pagination"
                    >
                        {prevButton}
                        {pageNumbersUI}
                        {nextButton}
                    </nav>
                    {pageSizeSelector}
                </div>
            )

        case 'formatted':
            return (
                <div className={wrapperClass}>
                    <div className="flex items-center gap-3">
                        {prevButton}
                        <span className="text-sm text-slate-600 dark:text-slate-300">
                            {formattedText}
                        </span>
                        {nextButton}
                    </div>
                    {pageSizeSelector}
                </div>
            )

        case 'arrowpage':
        default:
            return (
                <div className={wrapperClass}>
                    <nav
                        className="flex items-center gap-0.5"
                        aria-label="Pagination"
                    >
                        {prevButton}
                        {pageNumbersUI}
                        {nextButton}
                    </nav>
                    {pageSizeSelector}
                </div>
            )
    }
}

export const TablePagination = React.memo(TablePaginationComponent)
