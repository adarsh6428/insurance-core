import React from 'react'
import { Button } from '@/components/ui/Button'
import type { ISectionCardProps } from '../types'

export const SectionCard: React.FC<ISectionCardProps> = ({
    title,
    actionLabel,
    onAction,
    toggleGroup,
    children,
}) => (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4">
        <div className="flex items-center gap-4">
            <h3 className="flex-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                {title}
            </h3>
            <div className="flex items-center gap-3 shrink-0">
                <Button variant="outline" size="sm" onClick={onAction}>
                    {actionLabel}
                </Button>
                {toggleGroup}
            </div>
        </div>
        {children && <div className="mt-4">{children}</div>}
    </div>
)
