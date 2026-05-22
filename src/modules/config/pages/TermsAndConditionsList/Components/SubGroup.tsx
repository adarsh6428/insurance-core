import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { clsx } from 'clsx'
import { VARIANT_COLORS } from '../constants'

export function SubGroup({
    icon: Icon,
    label,
    count,
    variant,
    defaultOpen = true,
    children,
}: {
    icon: LucideIcon
    label: string
    count: number
    variant: 'blue' | 'amber' | 'emerald' | 'purple'
    defaultOpen?: boolean
    children: React.ReactNode
}) {
    const [isOpen, setIsOpen] = useState(defaultOpen)
    const c = VARIANT_COLORS[variant]

    return (
        <div
            className={clsx(
                'rounded-lg overflow-hidden border transition-colors',
                c.border
            )}
        >
            <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setIsOpen((prev) => !prev)}
                className={clsx(
                    'flex items-center gap-2.5 px-4 py-2.5 w-full text-left transition-all duration-150',
                    c.bg,
                    'hover:brightness-95 dark:hover:brightness-110'
                )}
            >
                <Icon className={clsx('w-4 h-4', c.icon)} />
                <span
                    className={clsx(
                        'text-[13px] font-semibold tracking-tight',
                        c.text
                    )}
                >
                    {label}
                </span>
                <span
                    className={clsx(
                        'inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[10px] font-bold rounded-full',
                        c.count
                    )}
                >
                    {count}
                </span>
                <ChevronDown
                    className={clsx(
                        'w-4 h-4 ml-auto text-slate-400 dark:text-slate-500 transition-transform duration-200',
                        !isOpen && '-rotate-90'
                    )}
                />
            </button>
            {isOpen ? (
                <div className="bg-white dark:bg-slate-800/60">{children}</div>
            ) : null}
        </div>
    )
}
