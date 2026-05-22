/**
 * CompactPagination - Minimal pagination for master data pages
 *
 * Features:
 * - Page size selector with total count
 * - First/Prev/Next/Last navigation
 * - "Page X of Y" display
 * - Full dark mode support
 */
import React from 'react'
import {
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
} from 'lucide-react'

interface CompactPaginationProps {
    page: number
    pageSize: number
    totalCount: number
    totalPages: number
    onPageChange: (page: number) => void
    onPageSizeChange: (pageSize: number) => void
    /** Available page size options (default: [25, 50, 100, 200]) */
    pageSizeOptions?: number[]
    className?: string
}

export const CompactPagination: React.FC<CompactPaginationProps> = ({
    page,
    pageSize,
    totalCount,
    totalPages,
    onPageChange,
    onPageSizeChange,
    pageSizeOptions = [25, 50, 100, 200],
    className = '',
}) => {
    // Don't render if no data
    if (totalCount === 0) return null

    return (
        <div
            className={`flex flex-col sm:flex-row items-center justify-between gap-3 mt-4 px-1 ${className}`}
        >
            {/* Page size selector */}
            <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                <span>Show</span>
                <select
                    value={pageSize}
                    onChange={(e) => onPageSizeChange(Number(e.target.value))}
                    className="px-1.5 py-1 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded text-xs focus:ring-1 focus:ring-primary-500 outline-hidden"
                >
                    {pageSizeOptions.map((size) => (
                        <option key={size} value={size}>
                            {size}
                        </option>
                    ))}
                </select>
                <span>of {totalCount}</span>
            </div>

            {/* Navigation buttons */}
            <div className="flex items-center gap-0.5">
                <PaginationButton
                    onClick={() => onPageChange(1)}
                    disabled={page === 1}
                >
                    <ChevronsLeft className="w-3.5 h-3.5" />
                </PaginationButton>
                <PaginationButton
                    onClick={() => onPageChange(page - 1)}
                    disabled={page === 1}
                >
                    <ChevronLeft className="w-3.5 h-3.5" />
                </PaginationButton>

                <span className="px-3 text-xs text-gray-600 dark:text-gray-400">
                    Page {page} of {totalPages || 1}
                </span>

                <PaginationButton
                    onClick={() => onPageChange(page + 1)}
                    disabled={page >= totalPages}
                >
                    <ChevronRight className="w-3.5 h-3.5" />
                </PaginationButton>
                <PaginationButton
                    onClick={() => onPageChange(totalPages)}
                    disabled={page >= totalPages}
                >
                    <ChevronsRight className="w-3.5 h-3.5" />
                </PaginationButton>
            </div>
        </div>
    )
}

/** Navigation button with consistent styling */
function PaginationButton({
    children,
    onClick,
    disabled,
}: {
    children: React.ReactNode
    onClick: () => void
    disabled: boolean
}) {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-gray-500 dark:text-gray-400"
        >
            {children}
        </button>
    )
}

export default CompactPagination
