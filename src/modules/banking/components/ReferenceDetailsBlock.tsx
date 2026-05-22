/**
 * ReferenceDetailsBlock - Reusable component for displaying reference ID details
 * Used across Payout, Receipt, CashDeposit, AccountingDetail, etc.
 *
 * Accepts either:
 *   - referenceData: Record<string, string> (already parsed object)
 *   - referenceJson: string (JSON string to parse)
 *
 * Variants:
 *   - 'card'    : Standalone styled card with icon header (for sidebars - matches AccountingDetail)
 *   - 'section' : Section within a tab content area (2-col grid, icon header, no card wrapper)
 *   - 'sidebar' : Simple list inside an existing Card (small text header, no icon)
 *   - 'compact' : Inline key:value pairs (for table cells, accounting rows)
 */
import React from 'react'
import { FileText, Hash, Link2 } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { formatRefKey, parseJsonString } from './utils/referenceUtils'

export interface ReferenceDetailsBlockProps {
    /** Pre-parsed reference data object (values are stringified for display) */
    referenceData?: Record<string, unknown>
    /** JSON string of reference data (alternative to referenceData) */
    referenceJson?: string
    /** Optional title override */
    title?: string
    /** Optional subtitle override */
    subtitle?: string
    /** Whether to show header (default: true) */
    showHeader?: boolean
    /** Optional class for the container */
    className?: string
    /** Display variant */
    variant?: 'card' | 'section' | 'sidebar' | 'compact'
}

export const ReferenceDetailsBlock: React.FC<ReferenceDetailsBlockProps> = ({
    referenceData,
    referenceJson,
    title,
    subtitle,
    showHeader = true,
    className = '',
    variant = 'sidebar',
}) => {
    const { t } = useTranslation()

    // Resolve data from either prop
    const data =
        referenceData ??
        (referenceJson
            ? (parseJsonString(referenceJson) as Record<string, string>)
            : null)
    if (!data) return null

    const entries = Object.entries(data).filter(
        ([, val]) => val != null && val !== '' && String(val) !== ''
    )
    if (entries.length === 0) return null

    const resolvedTitle = title || t('common.referenceDetails', 'Reference')

    // Compact inline mode (for accounting rows, table cells, etc.)
    if (variant === 'compact') {
        return (
            <div className={`flex items-center gap-1.5 flex-wrap ${className}`}>
                {entries.map(([key, val], idx, arr) => (
                    <span
                        key={key}
                        className="inline-flex items-center gap-1 text-xs"
                    >
                        <span className="text-slate-400 dark:text-slate-500">
                            {formatRefKey(key)}:
                        </span>
                        <span className="font-medium text-slate-800 dark:text-slate-100 font-mono">
                            {String(val)}
                        </span>
                        {idx < arr.length - 1 && (
                            <span className="text-slate-300 dark:text-slate-600 ml-1">
                                •
                            </span>
                        )}
                    </span>
                ))}
            </div>
        )
    }

    // Shared reference rows renderer
    const renderRows = () => (
        <div className="space-y-3">
            {entries.map(([key, val]) => (
                <div
                    key={key}
                    className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors"
                >
                    <div className="flex items-center gap-2">
                        <Hash className="w-4 h-4 text-secondary-500" />
                        <span className="text-sm text-slate-600 dark:text-slate-400">
                            {formatRefKey(key)}
                        </span>
                    </div>
                    <span className="text-sm font-medium text-secondary-600 dark:text-secondary-400 font-mono">
                        {String(val)}
                    </span>
                </div>
            ))}
        </div>
    )

    // Card variant - standalone styled card with icon header (matches AccountingDetail reference card)
    if (variant === 'card') {
        return (
            <div
                className={`relative overflow-hidden rounded-2xl bg-linear-to-br from-white via-slate-50/30 to-white dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)] ${className}`}
            >
                <div className="absolute -top-16 -right-16 w-32 h-32 bg-linear-to-br from-secondary-400/10 to-transparent rounded-full blur-xl pointer-events-none" />
                <div className="relative p-5">
                    {showHeader && (
                        <div className="flex items-center gap-3 mb-5">
                            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-linear-to-br from-secondary-100 to-secondary-50 dark:from-slate-700 dark:to-slate-800 border border-secondary-200/50 dark:border-slate-600/50">
                                <FileText className="w-5 h-5 text-secondary-600 dark:text-secondary-400" />
                            </div>
                            <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100 font-display">
                                {resolvedTitle}
                            </h3>
                        </div>
                    )}
                    {renderRows()}
                </div>
            </div>
        )
    }

    // Sidebar variant - simple list inside an existing Card wrapper
    if (variant === 'sidebar') {
        return (
            <div className={className}>
                {showHeader && (
                    <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-4">
                        {resolvedTitle}
                    </h3>
                )}
                <div className="space-y-3">
                    {entries.map(([key, val]) => (
                        <div
                            key={key}
                            className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-700 last:border-0"
                        >
                            <span className="text-sm text-slate-500 dark:text-slate-400">
                                {formatRefKey(key)}
                            </span>
                            <span className="text-sm font-medium text-slate-800 dark:text-slate-100 font-mono">
                                {String(val)}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        )
    }

    // Section variant - for detail tab content areas (2-col grid, icon header)
    return (
        <div className={className}>
            {showHeader && (
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-violet-100 dark:bg-slate-700 flex items-center justify-center">
                        <Link2 className="w-5 h-5 text-violet-600 dark:text-violet-400" />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                            {resolvedTitle}
                        </h3>
                        {(subtitle || !title) && (
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {subtitle ||
                                    t(
                                        'common.referenceDetailsDesc',
                                        'Linked references and identifiers'
                                    )}
                            </p>
                        )}
                    </div>
                </div>
            )}
            <div className="grid md:grid-cols-2 gap-x-6 gap-y-3">
                {entries.map(([key, val]) => (
                    <div
                        key={key}
                        className="flex items-center justify-between gap-4 py-2.5 border-b border-slate-100 dark:border-slate-700/50 last:border-0"
                    >
                        <span className="text-sm text-slate-500 dark:text-slate-400 shrink-0">
                            {formatRefKey(key)}
                        </span>
                        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 font-mono text-right truncate">
                            {String(val)}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    )
}
