import React, { useCallback, useId } from 'react'
import { clsx } from 'clsx'
import { Check, Sparkles, Lock } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'

export interface CheckboxItemProps {
    /** Unique identifier */
    id: string
    /** Label text */
    label: string
    /** Optional description text */
    description?: string
    /** Whether the item is checked */
    checked?: boolean
    /** Change handler */
    onChange?: (id: string) => void
    /** Disabled state */
    disabled?: boolean
    /** Accent color variant */
    variant?:
        | 'blue'
        | 'emerald'
        | 'amber'
        | 'purple'
        | 'rose'
        | 'primary'
        | 'slate'
    /** Size variant */
    size?: 'sm' | 'md' | 'lg'
    /** Additional class names */
    className?: string
    /** Show as custom/new item */
    isCustom?: boolean
}

// Variant color configurations with professional fintech styling
const variantConfig = {
    blue: {
        checked: {
            checkbox:
                'bg-blue-600 dark:bg-blue-500 border-blue-600 dark:border-blue-500',
            bg: 'bg-blue-50/80 dark:bg-slate-800',
            ring: 'ring-blue-200 dark:ring-slate-700',
            text: 'text-blue-700 dark:text-blue-300',
        },
        unchecked: {
            hover: 'hover:border-blue-400 dark:hover:border-blue-500',
        },
    },
    emerald: {
        checked: {
            checkbox:
                'bg-emerald-600 dark:bg-emerald-500 border-emerald-600 dark:border-emerald-500',
            bg: 'bg-emerald-50/80 dark:bg-slate-800',
            ring: 'ring-emerald-200 dark:ring-slate-700',
            text: 'text-emerald-700 dark:text-emerald-300',
        },
        unchecked: {
            hover: 'hover:border-emerald-400 dark:hover:border-emerald-500',
        },
    },
    amber: {
        checked: {
            checkbox:
                'bg-amber-600 dark:bg-amber-500 border-amber-600 dark:border-amber-500',
            bg: 'bg-amber-50/80 dark:bg-slate-800',
            ring: 'ring-amber-200 dark:ring-slate-700',
            text: 'text-amber-700 dark:text-amber-300',
        },
        unchecked: {
            hover: 'hover:border-amber-400 dark:hover:border-amber-500',
        },
    },
    purple: {
        checked: {
            checkbox:
                'bg-purple-600 dark:bg-purple-500 border-purple-600 dark:border-purple-500',
            bg: 'bg-purple-50/80 dark:bg-slate-800',
            ring: 'ring-purple-200 dark:ring-slate-700',
            text: 'text-purple-700 dark:text-purple-300',
        },
        unchecked: {
            hover: 'hover:border-purple-400 dark:hover:border-purple-500',
        },
    },
    rose: {
        checked: {
            checkbox:
                'bg-rose-600 dark:bg-rose-500 border-rose-600 dark:border-rose-500',
            bg: 'bg-rose-50/80 dark:bg-slate-800',
            ring: 'ring-rose-200 dark:ring-slate-700',
            text: 'text-rose-700 dark:text-rose-300',
        },
        unchecked: {
            hover: 'hover:border-rose-400 dark:hover:border-rose-500',
        },
    },
    primary: {
        checked: {
            checkbox:
                'bg-primary-600 dark:bg-primary-500 border-primary-600 dark:border-primary-500',
            bg: 'bg-primary-50-80 dark:bg-slate-800',
            ring: 'ring-primary-200 dark:ring-slate-700',
            text: 'text-primary-700 dark:text-primary-300',
        },
        unchecked: {
            hover: 'hover:border-primary-400 dark:hover:border-primary-500',
        },
    },
    slate: {
        checked: {
            checkbox:
                'bg-slate-600 dark:bg-slate-500 border-slate-600 dark:border-slate-500',
            bg: 'bg-slate-100/80 dark:bg-slate-800',
            ring: 'ring-slate-200 dark:ring-slate-700',
            text: 'text-slate-700 dark:text-slate-300',
        },
        unchecked: {
            hover: 'hover:border-slate-400 dark:hover:border-slate-500',
        },
    },
}

// Size configurations
const sizeConfig = {
    sm: {
        container: 'p-2.5',
        checkbox: 'w-4 h-4',
        checkIcon: 'w-2.5 h-2.5',
        label: 'text-xs',
        description: 'text-[10px]',
        gap: 'gap-2.5',
    },
    md: {
        container: 'p-3.5',
        checkbox: 'w-5 h-5',
        checkIcon: 'w-3 h-3',
        label: 'text-sm',
        description: 'text-xs',
        gap: 'gap-3',
    },
    lg: {
        container: 'p-4',
        checkbox: 'w-6 h-6',
        checkIcon: 'w-3.5 h-3.5',
        label: 'text-base',
        description: 'text-sm',
        gap: 'gap-3.5',
    },
}

export const CheckboxItem = ({
    id,
    label,
    description,
    checked = false,
    onChange,
    disabled = false,
    variant = 'primary',
    size = 'md',
    className = '',
    isCustom = false,
}: CheckboxItemProps) => {
    const { t } = useTranslation()
    const uniqueId = useId()
    const inputId = `checkbox-${id}-${uniqueId}`
    const config = variantConfig[variant]
    const sizeStyles = sizeConfig[size]

    const handleClick = useCallback(() => {
        if (!disabled && onChange) {
            onChange(id)
        }
    }, [disabled, onChange, id])

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if ((e.key === 'Enter' || e.key === ' ') && !disabled && onChange) {
                e.preventDefault()
                onChange(id)
            }
        },
        [disabled, onChange, id]
    )

    return (
        <div
            role="checkbox"
            aria-checked={checked}
            aria-disabled={disabled}
            aria-labelledby={`${inputId}-label`}
            tabIndex={disabled ? -1 : 0}
            onClick={handleClick}
            onKeyDown={handleKeyDown}
            className={clsx(
                // Base styles
                'group/item relative flex items-start rounded-xl text-left w-full',
                'transition-all duration-200 ease-out',
                'select-none',
                sizeStyles.container,
                sizeStyles.gap,

                // Disabled state
                disabled && 'opacity-50 cursor-not-allowed',
                !disabled && 'cursor-pointer',

                // Checked state styling
                checked
                    ? [
                          config.checked.bg,
                          'ring-1',
                          config.checked.ring,
                          'shadow-xs',
                      ]
                    : [
                          // Unchecked state
                          'bg-white dark:bg-slate-800',
                          'hover:bg-slate-50 dark:hover:bg-slate-800',
                          'ring-1 ring-slate-200/80 dark:ring-slate-700/60',
                          'hover:ring-slate-300 dark:hover:ring-slate-600',
                          'hover:shadow-xs',
                      ],

                // Focus styles
                'focus:outline-hidden',
                'focus-visible:ring-2',
                checked
                    ? 'focus-visible:ring-offset-2 focus-visible:ring-primary-500 dark:focus-visible:ring-primary-400'
                    : 'focus-visible:ring-offset-2 focus-visible:ring-slate-400 dark:focus-visible:ring-slate-500',
                'dark:focus-visible:ring-offset-slate-900',

                className
            )}
        >
            {/* Custom Checkbox with professional styling */}
            <div
                className={clsx(
                    'relative shrink-0 mt-0.5 rounded-md border-2',
                    'flex items-center justify-center',
                    'transition-all duration-200 ease-out',
                    sizeStyles.checkbox,
                    checked
                        ? [config.checked.checkbox, 'shadow-xs']
                        : [
                              'border-slate-300 dark:border-slate-600',
                              'bg-white dark:bg-slate-800',
                              !disabled && config.unchecked.hover,
                              !disabled && 'group-hover/item:scale-105',
                          ]
                )}
            >
                <Check
                    className={clsx(
                        'text-white transition-all duration-200',
                        sizeStyles.checkIcon,
                        checked ? 'opacity-100 scale-100' : 'opacity-0 scale-50'
                    )}
                    strokeWidth={3}
                />
            </div>

            {/* Label and Description */}
            <div className="flex-1 min-w-0">
                <p
                    id={`${inputId}-label`}
                    className={clsx(
                        'leading-relaxed transition-colors duration-200',
                        sizeStyles.label,
                        checked
                            ? clsx(
                                  'font-medium text-slate-900 dark:text-slate-100'
                              )
                            : 'text-slate-600 dark:text-slate-300 group-hover/item:text-slate-900 dark:group-hover/item:text-slate-100'
                    )}
                >
                    {label}
                </p>
                {description && (
                    <p
                        className={clsx(
                            'mt-0.5 text-slate-500 dark:text-slate-400',
                            sizeStyles.description
                        )}
                    >
                        {description}
                    </p>
                )}
                {isCustom && (
                    <span
                        className={clsx(
                            'inline-flex items-center gap-1 mt-1',
                            'text-emerald-600 dark:text-emerald-400',
                            size === 'sm' ? 'text-[10px]' : 'text-xs',
                            'font-medium'
                        )}
                    >
                        <Sparkles
                            className={
                                size === 'sm' ? 'w-2.5 h-2.5' : 'w-3 h-3'
                            }
                        />
                        {t('common.customItem', 'Custom')}
                    </span>
                )}
            </div>

            {/* Selection indicator dot or lock icon for disabled */}
            {disabled ? (
                <div className="shrink-0 self-center relative group/lock">
                    <Lock
                        className={clsx(
                            'text-slate-400 dark:text-slate-500',
                            size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5'
                        )}
                    />
                    {/* Tooltip */}
                    <span
                        className={clsx(
                            'absolute z-50 whitespace-nowrap px-2 py-1 rounded text-xs',
                            'bg-slate-900 dark:bg-slate-700 text-white',
                            'opacity-0 group-hover/lock:opacity-100 transition-opacity duration-200',
                            'pointer-events-none',
                            'bottom-full mb-1 right-0',
                            'shadow-lg'
                        )}
                    >
                        {t(
                            'common.noPermissionToEdit',
                            'You do not have permission to edit this item'
                        )}
                    </span>
                </div>
            ) : (
                checked && (
                    <div
                        className={clsx(
                            'shrink-0 self-center',
                            'rounded-full',
                            size === 'sm' ? 'w-1.5 h-1.5' : 'w-2 h-2',
                            variant === 'primary'
                                ? 'bg-primary-500 dark:bg-primary-400'
                                : variant === 'blue'
                                  ? 'bg-blue-500 dark:bg-blue-400'
                                  : variant === 'emerald'
                                    ? 'bg-emerald-500 dark:bg-emerald-400'
                                    : variant === 'amber'
                                      ? 'bg-amber-500 dark:bg-amber-400'
                                      : variant === 'purple'
                                        ? 'bg-purple-500 dark:bg-purple-400'
                                        : variant === 'rose'
                                          ? 'bg-rose-500 dark:bg-rose-400'
                                          : 'bg-slate-500 dark:bg-slate-400'
                        )}
                    />
                )
            )}
        </div>
    )
}

export interface CheckboxListProps {
    /** List of items */
    items: Array<{
        id: string
        label: string
        description?: string
        checked?: boolean
        isCustom?: boolean
        /** Per-item disabled state (takes precedence over global disabled) */
        disabled?: boolean
    }>
    /** Change handler */
    onChange?: (id: string) => void
    /** Grid columns (responsive) */
    columns?: 1 | 2 | 3 | 4
    /** Accent color variant */
    variant?:
        | 'blue'
        | 'emerald'
        | 'amber'
        | 'purple'
        | 'rose'
        | 'primary'
        | 'slate'
    /** Size variant */
    size?: 'sm' | 'md' | 'lg'
    /** Additional class names */
    className?: string
    /** Gap between items */
    gap?: 'sm' | 'md' | 'lg'
    /** Disable all items (overridden by per-item disabled if set) */
    disabled?: boolean
}

const gapConfig = {
    sm: 'gap-2',
    md: 'gap-3',
    lg: 'gap-4',
}

const gridColsConfig = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
}

export const CheckboxList = ({
    items,
    onChange,
    columns = 2,
    variant = 'primary',
    size = 'md',
    className = '',
    gap = 'md',
    disabled = false,
}: CheckboxListProps) => {
    const { t } = useTranslation()

    if (items.length === 0) {
        return (
            <div
                className={clsx(
                    'flex flex-col items-center justify-center py-8 px-4',
                    'text-center',
                    className
                )}
            >
                <div
                    className={clsx(
                        'w-12 h-12 rounded-xl mb-3',
                        'bg-slate-100 dark:bg-slate-800',
                        'flex items-center justify-center'
                    )}
                >
                    <Check
                        className="w-6 h-6 text-slate-400 dark:text-slate-500"
                        strokeWidth={1.5}
                    />
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    {t('common.noItemsAvailable', 'No items available')}
                </p>
            </div>
        )
    }

    return (
        <div
            role="group"
            aria-label={t('common.checkboxGroup', 'Checkbox group')}
            className={clsx(
                'grid',
                gridColsConfig[columns],
                gapConfig[gap],
                className
            )}
        >
            {items.map((item, index) => (
                <div
                    key={item.id}
                    className="animate-fade-in"
                    style={{
                        animationDelay: `${index * 40}ms`,
                        animationFillMode: 'backwards',
                    }}
                >
                    <CheckboxItem
                        id={item.id}
                        label={item.label}
                        description={item.description}
                        checked={item.checked}
                        onChange={onChange}
                        variant={variant}
                        size={size}
                        disabled={item.disabled ?? disabled}
                        isCustom={item.isCustom}
                    />
                </div>
            ))}
        </div>
    )
}

// Compact checkbox variant for inline use
export interface CompactCheckboxProps {
    /** Unique identifier */
    id: string
    /** Label text */
    label: string
    /** Whether checked */
    checked?: boolean
    /** Change handler */
    onChange?: (id: string) => void
    /** Disabled state */
    disabled?: boolean
    /** Accent color */
    variant?: 'primary' | 'slate'
    /** Additional class names */
    className?: string
}

export const CompactCheckbox = ({
    id,
    label,
    checked = false,
    onChange,
    disabled = false,
    variant = 'primary',
    className = '',
}: CompactCheckboxProps) => {
    const uniqueId = useId()
    const inputId = `compact-checkbox-${id}-${uniqueId}`

    const handleClick = useCallback(() => {
        if (!disabled && onChange) {
            onChange(id)
        }
    }, [disabled, onChange, id])

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if ((e.key === 'Enter' || e.key === ' ') && !disabled && onChange) {
                e.preventDefault()
                onChange(id)
            }
        },
        [disabled, onChange, id]
    )

    return (
        <label
            htmlFor={inputId}
            className={clsx(
                'inline-flex items-center gap-2 cursor-pointer group',
                'transition-colors duration-150',
                disabled && 'opacity-50 cursor-not-allowed',
                className
            )}
        >
            <div
                role="checkbox"
                aria-checked={checked}
                tabIndex={disabled ? -1 : 0}
                onClick={handleClick}
                onKeyDown={handleKeyDown}
                className={clsx(
                    'relative shrink-0 w-4 h-4 rounded',
                    'border-2 transition-all duration-150',
                    'flex items-center justify-center',
                    'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-1',
                    checked
                        ? [
                              variant === 'primary'
                                  ? 'bg-primary-600 dark:bg-primary-500 border-primary-600 dark:border-primary-500'
                                  : 'bg-slate-600 dark:bg-slate-500 border-slate-600 dark:border-slate-500',
                              'focus-visible:ring-primary-500',
                          ]
                        : [
                              'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800',
                              !disabled &&
                                  'group-hover:border-primary-400 dark:group-hover:border-primary-500',
                              'focus-visible:ring-slate-400',
                          ]
                )}
            >
                <Check
                    className={clsx(
                        'w-2.5 h-2.5 text-white transition-all duration-150',
                        checked ? 'opacity-100 scale-100' : 'opacity-0 scale-50'
                    )}
                    strokeWidth={3}
                />
            </div>
            <span
                className={clsx(
                    'text-sm transition-colors duration-150',
                    checked
                        ? 'font-medium text-slate-900 dark:text-slate-100'
                        : 'text-slate-600 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-slate-100'
                )}
            >
                {label}
            </span>
        </label>
    )
}

export default CheckboxItem
