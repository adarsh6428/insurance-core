import React from 'react'
import type { IDraggableColumn } from './types/index'

// ============================================================================
// Value Formatter
// ============================================================================

/**
 * Formats a numeric value as number, currency, percentage, or decimal string.
 * Uses Intl.NumberFormat with locale support.
 */
export function formatValue(
    value: unknown,
    format: 'number' | 'currency' | 'percentage' | 'decimal',
    formatOptions?: IDraggableColumn<unknown>['formatOptions']
): string {
    if (value == null) return ''
    const num = Number(value)
    if (isNaN(num)) return String(value)

    const locale = formatOptions?.locale ?? 'en-IN'
    const decimals = formatOptions?.decimals ?? 2
    const prefix = formatOptions?.prefix ?? ''
    const suffix = formatOptions?.suffix ?? ''

    let formatted: string
    switch (format) {
        case 'currency':
            formatted = new Intl.NumberFormat(locale, {
                minimumFractionDigits: decimals,
                maximumFractionDigits: decimals,
            }).format(num)
            return `${prefix || formatOptions?.currency || '₹'}${formatted}${suffix}`
        case 'percentage':
            formatted = new Intl.NumberFormat(locale, {
                minimumFractionDigits: decimals,
                maximumFractionDigits: decimals,
            }).format(num)
            return `${prefix}${formatted}%${suffix}`
        case 'decimal':
            formatted = new Intl.NumberFormat(locale, {
                minimumFractionDigits: decimals,
                maximumFractionDigits: decimals,
            }).format(num)
            return `${prefix}${formatted}${suffix}`
        case 'number':
            formatted = new Intl.NumberFormat(locale).format(num)
            return `${prefix}${formatted}${suffix}`
        default:
            return String(value)
    }
}

// ============================================================================
// Column Width Helper
// ============================================================================

/**
 * Converts a column's `colWidth` ratio (e.g. 2 out of total 10) into a CSS
 * percentage width. Falls back to the explicit `width` string if no ratio set.
 */
export function getColumnStyle<T>(
    col: IDraggableColumn<T>,
    totalColWidth: number
): React.CSSProperties | undefined {
    const w =
        col.colWidth && totalColWidth > 0
            ? `${(col.colWidth / totalColWidth) * 100}%`
            : col.width
    if (!w && !col.minWidth) return undefined
    return {
        ...(w ? { width: w } : {}),
        ...(col.minWidth || w ? { minWidth: col.minWidth || w } : {}),
    }
}

// ============================================================================
// Page Numbers Helper
// ============================================================================

/**
 * Builds the array of page numbers (and 'ellipsis' placeholders) to render
 * in the pagination bar. E.g. [1, 'ellipsis', 4, 5, 6, 'ellipsis', 10].
 */
export function getPageNumbers(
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
