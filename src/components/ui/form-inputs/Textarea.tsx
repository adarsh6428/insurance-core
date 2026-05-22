import React from 'react'
import { clsx } from 'clsx'
import { AlertCircle, Lightbulb } from 'lucide-react'

interface TextareaProps extends Omit<
    React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    'className'
> {
    label?: string
    error?: string
    helperText?: string
    /** Show character count when maxLength is set */
    showCount?: boolean
    /** Custom class names for the textarea element */
    inputClassName?: string
    /** Size variant — controls label sizing to match Input/Select */
    size?: 'sm' | 'md'
}

export const Textarea: React.FC<TextareaProps> = ({
    label,
    error,
    helperText,
    inputClassName,
    required,
    showCount = false,
    size = 'md',
    onChange,
    value,
    defaultValue,
    maxLength,
    ...props
}) => {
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

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        if (showCount) {
            setCharCount(e.target.value.length)
        }
        onChange?.(e)
    }

    return (
        <div className="w-full">
            {label && (
                <label
                    className={clsx(
                        'block font-medium text-slate-700 dark:text-slate-300 tracking-wide',
                        size === 'sm' ? 'text-xs mb-1' : 'text-sm mb-1.5'
                    )}
                >
                    {label}
                    {required && (
                        <span className="text-secondary-500 ml-1 font-semibold">
                            *
                        </span>
                    )}
                </label>
            )}
            <textarea
                onChange={handleChange}
                value={value}
                defaultValue={defaultValue}
                maxLength={maxLength}
                className={clsx(
                    'block w-full rounded-xl border shadow-xs font-body',
                    'bg-white/80 dark:bg-slate-800 backdrop-blur-xs',
                    'text-slate-900 dark:text-slate-100',
                    'transition-all duration-200 ease-out',
                    'focus:outline-hidden focus:ring-4',
                    'placeholder:text-slate-400 dark:placeholder:text-slate-500',
                    'px-4 py-3 text-sm',
                    'min-h-[100px] resize-y',
                    error
                        ? 'border-rose-300 dark:border-rose-600 bg-rose-50/50 dark:bg-rose-900 focus:border-rose-400 focus:ring-rose-100 dark:focus:ring-rose-800'
                        : 'border-slate-200 dark:border-slate-600 hover:border-primary-300 dark:hover:border-primary-500 focus:border-primary-400 dark:focus:border-primary-500 focus:ring-primary-100 dark:focus:ring-primary-800',
                    props.disabled &&
                        'bg-slate-100/80 dark:bg-slate-700 cursor-not-allowed opacity-60 border-slate-200 dark:border-slate-600',
                    inputClassName
                )}
                {...props}
            />
            {(error || helperText || (showCount && maxLength)) && (
                <div className="mt-1.5 flex items-start justify-between gap-2">
                    <div className="flex-1">
                        {error && (
                            <p className="text-sm text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                                <AlertCircle className="w-4 h-4" />
                                <span className="font-medium">{error}</span>
                            </p>
                        )}
                        {helperText && !error && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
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
