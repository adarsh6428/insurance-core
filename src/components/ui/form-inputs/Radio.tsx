import React from 'react'
import { clsx } from 'clsx'

interface RadioProps extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'type'
> {
    label: string
    description?: string
}

export const Radio: React.FC<RadioProps> = ({
    label,
    description,
    className,
    ...props
}) => {
    return (
        <label
            className={clsx(
                'flex items-start gap-3 cursor-pointer group',
                className
            )}
        >
            <div className="relative shrink-0 mt-0.5">
                <input
                    type="radio"
                    className={clsx(
                        'w-5 h-5 rounded-full border-2 cursor-pointer',
                        'transition-all duration-200 ease-out',
                        'focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-primary-400 dark:focus:ring-offset-slate-800',
                        'checked:border-primary-500 checked:border-[6px]',
                        'hover:border-primary-400 dark:hover:border-primary-500',
                        'border-slate-300 dark:border-slate-600',
                        props.disabled && 'opacity-50 cursor-not-allowed'
                    )}
                    {...props}
                />
            </div>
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
            </div>
        </label>
    )
}
