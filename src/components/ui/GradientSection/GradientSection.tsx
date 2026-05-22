import { clsx } from 'clsx'
import { GRADIENT_COLOR_MAP } from './constants'
import type { IGradientSectionProps } from './types'

export function GradientSection({
    icon: Icon,
    title,
    color,
    headerRight,
    padding = 'normal',
    contentClassName,
    children,
}: IGradientSectionProps) {
    const c = GRADIENT_COLOR_MAP[color]

    return (
        <div
            className={clsx(
                'relative overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-700/60 shadow-sm',
                c.card
            )}
        >
            <div
                className={clsx(
                    'flex items-center px-4 py-2.5 border-b border-slate-200/60 dark:border-slate-700/40',
                    headerRight ? 'justify-between' : 'gap-2',
                    c.header
                )}
            >
                <div className="flex items-center gap-2">
                    <div
                        className={clsx(
                            'flex items-center justify-center w-6 h-6 rounded-lg',
                            c.iconBg
                        )}
                    >
                        <Icon className={clsx('w-3.5 h-3.5', c.iconColor)} />
                    </div>
                    <h4 className="text-xs font-display font-bold text-slate-700 dark:text-slate-200 uppercase tracking-widest">
                        {title}
                    </h4>
                </div>
                {headerRight}
            </div>
            <div
                className={clsx(
                    padding === 'compact' ? 'px-4 py-1' : 'p-3.5',
                    contentClassName
                )}
            >
                {children}
            </div>
        </div>
    )
}
