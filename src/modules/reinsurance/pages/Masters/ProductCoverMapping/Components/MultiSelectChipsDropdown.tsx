import type { SelectOption } from '@/components/ui'
import { clsx } from 'clsx'
import { ChevronDown, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from '@/context/LanguageContext'

interface MultiSelectChipsDropdownProps {
    value: string[]
    onChange: (value: string[]) => void
    options: SelectOption[]
    placeholder?: string
    maxVisibleChips?: number
    disabled?: boolean
}

export const MultiSelectChipsDropdown = ({
    value,
    onChange,
    options,
    placeholder,
    maxVisibleChips = 2,
    disabled = false,
}: MultiSelectChipsDropdownProps) => {
    const { t } = useTranslation()
    const [isOpen, setIsOpen] = useState(false)
    const [search, setSearch] = useState('')
    const triggerRef = useRef<HTMLDivElement>(null)
    const dropdownRef = useRef<HTMLDivElement>(null)
    const searchRef = useRef<HTMLInputElement>(null)

    const finalPlaceholder = placeholder || t('common.select', 'Select...')

    const selectedOptions = useMemo(() => {
        return value
            .map((v) => options.find((o) => o.value === v))
            .filter(Boolean) as SelectOption[]
    }, [value, options])

    const filteredOptions = useMemo(() => {
        if (!search) return options
        const term = search?.toLowerCase()
        return options.filter(
            (opt) =>
                opt.label?.toLowerCase().includes(term) ||
                String(opt.value)?.toLowerCase().includes(term)
        )
    }, [options, search])

    const visibleChips = selectedOptions.slice(0, maxVisibleChips)
    const remainingCount = selectedOptions.length - maxVisibleChips

    const [position, setPosition] = useState({ top: 0, left: 0, width: 0 })

    const updatePosition = useCallback(() => {
        if (!triggerRef.current) return
        const rect = triggerRef.current.getBoundingClientRect()
        const spaceBelow = window.innerHeight - rect.bottom
        const dropdownHeight = Math.min(filteredOptions.length * 40 + 60, 320)

        setPosition({
            top:
                spaceBelow > dropdownHeight
                    ? rect.bottom + 4
                    : rect.top - dropdownHeight - 4,
            left: rect.left,
            width: rect.width,
        })
    }, [filteredOptions.length])

    const handleOpen = useCallback(() => {
        if (disabled) return
        setIsOpen(true)
        setSearch('')
        updatePosition()
    }, [disabled, updatePosition])

    const handleClose = useCallback(() => {
        setIsOpen(false)
        setSearch('')
    }, [])

    const handleToggleOption = useCallback(
        (optValue: string) => {
            const newValues = value.includes(optValue)
                ? value.filter((v) => v !== optValue)
                : [...value, optValue]
            onChange(newValues)
        },
        [value, onChange]
    )

    const handleRemoveChip = useCallback(
        (e: React.MouseEvent, optValue: string) => {
            e.stopPropagation()
            onChange(value.filter((v) => v !== optValue))
        },
        [value, onChange]
    )

    useEffect(() => {
        if (!isOpen) return
        const handleClickOutside = (e: MouseEvent) => {
            if (
                !triggerRef.current?.contains(e.target as Node) &&
                !dropdownRef.current?.contains(e.target as Node)
            ) {
                handleClose()
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () =>
            document.removeEventListener('mousedown', handleClickOutside)
    }, [isOpen, handleClose])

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

    useEffect(() => {
        if (isOpen) {
            requestAnimationFrame(() => {
                searchRef.current?.focus()
            })
        }
    }, [isOpen])

    return (
        <>
            <div
                ref={triggerRef}
                onClick={() => (isOpen ? handleClose() : handleOpen())}
                className={clsx(
                    'min-h-[38px] px-3 py-1.5 rounded-lg cursor-pointer',
                    'bg-white dark:bg-slate-800',
                    'border border-slate-200 dark:border-slate-600',
                    'hover:border-primary-300 dark:hover:border-primary-500',
                    'focus-within:ring-2 focus-within:border-primary-500 dark:focus-within:border-primary-400',
                    'transition-all duration-200',
                    isOpen &&
                        'ring-2 border-primary-500 dark:border-primary-400',
                    disabled && 'opacity-60 cursor-not-allowed'
                )}
                style={
                    {
                        '--tw-ring-color':
                            'rgb(var(--color-primary-500) / 0.3)',
                    } as React.CSSProperties
                }
            >
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap flex-1 min-w-0">
                        {selectedOptions.length === 0 ? (
                            <span className="text-sm text-slate-400 dark:text-slate-500">
                                {finalPlaceholder}
                            </span>
                        ) : (
                            <>
                                {visibleChips.map((opt) => (
                                    <span
                                        key={String(opt.value)}
                                        className={clsx(
                                            'inline-flex items-center gap-1 px-2 py-0.5 rounded-md',
                                            'bg-primary-50 dark:bg-slate-700',
                                            'text-xs font-medium text-primary-700 dark:text-primary-300',
                                            'border border-primary-200 dark:border-slate-600'
                                        )}
                                    >
                                        <span className="truncate max-w-[100px]">
                                            {opt.label}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={(e) =>
                                                handleRemoveChip(
                                                    e,
                                                    String(opt.value)
                                                )
                                            }
                                            className="p-0.5 hover:bg-primary-100 dark:hover:bg-slate-600 rounded transition-colors"
                                        >
                                            <X className="w-3 h-3" />
                                        </button>
                                    </span>
                                ))}
                                {remainingCount > 0 && (
                                    <span
                                        className={clsx(
                                            'inline-flex items-center px-2 py-0.5 rounded-md',
                                            'bg-slate-100 dark:bg-slate-700',
                                            'text-xs font-medium text-slate-600 dark:text-slate-300',
                                            'border border-slate-200 dark:border-slate-600'
                                        )}
                                    >
                                        +{remainingCount}{' '}
                                        {t('common.more', 'more')}
                                    </span>
                                )}
                            </>
                        )}
                    </div>
                    <ChevronDown
                        className={clsx(
                            'w-4 h-4 shrink-0 text-slate-400 dark:text-slate-500 transition-transform duration-200',
                            isOpen && 'rotate-180'
                        )}
                    />
                </div>
            </div>

            {isOpen &&
                createPortal(
                    <div
                        ref={dropdownRef}
                        className={clsx(
                            'fixed z-[9999]',
                            'bg-white dark:bg-slate-800',
                            'border border-slate-200 dark:border-slate-600',
                            'rounded-xl shadow-xl shadow-slate-900/10 dark:shadow-black/30',
                            'overflow-hidden',
                            'animate-fade-in'
                        )}
                        style={{
                            top: position.top,
                            left: position.left,
                            width: position.width,
                            minWidth: 200,
                        }}
                    >
                        <div className="p-2 border-b border-slate-100 dark:border-slate-700">
                            <input
                                ref={searchRef}
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder={t('common.search', 'Search...')}
                                className={clsx(
                                    'w-full h-8 px-3 text-xs',
                                    'bg-slate-50 dark:bg-slate-900',
                                    'border border-slate-200 dark:border-slate-600',
                                    'rounded-lg',
                                    'text-slate-700 dark:text-slate-200',
                                    'placeholder:text-slate-400 dark:placeholder:text-slate-500',
                                    'focus:outline-hidden focus:border-primary-500 dark:focus:border-primary-400'
                                )}
                            />
                        </div>

                        <div className="max-h-56 overflow-y-auto overscroll-contain p-1">
                            {filteredOptions.length === 0 ? (
                                <div className="py-6 px-3 text-center text-xs text-slate-400 dark:text-slate-500">
                                    {t(
                                        'common.noOptionsFound',
                                        'No options found'
                                    )}
                                </div>
                            ) : (
                                filteredOptions.map((opt) => {
                                    const isSelected = value.includes(
                                        String(opt.value)
                                    )
                                    return (
                                        <button
                                            key={String(opt.value)}
                                            type="button"
                                            onClick={() =>
                                                handleToggleOption(
                                                    String(opt.value)
                                                )
                                            }
                                            className={clsx(
                                                'w-full flex items-center gap-2 px-3 py-2 text-left',
                                                'text-sm rounded-lg',
                                                'transition-colors duration-100',
                                                isSelected
                                                    ? 'bg-primary-50 dark:bg-slate-700 text-primary-700 dark:text-primary-300'
                                                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                            )}
                                        >
                                            <span
                                                className={clsx(
                                                    'w-4 h-4 rounded border flex items-center justify-center shrink-0',
                                                    isSelected
                                                        ? 'bg-primary-500 border-primary-500 text-white'
                                                        : 'border-slate-300 dark:border-slate-500'
                                                )}
                                            >
                                                {isSelected && (
                                                    <svg
                                                        className="w-3 h-3"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="3"
                                                    >
                                                        <polyline points="20 6 9 17 4 12" />
                                                    </svg>
                                                )}
                                            </span>
                                            <span className="flex-1 truncate">
                                                {opt.label}
                                            </span>
                                        </button>
                                    )
                                })
                            )}
                        </div>

                        {value.length > 0 && (
                            <div className="px-3 py-2 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between">
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                    {value.length}{' '}
                                    {t('common.selected', 'selected')}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => onChange([])}
                                    className="text-xs text-primary-600 dark:text-primary-400 hover:underline"
                                >
                                    {t('common.clearAll', 'Clear all')}
                                </button>
                            </div>
                        )}
                    </div>,
                    document.body
                )}
        </>
    )
}
