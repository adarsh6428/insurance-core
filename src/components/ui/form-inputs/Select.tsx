/**
 * Premium Select Component
 * A styled dropdown select with dark mode support, keyboard navigation,
 * optional features: clearable, freetext, multiselect, required indicator
 */

import { clsx } from 'clsx'
import {
    AlertCircle,
    Check,
    ChevronDown,
    Lightbulb,
    Lock,
    Search,
    X,
} from 'lucide-react'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from '@/context/LanguageContext'
import { useFieldRegistry } from '@/context/FormProgressContext'

/** Supported value types for select options */
export type SelectValue = string | number | boolean

export interface SelectOption {
    type?: string
    value: SelectValue
    label: string
    disabled?: boolean
    /** Description text or JSX - displayed below label */
    description?: React.ReactNode
    /** Custom className for description text (only used when description is string) */
    descriptionClassName?: string
}

/** @deprecated Use SelectOption instead */
export type SelectDropdownOption = SelectOption

export interface SelectProps {
    /** Field name - used for form tracking and native form submission */
    name?: string
    /** Selected value (string/number/boolean for single, array for multi) */
    value: SelectValue | SelectValue[]
    /** Change handler */
    onChange: (value: SelectValue | SelectValue[]) => void
    /** Options array */
    options: SelectOption[]
    /** Label text displayed above the select */
    label?: string
    /** Placeholder text */
    placeholder?: string
    /** Disabled state */
    disabled?: boolean
    /** Size variant */
    size?: 'sm' | 'md'
    /** Show search input for many options */
    searchable?: boolean
    /** Search threshold (show search if options > this) */
    searchThreshold?: number
    /** Additional className for the select button */
    className?: string
    /** Additional className for the outer wrapper */
    wrapperClassName?: string
    /** Show required asterisk indicator */
    required?: boolean
    /** Allow clearing selection */
    clearable?: boolean
    /** Allow typing custom values not in options */
    allowFreeText?: boolean
    /** Allow selecting multiple values */
    multiSelect?: boolean
    /** Search placeholder */
    searchPlaceholder?: string
    /** Error message to display (also shows error styling) */
    error?: string
    /** Helper text displayed below the select */
    helperText?: string
    /** Minimum width for dropdown (prevents shrinking below this value) */
    minWidth?: number | string
    /** Fixed width for dropdown (overrides trigger width) */
    dropdownWidth?: number | string
    /** Show locked state with lock icon and muted styling (for non-editable fields in edit mode) */
    locked?: boolean
    /** Tooltip text to show on hover when locked */
    lockedTooltip?: string
    /** Custom className for the error message paragraph (overrides default styling) */
    errorClassName?: string
    /** Additional class names for the label element */
    labelClassName?: string
}

export const Select: React.FC<SelectProps> = ({
    name,
    value,
    onChange,
    options,
    label,
    placeholder = 'Select...',
    disabled = false,
    size = 'md',
    searchable,
    searchThreshold = 8,
    className,
    wrapperClassName,
    required,
    clearable = false,
    allowFreeText = false,
    multiSelect = false,
    searchPlaceholder = 'Search...',
    error,
    helperText,
    minWidth,
    dropdownWidth,
    locked = false,
    lockedTooltip,
    errorClassName,
    labelClassName,
}) => {
    // Self-register with parent TrackedFormSection if name + required
    useFieldRegistry(name, required)

    const hasError = !!error
    const { t } = useTranslation()
    const [isOpen, setIsOpen] = useState(false)
    const [search, setSearch] = useState('')
    const [focusedIndex, setFocusedIndex] = useState(-1)
    const triggerRef = useRef<HTMLButtonElement>(null)
    const dropdownRef = useRef<HTMLDivElement>(null)
    const searchRef = useRef<HTMLInputElement>(null)
    const listRef = useRef<HTMLDivElement>(null)

    // Check if value is valid (handles 0 and false as valid values)
    const isValidValue = (
        v: SelectValue | SelectValue[] | undefined
    ): boolean => {
        if (v === undefined || v === null) return false
        if (typeof v === 'string') return v !== ''
        return true // numbers (including 0) and booleans (including false) are valid
    }

    // Deduplicate options by value to prevent duplicates from data sources
    const uniqueOptions = useMemo(() => {
        const seen = new Set<SelectValue>()
        return options.filter((opt) => {
            if (seen.has(opt.value)) return false
            seen.add(opt.value)
            return true
        })
    }, [options])

    // Normalize value to array for internal handling
    // Keep values even if not in options (e.g. data bound before options load)
    const selectedValues = useMemo((): SelectValue[] => {
        if (multiSelect) {
            const values = Array.isArray(value)
                ? value
                : isValidValue(value)
                  ? [value as SelectValue]
                  : []
            return values.filter((v) => isValidValue(v))
        }
        if (isValidValue(value)) {
            return [value as SelectValue]
        }
        return []
    }, [value, multiSelect])

    // Auto-select when required AND single option AND no valid selection
    useEffect(() => {
        if (
            required &&
            !multiSelect &&
            uniqueOptions.length === 1 &&
            selectedValues.length === 0
        ) {
            onChange(uniqueOptions[0].value)
        }
    }, [required, multiSelect, uniqueOptions, selectedValues.length, onChange])

    // Auto-enable search for many options
    const showSearch = searchable ?? options.length > searchThreshold

    // Filter and sort options by search (prioritize prefix matches)
    const filteredOptions = useMemo(() => {
        if (!search) return uniqueOptions
        const term = search.toLowerCase()

        // Filter matching options
        const filtered = uniqueOptions.filter((opt) => {
            const labelMatch = String(opt.label ?? '')
                .toLowerCase()
                .includes(term)
            const valueMatch = String(opt.value ?? '')
                .toLowerCase()
                .includes(term)
            return labelMatch || valueMatch
        })

        // Sort: prioritize options that start with the search term
        return filtered.sort((a, b) => {
            const aLabel = String(a.label ?? '').toLowerCase()
            const bLabel = String(b.label ?? '').toLowerCase()

            const aStartsWith = aLabel.startsWith(term)
            const bStartsWith = bLabel.startsWith(term)

            // Prefix matches come first
            if (aStartsWith && !bStartsWith) return -1
            if (!aStartsWith && bStartsWith) return 1

            // If both start with or both don't, sort alphabetically
            return aLabel.localeCompare(bLabel)
        })
    }, [uniqueOptions, search])

    // Get selected option labels for display
    const selectedLabels = useMemo(() => {
        if (selectedValues.length === 0) return ''
        if (multiSelect) {
            return selectedValues
                .map(
                    (v) => uniqueOptions.find((o) => o.value === v)?.label || v
                )
                .join(', ')
        }
        return (
            uniqueOptions.find((o) => o.value === selectedValues[0])?.label ||
            selectedValues[0]
        )
    }, [selectedValues, uniqueOptions, multiSelect])

    // Position dropdown
    const [position, setPosition] = useState({ top: 0, left: 0, width: 0 })

    const updatePosition = useCallback(() => {
        if (!triggerRef.current) return
        const rect = triggerRef.current.getBoundingClientRect()
        const spaceBelow = window.innerHeight - rect.bottom
        const dropdownHeight = Math.min(
            filteredOptions.length * 40 + (showSearch ? 48 : 0) + 16,
            280
        )

        setPosition({
            top:
                spaceBelow > dropdownHeight
                    ? rect.bottom + 4
                    : rect.top - dropdownHeight - 4,
            left: rect.left,
            width: rect.width,
        })
    }, [filteredOptions.length, showSearch])

    // Handle open/close
    const handleOpen = useCallback(() => {
        if (disabled || locked) return
        setIsOpen(true)
        setSearch('')
        const currentIdx =
            selectedValues.length > 0
                ? uniqueOptions.findIndex(
                      (opt) => opt.value === selectedValues[0]
                  )
                : -1
        setFocusedIndex(currentIdx)
        updatePosition()
    }, [disabled, uniqueOptions, selectedValues, updatePosition])

    const handleClose = useCallback(
        (skipFreeText = false) => {
            // If freetext and search has value not in options, add it
            // Skip when an option was explicitly selected (skipFreeText=true)
            if (
                !skipFreeText &&
                allowFreeText &&
                search &&
                !uniqueOptions.find((o) => o.value === search)
            ) {
                if (multiSelect) {
                    onChange([...selectedValues, search])
                } else {
                    onChange(search)
                }
            }
            setIsOpen(false)
            setSearch('')
            setFocusedIndex(-1)
            triggerRef.current?.focus()
        },
        [
            allowFreeText,
            search,
            uniqueOptions,
            multiSelect,
            selectedValues,
            onChange,
        ]
    )

    const handleSelect = useCallback(
        (optValue: SelectValue) => {
            if (multiSelect) {
                const newValues = selectedValues.includes(optValue)
                    ? selectedValues.filter((v) => v !== optValue)
                    : [...selectedValues, optValue]
                onChange(newValues)
            } else {
                onChange(optValue)
                handleClose(true) // Skip freetext logic since option was selected
            }
        },
        [multiSelect, selectedValues, onChange, handleClose]
    )

    const handleClear = useCallback(
        (e: React.MouseEvent) => {
            e.stopPropagation()
            onChange(multiSelect ? [] : '')
        },
        [onChange, multiSelect]
    )

    // Keyboard navigation
    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (!isOpen) {
                if (
                    e.key === 'Enter' ||
                    e.key === ' ' ||
                    e.key === 'ArrowDown'
                ) {
                    e.preventDefault()
                    handleOpen()
                }
                return
            }

            switch (e.key) {
                case 'Escape':
                    e.preventDefault()
                    handleClose()
                    break
                case 'ArrowDown':
                    e.preventDefault()
                    setFocusedIndex((prev) => {
                        const next =
                            prev < filteredOptions.length - 1 ? prev + 1 : 0
                        scrollToIndex(next)
                        return next
                    })
                    break
                case 'ArrowUp':
                    e.preventDefault()
                    setFocusedIndex((prev) => {
                        const next =
                            prev > 0 ? prev - 1 : filteredOptions.length - 1
                        scrollToIndex(next)
                        return next
                    })
                    break
                case 'Enter':
                    e.preventDefault()
                    if (
                        focusedIndex >= 0 &&
                        focusedIndex < filteredOptions.length
                    ) {
                        const opt = filteredOptions[focusedIndex]
                        if (!opt.disabled) handleSelect(opt.value)
                    } else if (allowFreeText && search) {
                        // Add freetext value
                        handleSelect(search)
                        setSearch('')
                    }
                    break
                case 'Tab':
                    handleClose()
                    break
            }
        },
        [
            isOpen,
            handleOpen,
            handleClose,
            handleSelect,
            focusedIndex,
            filteredOptions,
            allowFreeText,
            search,
        ]
    )

    const scrollToIndex = (index: number) => {
        const item = listRef.current?.children[index] as HTMLElement
        item?.scrollIntoView({ block: 'nearest' })
    }

    // Keep a ref to the latest handleClose so the click-outside effect
    // doesn't need to re-register the listener when handleClose changes.
    // This prevents a race condition where rapid re-registrations can
    // cause clicks on the trigger to be missed (open→close flicker).
    const handleCloseRef = useRef(handleClose)
    handleCloseRef.current = handleClose

    // Click outside to close
    useEffect(() => {
        if (!isOpen) return
        const handleClickOutside = (e: MouseEvent) => {
            if (
                !triggerRef.current?.contains(e.target as Node) &&
                !dropdownRef.current?.contains(e.target as Node)
            ) {
                handleCloseRef.current()
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () =>
            document.removeEventListener('mousedown', handleClickOutside)
    }, [isOpen])

    // Update position on scroll/resize
    useEffect(() => {
        if (!isOpen) return
        const handleUpdate = () => updatePosition()
        window.addEventListener('scroll', handleUpdate, true)
        window.addEventListener('resize', handleUpdate)
        return () => {
            window.removeEventListener('scroll', handleUpdate, true)
            window.removeEventListener('resize', handleUpdate)
        }
    }, [isOpen, updatePosition])

    // Focus search on open
    // Use requestAnimationFrame (waits for next paint) instead of arbitrary setTimeout
    useEffect(() => {
        if (isOpen && showSearch) {
            requestAnimationFrame(() => {
                searchRef.current?.focus()
            })
        }
    }, [isOpen, showSearch])

    // Reset focus when search changes
    useEffect(() => {
        if (search) setFocusedIndex(0)
    }, [search])

    const sizeClasses = {
        sm: 'h-8 px-2.5 text-xs rounded-lg',
        md: 'h-10 px-3 text-sm rounded-xl',
    }

    const hasValue = selectedValues.length > 0
    const showClearButton = clearable && hasValue && !disabled

    return (
        <div className={clsx('w-full', wrapperClassName)}>
            {label && (
                <label
                    className={clsx(
                        'block text-sm mb-1.5',
                        !labelClassName && 'font-medium tracking-wide',
                        locked
                            ? 'text-slate-500 dark:text-slate-400'
                            : 'text-slate-700 dark:text-slate-300',
                        labelClassName
                    )}
                >
                    {label}
                    {locked && (
                        <Lock
                            className="inline w-3 h-3 ml-1 text-slate-400 dark:text-slate-500"
                            aria-hidden="true"
                        />
                    )}
                    {required && !locked && (
                        <span
                            className="text-rose-500 ml-0.5"
                            aria-hidden="true"
                        >
                            *
                        </span>
                    )}
                </label>
            )}
            {/* Trigger Button */}
            <button
                ref={triggerRef}
                type="button"
                name={name}
                onClick={() => (isOpen ? handleClose() : handleOpen())}
                onKeyDown={handleKeyDown}
                disabled={disabled}
                title={locked ? lockedTooltip : undefined}
                className={clsx(
                    'w-full flex items-center justify-between gap-2',
                    'bg-white dark:bg-slate-800',
                    'text-slate-700 dark:text-slate-200',
                    'transition-all duration-200',
                    'focus:outline-hidden focus:ring-2',
                    'disabled:bg-slate-100 dark:disabled:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60',
                    // Error state styling
                    hasError
                        ? 'border border-rose-400 dark:border-rose-500 focus:border-rose-500 dark:focus:border-rose-400 focus:ring-rose-500/20'
                        : 'border border-slate-200 dark:border-slate-600 focus:border-primary-500 dark:focus:border-primary-400 hover:border-primary-300 dark:hover:border-primary-500',
                    isOpen &&
                        !hasError &&
                        'ring-2 border-primary-500 dark:border-primary-400',
                    isOpen &&
                        hasError &&
                        'ring-2 ring-rose-500/20 border-rose-500 dark:border-rose-400',
                    // Hover lift effect (when not open and not disabled and not locked)
                    !isOpen &&
                        !disabled &&
                        !locked &&
                        'hover:-translate-y-px hover:shadow-xs',
                    // Locked styles OVERRIDE base styles (matches Input component pattern)
                    locked &&
                        'bg-slate-50 dark:bg-slate-800/50 border-dashed border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-400 cursor-not-allowed',
                    sizeClasses[size],
                    className
                )}
                style={
                    {
                        '--tw-ring-color':
                            'rgb(var(--color-primary-500) / 0.3)',
                    } as React.CSSProperties
                }
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                aria-required={required}
                aria-invalid={hasError}
            >
                <span
                    className={clsx(
                        'truncate text-left flex-1',
                        !hasValue && 'text-slate-400 dark:text-slate-500'
                    )}
                >
                    {selectedLabels || placeholder}
                </span>
                <div className="flex items-center gap-1">
                    {showClearButton && (
                        <span
                            role="button"
                            onClick={handleClear}
                            className="p-0.5 hover:bg-slate-200 dark:hover:bg-slate-600 rounded transition-colors"
                        >
                            <X className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                        </span>
                    )}
                    <ChevronDown
                        className={clsx(
                            'w-4 h-4 shrink-0 text-slate-400 dark:text-slate-500 transition-transform duration-200',
                            isOpen && 'rotate-180'
                        )}
                    />
                </div>
            </button>

            {/* Dropdown Portal */}
            {isOpen &&
                createPortal(
                    <div
                        ref={dropdownRef}
                        role="listbox"
                        aria-multiselectable={multiSelect}
                        className={clsx(
                            'fixed z-[10000]',
                            'bg-white dark:bg-slate-800',
                            'border border-slate-200 dark:border-slate-600',
                            'rounded-xl shadow-xl shadow-slate-900/10 dark:shadow-black/30',
                            'overflow-hidden',
                            'animate-fade-in'
                        )}
                        style={{
                            top: position.top,
                            left: position.left,
                            width: dropdownWidth ?? position.width,
                            minWidth: minWidth ?? 160,
                        }}
                    >
                        {/* Search Input */}
                        {showSearch && (
                            <div className="p-2 border-b border-slate-100 dark:border-slate-700">
                                <div className="relative">
                                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
                                    <input
                                        ref={searchRef}
                                        type="text"
                                        value={search}
                                        onChange={(e) =>
                                            setSearch(e.target.value)
                                        }
                                        onKeyDown={handleKeyDown}
                                        placeholder={
                                            allowFreeText
                                                ? `${searchPlaceholder} (or type custom)`
                                                : searchPlaceholder
                                        }
                                        className={clsx(
                                            'w-full h-8 pl-8 pr-3 text-xs',
                                            'bg-slate-50 dark:bg-slate-900',
                                            'border border-slate-200 dark:border-slate-600',
                                            'rounded-lg',
                                            'text-slate-700 dark:text-slate-200',
                                            'placeholder:text-slate-400 dark:placeholder:text-slate-500',
                                            'focus:outline-hidden focus:border-primary-500 dark:focus:border-primary-400'
                                        )}
                                    />
                                </div>
                            </div>
                        )}

                        {/* Options List */}
                        <div
                            ref={listRef}
                            className="max-h-56 overflow-y-auto overscroll-contain p-1"
                            onKeyDown={handleKeyDown}
                        >
                            {/* Freetext add option */}
                            {allowFreeText &&
                                search &&
                                !uniqueOptions.find(
                                    (o) =>
                                        String(o.value).toLowerCase() ===
                                        search.toLowerCase()
                                ) && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            handleSelect(search)
                                            setSearch('')
                                        }}
                                        className={clsx(
                                            'w-full flex items-center gap-2 px-3 py-2 text-left',
                                            'text-sm rounded-lg',
                                            'transition-colors duration-100',
                                            'bg-primary-50 dark:bg-slate-700 text-primary-700 dark:text-primary-300',
                                            'hover:bg-primary-100 dark:hover:bg-slate-600'
                                        )}
                                    >
                                        <span className="flex-1">
                                            {t('common.add', 'Add')} "{search}"
                                        </span>
                                    </button>
                                )}

                            {filteredOptions.length === 0 && !allowFreeText ? (
                                <div className="py-6 px-3 text-center text-xs text-slate-400 dark:text-slate-500">
                                    {t(
                                        'common.noOptionsFound',
                                        'No options found'
                                    )}
                                </div>
                            ) : (
                                filteredOptions.map((opt, index) => {
                                    const isSelected = selectedValues.includes(
                                        opt.value
                                    )
                                    const isFocused = index === focusedIndex

                                    return (
                                        <button
                                            key={String(opt.value)}
                                            type="button"
                                            role="option"
                                            aria-selected={isSelected}
                                            disabled={opt.disabled}
                                            onClick={() =>
                                                !opt.disabled &&
                                                handleSelect(opt.value)
                                            }
                                            onMouseEnter={() =>
                                                setFocusedIndex(index)
                                            }
                                            className={clsx(
                                                'w-full flex items-center gap-2 px-3 py-2 text-left',
                                                'text-sm rounded-lg',
                                                'transition-colors duration-100',
                                                opt.disabled &&
                                                    'opacity-40 cursor-not-allowed',
                                                !opt.disabled && [
                                                    isSelected
                                                        ? 'bg-primary-50 dark:bg-slate-700 text-primary-700 dark:text-primary-300'
                                                        : isFocused
                                                          ? 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-slate-100'
                                                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50',
                                                ]
                                            )}
                                        >
                                            {multiSelect && (
                                                <span
                                                    className={clsx(
                                                        'w-4 h-4 rounded border flex items-center justify-center shrink-0',
                                                        isSelected
                                                            ? 'bg-primary-500 border-primary-500 text-white'
                                                            : 'border-slate-300 dark:border-slate-500'
                                                    )}
                                                >
                                                    {isSelected && (
                                                        <Check className="w-3 h-3" />
                                                    )}
                                                </span>
                                            )}
                                            <div className="flex-1 min-w-0">
                                                <span className="truncate block">
                                                    {opt.label}
                                                </span>
                                                {opt.description &&
                                                    (typeof opt.description ===
                                                    'string' ? (
                                                        <span
                                                            className={clsx(
                                                                'text-xs truncate block',
                                                                opt.descriptionClassName ||
                                                                    'text-slate-400 dark:text-slate-500'
                                                            )}
                                                        >
                                                            {opt.description}
                                                        </span>
                                                    ) : (
                                                        <div className="text-xs truncate">
                                                            {opt.description}
                                                        </div>
                                                    ))}
                                            </div>
                                            {!multiSelect && isSelected && (
                                                <Check className="w-4 h-4 shrink-0 text-primary-600 dark:text-primary-400" />
                                            )}
                                        </button>
                                    )
                                })
                            )}
                        </div>

                        {/* Multi-select footer */}
                        {multiSelect && selectedValues.length > 0 && (
                            <div className="px-3 py-2 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between">
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                    {selectedValues.length} selected
                                </span>
                                <button
                                    type="button"
                                    onClick={() => onChange([])}
                                    className="text-xs text-primary-600 dark:text-primary-400 hover:underline"
                                >
                                    Clear all
                                </button>
                            </div>
                        )}
                    </div>,
                    document.body
                )}

            {/* Error and Helper Text */}
            {(error || helperText) && (
                <div className="mt-1.5">
                    {error && (
                        <p
                            className={
                                errorClassName ??
                                'text-sm text-rose-600 dark:text-rose-400 flex items-center gap-1.5'
                            }
                        >
                            <AlertCircle
                                className={
                                    errorClassName
                                        ? 'w-3 h-3 shrink-0'
                                        : 'w-4 h-4 shrink-0'
                                }
                            />
                            <span
                                className={
                                    errorClassName ? undefined : 'font-medium'
                                }
                            >
                                {error}
                            </span>
                        </p>
                    )}
                    {helperText && !error && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                            <Lightbulb className="w-3 h-3 text-amber-500" />
                            {helperText}
                        </p>
                    )}
                </div>
            )}
        </div>
    )
}

export default Select
