import React from 'react'

import type { IChipVariant } from './chip.types'

// ============================================================================
// Select Option
// ============================================================================

export interface ISelectOption {
    value: string
    label: string
}

// ============================================================================
// Column Definition
// ============================================================================

/** Alias for backward compatibility */
export type DraggableColumn<T> = IDraggableColumn<T>

export interface IDraggableColumn<T> {
    key: string
    header: string | React.ReactNode
    render?: (
        item: T,
        index: number,
        computedValue?: unknown
    ) => React.ReactNode
    formula?: (item: T, allItems: T[]) => unknown
    className?: string
    align?: 'left' | 'center' | 'right'
    width?: string
    minWidth?: string
    colWidth?: number
    hideOnMobile?: boolean
    cellType?: 'text' | 'chip' | 'input' | 'select' | 'actions'
    chipVariant?: IChipVariant | ((value: unknown, item: T) => IChipVariant)
    inputType?: 'text' | 'number'
    placeholder?: string
    options?: ISelectOption[]
    onCellChange?: (item: T, key: string, newValue: string) => void
    format?: 'number' | 'currency' | 'percentage' | 'decimal'
    formatOptions?: {
        locale?: string
        currency?: string
        decimals?: number
        prefix?: string
        suffix?: string
    }
    /** When true, clicking this column's cell will expand/collapse the row */
    expandable?: boolean
    /**
     * Optional function that returns a searchable string for this column.
     * Use this when the displayed value differs from the raw data
     * (e.g. formatted dates, transformed properties, computed values).
     * Return `null` or `undefined` to skip this column for a given item.
     */
    getSearchValue?: (item: T) => string | null | undefined
    /** When true, clicking this column's header will sort the table by this column */
    sortable?: boolean
    /**
     * Optional custom comparator for sorting.
     * Return negative if a < b, positive if a > b, 0 if equal.
     * When not provided, the column sorts by its raw value using default string/number comparison.
     */
    sortComparator?: (a: T, b: T) => number
}
