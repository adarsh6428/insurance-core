import React from 'react'
import { clsx } from 'clsx'

export interface InfoItemProps {
    icon?: React.ReactNode
    label: string
    value: string | React.ReactNode
    className?: string
}

/**
 * Info item component for elegant data display
 */
export const InfoItem: React.FC<InfoItemProps> = React.memo(
    ({ icon, label, value, className }) => (
        <div className={clsx('group', className)}>
            <div className="flex items-center gap-2 mb-1.5">
                {icon && (
                    <span className="text-slate-400 dark:text-slate-500 group-hover:text-primary-500 dark:group-hover:text-primary-400 transition-colors">
                        {icon}
                    </span>
                )}
                <span className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {label}
                </span>
            </div>
            <div className="text-base font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
                {value || (
                    <span className="text-slate-300 dark:text-slate-600">
                        —
                    </span>
                )}
            </div>
        </div>
    )
)

InfoItem.displayName = 'InfoItem'
