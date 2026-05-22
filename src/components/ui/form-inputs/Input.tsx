import { clsx } from 'clsx'
import { AlertCircle, CheckCircle, Lightbulb, Lock, X } from 'lucide-react'
import React, { forwardRef, isValidElement, cloneElement } from 'react'
import { useFieldRegistry } from '@/context/FormProgressContext'
import { IconButton } from '@/components/ui/Button'

type InputSize = 'sm' | 'md' | 'lg'

/** Icon size classes for each input size variant */
const ICON_SIZE_CLASSES: Record<InputSize, string> = {
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
}

/**
 * Renders an icon with positioning and sizing classes for use inside Input.
 * @param interactive - If true, allows pointer events (for clickable icons like password toggle)
 */
function renderIcon(
    icon: React.ReactNode,
    size: InputSize,
    position: 'left' | 'right',
    colorClass: string,
    interactive = false
): React.ReactNode {
    if (!isValidElement(icon)) return icon

    const sizeClass = ICON_SIZE_CLASSES[size]
    const positionClass = position === 'left' ? 'left-3' : 'right-3'
    const existingClassName =
        (icon.props as { className?: string }).className || ''

    return cloneElement(icon as React.ReactElement<{ className?: string }>, {
        className: clsx(
            'absolute top-1/2 -translate-y-1/2 z-10 transition-colors',
            positionClass,
            !interactive && 'pointer-events-none',
            !interactive && sizeClass,
            !interactive && colorClass,
            existingClassName
        ),
    })
}

// Blocked keys for number inputs (prevents scientific notation and invalid characters)
const NUMBER_INPUT_BLOCKED_KEYS = new Set(['e', 'E', '+', '-', '*', '/', ' '])

interface InputProps extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'size'
> {
    /** Field name - used for form tracking and native form submission */
    name?: string
    label?: string
    error?: string
    helperText?: string
    leftIcon?: React.ReactNode
    rightIcon?: React.ReactNode
    success?: boolean
    variant?: 'default' | 'filled' | 'outlined'
    /** Size of the input - sm for compact, md for default, lg for larger */
    size?: InputSize
    /** ID for the input - auto-generated if label is provided */
    id?: string
    /** Show character count when maxLength is set */
    showCount?: boolean
    /** Additional class names for the outer wrapper */
    wrapperClassName?: string
    /** Additional class names for the input element (merged with className) */
    inputClassName?: string
    /** Additional class names for the left icon container */
    leftIconClassName?: string
    /** Additional class names for the right icon container */
    rightIconClassName?: string
    /** Additional class names for the label element */
    labelClassName?: string
    /** Allow pointer events on right icon (for clickable icons like password toggle) */
    rightIconClickable?: boolean
    /** Show locked state with lock icon and muted styling (for non-editable fields in edit mode) */
    locked?: boolean
    /** Tooltip text to show on hover when locked */
    lockedTooltip?: string
    /** Show a clear (X) icon when the input has a value. Hidden by default. */
    clearable?: boolean
    /** Callback when clear icon is clicked. If not provided, clears via a synthetic change event. */
    onClear?: () => void
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
    (
        {
            label,
            error,
            helperText,
            leftIcon,
            rightIcon,
            success,
            variant = 'default',
            size = 'md',
            className,
            required,
            id,
            showCount = false,
            wrapperClassName,
            inputClassName,
            leftIconClassName,
            rightIconClassName,
            labelClassName,
            rightIconClickable = false,
            locked = false,
            lockedTooltip,
            clearable = false,
            onClear,
            onKeyDown,
            onChange,
            value,
            defaultValue,
            maxLength,
            name,
            ...props
        },
        ref
    ) => {
        // Self-register with parent TrackedFormSection if name + required
        useFieldRegistry(name, required)

        // Track character count for showCount feature
        const [charCount, setCharCount] = React.useState(() => {
            const initial = value ?? defaultValue ?? ''
            return typeof initial === 'string' ? initial.length : 0
        })

        React.useEffect(() => {
            if (value !== undefined && typeof value === 'string') {
                setCharCount(value.length)
            }
        }, [value])
        const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
            if (
                props.type === 'number' &&
                NUMBER_INPUT_BLOCKED_KEYS.has(e.key)
            ) {
                e.preventDefault()
            }
            onKeyDown?.(e)
        }

        // Prevent scroll wheel from changing number input values
        const handleWheel = (e: React.WheelEvent<HTMLInputElement>) => {
            if (props.type === 'number') {
                e.currentTarget.blur()
            }
        }

        const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
            if (showCount) {
                setCharCount(e.target.value.length)
            }
            onChange?.(e)
        }

        // Clear icon visibility: only show when clearable, has value, and not disabled/locked
        const currentValue = value ?? defaultValue ?? ''
        const showClear =
            clearable &&
            !props.disabled &&
            !locked &&
            String(currentValue).length > 0

        const handleClear = () => {
            if (onClear) {
                onClear()
            } else if (onChange) {
                // Simulate a change event with empty value
                const nativeEvent = new Event('input', { bubbles: true })
                const syntheticEvent = {
                    ...nativeEvent,
                    target: { value: '' },
                    currentTarget: { value: '' },
                } as unknown as React.ChangeEvent<HTMLInputElement>
                onChange(syntheticEvent)
            }
        }

        // Generate stable ID for accessibility
        const inputId =
            id ||
            (label
                ? `input-${label?.toLowerCase().replace(/\s+/g, '-')}`
                : undefined)
        const errorId = error ? `${inputId}-error` : undefined
        const helperId = helperText && !error ? `${inputId}-helper` : undefined

        // Size-based styles
        const sizeStyles: Record<
            InputSize,
            {
                input: string
                label: string
                icon: string
                padding: { left: string; right: string }
            }
        > = {
            sm: {
                input: 'h-8 py-1.5 text-xs rounded-lg',
                label: 'text-xs mb-1',
                icon: 'w-3.5 h-3.5',
                padding: { left: 'pl-8', right: 'pr-8' },
            },
            md: {
                input: 'py-2 text-sm rounded-lg',
                label: 'text-sm mb-1.5',
                icon: 'w-4 h-4',
                padding: { left: 'pl-9', right: 'pr-9' },
            },
            lg: {
                input: 'py-2.5 text-sm rounded-xl',
                label: 'text-sm mb-1.5',
                icon: 'w-5 h-5',
                padding: { left: 'pl-11', right: 'pr-11' },
            },
        }

        const currentSize = sizeStyles[size]

        const variantStyles = {
            default: clsx(
                'bg-white/80 dark:bg-slate-800 backdrop-blur-xs',
                'border-slate-200 dark:border-slate-600',
                'hover:border-primary-300 dark:hover:border-primary-500',
                'focus:border-primary-400 dark:focus:border-primary-500',
                'focus:ring-primary-100 dark:focus:ring-primary-800',
                'text-slate-900 dark:text-slate-100'
            ),
            filled: clsx(
                'bg-slate-50/80 dark:bg-slate-700 border-transparent',
                'hover:bg-slate-100/80 dark:hover:bg-slate-600',
                'focus:bg-white dark:focus:bg-slate-800',
                'focus:border-primary-400 dark:focus:border-primary-500',
                'focus:ring-primary-100 dark:focus:ring-primary-800',
                'text-slate-900 dark:text-slate-100'
            ),
            outlined: clsx(
                'bg-transparent border-slate-300 dark:border-slate-600',
                'hover:border-primary-300 dark:hover:border-primary-500',
                'focus:border-primary-400 dark:focus:border-primary-500',
                'focus:ring-primary-100 dark:focus:ring-primary-800',
                'text-slate-900 dark:text-slate-100'
            ),
        }

        return (
            <div className={clsx('w-full', wrapperClassName)}>
                {label && (
                    <label
                        htmlFor={inputId}
                        className={clsx(
                            'block text-slate-700 dark:text-slate-300',
                            !labelClassName && 'font-medium tracking-wide',
                            currentSize.label,
                            locked && 'text-slate-500 dark:text-slate-400',
                            labelClassName
                        )}
                    >
                        <span className="inline-flex items-center gap-1.5">
                            {label}
                            {locked && (
                                <Lock
                                    className="w-3 h-3 text-slate-400 dark:text-slate-500"
                                    aria-hidden="true"
                                />
                            )}
                        </span>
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

                <div
                    className="relative group"
                    title={locked ? lockedTooltip : undefined}
                >
                    {leftIcon &&
                        renderIcon(
                            leftIcon,
                            size,
                            'left',
                            'text-slate-400 group-focus-within:text-primary-500'
                        )}

                    <input
                        ref={ref}
                        id={inputId}
                        name={name}
                        aria-invalid={error ? 'true' : undefined}
                        aria-describedby={errorId || helperId || undefined}
                        aria-required={required}
                        onKeyDown={handleKeyDown}
                        onChange={handleChange}
                        onWheel={handleWheel}
                        value={value}
                        defaultValue={defaultValue}
                        maxLength={maxLength}
                        {...props}
                        readOnly={locked || props.readOnly}
                        className={clsx(
                            'block w-full border shadow-xs font-body',
                            currentSize.input,
                            'transition-all duration-200 ease-out',
                            'focus:outline-hidden focus:ring-4',
                            'placeholder:text-slate-400 dark:placeholder:text-slate-500',
                            leftIcon ? currentSize.padding.left : 'pl-3',
                            rightIcon || error || success || showClear
                                ? currentSize.padding.right
                                : 'pr-3',
                            error
                                ? 'border-rose-300 dark:border-rose-600 bg-rose-50/50 dark:bg-rose-900 focus:border-rose-400 focus:ring-rose-100 dark:focus:ring-rose-800 text-rose-900 dark:text-rose-200 placeholder:text-rose-300'
                                : success
                                  ? 'border-emerald-300 dark:border-emerald-600 bg-emerald-50/30 dark:bg-emerald-900 focus:border-emerald-400 focus:ring-emerald-100 dark:focus:ring-emerald-800'
                                  : variantStyles[variant],
                            props.disabled &&
                                'bg-slate-100/80 dark:bg-slate-700 cursor-not-allowed opacity-60 border-slate-200 dark:border-slate-600',
                            locked &&
                                'bg-slate-50 dark:bg-slate-800/50 border-dashed border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-400 cursor-not-allowed',
                            className,
                            inputClassName
                        )}
                    />

                    {error && (
                        <AlertCircle
                            className={clsx(
                                'absolute right-3 top-1/2 -translate-y-1/2 z-10 pointer-events-none',
                                currentSize.icon,
                                'text-rose-500 dark:text-rose-400'
                            )}
                        />
                    )}
                    {success && !error && (
                        <CheckCircle
                            className={clsx(
                                'absolute right-3 top-1/2 -translate-y-1/2 z-10 pointer-events-none',
                                currentSize.icon,
                                'text-emerald-500 dark:text-emerald-400'
                            )}
                        />
                    )}
                    {rightIcon &&
                        !error &&
                        !success &&
                        renderIcon(
                            rightIcon,
                            size,
                            'right',
                            'text-slate-400 group-focus-within:text-primary-500',
                            rightIconClickable
                        )}
                </div>

                {(error || helperText || (showCount && maxLength)) && (
                    <div className="mt-1.5 flex items-start justify-between gap-2">
                        <div className="flex-1">
                            {error && (
                                <p
                                    id={errorId}
                                    role="alert"
                                    className="text-sm text-rose-600 dark:text-rose-400 flex items-center gap-1.5"
                                >
                                    <span className="font-medium">{error}</span>
                                </p>
                            )}
                            {helperText && !error && (
                                <p
                                    id={helperId}
                                    className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1"
                                >
                                    <Lightbulb className="w-3 h-3 text-amber-500" />
                                    {helperText}
                                </p>
                            )}
                        </div>
                        {showCount && maxLength && (
                            <span
                                className={clsx(
                                    'text-xs tabular-nums shrink-0',
                                    charCount >= maxLength
                                        ? 'text-rose-500 dark:text-rose-400 font-medium'
                                        : charCount >= maxLength * 0.9
                                          ? 'text-amber-500 dark:text-amber-400'
                                          : 'text-slate-400 dark:text-slate-500'
                                )}
                            >
                                {charCount}/{maxLength}
                            </span>
                        )}
                    </div>
                )}
            </div>
        )
    }
)

Input.displayName = 'Input'
