/**
 * MasterPageHeader - Reusable header for master data pages
 *
 * Features:
 * - Icon with gradient background
 * - Title and subtitle
 * - Theming support via color prop
 */
import React from 'react'
import type { LucideIcon } from 'lucide-react'

export type ThemeColor =
    | 'primary'
    | 'amber'
    | 'cyan'
    | 'emerald'
    | 'violet'
    | 'rose'
    | 'blue'
    | 'slate'

interface MasterPageHeaderProps {
    icon: LucideIcon
    title: string
    subtitle?: string
    /** Theme color for icon background and accents */
    color?: ThemeColor
    /** Optional right-side content (search bar, actions) */
    actions?: React.ReactNode
}

const colorClasses: Record<ThemeColor, { bg: string; icon: string }> = {
    primary: {
        bg: 'from-primary-500/20 to-secondary-500/20 dark:from-primary-400/20 dark:to-secondary-400/20',
        icon: 'text-primary-600 dark:text-primary-400',
    },
    amber: {
        bg: 'from-amber-500/20 to-orange-500/20 dark:from-amber-400/20 dark:to-orange-400/20',
        icon: 'text-amber-600 dark:text-amber-400',
    },
    cyan: {
        bg: 'from-cyan-500/20 to-blue-500/20 dark:from-cyan-400/20 dark:to-blue-400/20',
        icon: 'text-cyan-600 dark:text-cyan-400',
    },
    emerald: {
        bg: 'from-emerald-500/20 to-teal-500/20 dark:from-emerald-400/20 dark:to-teal-400/20',
        icon: 'text-emerald-600 dark:text-emerald-400',
    },
    violet: {
        bg: 'from-violet-500/20 to-purple-500/20 dark:from-violet-400/20 dark:to-purple-400/20',
        icon: 'text-violet-600 dark:text-violet-400',
    },
    rose: {
        bg: 'from-rose-500/20 to-pink-500/20 dark:from-rose-400/20 dark:to-pink-400/20',
        icon: 'text-rose-600 dark:text-rose-400',
    },
    blue: {
        bg: 'from-blue-500/20 to-indigo-500/20 dark:from-blue-400/20 dark:to-indigo-400/20',
        icon: 'text-blue-600 dark:text-blue-400',
    },
    slate: {
        bg: 'from-slate-500/20 to-gray-500/20 dark:from-slate-400/20 dark:to-gray-400/20',
        icon: 'text-slate-600 dark:text-slate-400',
    },
}

export const MasterPageHeader: React.FC<MasterPageHeaderProps> = ({
    icon: Icon,
    title,
    subtitle,
    color = 'amber',
    actions,
}) => {
    const colors = colorClasses[color]

    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
            <div className="flex items-center gap-3">
                <div className={`p-2 bg-linear-to-br ${colors.bg} rounded-lg`}>
                    <Icon className={`w-5 h-5 ${colors.icon}`} />
                </div>
                <div>
                    <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {title}
                    </h1>
                    {subtitle && (
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            {subtitle}
                        </p>
                    )}
                </div>
            </div>

            {actions && (
                <div className="flex items-center gap-2">{actions}</div>
            )}
        </div>
    )
}

export default MasterPageHeader
