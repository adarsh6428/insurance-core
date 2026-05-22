import React, {
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    useCallback,
    useMemo,
} from 'react'
import { createPortal } from 'react-dom'
import { clsx } from 'clsx'
import {
    X,
    Plus,
    Search,
    LucideIcon,
    Check,
    Sparkles,
    PackageOpen,
    Filter,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Button, IconButton } from './Button'

export interface SelectOption {
    value: string
    label: string
    isCustom?: boolean
    isvisible?: boolean
    description?: string
}

export interface SelectModalProps {
    /** Modal open state */
    isOpen: boolean
    /** Close handler */
    onClose: () => void
    /** Submit handler with selected options */
    onSubmit: (options: SelectOption[]) => void
    /** Modal title */
    title: string
    /** Modal subtitle */
    subtitle?: string
    /** Title icon */
    icon?: LucideIcon
    /** Available options */
    options: SelectOption[]
    /** Placeholder text */
    placeholder?: string
    /** Allow creating new options */
    creatable?: boolean
    /** Allow multiple selections */
    isMulti?: boolean
    /** No options message */
    noOptionsMessage?: string
    /** Submit button label */
    submitLabel?: string
    /** Cancel button label */
    cancelLabel?: string
    /** Modal size */
    size?: 'sm' | 'md' | 'lg' | 'xl'
    /** Display mode: dropdown or checkbox list */
    displayMode?: 'dropdown' | 'checkbox'
    /** Placeholder for create new input */
    createPlaceholder?: string
}

// Modal size classes with responsive adjustments
const sizeClasses = {
    sm: 'max-w-[95vw] sm:max-w-md',
    md: 'max-w-[95vw] sm:max-w-lg',
    lg: 'max-w-[95vw] sm:max-w-2xl',
    xl: 'max-w-[95vw] sm:max-w-4xl',
}

export const SelectModal: React.FC<SelectModalProps> = React.memo(
    ({
        isOpen,
        onClose,
        onSubmit,
        title,
        subtitle,
        icon: Icon = Plus,
        options,
        placeholder,
        creatable = true,
        isMulti = true,
        noOptionsMessage,
        submitLabel,
        cancelLabel,
        size = 'lg',
        displayMode: _displayMode = 'checkbox',
        createPlaceholder,
    }: SelectModalProps) => {
        void _displayMode
        const { t } = useTranslation()

        // Ref for onClose to avoid effect re-runs when parent passes unstable callback
        const onCloseRef = useRef(onClose)
        useLayoutEffect(() => {
            onCloseRef.current = onClose
        })

        const [selectedValues, setSelectedValues] = useState<Set<string>>(
            new Set()
        )
        const [searchTerm, setSearchTerm] = useState('')
        const [newItemText, setNewItemText] = useState('')
        const [customOptions, setCustomOptions] = useState<SelectOption[]>([])
        const [isAnimating, setIsAnimating] = useState(false)
        const [recentlyCreated, setRecentlyCreated] = useState<string | null>(
            null
        )
        const [focusedIndex, setFocusedIndex] = useState<number>(-1)
        const modalRef = useRef<HTMLDivElement>(null)
        const newItemInputRef = useRef<HTMLInputElement>(null)
        const searchInputRef = useRef<HTMLInputElement>(null)
        const listRef = useRef<HTMLDivElement>(null)

        // Combine original options with custom user-created options
        const allOptions = useMemo(
            () => [...options, ...customOptions],
            [options, customOptions]
        )

        // Filter options based on search
        const filteredOptions = useMemo(
            () =>
                allOptions.filter(
                    (option) =>
                        (option.label ?? '')
                            .toLowerCase()
                            .includes(searchTerm.toLowerCase()) &&
                        option.isvisible === false
                ),
            [allOptions, searchTerm]
        )

        // Handle checkbox toggle
        const toggleOption = useCallback(
            (value: string) => {
                setSelectedValues((prev) => {
                    const newSet = new Set(prev)
                    if (newSet.has(value)) {
                        newSet.delete(value)
                    } else {
                        if (!isMulti) {
                            newSet.clear()
                        }
                        newSet.add(value)
                    }
                    return newSet
                })
            },
            [isMulti]
        )

        // Handle creating a new item
        const handleCreateItem = useCallback(() => {
            const trimmedText = newItemText.trim()
            if (!trimmedText) return

            // Check if item already exists (handle non-string values)
            const existingOption = allOptions.find(
                (opt) =>
                    (opt.label ?? '').toLowerCase() ===
                        trimmedText.toLowerCase() ||
                    String(opt.value ?? '').toLowerCase() ===
                        trimmedText.toLowerCase()
            )

            if (existingOption) {
                // Item exists - just select it
                setSelectedValues((prev) => {
                    const newSet = new Set(prev)
                    if (!isMulti) {
                        newSet.clear()
                    }
                    newSet.add(existingOption.value)
                    return newSet
                })
                setRecentlyCreated(existingOption.value)
            } else {
                // Create new option
                const newValue = `custom_${Date.now()}_${trimmedText.replace(/\s+/g, '_')}`
                const newOption: SelectOption = {
                    value: newValue,
                    label: trimmedText,
                    isCustom: true,
                    isvisible: false,
                }

                setCustomOptions((prevOptions) => [...prevOptions, newOption])
                setSelectedValues((prev) => {
                    const newSet = new Set(prev)
                    if (!isMulti) {
                        newSet.clear()
                    }
                    newSet.add(newValue)
                    return newSet
                })
                setRecentlyCreated(newValue)
            }

            // Clear inputs
            setNewItemText('')
            setSearchTerm('')

            // Clear highlight after 2 seconds (legitimate UX delay for user feedback)
            setTimeout(() => setRecentlyCreated(null), 2000)

            // Scroll to show new item after render
            requestAnimationFrame(() => {
                listRef.current?.scrollTo({
                    top: listRef.current.scrollHeight,
                    behavior: 'smooth',
                })
            })
        }, [newItemText, allOptions, isMulti])

        // Handle Enter key
        const handleNewItemKeyDown = useCallback(
            (e: React.KeyboardEvent<HTMLInputElement>) => {
                if (e.key === 'Enter') {
                    e.preventDefault()
                    handleCreateItem()
                }
            },
            [handleCreateItem]
        )

        // Keyboard navigation for the list
        const handleListKeyDown = useCallback(
            (e: React.KeyboardEvent) => {
                if (filteredOptions.length === 0) return

                switch (e.key) {
                    case 'ArrowDown':
                        e.preventDefault()
                        setFocusedIndex((prev) =>
                            prev < filteredOptions.length - 1 ? prev + 1 : 0
                        )
                        break
                    case 'ArrowUp':
                        e.preventDefault()
                        setFocusedIndex((prev) =>
                            prev > 0 ? prev - 1 : filteredOptions.length - 1
                        )
                        break
                    case 'Enter':
                    case ' ':
                        e.preventDefault()
                        if (
                            focusedIndex >= 0 &&
                            focusedIndex < filteredOptions.length
                        ) {
                            toggleOption(filteredOptions[focusedIndex].value)
                        }
                        break
                    case 'Home':
                        e.preventDefault()
                        setFocusedIndex(0)
                        break
                    case 'End':
                        e.preventDefault()
                        setFocusedIndex(filteredOptions.length - 1)
                        break
                }
            },
            [filteredOptions, focusedIndex, toggleOption]
        )

        // Lock body scroll when open (with scrollbar compensation)
        useEffect(() => {
            if (isOpen) {
                const scrollbarWidth =
                    window.innerWidth - document.documentElement.clientWidth
                document.body.style.overflow = 'hidden'
                document.body.style.paddingRight = `${scrollbarWidth}px`
            } else {
                document.body.style.overflow = ''
                document.body.style.paddingRight = ''
            }
            return () => {
                document.body.style.overflow = ''
                document.body.style.paddingRight = ''
            }
        }, [isOpen])

        // Handle animation on open/close
        useEffect(() => {
            if (isOpen) {
                setIsAnimating(true)
                // Focus search input after render (requestAnimationFrame waits for paint)
                requestAnimationFrame(() => {
                    searchInputRef.current?.focus()
                })
            } else {
                setSelectedValues(new Set())
                setSearchTerm('')
                setNewItemText('')
                setCustomOptions([])
                setRecentlyCreated(null)
                setFocusedIndex(-1)
            }
        }, [isOpen])

        // Reset focused index when search changes
        useEffect(() => {
            setFocusedIndex(-1)
        }, [searchTerm])

        const getSelectedCount = () => selectedValues.size
        const isSubmitDisabled = selectedValues.size === 0

        const handleSubmit = useCallback(() => {
            const selected = allOptions.filter((opt) =>
                selectedValues.has(opt.value)
            )
            if (selected.length > 0) {
                onSubmit(selected)
                onClose()
            }
        }, [allOptions, selectedValues, onSubmit, onClose])

        const handleClose = useCallback(() => {
            setIsAnimating(false)
            setTimeout(() => onCloseRef.current(), 200)
        }, [])

        // Handle escape key
        useEffect(() => {
            if (!isOpen) return

            const handleEscape = (e: KeyboardEvent) => {
                if (e.key === 'Escape') {
                    handleClose()
                }
            }
            document.addEventListener('keydown', handleEscape)
            return () => document.removeEventListener('keydown', handleEscape)
        }, [isOpen, handleClose])

        if (!isOpen) return null

        return createPortal(
            <div
                className="fixed inset-0 z-[9999] overflow-y-auto"
                role="presentation"
            >
                <div className="flex min-h-full items-center justify-center p-3 sm:p-6">
                    {/* Backdrop with refined blur */}
                    <div
                        className={clsx(
                            'fixed inset-0 transition-all duration-300 ease-out',
                            isAnimating
                                ? 'bg-slate-900/60 dark:bg-black/70 backdrop-blur-xs'
                                : 'bg-transparent backdrop-blur-none'
                        )}
                        onClick={handleClose}
                        aria-hidden="true"
                    />

                    {/* Modal Container */}
                    <div
                        ref={modalRef}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="select-modal-title"
                        className={clsx(
                            'relative w-full transition-all duration-300 ease-out',
                            sizeClasses[size],
                            isAnimating
                                ? 'opacity-100 scale-100 translate-y-0'
                                : 'opacity-0 scale-[0.96] translate-y-4'
                        )}
                    >
                        {/* Modal Card - Insurance/Fintech Professional Design */}
                        <div
                            className={clsx(
                                'relative overflow-hidden rounded-2xl',
                                'bg-white dark:bg-slate-900',
                                'shadow-2xl shadow-slate-900/20 dark:shadow-black/60',
                                'ring-1 ring-slate-200/80 dark:ring-slate-700/50',
                                'border border-slate-100 dark:border-slate-800'
                            )}
                        >
                            {/* Decorative top gradient accent */}
                            <div className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-primary-500 via-primary-400 to-secondary-500" />

                            {/* Header */}
                            <div className="relative px-5 sm:px-6 pt-6 sm:pt-7 pb-4">
                                {/* Subtle mesh gradient background */}
                                <div
                                    className={clsx(
                                        'absolute inset-x-0 top-0 h-40 pointer-events-none',
                                        'bg-linear-to-br from-primary-50-60 via-transparent to-secondary-50-30',
                                        'dark:from-slate-800 dark:via-transparent dark:to-slate-800'
                                    )}
                                />

                                <div className="relative flex items-start justify-between gap-4">
                                    <div className="flex items-center gap-4 min-w-0">
                                        {/* Icon container with professional fintech styling */}
                                        <div
                                            className={clsx(
                                                'shrink-0 flex items-center justify-center',
                                                'w-12 h-12 rounded-xl',
                                                'bg-linear-to-br from-primary-600 to-primary-700',
                                                'dark:from-primary-500 dark:to-primary-600',
                                                'shadow-lg shadow-primary-500-30 dark:shadow-primary-500-20',
                                                'ring-4 ring-primary-500-10 dark:ring-primary-400-10'
                                            )}
                                        >
                                            <Icon
                                                className="w-5 h-5 text-white"
                                                strokeWidth={2}
                                            />
                                        </div>
                                        <div className="min-w-0">
                                            <h2
                                                id="select-modal-title"
                                                className={clsx(
                                                    'text-lg sm:text-xl font-bold',
                                                    'text-slate-900 dark:text-slate-50',
                                                    'tracking-tight truncate'
                                                )}
                                            >
                                                {title}
                                            </h2>
                                            {subtitle && (
                                                <p
                                                    className={clsx(
                                                        'text-sm mt-0.5 truncate',
                                                        'text-slate-500 dark:text-slate-400'
                                                    )}
                                                >
                                                    {subtitle}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Close button with refined hover */}
                                    <IconButton
                                        variant="ghost"
                                        onClick={handleClose}
                                        aria-label={t('common.close', 'Close')}
                                        className={clsx(
                                            'shrink-0 w-10 h-10 rounded-xl',
                                            'text-slate-400 dark:text-slate-500',
                                            'hover:text-slate-600 dark:hover:text-slate-300',
                                            'hover:bg-slate-100 dark:hover:bg-slate-800',
                                            'focus:outline-hidden focus:ring-2 focus:ring-primary-500-50',
                                            'active:scale-95'
                                        )}
                                        icon={
                                            <X
                                                className="w-5 h-5"
                                                strokeWidth={2}
                                            />
                                        }
                                    />
                                </div>
                            </div>

                            {/* Content Area */}
                            <div className="px-5 sm:px-6 pb-4 space-y-5">
                                {/* Search Section - Professional Input */}
                                <div className="relative">
                                    <label
                                        className="sr-only"
                                        htmlFor="select-modal-search"
                                    >
                                        {t('common.search', 'Search')}
                                    </label>
                                    <div className="relative group">
                                        <div
                                            className={clsx(
                                                'absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none',
                                                'transition-colors duration-200',
                                                'text-slate-400 dark:text-slate-500',
                                                'group-focus-within:text-primary-500 dark:group-focus-within:text-primary-400'
                                            )}
                                        >
                                            <Search
                                                className="w-5 h-5"
                                                strokeWidth={2}
                                            />
                                        </div>
                                        <input
                                            ref={searchInputRef}
                                            id="select-modal-search"
                                            type="text"
                                            value={searchTerm}
                                            onChange={(e) =>
                                                setSearchTerm(e.target.value)
                                            }
                                            placeholder={
                                                placeholder ||
                                                t(
                                                    'common.searchItems',
                                                    'Search items...'
                                                )
                                            }
                                            className={clsx(
                                                'w-full h-12 pl-11 pr-4',
                                                'text-sm font-medium',
                                                'bg-slate-50/80 dark:bg-slate-800',
                                                'border border-slate-200 dark:border-slate-700',
                                                'rounded-xl',
                                                'text-slate-900 dark:text-slate-100',
                                                'placeholder:text-slate-400 dark:placeholder:text-slate-500',
                                                'transition-all duration-200',
                                                'focus:outline-hidden',
                                                'focus:bg-white dark:focus:bg-slate-900',
                                                'focus:border-primary-500 dark:focus:border-primary-400',
                                                'focus:ring-4 focus:ring-primary-500-10 dark:focus:ring-primary-400'
                                            )}
                                        />
                                        {searchTerm && (
                                            <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                                                <IconButton
                                                    variant="ghost"
                                                    onClick={() =>
                                                        setSearchTerm('')
                                                    }
                                                    aria-label={t(
                                                        'common.clearSearch',
                                                        'Clear search'
                                                    )}
                                                    className={clsx(
                                                        'p-1 rounded-md',
                                                        'text-slate-400 hover:text-slate-600',
                                                        'dark:text-slate-500 dark:hover:text-slate-300'
                                                    )}
                                                    icon={
                                                        <X className="w-4 h-4" />
                                                    }
                                                />
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Create New Section - Visually distinct card */}
                                {creatable && (
                                    <div
                                        className={clsx(
                                            'relative p-4 rounded-xl',
                                            'bg-linear-to-br from-emerald-50 to-teal-50/50',
                                            'dark:from-slate-800 dark:to-slate-800',
                                            'border border-emerald-200/60 dark:border-emerald-800',
                                            'ring-1 ring-inset ring-emerald-500/5 dark:ring-emerald-400/5'
                                        )}
                                    >
                                        {/* Section header */}
                                        <div className="flex items-center gap-2 mb-3">
                                            <div
                                                className={clsx(
                                                    'flex items-center justify-center',
                                                    'w-6 h-6 rounded-lg',
                                                    'bg-emerald-500/10 dark:bg-emerald-400/10'
                                                )}
                                            >
                                                <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                            </div>
                                            <span
                                                className={clsx(
                                                    'text-xs font-semibold uppercase tracking-wider',
                                                    'text-emerald-700 dark:text-emerald-400'
                                                )}
                                            >
                                                {t(
                                                    'common.createNew',
                                                    'Create New'
                                                )}
                                            </span>
                                        </div>

                                        <div className="flex gap-2.5">
                                            <div className="relative flex-1">
                                                <input
                                                    ref={newItemInputRef}
                                                    type="text"
                                                    value={newItemText}
                                                    onChange={(e) =>
                                                        setNewItemText(
                                                            e.target.value
                                                        )
                                                    }
                                                    onKeyDown={
                                                        handleNewItemKeyDown
                                                    }
                                                    placeholder={
                                                        createPlaceholder ||
                                                        t(
                                                            'common.typeToCreate',
                                                            'Type to create new item...'
                                                        )
                                                    }
                                                    className={clsx(
                                                        'w-full h-11 px-4',
                                                        'text-sm font-medium',
                                                        'bg-white/90 dark:bg-slate-900/80',
                                                        'border border-emerald-200 dark:border-emerald-800/60',
                                                        'rounded-xl',
                                                        'text-slate-900 dark:text-slate-100',
                                                        'placeholder:text-slate-400 dark:placeholder:text-slate-500',
                                                        'transition-all duration-200',
                                                        'focus:outline-hidden',
                                                        'focus:border-emerald-500 dark:focus:border-emerald-400',
                                                        'focus:ring-4 focus:ring-emerald-500/10 dark:focus:ring-emerald-400/10'
                                                    )}
                                                />
                                            </div>
                                            <Button
                                                onClick={handleCreateItem}
                                                disabled={!newItemText.trim()}
                                                icon={
                                                    <Plus
                                                        className="w-4 h-4"
                                                        strokeWidth={2.5}
                                                    />
                                                }
                                                className={clsx(
                                                    'shrink-0 h-11 px-4 sm:px-5',
                                                    'text-sm font-semibold text-white',
                                                    'bg-linear-to-r from-emerald-600 to-teal-600',
                                                    'hover:from-emerald-500 hover:to-teal-500',
                                                    'dark:from-emerald-500 dark:to-teal-500',
                                                    'dark:hover:from-emerald-400 dark:hover:to-teal-400',
                                                    'rounded-xl',
                                                    'shadow-md shadow-emerald-500/25 dark:shadow-emerald-500/15',
                                                    'disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none',
                                                    'active:scale-[0.97]',
                                                    'focus:outline-hidden focus:ring-2 focus:ring-emerald-500/50'
                                                )}
                                            >
                                                <span className="hidden sm:inline">
                                                    {t(
                                                        'common.create',
                                                        'Create'
                                                    )}
                                                </span>
                                            </Button>
                                        </div>
                                    </div>
                                )}

                                {/* Options List */}
                                <div className="relative">
                                    {/* Section header with count */}
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="flex items-center gap-2">
                                            <Filter className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                                            <span
                                                className={clsx(
                                                    'text-xs font-semibold uppercase tracking-wider',
                                                    'text-slate-500 dark:text-slate-400'
                                                )}
                                            >
                                                {t(
                                                    'common.availableItems',
                                                    'Available Items'
                                                )}
                                            </span>
                                        </div>
                                        {filteredOptions.length > 0 && (
                                            <span
                                                className={clsx(
                                                    'text-xs font-medium',
                                                    'text-slate-400 dark:text-slate-500',
                                                    'tabular-nums'
                                                )}
                                            >
                                                {filteredOptions.length}{' '}
                                                {t('common.items', 'items')}
                                            </span>
                                        )}
                                    </div>

                                    {/* Scrollable list with refined styling */}
                                    <div
                                        ref={listRef}
                                        role="listbox"
                                        aria-multiselectable={isMulti}
                                        aria-label={t(
                                            'common.selectOptions',
                                            'Select options'
                                        )}
                                        tabIndex={0}
                                        onKeyDown={handleListKeyDown}
                                        className={clsx(
                                            'max-h-60 sm:max-h-72 overflow-y-auto overscroll-contain',
                                            'rounded-xl',
                                            'border border-slate-200 dark:border-slate-700',
                                            'bg-slate-50/50 dark:bg-slate-800',
                                            'focus:outline-hidden focus:ring-2 focus:ring-primary-500-30'
                                        )}
                                        style={{ scrollbarGutter: 'stable' }}
                                    >
                                        {filteredOptions.length === 0 ? (
                                            /* Empty State - Professional design */
                                            <div className="flex flex-col items-center justify-center py-12 px-4">
                                                <div
                                                    className={clsx(
                                                        'w-16 h-16 rounded-2xl mb-4',
                                                        'bg-slate-100 dark:bg-slate-800',
                                                        'flex items-center justify-center',
                                                        'ring-1 ring-slate-200/50 dark:ring-slate-700/50'
                                                    )}
                                                >
                                                    <PackageOpen
                                                        className="w-8 h-8 text-slate-400 dark:text-slate-500"
                                                        strokeWidth={1.5}
                                                    />
                                                </div>
                                                <p
                                                    className={clsx(
                                                        'text-sm font-medium text-center',
                                                        'text-slate-600 dark:text-slate-400'
                                                    )}
                                                >
                                                    {noOptionsMessage ||
                                                        t(
                                                            'common.noItemsFound',
                                                            'No items found'
                                                        )}
                                                </p>
                                                {creatable && searchTerm && (
                                                    <p
                                                        className={clsx(
                                                            'text-xs mt-1.5 text-center',
                                                            'text-slate-400 dark:text-slate-500'
                                                        )}
                                                    >
                                                        {t(
                                                            'common.tryCreating',
                                                            'Try creating a new item above'
                                                        )}
                                                    </p>
                                                )}
                                            </div>
                                        ) : (
                                            <div
                                                className="p-2 space-y-1"
                                                role="presentation"
                                            >
                                                {filteredOptions.map(
                                                    (option, index) => {
                                                        const isSelected =
                                                            selectedValues.has(
                                                                option.value
                                                            )
                                                        const isRecentlyCreated =
                                                            recentlyCreated ===
                                                            option.value
                                                        const isFocused =
                                                            focusedIndex ===
                                                            index

                                                        return (
                                                            <button
                                                                key={
                                                                    option.value
                                                                }
                                                                type="button"
                                                                role="option"
                                                                aria-selected={
                                                                    isSelected
                                                                }
                                                                onClick={() =>
                                                                    toggleOption(
                                                                        option.value
                                                                    )
                                                                }
                                                                className={clsx(
                                                                    'w-full flex items-start gap-3.5 p-3.5 rounded-xl text-left',
                                                                    'transition-all duration-200 ease-out',
                                                                    'group/option',
                                                                    'focus:outline-hidden',
                                                                    isRecentlyCreated && [
                                                                        'bg-emerald-100 dark:bg-slate-800',
                                                                        'ring-2 ring-emerald-500 dark:ring-emerald-400',
                                                                        'animate-pulse',
                                                                    ],
                                                                    !isRecentlyCreated &&
                                                                        isSelected && [
                                                                            'bg-primary-50 dark:bg-slate-800',
                                                                            'ring-1 ring-primary-300 dark:ring-primary-700',
                                                                            'shadow-xs',
                                                                        ],
                                                                    !isRecentlyCreated &&
                                                                        !isSelected && [
                                                                            'bg-white dark:bg-slate-800',
                                                                            'hover:bg-slate-100 dark:hover:bg-slate-700',
                                                                            'hover:ring-1 hover:ring-slate-200 dark:hover:ring-slate-600',
                                                                        ],
                                                                    isFocused &&
                                                                        !isRecentlyCreated && [
                                                                            'ring-2 ring-primary-500-50 dark:ring-primary-400',
                                                                            'bg-primary-50-50 dark:bg-slate-800',
                                                                        ]
                                                                )}
                                                                style={{
                                                                    animationDelay: `${index * 25}ms`,
                                                                }}
                                                            >
                                                                {/* Custom checkbox with professional styling */}
                                                                <div
                                                                    className={clsx(
                                                                        'shrink-0 w-5 h-5 mt-0.5 rounded-md',
                                                                        'flex items-center justify-center',
                                                                        'transition-all duration-200',
                                                                        isSelected
                                                                            ? [
                                                                                  'bg-primary-600 dark:bg-primary-500',
                                                                                  'border-2 border-primary-600 dark:border-primary-500',
                                                                                  'shadow-xs shadow-primary-500-30',
                                                                              ]
                                                                            : [
                                                                                  'border-2 border-slate-300 dark:border-slate-600',
                                                                                  'bg-white dark:bg-slate-800',
                                                                                  'group-hover/option:border-primary-400 dark:group-hover/option:border-primary-500',
                                                                                  'group-hover/option:scale-105',
                                                                              ]
                                                                    )}
                                                                >
                                                                    <Check
                                                                        className={clsx(
                                                                            'w-3 h-3 text-white',
                                                                            'transition-all duration-200',
                                                                            isSelected
                                                                                ? 'opacity-100 scale-100'
                                                                                : 'opacity-0 scale-50'
                                                                        )}
                                                                        strokeWidth={
                                                                            3
                                                                        }
                                                                    />
                                                                </div>

                                                                {/* Label */}
                                                                <div className="flex-1 min-w-0">
                                                                    <span
                                                                        className={clsx(
                                                                            'text-sm leading-relaxed block',
                                                                            'transition-colors duration-200',
                                                                            isSelected
                                                                                ? 'text-slate-900 dark:text-slate-50 font-medium'
                                                                                : 'text-slate-600 dark:text-slate-300 group-hover/option:text-slate-900 dark:group-hover/option:text-slate-100'
                                                                        )}
                                                                    >
                                                                        {
                                                                            option.label
                                                                        }
                                                                    </span>
                                                                    {option.description && (
                                                                        <span
                                                                            className={clsx(
                                                                                'text-xs mt-0.5 block',
                                                                                'text-slate-400 dark:text-slate-500'
                                                                            )}
                                                                        >
                                                                            {
                                                                                option.description
                                                                            }
                                                                        </span>
                                                                    )}
                                                                    {option.isCustom && (
                                                                        <span
                                                                            className={clsx(
                                                                                'inline-flex items-center gap-1 mt-1.5',
                                                                                'text-xs font-medium',
                                                                                'text-emerald-600 dark:text-emerald-400'
                                                                            )}
                                                                        >
                                                                            <Sparkles className="w-3 h-3" />
                                                                            {t(
                                                                                'common.customItem',
                                                                                'Custom'
                                                                            )}
                                                                        </span>
                                                                    )}
                                                                </div>

                                                                {/* Selection indicator */}
                                                                {isSelected && (
                                                                    <div
                                                                        className={clsx(
                                                                            'shrink-0',
                                                                            'w-2 h-2 rounded-full',
                                                                            'bg-primary-500 dark:bg-primary-400'
                                                                        )}
                                                                    />
                                                                )}
                                                            </button>
                                                        )
                                                    }
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Selection count indicator - Professional badge */}
                                {getSelectedCount() > 0 && (
                                    <div
                                        className={clsx(
                                            'flex items-center gap-3 py-3 px-4 rounded-xl',
                                            'bg-linear-to-r from-primary-50 to-primary-50-50',
                                            'dark:from-slate-800 dark:to-slate-800',
                                            'border border-primary-200-60 dark:border-primary-800',
                                            'shadow-xs'
                                        )}
                                    >
                                        <div
                                            className={clsx(
                                                'w-7 h-7 rounded-lg',
                                                'bg-primary-600 dark:bg-primary-500',
                                                'flex items-center justify-center',
                                                'shadow-xs shadow-primary-500-30'
                                            )}
                                        >
                                            <span className="text-xs font-bold text-white tabular-nums">
                                                {getSelectedCount()}
                                            </span>
                                        </div>
                                        <span
                                            className={clsx(
                                                'text-sm font-medium',
                                                'text-primary-700 dark:text-primary-300'
                                            )}
                                        >
                                            {isMulti
                                                ? t(
                                                      'common.itemsSelected',
                                                      'item(s) selected'
                                                  )
                                                : t(
                                                      'common.itemSelected',
                                                      'item selected'
                                                  )}
                                        </span>
                                    </div>
                                )}
                            </div>

                            {/* Footer - Professional action bar */}
                            <div
                                className={clsx(
                                    'flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3',
                                    'px-5 sm:px-6 py-4',
                                    'bg-slate-50/80 dark:bg-slate-800',
                                    'border-t border-slate-200/80 dark:border-slate-700'
                                )}
                            >
                                <Button
                                    variant="ghost"
                                    onClick={handleClose}
                                    className={clsx(
                                        'h-11 px-5',
                                        'text-sm font-medium',
                                        'text-slate-600 dark:text-slate-400',
                                        'hover:text-slate-900 dark:hover:text-slate-100',
                                        'hover:bg-slate-100 dark:hover:bg-slate-700',
                                        'rounded-xl',
                                        'active:scale-[0.98]',
                                        'focus:outline-hidden focus:ring-2 focus:ring-slate-500/30'
                                    )}
                                >
                                    {cancelLabel ||
                                        t('common.cancel', 'Cancel')}
                                </Button>
                                <Button
                                    variant="primary"
                                    onClick={handleSubmit}
                                    disabled={isSubmitDisabled}
                                    icon={
                                        <Plus
                                            className="w-4 h-4"
                                            strokeWidth={2.5}
                                        />
                                    }
                                    className={clsx(
                                        'h-11 px-6',
                                        'text-sm font-semibold text-white',
                                        'bg-linear-to-r from-primary-600 to-primary-700',
                                        'hover:from-primary-500 hover:to-primary-600',
                                        'dark:from-primary-500 dark:to-primary-600',
                                        'dark:hover:from-primary-400 dark:hover:to-primary-500',
                                        'rounded-xl',
                                        'shadow-lg shadow-primary-500-30 dark:shadow-primary-500-20',
                                        'disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none',
                                        'active:scale-[0.98]',
                                        'focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-primary-500',
                                        'dark:focus:ring-offset-slate-900'
                                    )}
                                >
                                    {submitLabel ||
                                        t('common.addSelected', 'Add Selected')}
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>,
            document.body
        )
    }
)

SelectModal.displayName = 'SelectModal'

export default SelectModal
