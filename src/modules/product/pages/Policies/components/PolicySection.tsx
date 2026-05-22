/**
 * PolicySection — Shared section wrapper, search input, and filter utility
 * used across all policy detail tab content.
 */
import React from 'react'
import { Search, type LucideIcon } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'

// ============ SECTION WRAPPER ============

export interface SectionProps {
    icon: LucideIcon
    iconColor: string
    iconBg: string
    title: string
    subtitle?: string
    count?: number
    action?: React.ReactNode
    children: React.ReactNode
}

/** Lightweight section with icon header — no decorative bars or blobs */
export const Section: React.FC<SectionProps> = ({
    icon: Icon,
    iconColor,
    iconBg,
    title,
    subtitle,
    count,
    action,
    children,
}) => (
    <div className="rounded-xl border border-slate-200/60 dark:border-slate-700/60 bg-white/80 dark:bg-slate-800/80 backdrop-blur-xs">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100/80 dark:border-slate-700/50">
            <div
                className={`flex items-center justify-center w-9 h-9 rounded-lg ${iconBg}`}
            >
                <Icon className={`w-[18px] h-[18px] ${iconColor}`} />
            </div>
            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 tracking-tight">
                        {title}
                    </h3>
                    {count != null && count > 0 && (
                        <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold tabular-nums bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                            {count}
                        </span>
                    )}
                </div>
                {subtitle && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {subtitle}
                    </p>
                )}
            </div>
            {action && <div className="shrink-0">{action}</div>}
        </div>
        {/* Content */}
        <div className="px-5 py-4">{children}</div>
    </div>
)

// ============ SEARCH INPUT ============

export interface SectionSearchProps {
    value: string
    onChange: (v: string) => void
    placeholder?: string
}

/** Inline search input for Section headers */
export const SectionSearch: React.FC<SectionSearchProps> = ({
    value,
    onChange,
    placeholder,
}) => {
    const { t } = useTranslation()
    return (
        <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500 pointer-events-none" />
            <input
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder || t('common.search', 'Search...')}
                className="w-48 pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-400 transition-colors"
            />
        </div>
    )
}

// ============ SEARCH UTILITY ============

/** Filter array rows by search term across all string values */
export function filterBySearch<T>(data: T[], search: string): T[] {
    if (!search.trim()) return data
    const term = search.toLowerCase()
    return data.filter((row) =>
        Object.values(row as Record<string, unknown>).some(
            (val) => val != null && String(val).toLowerCase().includes(term)
        )
    )
}
