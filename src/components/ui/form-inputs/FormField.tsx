/**
 * FormField - Shared form field wrapper component
 * Provides consistent styling for form labels, hints, and errors
 */
import React from 'react'
import { AlertCircle } from 'lucide-react'
import { clsx } from 'clsx'

interface FormFieldProps {
    label: string
    required?: boolean
    error?: string
    children: React.ReactNode
    hint?: string
    className?: string
    /** Horizontal layout with label on left */
    horizontal?: boolean
    /** Label width for horizontal layout */
    labelWidth?: string
    /** Size variant for compact layouts */
    size?: 'sm' | 'md' | 'lg'
}

export const FormField: React.FC<FormFieldProps> = ({
    label,
    required,
    error,
    children,
    hint,
    className = '',
    horizontal = false,
    labelWidth = 'w-1/3',
    size = 'md',
}) => {
    // Size-based styling
    const labelSizeClass = size === 'lg' ? 'text-base' : 'text-sm'
    const spacingClass = size === 'sm' ? 'space-y-1' : 'space-y-1.5'
    const hintSizeClass = size === 'sm' ? 'text-[10px]' : 'text-xs'

    if (horizontal) {
        return (
            <div className={clsx('flex items-start gap-4', className)}>
                <label
                    className={clsx(
                        labelWidth,
                        labelSizeClass,
                        'font-medium text-slate-700 dark:text-slate-300 pt-2.5 shrink-0'
                    )}
                >
                    {label}
                    {required && (
                        <span className="text-rose-500 ml-0.5">*</span>
                    )}
                </label>
                <div className={clsx('flex-1', spacingClass)}>
                    {children}
                    {/* Reserved space for error/hint to avoid CLS */}
                    <div className="min-h-[1.125rem]">
                        {error ? (
                            <p
                                className={clsx(
                                    hintSizeClass,
                                    'text-rose-500 dark:text-rose-400 flex items-center gap-1'
                                )}
                            >
                                <AlertCircle className="w-3 h-3" />
                                {error}
                            </p>
                        ) : hint ? (
                            <p
                                className={clsx(
                                    hintSizeClass,
                                    'text-slate-500 dark:text-slate-400'
                                )}
                            >
                                {hint}
                            </p>
                        ) : null}
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className={clsx(spacingClass, className)}>
            <label
                className={clsx(
                    'block font-medium text-slate-700 dark:text-slate-300',
                    labelSizeClass
                )}
            >
                {label}
                {required && <span className="text-rose-500 ml-0.5">*</span>}
            </label>
            {children}
            {error ? (
                <p
                    className={clsx(
                        hintSizeClass,
                        'text-rose-500 dark:text-rose-400 flex items-center gap-1'
                    )}
                >
                    <AlertCircle className="w-3 h-3" />
                    {error}
                </p>
            ) : hint ? (
                <p
                    className={clsx(
                        hintSizeClass,
                        'text-slate-500 dark:text-slate-400'
                    )}
                >
                    {hint}
                </p>
            ) : null}
        </div>
    )
}

export default FormField
