/**
 * MasterSearchBar - Reusable search bar for master data pages
 *
 * Features:
 * - Search input with icon
 * - Optional refresh button
 * - Theme color support
 */
import React from 'react'
import { Search, RefreshCw } from 'lucide-react'
import type { ThemeColor } from './MasterPageHeader'

interface MasterSearchBarProps {
    value: string
    onChange: (value: string) => void
    placeholder?: string
    /** Theme color for focus ring */
    color?: ThemeColor
    /** Show refresh button */
    showRefresh?: boolean
    /** Refresh click handler */
    onRefresh?: () => void
    /** Additional class names */
    className?: string
}

const focusColorClasses: Record<ThemeColor, string> = {
    primary: 'focus:ring-primary-500 focus:border-primary-500',
    amber: 'focus:ring-amber-500 focus:border-amber-500',
    cyan: 'focus:ring-cyan-500 focus:border-cyan-500',
    emerald: 'focus:ring-emerald-500 focus:border-emerald-500',
    violet: 'focus:ring-violet-500 focus:border-violet-500',
    rose: 'focus:ring-rose-500 focus:border-rose-500',
    blue: 'focus:ring-blue-500 focus:border-blue-500',
    slate: 'focus:ring-slate-500 focus:border-slate-500',
}

const hoverColorClasses: Record<ThemeColor, string> = {
    primary:
        'hover:text-primary-600 hover:border-primary-300 dark:hover:border-primary-600',
    amber: 'hover:text-amber-600 hover:border-amber-300 dark:hover:border-amber-600',
    cyan: 'hover:text-cyan-600 hover:border-cyan-300 dark:hover:border-cyan-600',
    emerald:
        'hover:text-emerald-600 hover:border-emerald-300 dark:hover:border-emerald-600',
    violet: 'hover:text-violet-600 hover:border-violet-300 dark:hover:border-violet-600',
    rose: 'hover:text-rose-600 hover:border-rose-300 dark:hover:border-rose-600',
    blue: 'hover:text-blue-600 hover:border-blue-300 dark:hover:border-blue-600',
    slate: 'hover:text-slate-600 hover:border-slate-300 dark:hover:border-slate-600',
}

export const MasterSearchBar: React.FC<MasterSearchBarProps> = ({
    value,
    onChange,
    placeholder = 'Search...',
    color = 'amber',
    showRefresh = true,
    onRefresh,
    className = '',
}) => {
    const focusClasses = focusColorClasses[color]
    const hoverClasses = hoverColorClasses[color]

    return (
        <div className={`flex items-center gap-2 ${className}`}>
            <div className="relative flex-1 sm:flex-none">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                <input
                    type="text"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    className={`w-full sm:w-48 pl-8 pr-3 py-1.5 text-sm bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg focus:ring-2 ${focusClasses} outline-hidden transition-all`}
                />
            </div>
            {showRefresh && onRefresh && (
                <button
                    onClick={onRefresh}
                    className={`p-1.5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-gray-500 ${hoverClasses} transition-colors`}
                    title="Refresh"
                >
                    <RefreshCw className="w-4 h-4" />
                </button>
            )}
        </div>
    )
}

export default MasterSearchBar
