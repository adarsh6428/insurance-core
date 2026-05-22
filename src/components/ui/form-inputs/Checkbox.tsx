import React, { useEffect, useRef } from 'react'
import { clsx } from 'clsx'

interface CheckboxProps extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'type' | 'size'
> {
    label?: string
    description?: string
    error?: string
    size?: 'sm' | 'md' | 'lg'
    indeterminate?: boolean
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
    (
        {
            label,
            description,
            error,
            size = 'md',
            indeterminate,
            className,
            ...props
        },
        ref
    ) => {
        const internalRef = useRef<HTMLInputElement>(null)
        const checkboxRef =
            (ref as React.RefObject<HTMLInputElement>) || internalRef

        useEffect(() => {
            if (checkboxRef.current) {
                checkboxRef.current.indeterminate = !!indeterminate
            }
        }, [indeterminate, checkboxRef])

        const inputElement = (
            <input
                ref={checkboxRef}
                type="checkbox"
                className={clsx(
                    'rounded-md border-2 cursor-pointer',
                    'transition-all duration-200 ease-out',
                    'focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-primary-400 dark:focus:ring-offset-slate-800',
                    'checked:bg-primary-500 checked:border-primary-500',
                    'hover:border-primary-400 dark:hover:border-primary-500',
                    // Size variants
                    size === 'sm' && 'w-4 h-4',
                    size === 'md' && 'w-5 h-5',
                    size === 'lg' && 'w-6 h-6',
                    error
                        ? 'border-rose-300 dark:border-rose-600'
                        : 'border-slate-300 dark:border-slate-600',
                    props.disabled && 'opacity-50 cursor-not-allowed',
                    !label && className
                )}
                {...props}
            />
        )

        if (!label) {
            return inputElement
        }

        return (
            <label
                className={clsx(
                    'flex items-start gap-3 cursor-pointer group',
                    className
                )}
            >
                <div className="relative shrink-0 mt-0.5">{inputElement}</div>
                <div>
                    <span
                        className={clsx(
                            'text-sm font-medium transition-colors',
                            props.disabled
                                ? 'text-slate-400 dark:text-slate-500'
                                : 'text-slate-700 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-slate-100'
                        )}
                    >
                        {label}
                    </span>
                    {description && (
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            {description}
                        </p>
                    )}
                    {error && (
                        <p className="text-sm text-rose-600 dark:text-rose-400 mt-1">
                            {error}
                        </p>
                    )}
                </div>
            </label>
        )
    }
)

Checkbox.displayName = 'Checkbox'
