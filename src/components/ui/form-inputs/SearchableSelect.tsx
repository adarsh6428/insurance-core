/**
 * SearchableSelect - Searchable dropdown with infinite scroll support
 * Designed for large datasets with async loading
 * Uses portal-based rendering for proper overflow handling
 */
import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { Search, ChevronDown, Loader2, X } from 'lucide-react'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'

export interface SearchableSelectOption {
    value: string
    label: string
    [key: string]: any
}

interface SearchableSelectProps {
    label?: string
    value?: string
    onChange: (value: string, option?: SearchableSelectOption) => void
    options: SearchableSelectOption[]
    placeholder?: string
    isLoading?: boolean
    hasMore?: boolean
    onLoadMore?: () => void
    onSearch?: (search: string) => void
    searchPlaceholder?: string
    error?: string
    required?: boolean
    disabled?: boolean
    className?: string
    size?: 'sm' | 'md' | 'lg'
    /** When true, allows free-text entry not in the options list */
    creatable?: boolean
}

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
    label,
    value,
    onChange,
    options,
    placeholder,
    isLoading = false,
    hasMore = false,
    onLoadMore,
    onSearch,
    searchPlaceholder,
    error,
    required = false,
    disabled = false,
    className,
    size = 'md',
    creatable = false,
}) => {
    const { t } = useTranslation()
    const [isOpen, setIsOpen] = useState(false)
    const [searchTerm, setSearchTerm] = useState('')
    const [searchDebounce, setSearchDebounce] = useState<ReturnType<
        typeof setTimeout
    > | null>(null)
    const triggerRef = useRef<HTMLButtonElement>(null)
    const dropdownRef = useRef<HTMLDivElement>(null)
    const listRef = useRef<HTMLDivElement>(null)
    const searchInputRef = useRef<HTMLInputElement>(null)
    const [position, setPosition] = useState({
        top: 0,
        left: 0,
        width: 0,
        maxHeight: 320,
    })

    // Update dropdown position based on trigger and available space
    const updatePosition = useCallback(() => {
        if (!triggerRef.current) return
        const rect = triggerRef.current.getBoundingClientRect()
        const gap = 4
        const spaceBelow = window.innerHeight - rect.bottom - gap
        const spaceAbove = rect.top - gap
        const openBelow = spaceBelow >= spaceAbove

        // Cap maxHeight to available space (min 120px so it's still usable)
        const maxHeight = Math.max(120, openBelow ? spaceBelow : spaceAbove)

        setPosition({
            top: openBelow
                ? rect.bottom + gap
                : Math.max(
                      gap,
                      rect.top -
                          Math.min(
                              maxHeight,
                              dropdownRef.current?.offsetHeight ?? maxHeight
                          ) -
                          gap
                  ),
            left: rect.left,
            width: rect.width,
            maxHeight,
        })
    }, [])

    // Close dropdown when clicking outside
    useEffect(() => {
        if (!isOpen) return

        const handleClickOutside = (event: MouseEvent) => {
            if (
                triggerRef.current &&
                !triggerRef.current.contains(event.target as Node) &&
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false)
            }
        }

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setIsOpen(false)
            }
        }

        document.addEventListener('mousedown', handleClickOutside)
        document.addEventListener('keydown', handleEscape)
        return () => {
            document.removeEventListener('mousedown', handleClickOutside)
            document.removeEventListener('keydown', handleEscape)
        }
    }, [isOpen])

    // Update position on scroll/resize when open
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

    // Find selected option (for creatable, value may not be in options)
    const selectedOption = useMemo(() => {
        const found = options.find((opt) => opt.value === value)
        if (found) return found
        if (creatable && value) return { value, label: value }
        return undefined
    }, [options, value, creatable])

    // Local filtering when no server-side onSearch is provided
    const filteredOptions = useMemo(() => {
        if (!searchTerm) return options
        // If onSearch is provided, server handles filtering — show all options
        if (onSearch) return options
        const term = searchTerm.toLowerCase()
        const filtered = options.filter((opt) => {
            const labelMatch = String(opt.label ?? '')
                .toLowerCase()
                .includes(term)
            const valueMatch = String(opt.value ?? '')
                .toLowerCase()
                .includes(term)
            return labelMatch || valueMatch
        })
        // Sort: prefix matches first
        return filtered.sort((a, b) => {
            const aLabel = String(a.label ?? '').toLowerCase()
            const bLabel = String(b.label ?? '').toLowerCase()
            const aStarts = aLabel.startsWith(term)
            const bStarts = bLabel.startsWith(term)
            if (aStarts && !bStarts) return -1
            if (!aStarts && bStarts) return 1
            return aLabel.localeCompare(bLabel)
        })
    }, [options, searchTerm, onSearch])

    // Reposition when filtered options change (dropdown height changes)
    useEffect(() => {
        if (!isOpen) return
        requestAnimationFrame(() => updatePosition())
    }, [isOpen, filteredOptions.length, updatePosition])

    // Handle search input change with debounce
    const handleSearchChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const search = e.target.value
            setSearchTerm(search)

            if (onSearch) {
                if (searchDebounce) {
                    clearTimeout(searchDebounce)
                }
                const timeout = setTimeout(() => {
                    onSearch(search)
                }, 300)
                setSearchDebounce(timeout)
            }
        },
        [onSearch, searchDebounce]
    )

    // Handle scroll for infinite loading
    const handleScroll = useCallback(
        (e: React.UIEvent<HTMLDivElement>) => {
            const { scrollTop, scrollHeight, clientHeight } = e.currentTarget

            // Trigger load more when scrolled to bottom (with 50px threshold)
            if (scrollHeight - scrollTop <= clientHeight + 50) {
                if (hasMore && !isLoading && onLoadMore) {
                    onLoadMore()
                }
            }
        },
        [hasMore, isLoading, onLoadMore]
    )

    // Handle option selection
    const handleSelect = useCallback(
        (option: SearchableSelectOption) => {
            onChange(option.value, option)
            setIsOpen(false)
            setSearchTerm('')
        },
        [onChange]
    )

    // Handle clear
    const handleClear = useCallback(
        (e: React.MouseEvent) => {
            e.stopPropagation()
            onChange('')
            setSearchTerm('')
        },
        [onChange]
    )

    // Handle open
    const handleOpen = useCallback(() => {
        if (disabled) return
        setIsOpen((prev) => {
            if (!prev) {
                updatePosition()
            }
            return !prev
        })
        setSearchTerm('')
    }, [disabled, updatePosition])

    // Focus search input when dropdown opens
    useEffect(() => {
        if (isOpen && searchInputRef.current) {
            requestAnimationFrame(() => {
                searchInputRef.current?.focus()
            })
        }
    }, [isOpen])

    // Size classes — match CRC TextField heights
    const sizeClasses = {
        sm: 'h-8 text-xs px-2.5',
        md: 'h-10 text-sm px-3',
        lg: 'h-12 text-base px-4',
    }

    return (
        <div className={clsx('relative', className)}>
            {/* Label */}
            {label && (
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {label}
                    {required && (
                        <span className="text-rose-500 ml-0.5">*</span>
                    )}
                </label>
            )}

            {/* Select trigger */}
            <button
                ref={triggerRef}
                type="button"
                onClick={handleOpen}
                disabled={disabled}
                className={clsx(
                    // Structure — match CRC TextField
                    'w-full flex items-center justify-between gap-2',
                    'rounded-lg border shadow-xs transition-colors',
                    sizeClasses[size],
                    // Background
                    'bg-white/80 dark:bg-slate-800',
                    // Text
                    'text-slate-900 dark:text-slate-100',
                    // Focus — match CRC TextField (kill ring, border change only)
                    'focus:outline-hidden focus:ring-0 focus:ring-offset-0',
                    'focus:border-primary-400 dark:focus:border-primary-500',
                    // Error state
                    error
                        ? 'border-rose-300 dark:border-rose-700'
                        : 'border-slate-200 dark:border-slate-600',
                    // Disabled
                    disabled &&
                        'opacity-60 cursor-not-allowed bg-slate-50 dark:bg-slate-900',
                    // Hover
                    !disabled &&
                        'hover:border-primary-300 dark:hover:border-primary-500',
                    // Open state
                    isOpen && 'border-primary-400 dark:border-primary-500'
                )}
            >
                <span
                    className={clsx(
                        'flex-1 text-left truncate',
                        selectedOption
                            ? 'text-slate-900 dark:text-slate-100'
                            : 'text-slate-400 dark:text-slate-500'
                    )}
                >
                    {selectedOption?.label ||
                        placeholder ||
                        t('common.select', 'Select...')}
                </span>
                <div className="flex items-center gap-1">
                    {value && !disabled && (
                        <X
                            className="w-4 h-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                            onClick={handleClear}
                        />
                    )}
                    <ChevronDown
                        className={clsx(
                            'w-4 h-4 text-slate-400 transition-transform',
                            isOpen && 'rotate-180'
                        )}
                    />
                </div>
            </button>

            {/* Error message */}
            {error && (
                <p className="mt-1 text-sm text-rose-600 dark:text-rose-400">
                    {error}
                </p>
            )}

            {/* Dropdown — rendered via portal to escape overflow:hidden containers */}
            {isOpen &&
                createPortal(
                    <div
                        ref={dropdownRef}
                        className={clsx(
                            'fixed z-10000 rounded-lg border border-slate-200 dark:border-slate-700',
                            'bg-white dark:bg-slate-800 shadow-xl shadow-slate-900/10 dark:shadow-black/30',
                            'flex flex-col',
                            'animate-fade-in'
                        )}
                        style={{
                            top: position.top,
                            left: position.left,
                            width: position.width,
                            maxHeight: position.maxHeight,
                        }}
                    >
                        {/* Search input — always shown for searchable functionality */}
                        <div className="p-2 border-b border-slate-200 dark:border-slate-700">
                            <div className="relative">
                                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <input
                                    ref={searchInputRef}
                                    type="text"
                                    value={searchTerm}
                                    onChange={handleSearchChange}
                                    placeholder={
                                        searchPlaceholder ||
                                        t('common.search', 'Search...')
                                    }
                                    className={clsx(
                                        'w-full pl-8 pr-3 py-1.5 text-sm rounded-md',
                                        'bg-slate-50 dark:bg-slate-900',
                                        'border border-slate-200 dark:border-slate-700',
                                        'text-slate-700 dark:text-slate-200',
                                        'placeholder-slate-400 dark:placeholder-slate-500',
                                        'focus:outline-hidden focus:ring-1 focus:ring-primary-500 focus:border-primary-500'
                                    )}
                                />
                            </div>
                        </div>

                        {/* Options list */}
                        <div
                            ref={listRef}
                            onScroll={handleScroll}
                            className="overflow-y-auto overflow-x-hidden max-h-64 p-1"
                        >
                            {filteredOptions.length === 0 &&
                            !isLoading &&
                            !(creatable && searchTerm.trim()) ? (
                                <div className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                                    {searchTerm
                                        ? t(
                                              'common.noResultsFound',
                                              'No results found'
                                          )
                                        : t(
                                              'common.noOptionsAvailable',
                                              'No options available'
                                          )}
                                </div>
                            ) : (
                                <>
                                    {/* Creatable: show "Create" option when search term has no exact match */}
                                    {creatable &&
                                        searchTerm.trim() &&
                                        !options.some(
                                            (opt) =>
                                                opt.value.toLowerCase() ===
                                                    searchTerm
                                                        .trim()
                                                        .toLowerCase() ||
                                                opt.label.toLowerCase() ===
                                                    searchTerm
                                                        .trim()
                                                        .toLowerCase()
                                        ) && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleSelect({
                                                        value: searchTerm.trim(),
                                                        label: searchTerm.trim(),
                                                        __isCreated: true,
                                                    })
                                                }
                                                className={clsx(
                                                    'w-full text-left px-3 py-2 rounded-md transition-colors truncate',
                                                    size === 'sm'
                                                        ? 'text-xs'
                                                        : size === 'lg'
                                                          ? 'text-base'
                                                          : 'text-sm',
                                                    'text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 font-medium'
                                                )}
                                            >
                                                {t(
                                                    'common.createValue',
                                                    'Create'
                                                )}
                                                : &quot;{searchTerm.trim()}
                                                &quot;
                                            </button>
                                        )}
                                    {filteredOptions.map((option) => (
                                        <button
                                            key={option.value}
                                            type="button"
                                            title={option.label}
                                            onClick={() => handleSelect(option)}
                                            className={clsx(
                                                'w-full text-left px-3 py-2 rounded-md transition-colors truncate',
                                                size === 'sm'
                                                    ? 'text-xs'
                                                    : size === 'lg'
                                                      ? 'text-base'
                                                      : 'text-sm',
                                                option.value === value
                                                    ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 font-medium'
                                                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                            )}
                                        >
                                            {option.label}
                                        </button>
                                    ))}

                                    {/* Loading indicator */}
                                    {isLoading && (
                                        <div className="flex items-center justify-center py-3">
                                            <Loader2 className="w-5 h-5 text-primary-500 animate-spin" />
                                        </div>
                                    )}

                                    {/* Load more indicator */}
                                    {hasMore && !isLoading && (
                                        <div className="text-center py-2 text-xs text-slate-500 dark:text-slate-400">
                                            {t(
                                                'common.scrollForMore',
                                                'Scroll for more...'
                                            )}
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    )
}
