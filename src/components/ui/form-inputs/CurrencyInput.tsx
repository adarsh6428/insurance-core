/**
 * CurrencyInput Component
 * Reusable input field with currency symbol prefix
 * Supports multi-currency via the currency registry
 */
import React, { forwardRef } from 'react'
import { clsx } from 'clsx'
import { AlertCircle, Lock } from 'lucide-react'
import { getCurrencySymbol } from '@/constants/currency'

export interface CurrencyInputProps extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'type' | 'onChange' | 'size'
> {
    /** Currency code (e.g., 'INR', 'USD'). Defaults to 'INR' */
    currency?: string
    /** Current value */
    value: string | number
    /** Change handler - receives the raw string value */
    onChange: (value: string) => void
    /** Label text */
    label?: string
    /** Error message */
    error?: string | boolean
    /** Helper text shown below input */
    helperText?: string
    /** Input size variant */
    size?: 'sm' | 'md' | 'lg'
    /** Visual variant */
    variant?: 'default' | 'filled' | 'outlined'
    /** Additional class names for the wrapper */
    wrapperClassName?: string
    /** Additional class names for the input */
    inputClassName?: string
    /** Additional class names for the symbol */
    symbolClassName?: string
    /** Align text to right (common for amounts) */
    alignRight?: boolean
    /** Maximum decimal places allowed. Defaults to 2 */
    maxDecimals?: number
    /** Mark as required */
    required?: boolean
    /** Show locked state with lock icon and muted styling (for non-editable fields in edit mode) */
    locked?: boolean
    /** Tooltip text to show on hover when locked */
    lockedTooltip?: string
}

/**
 * CurrencyInput - Input field with currency symbol prefix
 *
 * @example
 * ```tsx
 * <CurrencyInput
 *   currency="INR"
 *   value={amount}
 *   onChange={setAmount}
 *   label="Amount"
 *   placeholder="Enter amount"
 * />
 * ```
 */
export const CurrencyInput = forwardRef<HTMLInputElement, CurrencyInputProps>(
    (
        {
            currency = 'INR',
            value,
            onChange,
            label,
            error,
            helperText,
            size = 'md',
            variant = 'default',
            wrapperClassName,
            inputClassName,
            symbolClassName,
            alignRight = false,
            maxDecimals = 2,
            className,
            disabled,
            required,
            locked = false,
            lockedTooltip,
            id,
            ...props
        },
        ref
    ) => {
        const symbol = getCurrencySymbol(currency)
        const hasError = Boolean(error)
        const errorMessage = typeof error === 'string' ? error : undefined

        // Generate stable ID for accessibility
        const inputId =
            id ||
            (label
                ? `currency-input-${label.toLowerCase().replace(/\s+/g, '-')}`
                : undefined)
        const errorId = errorMessage ? `${inputId}-error` : undefined
        const helperId =
            helperText && !hasError ? `${inputId}-helper` : undefined

        // Size-based styles
        const sizeStyles = {
            sm: {
                wrapper: '',
                input: 'py-1.5 text-sm rounded-lg',
                label: 'text-xs mb-1',
                symbol: 'text-sm left-2.5',
                padding: 'pl-7',
            },
            md: {
                wrapper: '',
                input: 'py-2 text-sm rounded-lg',
                label: 'text-sm mb-1.5',
                symbol: 'text-sm left-3',
                padding: 'pl-8',
            },
            lg: {
                wrapper: '',
                input: 'py-2.5 text-base rounded-xl',
                label: 'text-sm mb-1.5',
                symbol: 'text-base left-3',
                padding: 'pl-9',
            },
        }

        // Variant styles
        const variantStyles = {
            default: clsx(
                'bg-white dark:bg-slate-800',
                'border-slate-200 dark:border-slate-600',
                'hover:border-primary-300 dark:hover:border-primary-500',
                'focus:border-primary-400 dark:focus:border-primary-500',
                'focus:ring-primary-100 dark:focus:ring-primary-900'
            ),
            filled: clsx(
                'bg-slate-50 dark:bg-slate-700 border-transparent',
                'hover:bg-slate-100 dark:hover:bg-slate-600',
                'focus:bg-white dark:focus:bg-slate-800',
                'focus:border-primary-400 dark:focus:border-primary-500',
                'focus:ring-primary-100 dark:focus:ring-primary-900'
            ),
            outlined: clsx(
                'bg-transparent border-slate-300 dark:border-slate-600',
                'hover:border-primary-300 dark:hover:border-primary-500',
                'focus:border-primary-400 dark:focus:border-primary-500',
                'focus:ring-primary-100 dark:focus:ring-primary-900'
            ),
        }

        const currentSize = sizeStyles[size]

        // Compute step based on maxDecimals
        const step =
            maxDecimals === 0
                ? '1'
                : (1 / Math.pow(10, maxDecimals)).toFixed(maxDecimals)

        const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
            let newValue = e.target.value

            // Enforce max decimal places
            if (newValue && maxDecimals >= 0) {
                const decimalIndex = newValue.indexOf('.')
                if (decimalIndex !== -1) {
                    const decimals = newValue.length - decimalIndex - 1
                    if (decimals > maxDecimals) {
                        newValue = newValue.substring(
                            0,
                            decimalIndex + maxDecimals + 1
                        )
                    }
                }
            }

            onChange(newValue)
        }

        return (
            <div className={clsx('w-full', wrapperClassName)}>
                {label && (
                    <label
                        htmlFor={inputId}
                        className={clsx(
                            'block font-medium tracking-wide',
                            currentSize.label,
                            locked
                                ? 'text-slate-500 dark:text-slate-400'
                                : 'text-slate-700 dark:text-slate-300'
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
                    className={clsx('relative group', className)}
                    title={locked ? lockedTooltip : undefined}
                >
                    <span
                        className={clsx(
                            'absolute top-1/2 -translate-y-1/2 z-10',
                            'font-semibold pointer-events-none transition-colors',
                            currentSize.symbol,
                            hasError
                                ? 'text-rose-400 dark:text-rose-500'
                                : disabled || locked
                                  ? 'text-slate-300 dark:text-slate-600'
                                  : 'text-slate-400 dark:text-slate-500 group-focus-within:text-primary-500',
                            symbolClassName
                        )}
                    >
                        {symbol}
                    </span>
                    <input
                        ref={ref}
                        id={inputId}
                        type="number"
                        step={step}
                        value={value}
                        onChange={handleChange}
                        onWheel={(e) => e.currentTarget.blur()}
                        disabled={disabled}
                        readOnly={locked}
                        aria-invalid={hasError ? 'true' : undefined}
                        aria-describedby={errorId || helperId || undefined}
                        aria-required={required}
                        className={clsx(
                            'block w-full border shadow-xs font-body',
                            currentSize.input,
                            currentSize.padding,
                            'pr-3',
                            'transition-all duration-200 ease-out',
                            'focus:outline-hidden focus:ring-4',
                            'placeholder:text-slate-400 dark:placeholder:text-slate-500',
                            alignRight && 'text-right font-mono tabular-nums',
                            hasError
                                ? 'border-rose-300 dark:border-rose-600 bg-rose-50/50 dark:bg-rose-900/20 focus:border-rose-400 focus:ring-rose-100 dark:focus:ring-rose-900 text-rose-900 dark:text-rose-200'
                                : variantStyles[variant],
                            disabled &&
                                'bg-slate-100 dark:bg-slate-800 cursor-not-allowed opacity-60 border-slate-200 dark:border-slate-700',
                            // Locked styles OVERRIDE variant styles (matches Input component pattern)
                            locked &&
                                'bg-slate-50 dark:bg-slate-800/50 border-dashed border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-400 cursor-not-allowed',
                            !locked &&
                                !disabled &&
                                'text-slate-900 dark:text-slate-100',
                            inputClassName
                        )}
                        {...props}
                    />
                    {hasError && (
                        <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-rose-500 dark:text-rose-400">
                            <AlertCircle className="w-4 h-4" />
                        </div>
                    )}
                </div>

                {(errorMessage || helperText) && (
                    <div className="mt-1.5">
                        {errorMessage && (
                            <p
                                id={errorId}
                                role="alert"
                                className="text-sm text-rose-600 dark:text-rose-400 flex items-center gap-1.5"
                            >
                                <span className="font-medium">
                                    {errorMessage}
                                </span>
                            </p>
                        )}
                        {helperText && !hasError && (
                            <p
                                id={helperId}
                                className="text-sm text-slate-500 dark:text-slate-400"
                            >
                                {helperText}
                            </p>
                        )}
                    </div>
                )}
            </div>
        )
    }
)

CurrencyInput.displayName = 'CurrencyInput'

export default CurrencyInput
