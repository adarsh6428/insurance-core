/**
 * DataEmptyState — Shared empty state for data sections/tabs.
 * Decorative dashed card with icon, title, and description.
 */
import React from 'react'
import { FolderOpen, type LucideIcon } from 'lucide-react'

export interface DataEmptyStateProps {
    /** Bold heading */
    title: string
    /** Description text below heading */
    message: string
    /** Contextual icon (defaults to FolderOpen) */
    icon?: LucideIcon
    /** Additional class name */
    className?: string
}

export const DataEmptyState: React.FC<DataEmptyStateProps> = ({
    title,
    message,
    icon: Icon = FolderOpen,
    className,
}) => (
    <div
        className={`relative overflow-hidden flex flex-col items-center justify-center py-16 px-8 rounded-2xl border border-dashed border-slate-300/60 dark:border-slate-600/40 bg-gradient-to-br from-slate-50 via-white to-primary-50/30 dark:from-slate-800/50 dark:via-slate-800 dark:to-slate-800 ${className ?? ''}`}
    >
        {/* Background dot pattern */}
        <div
            className="absolute inset-0 opacity-[0.03] dark:opacity-[0.02] pointer-events-none"
            style={{
                backgroundImage:
                    'radial-gradient(circle at 2px 2px, currentColor 1px, transparent 0)',
                backgroundSize: '24px 24px',
            }}
        />
        {/* Decorative blurs */}
        <div className="absolute top-6 right-8 w-16 h-16 rounded-full bg-gradient-to-br from-primary-200/30 to-transparent blur-xl pointer-events-none" />
        <div className="absolute bottom-8 left-6 w-20 h-20 rounded-full bg-gradient-to-br from-secondary-200/20 to-transparent blur-xl pointer-events-none" />
        {/* Icon container with layered glow */}
        <div className="relative mb-6">
            <div className="absolute inset-0 w-20 h-20 rounded-2xl bg-primary-200/30 dark:bg-slate-700 blur-lg scale-110" />
            <div className="relative w-20 h-20 rounded-2xl flex items-center justify-center bg-gradient-to-br from-slate-100 to-white dark:from-slate-700 dark:to-slate-800 border border-slate-200/60 dark:border-slate-600/40 shadow-lg shadow-slate-200/50 dark:shadow-slate-900/50">
                <Icon className="w-9 h-9 text-slate-400 dark:text-slate-500" />
            </div>
        </div>
        <h3 className="relative text-lg font-semibold text-slate-700 dark:text-slate-200 mb-2">
            {title}
        </h3>
        <p className="relative text-sm text-slate-500 dark:text-slate-400 text-center max-w-sm leading-relaxed">
            {message}
        </p>
    </div>
)
