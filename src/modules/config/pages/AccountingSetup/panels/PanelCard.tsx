/**
 * PanelCard - Reusable card component for panel items
 */

import React from 'react'
import { clsx } from 'clsx'

interface PanelCardProps {
    children: React.ReactNode
    className?: string
    onClick?: () => void
    selected?: boolean
    style?: React.CSSProperties
}

export const PanelCard: React.FC<PanelCardProps> = ({
    children,
    className,
    onClick,
    selected,
    style,
}) => (
    <div
        onClick={onClick}
        style={style}
        className={clsx(
            'p-3 rounded-lg border transition-all duration-200 group',
            onClick && 'cursor-pointer',
            selected
                ? 'bg-primary-50 dark:bg-slate-700 border-primary-200 dark:border-primary-700'
                : 'bg-slate-50/50 dark:bg-slate-800/50 border-slate-200/50 dark:border-slate-700/50 hover:bg-slate-100/80 dark:hover:bg-slate-700/50 hover:border-slate-300 dark:hover:border-slate-600',
            className
        )}
    >
        {children}
    </div>
)

export default PanelCard
