/**
 * PolicyChangeCard — Displays a single auto-detected renewal change
 */
import {
    TrendingUp,
    TrendingDown,
    Info,
    Heart,
    Shield,
    Calendar,
    Users,
} from 'lucide-react'
import type { IRenewalChange, RenewalChangeType } from '../types'

const CHANGE_ICONS: Record<
    RenewalChangeType,
    React.FC<{ className?: string }>
> = {
    AGE_BRACKET: Users,
    CUMULATIVE_BONUS: TrendingUp,
    WAITING_PERIOD: Calendar,
    PLAN_UPGRADE: Shield,
    MEMBER_CHANGE: Users,
    RATE_REVISION: Info,
    ZONE_CHANGE: Heart,
}

const IMPACT_STYLES = {
    positive: {
        border: 'border-emerald-200 dark:border-emerald-800/40',
        bg: 'bg-emerald-50/50 dark:bg-emerald-900/10',
        icon: 'text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/30',
        badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    },
    negative: {
        border: 'border-amber-200 dark:border-amber-800/40',
        bg: 'bg-amber-50/50 dark:bg-amber-900/10',
        icon: 'text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/30',
        badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    },
    neutral: {
        border: 'border-slate-200 dark:border-slate-700',
        bg: 'bg-slate-50/50 dark:bg-slate-800/50',
        icon: 'text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700',
        badge: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400',
    },
}

interface PolicyChangeCardProps {
    change: IRenewalChange
}

export const PolicyChangeCard = ({ change }: PolicyChangeCardProps) => {
    const Icon = CHANGE_ICONS[change.type] || Info
    const styles = IMPACT_STYLES[change.impact]

    return (
        <div
            className={`rounded-xl border p-4 ${styles.border} ${styles.bg} transition-colors`}
        >
            <div className="flex items-start gap-3">
                <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${styles.icon}`}
                >
                    <Icon className="w-4.5 h-4.5" />
                </div>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                        <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 leading-snug">
                            {change.title}
                        </h4>
                        <span
                            className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider ${styles.badge}`}
                        >
                            {change.impact === 'positive'
                                ? 'Benefit'
                                : change.impact === 'negative'
                                  ? 'Impact'
                                  : 'Info'}
                        </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {change.description}
                    </p>
                    {change.oldValue && change.newValue && (
                        <div className="flex items-center gap-2 mt-2 text-xs">
                            <span className="text-slate-400 dark:text-slate-500 line-through">
                                {change.oldValue}
                            </span>
                            <span className="text-slate-300 dark:text-slate-600">
                                →
                            </span>
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                                {change.newValue}
                            </span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
