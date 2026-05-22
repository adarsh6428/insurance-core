/**
 * ListingToolbar - Standalone toolbar component for listing pages
 *
 * Features:
 * - Search input with debounce
 * - Sort dropdown
 * - Filter button with badge
 * - Action buttons
 *
 * Can be used:
 * - Inside ListingHeader (default usage)
 * - Standalone in custom headers (e.g., gradient headers)
 */
import React, { useState, useCallback, useEffect, useRef } from 'react'
import { clsx } from 'clsx'
import { Search, ChevronDown, X, SlidersHorizontal } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Button, IconButton } from './Button'
import { Input } from './form-inputs'
/**
 * Action button configuration
 */
export interface ToolbarAction {
    key: string
    label: string
    icon?: React.ReactNode
    onClick: () => void
    variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
    loading?: boolean
    disabled?: boolean
    hideOnMobile?: boolean
    /** Show icon only (no label) - useful for toolbar compactness */
    iconOnly?: boolean
    /** Custom render function — when provided, replaces the default button */
    render?: () => React.ReactNode
}

/**
 * Sort option configuration
 */
export interface SortOption {
    value: string
    label: string
}

/**
 * ListingToolbar props
 */
export interface ListingToolbarProps {
    // Search
    searchValue?: string
    onSearchChange?: (value: string) => void
    searchPlaceholder?: string

    // Sort
    sortOptions?: SortOption[]
    sortValue?: string
    onSortChange?: (value: string) => void

    // Filter
    hasFilters?: boolean
    activeFilterCount?: number
    isFilterOpen?: boolean
    onFilterToggle?: () => void

    // Actions
    actions?: ToolbarAction[]

    // Hidden controls
    hiddenControls?: Array<'search' | 'filter' | 'sort'>

    // Class names
    className?: string
}

/**
 * ListingToolbar Component
 */
export const ListingToolbar: React.FC<ListingToolbarProps> = ({
    searchValue = '',
    onSearchChange,
    searchPlaceholder,
    sortOptions = [],
    sortValue,
    onSortChange,
    hasFilters = false,
    activeFilterCount = 0,
    isFilterOpen = false,
    onFilterToggle,
    actions = [],
    hiddenControls = [],
    className,
}) => {
    const { t } = useTranslation()
    const [localSearch, setLocalSearch] = useState(searchValue)
    const [isSearchFocused, setIsSearchFocused] = useState(false)
    const searchInputRef = useRef<HTMLInputElement>(null)
    // Track the last value we emitted to prevent the sync effect
    // from overwriting user keystrokes with stale debounced values
    const lastEmittedRef = useRef(searchValue)

    // Debounced search — only re-run when localSearch changes
    useEffect(() => {
        const timer = setTimeout(() => {
            if (localSearch !== lastEmittedRef.current) {
                lastEmittedRef.current = localSearch
                onSearchChange?.(localSearch)
            }
        }, 300)
        return () => clearTimeout(timer)
    }, [localSearch, onSearchChange])

    // Sync from parent only when externally changed (e.g. tab switch, programmatic reset)
    useEffect(() => {
        if (searchValue !== lastEmittedRef.current) {
            setLocalSearch(searchValue)
            lastEmittedRef.current = searchValue
        }
    }, [searchValue])

    const handleClearSearch = useCallback(() => {
        setLocalSearch('')
        lastEmittedRef.current = ''
        onSearchChange?.('')
        searchInputRef.current?.focus()
    }, [onSearchChange])

    return (
        <div className={clsx('flex items-center gap-2 shrink-0', className)}>
            {/* Search Input */}
            {onSearchChange && !hiddenControls.includes('search') && (
                <div
                    className={clsx(
                        'relative flex-1 lg:flex-none transition-all duration-300',
                        isSearchFocused ? 'lg:w-72' : 'lg:w-56'
                    )}
                >
                    <Search
                        className={clsx(
                            'absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none transition-colors duration-200',
                            isSearchFocused
                                ? 'text-primary-500 dark:text-primary-400'
                                : 'text-slate-400 dark:text-slate-500'
                        )}
                    />
                    <Input
                        ref={searchInputRef}
                        type="text"
                        value={localSearch}
                        onChange={(e) => setLocalSearch(e.target.value)}
                        onFocus={() => setIsSearchFocused(true)}
                        onBlur={() => setIsSearchFocused(false)}
                        placeholder={
                            searchPlaceholder || t('common.searchPlaceholder')
                        }
                        variant="default"
                        className={clsx(
                            'w-full h-9 pl-9 rounded-lg',
                            isSearchFocused
                                ? 'border-primary-500 dark:border-slate-500 bg-white dark:bg-slate-800 shadow-xs shadow-primary-500/10'
                                : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600',
                            localSearch ? 'pr-8' : 'pr-3'
                        )}
                    />
                    {localSearch && (
                        <IconButton
                            variant="ghost"
                            icon={<X className="w-3 h-3" />}
                            onClick={handleClearSearch}
                            aria-label={t('common.clear', 'Clear')}
                            className={clsx(
                                'absolute! right-2 top-1/2 -translate-y-1/2',
                                'w-5! h-5! rounded-full!',
                                'flex items-center justify-center',
                                'bg-slate-200 dark:bg-slate-700',
                                'text-slate-500 dark:text-slate-400',
                                'hover:bg-slate-300 dark:hover:bg-slate-600',
                                'hover:text-slate-700 dark:hover:text-slate-200',
                                'transition-all duration-150'
                            )}
                        />
                    )}
                </div>
            )}

            {/* Sort Dropdown */}
            {sortOptions.length > 0 &&
                onSortChange &&
                !hiddenControls.includes('sort') && (
                    <div className="relative shrink-0">
                        <select
                            value={sortValue || ''}
                            onChange={(e) => onSortChange(e.target.value)}
                            className={clsx(
                                'appearance-none h-9 pl-3 pr-9 rounded-lg',
                                'bg-white dark:bg-slate-800',
                                'border-2 border-slate-200 dark:border-slate-700',
                                'text-sm font-medium text-slate-700 dark:text-slate-300',
                                'hover:border-slate-300 dark:hover:border-slate-600',
                                'focus:outline-hidden focus:border-primary-500 dark:focus:border-slate-500',
                                'cursor-pointer transition-all duration-200'
                            )}
                        >
                            {sortOptions.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                        <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                    </div>
                )}

            {/* Divider */}
            {(hasFilters || actions.length > 0) &&
                onSearchChange &&
                !hiddenControls.includes('search') && (
                    <div className="hidden sm:block w-px h-6 bg-slate-200/60 dark:bg-slate-600" />
                )}

            {/* Filter Button */}
            {hasFilters &&
                !hiddenControls.includes('filter') &&
                onFilterToggle && (
                    <div className="relative">
                        <button
                            type="button"
                            onClick={onFilterToggle}
                            aria-label={t('common.filters', 'Filters')}
                            className={clsx(
                                'inline-flex items-center justify-center',
                                'rounded-lg cursor-pointer',
                                'transition-all duration-200',
                                'border-2',
                                'active:scale-95',
                                activeFilterCount > 0 || isFilterOpen
                                    ? [
                                          'w-9 h-9',
                                          'bg-primary-50 dark:bg-slate-700',
                                          'border-primary-300 dark:border-primary-700',
                                          'text-primary-600 dark:text-primary-400',
                                          'shadow-xs shadow-primary-500/10',
                                      ]
                                    : [
                                          'w-9 h-9',
                                          'bg-white dark:bg-slate-800',
                                          'border-slate-200 dark:border-slate-700',
                                          'text-slate-500 dark:text-slate-400',
                                          'hover:border-slate-300 dark:hover:border-slate-600',
                                          'hover:text-slate-700 dark:hover:text-slate-300',
                                          'hover:bg-slate-50 dark:hover:bg-slate-800/80',
                                      ]
                            )}
                        >
                            <SlidersHorizontal className="w-4 h-4" />
                        </button>
                        {activeFilterCount > 0 && (
                            <span
                                className={clsx(
                                    'absolute -top-1.5 -right-1.5',
                                    'inline-flex items-center justify-center',
                                    'min-w-4.5 h-4.5 px-1 rounded-full',
                                    'text-[10px] font-bold',
                                    'bg-primary-600 dark:bg-primary-500 text-white',
                                    'ring-2 ring-white dark:ring-slate-900',
                                    'shadow-xs pointer-events-none'
                                )}
                            >
                                {activeFilterCount}
                            </span>
                        )}
                    </div>
                )}

            {/* Action Buttons */}
            {actions.map((action) =>
                action.render ? (
                    <React.Fragment key={action.key}>
                        {action.render()}
                    </React.Fragment>
                ) : (
                    <Button
                        title={action?.label || ''}
                        key={action.key}
                        variant={action.variant ?? 'primary'}
                        onClick={action.onClick}
                        disabled={action.disabled || action.loading}
                        loading={action.loading}
                        icon={!action.loading ? action.icon : undefined}
                        aria-label={action.label}
                        className={clsx(
                            'rounded-lg',
                            'transition-all duration-200',
                            'border-2',
                            'disabled:opacity-50 disabled:cursor-not-allowed',
                            action.hideOnMobile && 'hidden sm:inline-flex',
                            action.iconOnly !== false
                                ? 'w-9 h-9 p-0 justify-center'
                                : 'h-9 px-3 gap-1.5',
                            action.variant === 'primary'
                                ? [
                                      'bg-primary-600 hover:bg-primary-700',
                                      'dark:bg-primary-500 dark:hover:bg-primary-600',
                                      'border-primary-600 dark:border-primary-500',
                                      'text-white',
                                      'shadow-md shadow-primary-500/25 hover:shadow-lg hover:shadow-primary-500/30',
                                  ]
                                : action.variant === 'secondary'
                                  ? [
                                        'bg-secondary-50 hover:bg-secondary-100',
                                        'dark:bg-slate-700 dark:hover:bg-slate-600',
                                        'border-secondary-200 dark:border-secondary-800',
                                        'text-secondary-700 dark:text-secondary-400',
                                    ]
                                  : [
                                        '!bg-white dark:!bg-slate-800',
                                        'border-slate-200 dark:border-slate-700',
                                        '!text-slate-600 dark:!text-slate-400',
                                        'hover:border-slate-300 dark:hover:border-slate-600',
                                        'hover:!text-slate-700 dark:hover:!text-slate-300',
                                        'hover:!bg-slate-50 dark:hover:!bg-slate-800/80',
                                    ]
                        )}
                    >
                        {action.iconOnly === false && (
                            <span className="text-sm font-semibold">
                                {action.label}
                            </span>
                        )}
                    </Button>
                )
            )}
        </div>
    )
}
