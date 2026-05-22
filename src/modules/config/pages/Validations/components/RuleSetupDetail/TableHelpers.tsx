export function HeaderCell({
    icon,
    label,
}: {
    icon: React.ReactNode
    label: string
}) {
    return (
        <div className="flex items-center gap-1.5">
            {icon}
            <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest whitespace-nowrap">
                {label}
            </span>
        </div>
    )
}

export function RowNumber({ index }: { index: number }) {
    return (
        <div className="flex items-center justify-center">
            <div className="flex items-center justify-center w-5 h-5 rounded-md bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-primary-600 dark:text-primary-400">
                {index + 1}
            </div>
        </div>
    )
}

export function MobileField({
    label,
    children,
}: {
    label: string
    children: React.ReactNode
}) {
    return (
        <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                {label}
            </span>
            {children}
        </div>
    )
}
