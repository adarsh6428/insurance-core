/**
 * InlineSelectionField - Reusable inline selection component
 *
 * Features:
 * - Grid of cards when no selection, chips when selected
 * - Highlighted selected badge(s) at top with clear button
 * - Support for icons and colors per option
 * - Option grouping with headers
 * - Single-select and multi-select modes
 * - Customizable detail fields shown after selection (via children or render prop)
 * - Loading state
 * - Error display
 *
 * Used in: SaveReceipt, SaveRefund, SavePayout, PurposeSelector, InstrumentSection, PaymentStep
 */
import React, { useMemo, useRef, useState, useEffect, useCallback } from 'react'
import {
    CheckCircle2,
    AlertCircle,
    X,
    Check,
    ChevronLeft,
    ChevronRight,
    Shield,
    Crown,
    type LucideIcon,
} from 'lucide-react'
import { clsx } from 'clsx'
import { SectionLoader } from '@/components/ui'
import { useFieldRegistry } from '@/context/FormProgressContext'
import type { EntityColorConfig } from '@/constants/entityColors'

export interface SelectionOption {
    value: string
    label: string
    description?: string
    /** Optional metadata for filtering/grouping */
    metadata?: Record<string, unknown>
    /** Optional badge text (e.g., "Popular", "Best Value") shown next to pill */
    badge?: string
}

export interface OptionGroup {
    /** Unique key for the group */
    key: string
    /** Display label for the group header */
    label: string
    /** Icon for the group header */
    icon?: LucideIcon
    /** Icon color class */
    iconColor?: string
    /** Filter function to determine which options belong to this group */
    filter: (option: SelectionOption) => boolean
}

/**
 * Rendering variant:
 * - 'default': Card grid → badge + chips (existing behavior)
 * - 'pills': Horizontal scrollable pill selector (e.g., Sum Insured: ₹10L, ₹25L, ₹50L)
 * - 'segmented': Compact inline segmented toggle (e.g., Plan: Silver | Gold | Platinum)
 */
export type InlineSelectionVariant = 'default' | 'pills' | 'segmented'

/** Base props shared by single and multi-select modes */
interface BaseInlineSelectionFieldProps {
    /** Available options */
    options: SelectionOption[]
    /** Rendering variant. Default: 'default' (card grid → badge + chips) */
    variant?: InlineSelectionVariant
    /** Optional label displayed above the field */
    label?: React.ReactNode
    /** Icon mapping by option value */
    icons?: Record<string, LucideIcon>
    /** Color mapping by option value */
    colors?: Record<string, EntityColorConfig>
    /** Description mapping by option value (overrides option.description) */
    descriptions?: Record<string, string>
    /** Fallback icon when not found in mapping */
    fallbackIcon?: LucideIcon
    /** Fallback colors when not found in mapping */
    fallbackColors?: EntityColorConfig
    /** Error message or boolean flag */
    error?: string | boolean
    /** Number of columns in grid (when nothing selected). Default: 4 */
    gridCols?: 2 | 3 | 4 | 5
    /** Whether the field is disabled */
    disabled?: boolean
    /** Whether the field is read-only (renders but prevents interaction) */
    readOnly?: boolean
    /** Additional className for container */
    className?: string
    /** Field name for progress tracking (used with data-field-name attribute) */
    name?: string
    /** Whether this field is required for progress tracking */
    required?: boolean
    /** Option groups for categorized display */
    groups?: OptionGroup[]
    /** Whether data is loading */
    isLoading?: boolean
    /** Hint text shown when nothing is selected */
    hintText?: string
    /** For pills variant: wrap instead of horizontal scroll. Default: false */
    wrap?: boolean
}

/** Single-select mode props */
interface SingleSelectProps extends BaseInlineSelectionFieldProps {
    /** Enable multi-select mode */
    multiSelect?: false
    /** Currently selected value (single-select) */
    value: string
    /** Called when selection changes (single-select) */
    onChange: (value: string) => void
    /** Custom description shown under selected badge */
    selectedDescription?: string
    /** Content to render after selection - can be ReactNode or render prop */
    children?:
        | React.ReactNode
        | ((
              selectedValue: string,
              selectedOption: SelectionOption
          ) => React.ReactNode)
}

/** Multi-select mode props */
interface MultiSelectProps extends BaseInlineSelectionFieldProps {
    /** Enable multi-select mode */
    multiSelect: true
    /** Currently selected values (multi-select) */
    values: string[]
    /** Called when selection changes (multi-select) - toggles the value */
    onToggle: (value: string) => void
    /** Content to render after selection - render prop receives all selected values */
    children?: (
        selectedValues: string[],
        selectedOptions: SelectionOption[]
    ) => React.ReactNode
}

export type InlineSelectionFieldProps = SingleSelectProps | MultiSelectProps

const DEFAULT_COLORS: EntityColorConfig = {
    icon: 'text-slate-600 dark:text-slate-400',
    bg: 'bg-slate-50 dark:bg-slate-700',
    border: 'border-slate-200 dark:border-slate-600',
}

const GRID_CLASSES: Record<number, string> = {
    2: 'grid-cols-2',
    3: 'grid-cols-2 sm:grid-cols-3',
    4: 'grid-cols-2 sm:grid-cols-4',
    5: 'grid-cols-2 sm:grid-cols-5',
}

/** Card component for unselected state */
interface OptionCardProps {
    option: SelectionOption
    icon?: LucideIcon
    colors: EntityColorConfig
    description?: string
    disabled: boolean
    onClick: () => void
    showDescription: boolean
}

const OptionCard: React.FC<OptionCardProps> = ({
    option,
    icon: Icon,
    colors,
    description,
    disabled,
    onClick,
    showDescription,
}) => (
    <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className={`group relative p-3 rounded-lg border transition-all duration-200 text-left
      ${
          disabled
              ? 'opacity-60 cursor-not-allowed'
              : 'hover:border-primary-300 dark:hover:border-primary-600 hover:shadow-md cursor-pointer'
      }
      bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700`}
    >
        <div className="flex flex-col items-center gap-2">
            {Icon && (
                <div
                    className={`w-10 h-10 rounded-lg ${colors.bg} ${colors.border} border flex items-center justify-center transition-transform group-hover:scale-105`}
                >
                    <Icon className={`w-5 h-5 ${colors.icon}`} />
                </div>
            )}
            <div className="text-center">
                <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    {option.label}
                </div>
                {showDescription && description && (
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {description}
                    </div>
                )}
            </div>
        </div>
    </button>
)

/** Chip component for selected state (other options) */
interface OptionChipProps {
    option: SelectionOption
    icon?: LucideIcon
    disabled: boolean
    onClick: () => void
}

const OptionChip: React.FC<OptionChipProps> = ({
    option,
    icon: Icon,
    disabled,
    onClick,
}) => (
    <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all
      ${
          disabled
              ? 'opacity-60 cursor-not-allowed'
              : 'hover:border-primary-300 dark:hover:border-primary-600 hover:bg-primary-50 dark:hover:bg-slate-700 cursor-pointer'
      }
      bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400`}
    >
        {Icon && <Icon className="w-3.5 h-3.5" />}
        {option.label}
    </button>
)

/** Selected badge component */
interface SelectedBadgeProps {
    option: SelectionOption
    icon?: LucideIcon
    colors: EntityColorConfig
    description?: string
    disabled: boolean
    onClear: () => void
}

const SelectedBadge: React.FC<SelectedBadgeProps> = ({
    option,
    icon: Icon,
    colors,
    description,
    disabled,
    onClear,
}) => (
    <div
        className={`relative p-3 rounded-lg border-2 ${colors.bg} ${colors.border} animate-fade-in`}
    >
        <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-white dark:bg-slate-800 flex items-center justify-center shadow-xs">
                {Icon && <Icon className={`w-5 h-5 ${colors.icon}`} />}
            </div>
            <div className="flex-1">
                <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {option.label}
                </div>
                {description && (
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                        {description}
                    </div>
                )}
            </div>
            <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-primary-500" />
                {!disabled && (
                    <button
                        type="button"
                        onClick={onClear}
                        className="p-1 rounded-full hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                        title="Clear selection"
                    >
                        <X className="w-4 h-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300" />
                    </button>
                )}
            </div>
        </div>
    </div>
)

export const InlineSelectionField: React.FC<InlineSelectionFieldProps> = (
    props
) => {
    const {
        options,
        variant = 'default',
        label,
        icons = {},
        colors = {},
        descriptions = {},
        fallbackIcon,
        fallbackColors = DEFAULT_COLORS,
        error,
        gridCols = 4,
        disabled = false,
        readOnly = false,
        className = '',
        name,
        required = false,
        groups,
        isLoading = false,
        hintText,
        wrap = false,
        children,
    } = props

    // Register with FormProgress tracking (like Input/Select do)
    useFieldRegistry(name, required)

    // Normalize error to string for display (boolean true → generic message)
    const errorMessage =
        typeof error === 'string'
            ? error
            : error
              ? 'This field is required'
              : undefined
    const hasError = !!error

    // For pills/segmented variants, delegate to specialized renderers
    if (variant === 'pills' || variant === 'segmented') {
        const value = !props.multiSelect ? props.value : ''
        const onChange = !props.multiSelect
            ? props.onChange
            : (v: string) => props.onToggle(v)

        return (
            <div
                className={className}
                data-field-name={name}
                data-required={required ? 'true' : undefined}
            >
                {label && (
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                        {label}
                        {required && (
                            <span className="text-red-500 ml-0.5">*</span>
                        )}
                    </label>
                )}
                {isLoading ? (
                    <SectionLoader size="md" padding="md" />
                ) : variant === 'pills' ? (
                    <PillsVariant
                        options={options}
                        value={value}
                        onChange={onChange}
                        label={label}
                        readOnly={readOnly || disabled}
                        hasError={hasError && !value}
                        wrap={wrap}
                    />
                ) : (
                    <SegmentedVariant
                        options={options}
                        value={value}
                        onChange={onChange}
                        label={label}
                        readOnly={readOnly || disabled}
                        hasError={hasError && !value}
                    />
                )}
                {hasError && !value && errorMessage && (
                    <p className="text-xs text-red-500 dark:text-red-400 mt-1">
                        {errorMessage}
                    </p>
                )}
            </div>
        )
    }

    // Determine mode and extract appropriate props
    const isMultiSelect = props.multiSelect === true
    const selectedValues = isMultiSelect
        ? props.values
        : props.value
          ? [props.value]
          : []
    const hasSelection = selectedValues.length > 0

    // Get selected options
    const selectedOptions = useMemo(
        () => options.filter((opt) => selectedValues.includes(opt.value)),
        [options, selectedValues]
    )

    const getIcon = (optionValue: string): LucideIcon | undefined => {
        return icons[optionValue] || fallbackIcon
    }

    const getColors = (optionValue: string): EntityColorConfig => {
        return colors[optionValue] || fallbackColors
    }

    const getDescription = (option: SelectionOption): string | undefined => {
        return descriptions[option.value] || option.description
    }

    // Handle selection change
    const handleSelect = (optionValue: string) => {
        if (disabled) return

        if (isMultiSelect) {
            props.onToggle(optionValue)
        } else {
            // Single-select: toggle off if same value clicked
            props.onChange(props.value === optionValue ? '' : optionValue)
        }
    }

    // Handle clear for single option
    const handleClear = (optionValue: string) => {
        if (disabled) return

        if (isMultiSelect) {
            props.onToggle(optionValue)
        } else {
            props.onChange('')
        }
    }

    // Group options if groups are provided
    const groupedOptions = useMemo(() => {
        if (!groups || groups.length === 0) return null

        const grouped: { group: OptionGroup; options: SelectionOption[] }[] = []
        const ungrouped: SelectionOption[] = []

        // Categorize options into groups
        options.forEach((opt) => {
            let matched = false
            for (const group of groups) {
                if (group.filter(opt)) {
                    const existing = grouped.find(
                        (g) => g.group.key === group.key
                    )
                    if (existing) {
                        existing.options.push(opt)
                    } else {
                        grouped.push({ group, options: [opt] })
                    }
                    matched = true
                    break
                }
            }
            if (!matched) {
                ungrouped.push(opt)
            }
        })

        // Sort groups by original order
        grouped.sort((a, b) => {
            const aIndex = groups.findIndex((g) => g.key === a.group.key)
            const bIndex = groups.findIndex((g) => g.key === b.group.key)
            return aIndex - bIndex
        })

        return { grouped, ungrouped }
    }, [options, groups])

    // Determine if grouped view should be shown (only when no selection and multiple groups have items)
    const showGroupedView =
        !hasSelection &&
        groupedOptions &&
        groupedOptions.grouped.filter((g) => g.options.length > 0).length > 1

    // Render options grid/chips
    const renderOptions = (optionsList: SelectionOption[]) => {
        return optionsList.map((option) => {
            const Icon = getIcon(option.value)
            const optColors = getColors(option.value)
            const description = getDescription(option)
            const isSelected = selectedValues.includes(option.value)

            // Don't render selected option in the list (shown as badge above)
            if (isSelected) return null

            // Chip style when something is selected
            if (hasSelection) {
                return (
                    <OptionChip
                        key={option.value}
                        option={option}
                        icon={Icon}
                        disabled={disabled}
                        onClick={() => handleSelect(option.value)}
                    />
                )
            }

            // Card style when nothing selected
            return (
                <OptionCard
                    key={option.value}
                    option={option}
                    icon={Icon}
                    colors={optColors}
                    description={description}
                    disabled={disabled}
                    onClick={() => handleSelect(option.value)}
                    showDescription={!hasSelection}
                />
            )
        })
    }

    // Render group header
    const renderGroupHeader = (group: OptionGroup) => {
        const GroupIcon = group.icon
        return (
            <div className="flex items-center gap-2 px-1 mb-2">
                {GroupIcon && (
                    <GroupIcon
                        className={`w-4 h-4 ${group.iconColor || 'text-slate-500 dark:text-slate-400'}`}
                    />
                )}
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                    {group.label}
                </span>
                <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
            </div>
        )
    }

    // Render children (supports both ReactNode and render prop)
    const renderChildren = () => {
        if (!hasSelection || !children) return null

        let content: React.ReactNode = null

        if (isMultiSelect) {
            if (typeof children === 'function') {
                content = (
                    children as (
                        v: string[],
                        o: SelectionOption[]
                    ) => React.ReactNode
                )(selectedValues, selectedOptions)
            }
        } else {
            const selectedOption = selectedOptions[0]
            if (selectedOption) {
                if (typeof children === 'function') {
                    content = (
                        children as (
                            v: string,
                            o: SelectionOption
                        ) => React.ReactNode
                    )(props.value, selectedOption)
                } else {
                    content = children
                }
            }
        }

        if (!content) return null

        return (
            <div className="mt-3 pt-3 border-t border-slate-200/60 dark:border-slate-700/60 animate-fade-in">
                {content}
            </div>
        )
    }

    return (
        <div
            className={className}
            data-field-name={name}
            data-required={required ? 'true' : undefined}
        >
            {/* Label (for default variant) */}
            {label && (
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    {label}
                    {required && <span className="text-red-500 ml-0.5">*</span>}
                </label>
            )}

            {/* Loading State */}
            {isLoading ? (
                <SectionLoader size="md" padding="md" />
            ) : (
                <>
                    {/* Selected Option(s) - Highlighted Badge(s) */}
                    {selectedOptions.length > 0 && (
                        <div className="space-y-2 mb-3">
                            {selectedOptions.map((selectedOption) => {
                                const Icon = getIcon(selectedOption.value)
                                const optColors = getColors(
                                    selectedOption.value
                                )
                                const description =
                                    !isMultiSelect &&
                                    'selectedDescription' in props
                                        ? props.selectedDescription ||
                                          getDescription(selectedOption)
                                        : getDescription(selectedOption)

                                return (
                                    <SelectedBadge
                                        key={selectedOption.value}
                                        option={selectedOption}
                                        icon={Icon}
                                        colors={optColors}
                                        description={description}
                                        disabled={disabled || readOnly}
                                        onClear={() =>
                                            handleClear(selectedOption.value)
                                        }
                                    />
                                )
                            })}
                        </div>
                    )}

                    {/* Options - Grouped or Flat */}
                    {showGroupedView && groupedOptions ? (
                        // Grouped view
                        <div className="space-y-4">
                            {groupedOptions.grouped.map(
                                ({ group, options: groupOpts }) => {
                                    if (groupOpts.length === 0) return null
                                    return (
                                        <div key={group.key}>
                                            {renderGroupHeader(group)}
                                            <div
                                                className={`grid ${GRID_CLASSES[gridCols]} gap-2`}
                                            >
                                                {renderOptions(groupOpts)}
                                            </div>
                                        </div>
                                    )
                                }
                            )}
                            {/* Ungrouped options */}
                            {groupedOptions.ungrouped.length > 0 && (
                                <div
                                    className={`grid ${GRID_CLASSES[gridCols]} gap-2`}
                                >
                                    {renderOptions(groupedOptions.ungrouped)}
                                </div>
                            )}
                        </div>
                    ) : (
                        // Flat view - Grid when nothing selected, Chips when selected
                        <div
                            className={`flex flex-wrap gap-2 ${!hasSelection ? `grid ${GRID_CLASSES[gridCols]}` : ''}`}
                        >
                            {renderOptions(options)}
                        </div>
                    )}

                    {/* Hint text when nothing selected */}
                    {!hasSelection && hintText && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 text-center mt-2">
                            {hintText}
                        </p>
                    )}

                    {/* Error Message */}
                    {errorMessage && (
                        <p className="mt-2 text-sm text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                            <AlertCircle className="w-4 h-4" />
                            {errorMessage}
                        </p>
                    )}

                    {/* Detail Fields - Rendered after selection */}
                    {renderChildren()}
                </>
            )}
        </div>
    )
}

// ─── Pills Variant: Horizontal scrollable pill selector ──────────────────────

interface VariantInnerProps {
    options: SelectionOption[]
    value: string
    onChange: (value: string) => void
    label?: React.ReactNode
    readOnly: boolean
    hasError: boolean
    wrap?: boolean
}

const PillsVariant: React.FC<VariantInnerProps> = ({
    options,
    value,
    onChange,
    label,
    readOnly,
    hasError,
    wrap = false,
}) => {
    const scrollRef = useRef<HTMLDivElement>(null)
    const [canScrollLeft, setCanScrollLeft] = useState(false)
    const [canScrollRight, setCanScrollRight] = useState(false)

    const checkScroll = useCallback(() => {
        const el = scrollRef.current
        if (!el) return
        setCanScrollLeft(el.scrollLeft > 2)
        setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2)
    }, [])

    useEffect(() => {
        if (wrap) return // No scroll tracking when wrapping
        checkScroll()
        const el = scrollRef.current
        if (!el) return
        el.addEventListener('scroll', checkScroll, { passive: true })
        const ro = new ResizeObserver(checkScroll)
        ro.observe(el)
        return () => {
            el.removeEventListener('scroll', checkScroll)
            ro.disconnect()
        }
    }, [checkScroll, options.length, wrap])

    const scroll = (direction: 'left' | 'right') => {
        const el = scrollRef.current
        if (!el) return
        el.scrollBy({
            left:
                direction === 'left'
                    ? -el.clientWidth * 0.6
                    : el.clientWidth * 0.6,
            behavior: 'smooth',
        })
    }

    if (options.length === 0) return null

    return (
        <div className="relative group">
            {/* Left fade + arrow (hidden when wrapping) */}
            {!wrap && canScrollLeft && (
                <>
                    <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-white dark:from-slate-900 to-transparent z-[5] pointer-events-none rounded-l-lg" />
                    <button
                        type="button"
                        onClick={() => scroll('left')}
                        className={clsx(
                            'absolute left-0 top-1/2 -translate-y-1/2 z-10',
                            'w-7 h-7 rounded-full',
                            'bg-white dark:bg-slate-800 shadow-md border border-slate-200 dark:border-slate-600',
                            'flex items-center justify-center',
                            'text-slate-500 dark:text-slate-400',
                            'hover:bg-slate-50 dark:hover:bg-slate-700',
                            'transition-all duration-150',
                            '-ml-1'
                        )}
                        aria-label="Scroll left"
                    >
                        <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                </>
            )}

            {/* Pills */}
            <div
                ref={wrap ? undefined : scrollRef}
                className={clsx(
                    'flex gap-2 px-0.5 py-0.5',
                    wrap
                        ? 'flex-wrap'
                        : 'overflow-x-auto scrollbar-none snap-x snap-mandatory sm:snap-none'
                )}
                role="radiogroup"
                aria-label={typeof label === 'string' ? label : undefined}
            >
                {options.map((opt) => {
                    const isSelected = opt.value === value
                    return (
                        <button
                            key={opt.value}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            onClick={() => {
                                if (!readOnly) onChange(opt.value)
                            }}
                            disabled={readOnly}
                            className={clsx(
                                'inline-flex items-center gap-1.5',
                                !wrap && 'shrink-0 snap-start',
                                'px-4 py-2 rounded-lg',
                                'text-sm font-semibold whitespace-nowrap',
                                'border-2 transition-all duration-150',
                                'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/50',
                                isSelected
                                    ? [
                                          'border-primary-500 dark:border-primary-400',
                                          'bg-primary-50 dark:bg-primary-900/30',
                                          'text-primary-700 dark:text-primary-300',
                                          'shadow-sm shadow-primary-200/40 dark:shadow-primary-900/30',
                                      ]
                                    : [
                                          'border-slate-200 dark:border-slate-700',
                                          'bg-white dark:bg-slate-800',
                                          'text-slate-600 dark:text-slate-400',
                                          'hover:border-primary-300 dark:hover:border-primary-600',
                                          'hover:text-primary-600 dark:hover:text-primary-400',
                                      ],
                                hasError &&
                                    !isSelected &&
                                    'border-red-300 dark:border-red-700',
                                readOnly && 'opacity-70 cursor-not-allowed'
                            )}
                        >
                            {isSelected && (
                                <Check
                                    className="w-3.5 h-3.5 text-primary-500 dark:text-primary-400"
                                    strokeWidth={2.5}
                                />
                            )}
                            {opt.label}
                            {opt.badge && (
                                <span
                                    className={clsx(
                                        'ml-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider',
                                        isSelected
                                            ? 'bg-primary-200/60 dark:bg-primary-800/50 text-primary-700 dark:text-primary-300'
                                            : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'
                                    )}
                                >
                                    {opt.badge}
                                </span>
                            )}
                        </button>
                    )
                })}
            </div>

            {/* Right fade + arrow (hidden when wrapping) */}
            {!wrap && canScrollRight && (
                <>
                    <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white dark:from-slate-900 to-transparent z-[5] pointer-events-none rounded-r-lg" />
                    <button
                        type="button"
                        onClick={() => scroll('right')}
                        className={clsx(
                            'absolute right-0 top-1/2 -translate-y-1/2 z-10',
                            'w-7 h-7 rounded-full',
                            'bg-white dark:bg-slate-800 shadow-md border border-slate-200 dark:border-slate-600',
                            'flex items-center justify-center',
                            'text-slate-500 dark:text-slate-400',
                            'hover:bg-slate-50 dark:hover:bg-slate-700',
                            'transition-all duration-150',
                            '-mr-1'
                        )}
                        aria-label="Scroll right"
                    >
                        <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                </>
            )}
        </div>
    )
}

// ─── Segmented Variant: Compact inline toggle ────────────────────────────────

/** Pick a contextual icon based on label text */
const getSegmentedIcon = (
    label: string,
    index: number
): React.ComponentType<{ className?: string }> => {
    const lower = label.toLowerCase()
    if (
        lower.includes('premium') ||
        lower.includes('gold') ||
        lower.includes('platinum')
    )
        return Crown
    return index === 0 ? Shield : Crown
}

const SegmentedVariant: React.FC<VariantInnerProps> = ({
    options,
    value,
    onChange,
    label,
    readOnly,
    hasError,
}) => (
    <div
        className={clsx(
            'inline-flex rounded-xl border-2 p-1 gap-1',
            'bg-slate-100/80 dark:bg-slate-800/80',
            hasError
                ? 'border-red-300 dark:border-red-700'
                : 'border-slate-200 dark:border-slate-700'
        )}
        role="radiogroup"
        aria-label={typeof label === 'string' ? label : undefined}
    >
        {options.map((opt, index) => {
            const isSelected = opt.value === value
            const Icon = getSegmentedIcon(opt.label, index)
            return (
                <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => {
                        if (!readOnly) onChange(opt.value)
                    }}
                    disabled={readOnly}
                    className={clsx(
                        'relative flex items-center gap-2 px-5 py-2.5 rounded-lg',
                        'text-sm font-semibold whitespace-nowrap',
                        'transition-all duration-200 ease-out',
                        'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/50',
                        isSelected
                            ? [
                                  'bg-white dark:bg-slate-700',
                                  'text-primary-700 dark:text-primary-300',
                                  'shadow-sm',
                              ]
                            : [
                                  'bg-transparent',
                                  'text-slate-500 dark:text-slate-400',
                                  'hover:text-slate-700 dark:hover:text-slate-300',
                                  'hover:bg-white/50 dark:hover:bg-slate-700/50',
                              ],
                        readOnly && 'opacity-70 cursor-not-allowed'
                    )}
                >
                    <Icon
                        className={clsx(
                            'w-4 h-4 transition-colors duration-200',
                            isSelected
                                ? 'text-primary-500 dark:text-primary-400'
                                : 'text-slate-400 dark:text-slate-500'
                        )}
                    />
                    {opt.label}
                    {isSelected && (
                        <div className="w-1.5 h-1.5 rounded-full bg-primary-500 dark:bg-primary-400" />
                    )}
                </button>
            )
        })}
    </div>
)
