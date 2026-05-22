/**
 * ListingHeader - Unified header component for all listing pages
 *
 * Features:
 * - Title + subtitle with optional icon
 * - Action buttons
 * - Search input with debounce
 * - Sort dropdown
 * - Filters (inline panel OR sidebar mode)
 * - Optional tabs for status filtering
 *
 * Architecture: Single component for all listing pages
 * - Applications page uses sidebar filters
 * - Finance pages can use inline filters
 */
import React, { useState, useCallback, useMemo, useEffect } from 'react'
import { clsx } from 'clsx'
import {
    ChevronRight,
    X,
    Check,
    RotateCcw,
    SlidersHorizontal,
    Filter,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Button, IconButton } from './Button'
import { SlidePanel } from './SlidePanel'
import { DatePicker, Select } from './form-inputs'
import { ListingToolbar } from './ListingToolbar'
import type { ToolbarAction } from './ListingToolbar'
import type { FilterField, FilterOption } from './FilterPanel'
import { Tabs } from './Tabs'

// Re-export ListingToolbar for standalone use in custom headers
export { ListingToolbar }
export type { ToolbarAction }

// Re-export filter types from FilterPanel for convenience
export type { FilterField, FilterOption }

/**
 * Action button configuration
 */
export interface ListingAction {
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
 * Tab configuration
 */
export interface TabOption {
    id: string
    label: string
    count?: number
}

/** A group of tabs rendered as one row/segment. Multiple groups appear side-by-side separated by dividers. */
export interface TabGroup {
    /** Unique key for this tab group */
    key: string
    /** Label shown before the tabs (e.g., "Approval:", "Payment:") */
    label?: string
    tabs: TabOption[]
    activeTab: string
    onTabChange: (tab: string) => void
    /** Max visible tabs before overflow menu (default: 5) */
    maxVisibleTabs?: number
}

/**
 * ListingHeader props
 */
export interface ListingHeaderProps {
    // Title section
    title: string
    subtitle?: string
    icon?: LucideIcon
    iconGradient?: string
    iconShadow?: string
    /**
     * Header variant style
     * - 'default': Standard header with icon and title
     * - 'premium': Gradient header with decorative geometric shapes (like KnowledgeHub)
     */
    variant?: 'default' | 'premium'
    /** Gradient colors for premium variant (default: primary gradient) */
    premiumGradient?: string
    /**
     * Custom header render prop - receives toolbar element to place inside custom header
     * Example: customHeader={(toolbar) => <div className="gradient-header">{titleSection}{toolbar}</div>}
     */
    customHeader?: (toolbar: React.ReactNode) => React.ReactNode

    // Action buttons (top right)
    actions?: ListingAction[]

    // Search
    searchValue?: string
    onSearchChange?: (value: string) => void
    onSearchSubmit?: () => void
    searchPlaceholder?: string

    // Sort
    sortOptions?: SortOption[]
    sortValue?: string
    onSortChange?: (value: string) => void

    // Filters
    filters?: FilterField[]
    filterValues?: Record<string, string>
    onFilterChange?: (id: string, value: string) => void
    onFilterClear?: () => void
    onFilterApply?: () => void
    /** 'sidebar' = slide panel, 'inline' = expandable panel below toolbar */
    filterMode?: 'sidebar' | 'inline'
    /** External filter sidebar state control */
    filterOpen?: boolean
    onFilterOpenChange?: (open: boolean) => void

    /**
     * Controls to hide from the toolbar.
     * Use this instead of individual boolean flags for cleaner API.
     * @example hiddenControls={['filter']} - hides filter button
     * @example hiddenControls={['search', 'filter']} - hides both
     * @example hiddenControls={['title']} - hides title section (use with custom header)
     */
    hiddenControls?: Array<'search' | 'filter' | 'sort' | 'title'>

    /**
     * Tab groups for filtering. Each group is an independent filter dimension.
     * Multiple groups render side-by-side separated by dividers.
     */
    tabGroups?: TabGroup[]

    /**
     * Render custom filter sections inside the sidebar filter panel.
     * Receives local sidebar values and change handler for apply-on-click behavior.
     */
    renderCustomFilters?: (
        localValues: Record<string, string>,
        onLocalChange: (id: string, value: string) => void
    ) => React.ReactNode

    // Class names
    className?: string
}

/**
 * Premium Filter Field Input Component
 * Uses Select for select fields for consistent styling
 */
interface FilterFieldInputProps {
    field: FilterField
    value: string
    fromValue?: string
    toValue?: string
    onChange: (id: string, value: string) => void
    isActive: boolean
    compact?: boolean
}

const FilterFieldInput: React.FC<FilterFieldInputProps> = ({
    field,
    value,
    fromValue,
    toValue,
    onChange,
    isActive,
    compact,
}) => {
    const { t } = useTranslation()

    const selectOptions = useMemo(
        () =>
            (field.options || []).map((opt) => ({
                value: opt.value,
                label: opt.label,
            })),
        [field.options]
    )

    const baseInputClasses = clsx(
        'w-full rounded-lg',
        compact ? 'h-10 px-3' : 'h-11 px-4',
        'bg-white dark:bg-slate-800',
        'border-2 transition-all duration-200',
        'text-sm text-slate-900 dark:text-slate-100',
        'placeholder:text-slate-400 dark:placeholder:text-slate-500',
        'focus:outline-hidden focus:ring-0',
        isActive
            ? 'border-primary-500 dark:border-primary-400'
            : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 focus:border-primary-500 dark:focus:border-primary-400'
    )

    switch (field.type) {
        case 'select':
            return (
                <Select
                    value={value}
                    onChange={(val) => onChange(field.id, val as string)}
                    options={selectOptions}
                    placeholder={
                        field.placeholder ||
                        t('common.selectOption', 'Select option')
                    }
                    size={compact ? 'sm' : 'md'}
                    clearable
                    searchable={field.options && field.options.length > 6}
                />
            )

        case 'date':
            return (
                <DatePicker
                    value={null}
                    onChange={() => {}}
                    stringValue={value}
                    onStringChange={(val) => onChange(field.id, val)}
                    placeholder={
                        field.placeholder ||
                        t('calendar.selectDate', 'Select date')
                    }
                    size={compact ? 'sm' : 'md'}
                />
            )

        case 'dateRange':
            return (
                <div
                    className={
                        compact ? 'flex gap-2 items-center' : 'space-y-3'
                    }
                >
                    {/* From Date */}
                    <div className={compact ? 'flex-1' : ''}>
                        {!compact && (
                            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wide">
                                {field.fromLabel || t('common.from')}
                            </label>
                        )}
                        <DatePicker
                            value={null}
                            onChange={() => {}}
                            stringValue={fromValue || ''}
                            onStringChange={(val) =>
                                onChange(`${field.id}From`, val)
                            }
                            placeholder={t('calendar.fromDate', 'From date')}
                            size={compact ? 'sm' : 'md'}
                        />
                    </div>
                    {compact && (
                        <span className="text-slate-400 dark:text-slate-500 shrink-0">
                            –
                        </span>
                    )}
                    {/* To Date */}
                    <div className={compact ? 'flex-1' : ''}>
                        {!compact && (
                            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wide">
                                {field.toLabel || t('common.to')}
                            </label>
                        )}
                        <DatePicker
                            value={null}
                            onChange={() => {}}
                            stringValue={toValue || ''}
                            onStringChange={(val) =>
                                onChange(`${field.id}To`, val)
                            }
                            placeholder={t('calendar.toDate', 'To date')}
                            size={compact ? 'sm' : 'md'}
                        />
                    </div>
                </div>
            )

        case 'number':
            return (
                <input
                    type="number"
                    step="any"
                    value={value}
                    onChange={(e) => onChange(field.id, e.target.value)}
                    placeholder={
                        field.placeholder ||
                        t('common.enterValue', 'Enter value...')
                    }
                    className={baseInputClasses}
                />
            )

        case 'text':
        default:
            return (
                <input
                    type="text"
                    value={value}
                    onChange={(e) => onChange(field.id, e.target.value)}
                    placeholder={
                        field.placeholder ||
                        t('common.enterValue', 'Enter value...')
                    }
                    className={baseInputClasses}
                />
            )
    }
}

/**
 * Inline Filter Panel - Expandable panel below toolbar
 */
const InlineFilterPanel: React.FC<{
    isOpen: boolean
    filters: FilterField[]
    values: Record<string, string>
    onChange: (id: string, value: string) => void
    onClear: () => void
    onApply?: () => void
}> = ({ isOpen, filters, values, onChange, onClear, onApply }) => {
    const { t } = useTranslation()

    if (!isOpen) return null

    const activeCount = Object.values(values).filter(Boolean).length

    const isFieldActive = (field: FilterField): boolean => {
        if (field.type === 'dateRange') {
            return !!(values[`${field.id}From`] || values[`${field.id}To`])
        }
        return !!values[field.id]
    }

    return (
        <div
            className={clsx(
                'px-4 py-4',
                'bg-linear-to-b from-slate-50/80 to-white dark:from-slate-800/50 dark:to-slate-900/30',
                'border-t border-slate-200/80 dark:border-slate-700/50',
                'animate-fade-in'
            )}
        >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {filters.map((field) => (
                    <div key={field.id}>
                        <label className="block text-label text-slate-500 dark:text-slate-400 mb-1.5">
                            {field.label}
                        </label>
                        <FilterFieldInput
                            field={field}
                            value={values[field.id] || ''}
                            fromValue={values[`${field.id}From`]}
                            toValue={values[`${field.id}To`]}
                            onChange={onChange}
                            isActive={isFieldActive(field)}
                            compact
                        />
                    </div>
                ))}
            </div>

            {/* Actions row */}
            <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-slate-700/40 flex items-center justify-between">
                {activeCount > 0 && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onClear}
                        icon={<X className="w-4 h-4" />}
                        className={clsx(
                            'text-slate-500 dark:text-slate-400',
                            'hover:text-slate-700 dark:hover:text-slate-300'
                        )}
                    >
                        {t('common.clearAllFilters', 'Clear all filters')}
                    </Button>
                )}
                {onApply && (
                    <Button size="sm" onClick={onApply}>
                        {t('common.applyFilters', 'Apply Filters')}
                    </Button>
                )}
            </div>
        </div>
    )
}

/**
 * FilterGroup - Collapsible group for organizing filters
 */
const FilterGroup: React.FC<{
    title: string
    children: React.ReactNode
    isCollapsible?: boolean
    defaultExpanded?: boolean
    hasActiveFields?: boolean
}> = ({
    title,
    children,
    isCollapsible = true,
    defaultExpanded = true,
    hasActiveFields = false,
}) => {
    const [isExpanded, setIsExpanded] = useState(defaultExpanded)

    // If no title, just render children without wrapper
    if (!title) {
        return <>{children}</>
    }

    return (
        <div className="space-y-3">
            {/* Group Header */}
            <button
                type="button"
                onClick={() => isCollapsible && setIsExpanded(!isExpanded)}
                disabled={!isCollapsible}
                className={clsx(
                    'w-full flex items-center gap-2 py-1.5',
                    isCollapsible && 'cursor-pointer hover:opacity-80',
                    !isCollapsible && 'cursor-default'
                )}
            >
                {isCollapsible && (
                    <div
                        className={clsx(
                            'w-5 h-5 rounded flex items-center justify-center',
                            'bg-slate-100 dark:bg-slate-700',
                            'transition-transform duration-200',
                            isExpanded && 'rotate-90'
                        )}
                    >
                        <ChevronRight className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                    </div>
                )}
                <span
                    className={clsx(
                        'text-xs font-bold uppercase tracking-wider',
                        hasActiveFields
                            ? 'text-primary-600 dark:text-primary-400'
                            : 'text-slate-500 dark:text-slate-400'
                    )}
                >
                    {title}
                </span>
                {hasActiveFields && (
                    <div className="w-1.5 h-1.5 rounded-full bg-primary-500 dark:bg-primary-400" />
                )}
                <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700 ml-2" />
            </button>

            {/* Group Content */}
            {isExpanded && <div className="animate-fade-in">{children}</div>}
        </div>
    )
}

/**
 * Sidebar Filter Panel - Premium slide-in panel from right
 * Uses local state for edits, only applies on button click
 * Design: Refined Swiss fintech aesthetic
 */
export const SidebarFilterPanel: React.FC<{
    isOpen: boolean
    onClose: () => void
    filters: FilterField[]
    values: Record<string, string>
    onChange: (id: string, value: string) => void
    onClear: () => void
    onApply?: () => void
    renderCustomFilters?: (
        localValues: Record<string, string>,
        onLocalChange: (id: string, value: string) => void
    ) => React.ReactNode
}> = ({
    isOpen,
    onClose,
    filters,
    values,
    onChange,
    onClear,
    onApply,
    renderCustomFilters,
}) => {
    const { t } = useTranslation()

    // Local state for editing - only synced on Apply/Clear
    const [localValues, setLocalValues] =
        useState<Record<string, string>>(values)

    // Sync local values only when the panel opens (not on external value changes
    // while open — that would reset the user's in-progress edits and cause
    // Apply to detect no changes, preventing the API call).
    useEffect(() => {
        if (isOpen) {
            setLocalValues(values)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen])

    const activeCount = Object.values(localValues).filter(Boolean).length

    const isFieldActive = (field: FilterField): boolean => {
        if (field.type === 'dateRange') {
            return !!(
                localValues[`${field.id}From`] || localValues[`${field.id}To`]
            )
        }
        return !!localValues[field.id]
    }

    const handleLocalChange = useCallback((id: string, value: string) => {
        setLocalValues((prev) => ({ ...prev, [id]: value }))
    }, [])

    const clearField = useCallback((field: FilterField) => {
        if (field.type === 'dateRange') {
            setLocalValues((prev) => ({
                ...prev,
                [`${field.id}From`]: '',
                [`${field.id}To`]: '',
            }))
        } else {
            setLocalValues((prev) => ({ ...prev, [field.id]: '' }))
        }
    }, [])

    const handleApply = () => {
        // Only sync keys the user has interacted with (localValues). Iterating
        // over parent `values` keys would call onChange('', '') for any key added
        // to the parent while the panel was open that the user never touched.
        Object.keys(localValues).forEach((id) => {
            const localVal = localValues[id] ?? ''
            const parentVal = values[id] ?? ''
            if (localVal !== parentVal) {
                onChange(id, localVal)
            }
        })
        onApply?.()
        onClose()
    }

    const handleClear = () => {
        // Clear local state
        setLocalValues({})
        // Clear parent state
        onClear()
        onClose()
    }

    // Memoized filter grouping — avoids recomputing the reduce on every render
    const { groupedFilters, groupNames, hasGroups } = useMemo(() => {
        const grouped: Record<string, FilterField[]> = {}
        filters.forEach((field) => {
            const groupName = field.group || ''
            if (!grouped[groupName]) grouped[groupName] = []
            grouped[groupName].push(field)
        })
        const names = Object.keys(grouped)
        return {
            groupedFilters: grouped,
            groupNames: names,
            hasGroups: names.some((g) => g !== ''),
        }
    }, [filters])

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={t('common.filters', 'Filters')}
            subtitle={
                activeCount > 0
                    ? `${activeCount} ${t('common.filtersActive', 'filters active')}`
                    : t('common.noFiltersApplied', 'No filters applied')
            }
            headerIcon={<SlidersHorizontal className="w-4 h-4" />}
            size="md"
            footer={
                <div className="flex items-center gap-3">
                    <Button
                        variant="outline"
                        onClick={handleClear}
                        disabled={activeCount === 0}
                        icon={<RotateCcw className="w-4 h-4" />}
                        className={clsx(
                            'flex-1 h-12 rounded-xl',
                            'border-2',
                            activeCount === 0
                                ? 'border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500'
                                : 'border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-slate-400 dark:hover:border-slate-500'
                        )}
                    >
                        {t('common.clearAll', 'Clear All')}
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleApply}
                        icon={<Check className="w-4 h-4" />}
                        className={clsx(
                            'flex-1 h-12 rounded-xl',
                            'shadow-lg shadow-primary-500-25',
                            'hover:shadow-xl hover:shadow-primary-500-30',
                            'active:scale-[0.98]'
                        )}
                    >
                        {t('common.applyFilters', 'Apply Filters')}
                    </Button>
                </div>
            }
        >
            {/* Quick Stats Bar */}
            {activeCount > 0 && (
                <div
                    className={clsx(
                        'mx-5 mt-4 px-4 py-3 rounded-xl',
                        'bg-linear-to-r from-primary-50 to-primary-100-50',
                        'dark:from-slate-700 dark:to-slate-800',
                        'border border-primary-200-60 dark:border-slate-600',
                        'flex items-center justify-between'
                    )}
                >
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-primary-500 dark:bg-primary-400 animate-pulse" />
                        <span className="text-sm font-semibold text-primary-700 dark:text-primary-300">
                            {activeCount}{' '}
                            {activeCount === 1
                                ? t('common.filterActive', 'filter active')
                                : t('common.filtersActive', 'filters active')}
                        </span>
                    </div>
                    <Button
                        variant="link"
                        size="xs"
                        onClick={handleClear}
                        className={clsx(
                            'text-xs font-semibold uppercase tracking-wide',
                            'text-primary-600 dark:text-primary-400',
                            'hover:text-primary-800 dark:hover:text-primary-200'
                        )}
                    >
                        {t('common.clearAll', 'Clear All')}
                    </Button>
                </div>
            )}

            {/* Filter Fields - Grouped Layout */}
            <div className="p-4 space-y-4">
                {groupNames.map((groupName, groupIndex) => {
                    const groupFields = groupedFilters[groupName]
                    const isGrouped = groupName !== ''

                    // Check if any field in this group is active
                    const groupHasActiveFields = groupFields.some((f) =>
                        isFieldActive(f)
                    )

                    return (
                        <FilterGroup
                            key={groupName || 'default'}
                            title={groupName}
                            isCollapsible={isGrouped && hasGroups}
                            defaultExpanded={
                                groupIndex === 0 || groupHasActiveFields
                            }
                            hasActiveFields={groupHasActiveFields}
                        >
                            <div className="space-y-3">
                                {groupFields.map((field, index) => {
                                    const isActive = isFieldActive(field)
                                    const isDateRange =
                                        field.type === 'dateRange'

                                    return (
                                        <div
                                            key={field.id}
                                            className={clsx(
                                                'rounded-xl transition-all duration-200 overflow-hidden',
                                                'animate-fade-in',
                                                isActive
                                                    ? [
                                                          'bg-linear-to-r from-primary-50-80 to-primary-25-40 dark:from-slate-700 dark:to-slate-800',
                                                          'ring-1 ring-primary-200-60 dark:ring-slate-600',
                                                      ]
                                                    : [
                                                          'bg-slate-50/50 dark:bg-slate-800/30',
                                                          'hover:bg-slate-100/50 dark:hover:bg-slate-700/30',
                                                      ]
                                            )}
                                            style={{
                                                animationDelay: `${index * 40}ms`,
                                            }}
                                        >
                                            {/* Compact Key-Value Row */}
                                            <div
                                                className={clsx(
                                                    'flex items-center gap-3 px-3 py-2.5',
                                                    isDateRange &&
                                                        'flex-col items-stretch'
                                                )}
                                            >
                                                {/* Label (Key) */}
                                                <div
                                                    className={clsx(
                                                        'flex items-center gap-2 shrink-0',
                                                        isDateRange
                                                            ? 'justify-between w-full'
                                                            : 'min-w-25'
                                                    )}
                                                >
                                                    <div className="flex items-center gap-2">
                                                        {/* Active indicator dot - subtle */}
                                                        <div
                                                            className={clsx(
                                                                'w-1.5 h-1.5 rounded-full transition-all duration-200',
                                                                isActive
                                                                    ? 'bg-primary-500 dark:bg-primary-400'
                                                                    : 'bg-slate-300 dark:bg-slate-600'
                                                            )}
                                                        />
                                                        <label
                                                            className={clsx(
                                                                'text-xs font-semibold uppercase tracking-wide transition-colors duration-150',
                                                                isActive
                                                                    ? 'text-primary-700 dark:text-primary-300'
                                                                    : 'text-slate-500 dark:text-slate-400'
                                                            )}
                                                        >
                                                            {field.label}
                                                        </label>
                                                    </div>

                                                    {/* Clear button for date range - in header */}
                                                    {isDateRange &&
                                                        isActive && (
                                                            <IconButton
                                                                variant="ghost"
                                                                size="xs"
                                                                onClick={() =>
                                                                    clearField(
                                                                        field
                                                                    )
                                                                }
                                                                className={clsx(
                                                                    'w-6 h-6 rounded-md',
                                                                    'text-primary-500 dark:text-primary-400',
                                                                    'hover:bg-primary-100 dark:hover:bg-slate-600'
                                                                )}
                                                                title={t(
                                                                    'common.clearFilter',
                                                                    'Clear filter'
                                                                )}
                                                                aria-label={t(
                                                                    'common.clearFilter',
                                                                    'Clear filter'
                                                                )}
                                                                icon={
                                                                    <X className="w-3 h-3" />
                                                                }
                                                            />
                                                        )}
                                                </div>

                                                {/* Input (Value) - Flex grow */}
                                                <div
                                                    className={clsx(
                                                        'flex items-center gap-2',
                                                        isDateRange
                                                            ? 'w-full'
                                                            : 'flex-1 min-w-0'
                                                    )}
                                                >
                                                    <div className="flex-1 min-w-0">
                                                        <FilterFieldInput
                                                            field={field}
                                                            value={
                                                                localValues[
                                                                    field.id
                                                                ] || ''
                                                            }
                                                            fromValue={
                                                                localValues[
                                                                    `${field.id}From`
                                                                ]
                                                            }
                                                            toValue={
                                                                localValues[
                                                                    `${field.id}To`
                                                                ]
                                                            }
                                                            onChange={
                                                                handleLocalChange
                                                            }
                                                            isActive={isActive}
                                                            compact
                                                        />
                                                    </div>

                                                    {/* Clear button for non-date-range - inline */}
                                                    {!isDateRange &&
                                                        isActive && (
                                                            <IconButton
                                                                variant="ghost"
                                                                size="xs"
                                                                onClick={() =>
                                                                    clearField(
                                                                        field
                                                                    )
                                                                }
                                                                className={clsx(
                                                                    'w-6 h-6 rounded-md shrink-0',
                                                                    'text-primary-500 dark:text-primary-400',
                                                                    'hover:bg-primary-100 dark:hover:bg-slate-600'
                                                                )}
                                                                title={t(
                                                                    'common.clearFilter',
                                                                    'Clear filter'
                                                                )}
                                                                aria-label={t(
                                                                    'common.clearFilter',
                                                                    'Clear filter'
                                                                )}
                                                                icon={
                                                                    <X className="w-3 h-3" />
                                                                }
                                                            />
                                                        )}
                                                </div>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </FilterGroup>
                    )
                })}

                {/* Custom Filter Sections */}
                {renderCustomFilters?.(localValues, handleLocalChange)}

                {/* Empty State */}
                {filters.length === 0 && !renderCustomFilters && (
                    <div className="text-center py-16">
                        <div
                            className={clsx(
                                'w-20 h-20 mx-auto mb-5 rounded-2xl',
                                'bg-linear-to-br from-slate-100 to-slate-50',
                                'dark:from-slate-800 dark:to-slate-800/50',
                                'flex items-center justify-center',
                                'shadow-inner'
                            )}
                        >
                            <Filter
                                className="w-10 h-10 text-slate-300 dark:text-slate-600"
                                strokeWidth={1.5}
                            />
                        </div>
                        <h4 className="text-base font-semibold text-slate-600 dark:text-slate-400 mb-1">
                            {t(
                                'common.noFiltersAvailable',
                                'No filters available'
                            )}
                        </h4>
                        <p className="text-sm text-slate-400 dark:text-slate-500">
                            {t(
                                'common.noFiltersDesc',
                                'Filters will appear here when available'
                            )}
                        </p>
                    </div>
                )}
            </div>
        </SlidePanel>
    )
}

/**
 * ListingHeader Component
 *
 * A unified, reusable header for all listing pages with:
 * - Title + subtitle with optional icon
 * - Action buttons (via ListingToolbar)
 * - Search input (via ListingToolbar)
 * - Sort dropdown (via ListingToolbar)
 * - Filter panel (inline or sidebar)
 * - Optional tabs
 */

// Stable empty defaults — prevents new array/object instances on every render
const EMPTY_ACTIONS: ListingAction[] = []
const EMPTY_SORT_OPTIONS: SortOption[] = []
const EMPTY_FILTERS: FilterField[] = []
const EMPTY_FILTER_VALUES: Record<string, string> = {}
const EMPTY_HIDDEN_CONTROLS: Array<'search' | 'filter' | 'sort' | 'title'> = []
const EMPTY_TAB_GROUPS: TabGroup[] = []

export const ListingHeader: React.FC<ListingHeaderProps> = ({
    title,
    subtitle,
    icon: Icon,
    iconGradient = 'from-primary-500 via-primary-600 to-primary-700',
    iconShadow = 'shadow-slate-500/25 dark:shadow-slate-700',
    variant = 'default',
    premiumGradient = 'from-primary-600 via-primary-700 to-primary-800 dark:from-primary-800 dark:via-primary-900 dark:to-slate-900',
    customHeader,
    actions = EMPTY_ACTIONS,
    searchValue = '',
    onSearchChange,
    onSearchSubmit: _onSearchSubmit,
    searchPlaceholder,
    sortOptions = EMPTY_SORT_OPTIONS,
    sortValue,
    onSortChange,
    filters = EMPTY_FILTERS,
    filterValues = EMPTY_FILTER_VALUES,
    onFilterChange,
    onFilterClear,
    onFilterApply,
    filterMode = 'sidebar',
    filterOpen,
    onFilterOpenChange,
    hiddenControls = EMPTY_HIDDEN_CONTROLS,
    tabGroups,
    renderCustomFilters,
    className,
}) => {
    const [internalFilterOpen, setInternalFilterOpen] = useState(false)

    // Use external control if provided, otherwise use internal state
    const isFilterOpen =
        filterOpen !== undefined ? filterOpen : internalFilterOpen

    // Stable setter — avoids re-creating callbacks that depend on setIsFilterOpen
    const setIsFilterOpen = useCallback(
        (open: boolean) => {
            if (onFilterOpenChange) {
                onFilterOpenChange(open)
            } else {
                setInternalFilterOpen(open)
            }
        },
        [onFilterOpenChange]
    )

    const handleFilterChange = useCallback(
        (id: string, value: string) => {
            onFilterChange?.(id, value)
        },
        [onFilterChange]
    )

    const handleFilterClear = useCallback(() => {
        onFilterClear?.()
    }, [onFilterClear])

    const activeFilterCount = useMemo(
        () => Object.values(filterValues).filter(Boolean).length,
        [filterValues]
    )

    const hasFilters = filters.length > 0

    // Flatten nullish tabGroups to stable empty array
    const resolvedTabGroups = tabGroups ?? EMPTY_TAB_GROUPS

    const isMultiGroup = resolvedTabGroups.length > 1

    // Reusable tab groups renderer - stacks vertically for multi-group, inline for single
    const renderTabGroups = useCallback(() => {
        if (resolvedTabGroups.length === 0) return null

        if (!isMultiGroup) {
            const group = resolvedTabGroups[0]
            return (
                <Tabs
                    tabs={group.tabs.map((t) => ({
                        id: t.id,
                        label: t.label,
                        badge: t.count,
                    }))}
                    activeTab={group.activeTab}
                    onChange={group.onTabChange}
                    variant="boxed"
                    size="sm"
                    maxVisibleTabs={group.maxVisibleTabs ?? 5}
                    enableOverflowMenu
                />
            )
        }

        return (
            <div className="flex flex-col gap-1.5">
                {resolvedTabGroups.map((group) => (
                    <div key={group.key} className="flex items-center gap-2.5">
                        {group.label && (
                            <span className="text-2xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 font-body shrink-0">
                                {group.label}
                            </span>
                        )}
                        <Tabs
                            tabs={group.tabs.map((t) => ({
                                id: t.id,
                                label: t.label,
                                badge: t.count,
                            }))}
                            activeTab={group.activeTab}
                            onChange={group.onTabChange}
                            variant="boxed"
                            size="sm"
                            maxVisibleTabs={group.maxVisibleTabs ?? 5}
                            enableOverflowMenu
                        />
                    </div>
                ))}
            </div>
        )
    }, [resolvedTabGroups, isMultiGroup])

    const handleFilterToggle = useCallback(
        () => setIsFilterOpen(!isFilterOpen),
        [setIsFilterOpen, isFilterOpen]
    )

    const handleCloseSidebar = useCallback(
        () => setIsFilterOpen(false),
        [setIsFilterOpen]
    )

    // Build toolbar element using ListingToolbar component
    const toolbarElement = (
        <ListingToolbar
            searchValue={searchValue}
            onSearchChange={onSearchChange}
            searchPlaceholder={searchPlaceholder}
            sortOptions={sortOptions}
            sortValue={sortValue}
            onSortChange={onSortChange}
            hasFilters={hasFilters}
            activeFilterCount={activeFilterCount}
            isFilterOpen={isFilterOpen}
            onFilterToggle={handleFilterToggle}
            actions={actions}
            hiddenControls={hiddenControls.filter(
                (c): c is 'search' | 'filter' | 'sort' => c !== 'title'
            )}
        />
    )

    // Pre-built filter panels — defined once and reused across all three render branches
    const inlineFilterPanel =
        hasFilters && filterMode === 'inline' ? (
            <InlineFilterPanel
                isOpen={isFilterOpen}
                filters={filters}
                values={filterValues}
                onChange={handleFilterChange}
                onClear={handleFilterClear}
                onApply={onFilterApply}
            />
        ) : null

    const sidebarFilterPanel =
        (hasFilters || renderCustomFilters) && filterMode === 'sidebar' ? (
            <SidebarFilterPanel
                isOpen={isFilterOpen}
                onClose={handleCloseSidebar}
                filters={filters}
                values={filterValues}
                onChange={handleFilterChange}
                onClear={handleFilterClear}
                onApply={onFilterApply}
                renderCustomFilters={renderCustomFilters}
            />
        ) : null

    // If customHeader is provided, render it with the toolbar
    if (customHeader) {
        return (
            <>
                {customHeader(toolbarElement)}

                <div className={clsx('space-y-3', className)}>
                    {/* Tab Groups */}
                    {renderTabGroups()}

                    {/* Inline Filter Panel (when filterMode='inline') */}
                    {inlineFilterPanel}
                </div>

                {/* Sidebar Filter Panel (when filterMode='sidebar') */}
                {sidebarFilterPanel}
            </>
        )
    }

    // Premium variant: Gradient header with geometric shapes
    if (variant === 'premium') {
        return (
            <>
                <div className={clsx('space-y-3', className)}>
                    {/* Premium Header with Gradient */}
                    <div
                        className={clsx(
                            'relative overflow-hidden rounded-2xl p-6 shadow-lg',
                            `bg-linear-to-br ${premiumGradient}`
                        )}
                    >
                        {/* Decorative geometric background pattern */}
                        <div className="absolute inset-0 opacity-10">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-white rounded-full -translate-y-1/2 translate-x-1/2" />
                            <div className="absolute bottom-0 left-0 w-48 h-48 bg-white rounded-full translate-y-1/2 -translate-x-1/2" />
                        </div>

                        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                            {/* Title Section */}
                            {!hiddenControls.includes('title') && (
                                <div className="flex items-center gap-4">
                                    {Icon && (
                                        <div className="p-3 bg-white/10 backdrop-blur-xs rounded-xl ring-1 ring-white/20">
                                            <Icon className="w-8 h-8 text-white" />
                                        </div>
                                    )}
                                    <div>
                                        <h1 className="text-2xl md:text-3xl font-bold text-white font-display">
                                            {title}
                                        </h1>
                                        {subtitle && (
                                            <p className="text-white/80 mt-1">
                                                {subtitle}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Toolbar */}
                            <div className="flex items-center gap-2">
                                {toolbarElement}
                            </div>
                        </div>
                    </div>

                    {/* Tab Groups */}
                    {renderTabGroups()}

                    {/* Inline Filter Panel */}
                    {inlineFilterPanel}
                </div>

                {/* Sidebar Filter Panel */}
                {sidebarFilterPanel}
            </>
        )
    }

    // Default layout: Title section + Toolbar
    return (
        <>
            <div className={clsx('space-y-3', className)}>
                {/* Main Header Row */}
                <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                    {/* Title Section - Enhanced visual hierarchy */}
                    {!hiddenControls.includes('title') && (
                        <div className="flex items-center gap-3 min-w-0 shrink-0">
                            {/* Icon with gradient background, glow and subtle animation */}
                            {Icon && (
                                <div className="relative group">
                                    <div
                                        className={clsx(
                                            'w-10 h-10 rounded-xl flex items-center justify-center',
                                            `bg-linear-to-br ${iconGradient}`,
                                            `shadow-lg ${iconShadow}`,
                                            'ring-1 ring-white/20',
                                            'transition-transform duration-300 group-hover:scale-105'
                                        )}
                                    >
                                        <Icon
                                            className="w-5 h-5 text-white"
                                            strokeWidth={1.75}
                                        />
                                    </div>
                                    {/* Subtle glow effect */}
                                    <div
                                        className={clsx(
                                            'absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100',
                                            'bg-linear-to-br from-primary-400/20 to-primary-600/20',
                                            'blur-xl transition-opacity duration-300',
                                            '-z-10'
                                        )}
                                    />
                                </div>
                            )}

                            {/* Title and subtitle with improved typography */}
                            <div className="min-w-0">
                                <h1
                                    className={clsx(
                                        'text-xl font-bold tracking-tight',
                                        'text-slate-900 dark:text-white'
                                    )}
                                >
                                    {title}
                                </h1>
                                {subtitle && (
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
                                        {subtitle}
                                    </p>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Spacer for lg+ screens */}
                    <div className="hidden lg:block flex-1" />

                    {/* Toolbar - uses ListingToolbar component */}
                    {toolbarElement}
                </div>

                {/* Tab Groups */}
                {renderTabGroups()}

                {/* Inline Filter Panel (when filterMode='inline') */}
                {inlineFilterPanel}
            </div>

            {/* Sidebar Filter Panel (when filterMode='sidebar') */}
            {sidebarFilterPanel}
        </>
    )
}

export default ListingHeader
