/**
 * gridClasses.ts - Centralized grid layout utilities
 *
 * Provides consistent responsive grid classes for form layouts
 */

/**
 * Grid column configuration
 */
export type GridColumns = 1 | 2 | 3 | 4 | 5

/**
 * Get responsive grid class for specified column count
 * @param columns - Number of columns (1-5)
 * @returns Tailwind grid classes
 */
export const getGridColsClass = (columns: GridColumns): string => {
    const gridClasses: Record<GridColumns, string> = {
        1: 'grid-cols-1',
        2: 'grid-cols-1 md:grid-cols-2',
        3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
        4: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4',
        5: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-5',
    }

    return gridClasses[columns] || gridClasses[4]
}

/**
 * Get gap class for grids
 */
export const getGridGapClass = (size: 'sm' | 'md' | 'lg' = 'md'): string => {
    const gapClasses = {
        sm: 'gap-3',
        md: 'gap-4',
        lg: 'gap-6',
    }

    return gapClasses[size]
}

/**
 * Combined grid class with columns and gap
 */
export const getGridClass = (
    columns: GridColumns,
    gap: 'sm' | 'md' | 'lg' = 'md'
): string => {
    return `grid ${getGridColsClass(columns)} ${getGridGapClass(gap)}`
}

/**
 * Common form layout classes
 */
export const FORM_LAYOUTS = {
    /** 4-column grid for data-heavy forms */
    dense: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4',

    /** 3-column grid for standard forms */
    standard: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4',

    /** 2-column grid for wider fields */
    wide: 'grid grid-cols-1 md:grid-cols-2 gap-4',

    /** Single column for text-heavy content */
    single: 'grid grid-cols-1 gap-4',

    /** Inline layout for toggles and small inputs */
    inline: 'flex flex-wrap gap-4',
} as const
