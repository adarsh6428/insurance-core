import { Button } from '@/components/ui'
import type { RadioButtonProps } from '@/types/radioButton.types'
import { clsx } from 'clsx'

export function RadioButton<T extends string>({
    options,
    value,
    onChange,
    size = 'sm',
    className,
    disabled,
}: RadioButtonProps<T>) {
    const radiusClass = size === 'sm' ? 'rounded-lg' : 'rounded-xl'
    const heightClass = size === 'sm' ? 'h-8' : ''
    const firstChildRadius =
        size === 'sm'
            ? '[&>button:first-child]:rounded-l-lg'
            : '[&>button:first-child]:rounded-l-xl'
    const lastChildRadius =
        size === 'sm'
            ? '[&>button:last-child]:rounded-r-lg'
            : '[&>button:last-child]:rounded-r-xl'

    return (
        <div
            className={clsx(
                'flex shadow-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden',
                radiusClass,
                heightClass,
                '[&>button]:rounded-none',
                '[&>button:not(:first-child)]:border-l-0',
                firstChildRadius,
                lastChildRadius,
                disabled && 'opacity-50 pointer-events-none',
                className
            )}
        >
            {options.map((opt) => (
                <Button
                    key={opt.value}
                    size={size}
                    variant={value === opt.value ? 'primary' : 'ghost'}
                    onClick={() => onChange(opt.value)}
                    disabled={disabled}
                    className={clsx(
                        'flex-1 transition-all duration-200 text-xs! font-medium! h-full px-2!',
                        value === opt.value
                            ? 'relative z-10'
                            : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    )}
                >
                    {opt.label}
                </Button>
            ))}
        </div>
    )
}
