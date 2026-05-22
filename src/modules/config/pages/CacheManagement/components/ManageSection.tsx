import clsx from 'clsx'

export const ManageSection = ({
    icon,
    title,
    iconColor,
    children,
    danger,
}: {
    icon: React.ReactNode
    title: string
    iconColor?: string
    children: React.ReactNode
    danger?: boolean
}) => (
    <div
        className={clsx(
            'bg-white dark:bg-slate-800 rounded-xl border p-5 shadow-sm',
            danger
                ? 'border-rose-200 dark:border-rose-800 bg-rose-50/30 dark:bg-rose-950/10'
                : 'border-slate-200 dark:border-slate-700'
        )}
    >
        <h4
            className={clsx(
                'text-sm font-semibold mb-4 flex items-center gap-2.5',
                danger
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-slate-900 dark:text-white'
            )}
        >
            <span
                className={clsx(
                    'w-7 h-7 rounded-lg flex items-center justify-center',
                    iconColor || 'bg-slate-100 dark:bg-slate-700'
                )}
            >
                {icon}
            </span>
            {title}
        </h4>
        {children}
    </div>
)
