import clsx from 'clsx'

export const StatCard = ({
    label,
    value,
    subValue,
    icon,
    iconBg,
    className,
}: {
    label: string
    value: string | number
    subValue?: string
    icon?: React.ReactNode
    iconBg?: string
    className?: string
}) => (
    <div
        className={clsx(
            'bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-3 hover:shadow-sm transition-shadow',
            className
        )}
    >
        <div className="flex items-center gap-2.5 mb-2">
            {icon ? (
                <div
                    className={clsx(
                        'w-7 h-7 rounded-md flex items-center justify-center shrink-0',
                        iconBg || 'bg-slate-100 dark:bg-slate-700'
                    )}
                >
                    {icon}
                </div>
            ) : null}
            <div className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider leading-tight">
                {label}
            </div>
        </div>
        <div className="text-lg font-bold text-slate-900 dark:text-white tabular-nums leading-tight">
            {value}
        </div>
        {subValue ? (
            <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                {subValue}
            </div>
        ) : null}
    </div>
)

export const UtilizationBar = ({ percent }: { percent: number }) => {
    const clamped = Math.min(percent, 100)
    const color =
        clamped < 50
            ? 'bg-emerald-500'
            : clamped < 80
              ? 'bg-amber-500'
              : 'bg-rose-500'
    const textColor =
        clamped < 50
            ? 'text-emerald-700 dark:text-emerald-400'
            : clamped < 80
              ? 'text-amber-700 dark:text-amber-400'
              : 'text-rose-700 dark:text-rose-400'

    return (
        <div className="flex items-center gap-2.5">
            <div className="w-20 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                <div
                    className={clsx(
                        'h-full rounded-full transition-all',
                        color
                    )}
                    style={{ width: `${clamped}%` }}
                />
            </div>
            <span
                className={clsx(
                    'text-xs font-semibold tabular-nums',
                    textColor
                )}
            >
                {percent.toFixed(1)}%
            </span>
        </div>
    )
}
