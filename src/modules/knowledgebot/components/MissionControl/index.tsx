/**
 * Mission Control Components - Shared UX patterns for KnowledgeBot pages
 *
 * Components:
 * - PageHeader: Minimal header with status + actions
 * - InsightCard: Metric with context and status border
 * - InsightGrid: Standardized metrics row
 * - ActionCard: Suggested action with gradient icon
 * - SmartActions: Context-aware suggestions grid
 * - StatusIndicator: Pulsing dot with status color
 * - CategoryBreakdown: Stacked bar + legend
 * - SectionHeader: Icon + title + action link
 */
import React, { useState, useEffect, useRef } from 'react'
import {
    ArrowRight,
    TrendingUp,
    ChevronDown,
    ChevronUp,
    CheckCircle2,
    AlertTriangle,
    XCircle,
    Activity,
    RefreshCw,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Tooltip } from '@/components/ui/Tooltip'

// ============================================================================
// STATUS INDICATOR
// ============================================================================
export type SystemStatus = 'healthy' | 'degraded' | 'unhealthy' | 'loading'

interface StatusIndicatorProps {
    status: SystemStatus
    label: string
    showIcon?: boolean
    /** Use light text for gradient backgrounds */
    variant?: 'default' | 'onGradient'
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({
    status,
    label,
    showIcon = true,
    variant = 'default',
}) => {
    const config: Record<
        string,
        { icon: typeof CheckCircle2; color: string; bg: string; pulse: boolean }
    > = {
        healthy: {
            icon: CheckCircle2,
            color: 'text-emerald-400',
            bg: 'bg-emerald-500',
            pulse: false,
        },
        degraded: {
            icon: AlertTriangle,
            color: 'text-amber-400',
            bg: 'bg-amber-500',
            pulse: true,
        },
        unhealthy: {
            icon: XCircle,
            color: 'text-red-400',
            bg: 'bg-red-500',
            pulse: true,
        },
        error: {
            icon: XCircle,
            color: 'text-red-400',
            bg: 'bg-red-500',
            pulse: true,
        },
        loading: {
            icon: Activity,
            color: 'text-slate-300',
            bg: 'bg-slate-400',
            pulse: true,
        },
    }
    const fallback = {
        icon: Activity,
        color: 'text-slate-300',
        bg: 'bg-slate-400',
        pulse: false,
    }
    const { icon: Icon, color, bg, pulse } = config[status] || fallback

    const textColor =
        variant === 'onGradient'
            ? 'text-white/90'
            : 'text-slate-600 dark:text-slate-300'

    return (
        <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
                {pulse && (
                    <span
                        className={`animate-ping absolute inline-flex h-full w-full rounded-full ${bg} opacity-75`}
                    />
                )}
                <span
                    className={`relative inline-flex rounded-full h-2.5 w-2.5 ${bg}`}
                />
            </span>
            {showIcon && <Icon className={`w-4 h-4 ${color}`} />}
            <span className={`text-sm font-medium ${textColor}`}>{label}</span>
        </div>
    )
}

// ============================================================================
// PAGE HEADER
// ============================================================================
interface PageHeaderAction {
    label: string
    onClick: () => void
    icon?: React.ReactNode
    disabled?: boolean
    loading?: boolean
}

interface PageHeaderProps {
    title: string
    subtitle?: string
    icon: React.ReactNode
    status?: { type: SystemStatus; label: string }
    /** Either an array of action objects OR a custom React node for actions */
    actions?: PageHeaderAction[] | React.ReactNode
    gradient?: string
    onRefresh?: () => void
    isRefreshing?: boolean
}

export const PageHeader: React.FC<PageHeaderProps> = ({
    title,
    subtitle,
    icon,
    status,
    actions,
    gradient = 'from-violet-600 via-purple-600 to-violet-700',
    onRefresh,
    isRefreshing,
}) => {
    // Check if actions is a React node (not an array)
    const isCustomActions = actions && !Array.isArray(actions)
    const actionsList = Array.isArray(actions) ? actions : []

    return (
        <div
            className={`relative overflow-hidden rounded-2xl bg-linear-to-br ${gradient} dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 p-6 shadow-xl`}
        >
            {/* Decorative background pattern */}
            <div className="absolute inset-0 opacity-10">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white rounded-full -translate-y-1/2 translate-x-1/2" />
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-white rounded-full translate-y-1/2 -translate-x-1/2" />
            </div>

            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-white/20 backdrop-blur-xs rounded-xl">
                        {icon}
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-white dark:text-white">
                            {title}
                        </h1>
                        {subtitle && (
                            <p className="text-white/80 dark:text-slate-400 text-sm mt-0.5">
                                {subtitle}
                            </p>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    {status && (
                        <div className="px-3 py-1.5 bg-white/10 backdrop-blur-xs rounded-lg">
                            <StatusIndicator
                                status={status.type}
                                label={status.label}
                                variant="onGradient"
                            />
                        </div>
                    )}
                    {onRefresh && (
                        <Button
                            variant="glass"
                            size="sm"
                            onClick={onRefresh}
                            disabled={isRefreshing}
                            icon={
                                <RefreshCw
                                    className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`}
                                />
                            }
                        >
                            Refresh
                        </Button>
                    )}
                    {isCustomActions
                        ? actions
                        : actionsList.map((action, i) => (
                              <Button
                                  key={i}
                                  variant="glass"
                                  size="sm"
                                  onClick={action.onClick}
                                  disabled={action.disabled || action.loading}
                                  icon={action.icon}
                              >
                                  {action.label}
                              </Button>
                          ))}
                </div>
            </div>
        </div>
    )
}

// ============================================================================
// INSIGHT CARD
// ============================================================================
export type InsightStatus = 'good' | 'warning' | 'error' | 'neutral'

interface InsightCardProps {
    label: string
    value: string | number
    subtext?: string
    icon: React.ReactNode
    trend?: { value: number; label: string }
    status?: InsightStatus
    onClick?: () => void
    loading?: boolean
}

/** Smooth count-up for numeric values — ease-out cubic for premium feel */
const useCountUp = (target: number, duration = 800): number => {
    const [count, setCount] = useState(0)
    const prevTarget = useRef(target)

    useEffect(() => {
        if (target === 0) {
            setCount(0)
            return
        }
        const from = prevTarget.current === target ? 0 : count
        prevTarget.current = target
        const start = performance.now()
        let raf: number
        const step = (now: number) => {
            const progress = Math.min((now - start) / duration, 1)
            const eased = 1 - Math.pow(1 - progress, 3)
            setCount(Math.round(from + (target - from) * eased))
            if (progress < 1) raf = requestAnimationFrame(step)
        }
        raf = requestAnimationFrame(step)
        return () => cancelAnimationFrame(raf)
    }, [target, duration])

    return count
}

export const InsightCard: React.FC<InsightCardProps> = ({
    label,
    value,
    subtext,
    icon,
    trend,
    status = 'neutral',
    onClick,
    loading,
}) => {
    const statusColors = {
        good: 'border-l-emerald-500',
        warning: 'border-l-amber-500',
        error: 'border-l-red-500',
        neutral: 'border-l-slate-300 dark:border-l-slate-600',
    }

    const animatedValue = useCountUp(typeof value === 'number' ? value : 0)

    if (loading) {
        return (
            <div className="p-4 rounded-xl bg-white dark:bg-slate-800/70 border border-slate-200/60 dark:border-slate-700/50 border-l-4 border-l-slate-200 dark:border-l-slate-700 animate-pulse">
                <div className="h-3 w-20 bg-slate-200 dark:bg-slate-700 rounded mb-2" />
                <div className="h-8 w-16 bg-slate-200 dark:bg-slate-700 rounded mb-1" />
                <div className="h-3 w-24 bg-slate-200 dark:bg-slate-700 rounded" />
            </div>
        )
    }

    return (
        <button
            type="button"
            onClick={onClick}
            disabled={!onClick}
            className={`
        group relative w-full text-left p-4 rounded-xl
        bg-white dark:bg-slate-800/70
        border border-slate-200/60 dark:border-slate-700/50
        border-l-4 ${statusColors[status]}
        ${onClick ? 'hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 cursor-pointer' : ''}
        transition-all duration-200
      `}
        >
            <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                        {label}
                    </p>
                    <p className="text-2xl font-semibold text-slate-700 dark:text-slate-100 tabular-nums">
                        {typeof value === 'number'
                            ? animatedValue.toLocaleString()
                            : value}
                    </p>
                    {subtext && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                            {subtext}
                        </p>
                    )}
                    {trend && (
                        <div
                            className={`flex items-center gap-1 mt-2 text-xs font-medium ${trend.value >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500 dark:text-red-400'}`}
                        >
                            <TrendingUp
                                className={`w-3 h-3 ${trend.value < 0 ? 'rotate-180' : ''}`}
                            />
                            <span>
                                {trend.value >= 0 ? '+' : ''}
                                {trend.value}% {trend.label}
                            </span>
                        </div>
                    )}
                </div>
                <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700/50 text-slate-500 dark:text-slate-400">
                    {icon}
                </div>
            </div>
            {onClick && (
                <ArrowRight className="absolute bottom-4 right-4 w-4 h-4 text-slate-300 dark:text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity" />
            )}
        </button>
    )
}

// ============================================================================
// INSIGHT GRID
// ============================================================================
interface InsightGridItem {
    label: string
    value: string | number
    subtext?: string
    icon: React.ReactNode
    trend?: { value: number; label: string }
    status?: InsightStatus
    onClick?: () => void
}

interface InsightGridProps {
    insights: InsightGridItem[]
    loading?: boolean
    columns?: 2 | 3 | 4
}

export const InsightGrid: React.FC<InsightGridProps> = ({
    insights,
    loading,
    columns = 4,
}) => {
    const gridCols = {
        2: 'grid-cols-1 sm:grid-cols-2',
        3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
        4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
    }

    return (
        <div className={`grid ${gridCols[columns]} gap-4`}>
            {insights.map((insight, i) => (
                <InsightCard key={i} {...insight} loading={loading} />
            ))}
        </div>
    )
}

// ============================================================================
// ACTION CARD
// ============================================================================
interface ActionCardProps {
    title: string
    description: string
    icon: React.ReactNode
    iconBg: string
    onClick: () => void
    badge?: string
    disabled?: boolean
}

export const ActionCard: React.FC<ActionCardProps> = ({
    title,
    description,
    icon,
    iconBg,
    onClick,
    badge,
    disabled,
}) => (
    <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className="group flex items-center gap-4 p-4 rounded-xl bg-white dark:bg-slate-800/70 border border-slate-200/60 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 transition-all duration-200 w-full text-left disabled:opacity-50 disabled:cursor-not-allowed"
    >
        <div
            className={`p-3 rounded-xl ${iconBg} shadow-xs group-hover:scale-105 transition-transform`}
        >
            {icon}
        </div>
        <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
                <h3 className="font-semibold text-slate-900 dark:text-white text-sm">
                    {title}
                </h3>
                {badge && (
                    <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300">
                        {badge}
                    </span>
                )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                {description}
            </p>
        </div>
        <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300 group-hover:translate-x-1 transition-all" />
    </button>
)

// ============================================================================
// SMART ACTIONS
// ============================================================================
interface SmartActionsProps {
    actions: ActionCardProps[]
    maxVisible?: number
    title?: string
    showAll?: string
    onShowAll?: () => void
}

export const SmartActions: React.FC<SmartActionsProps> = ({
    actions,
    maxVisible = 4,
    title,
    showAll,
    onShowAll,
}) => {
    const visibleActions = actions.slice(0, maxVisible)

    if (visibleActions.length === 0) return null

    return (
        <section aria-label={title || 'Suggested Actions'}>
            {(title || showAll) && (
                <div className="flex items-center justify-between mb-4">
                    {title && (
                        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                            {title}
                        </h2>
                    )}
                    {showAll && onShowAll && (
                        <button
                            type="button"
                            onClick={onShowAll}
                            className="text-sm text-slate-500 dark:text-slate-400 hover:text-violet-600 dark:hover:text-violet-400 transition-colors flex items-center gap-1"
                        >
                            {showAll}
                            <ArrowRight className="w-4 h-4" />
                        </button>
                    )}
                </div>
            )}
            <div className="grid sm:grid-cols-2 gap-3">
                {visibleActions.map((action, i) => (
                    <ActionCard key={i} {...action} />
                ))}
            </div>
        </section>
    )
}

// ============================================================================
// SECTION HEADER
// ============================================================================
interface SectionHeaderProps {
    icon: React.ReactNode
    iconColor?: string
    title: string
    actionLabel?: string
    onAction?: () => void
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
    icon,
    iconColor = 'text-violet-500',
    title,
    actionLabel,
    onAction,
}) => (
    <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <span className={iconColor}>{icon}</span>
            {title}
        </h2>
        {actionLabel && onAction && (
            <button
                type="button"
                onClick={onAction}
                className="text-xs text-slate-500 dark:text-slate-400 hover:text-violet-600 dark:hover:text-violet-400 transition-colors"
            >
                {actionLabel}
            </button>
        )}
    </div>
)

// ============================================================================
// CATEGORY BREAKDOWN
// ============================================================================
interface CategoryBreakdownProps {
    data: Record<string, number>
    total: number
    onCategoryClick?: (category: string) => void
    maxVisible?: number
    /** Map category code → display name */
    nameMap?: Record<string, string>
}

const BREAKDOWN_COLORS = [
    'bg-blue-500',
    'bg-emerald-500',
    'bg-violet-500',
    'bg-amber-500',
    'bg-rose-500',
    'bg-cyan-500',
    'bg-indigo-500',
    'bg-orange-500',
]

export const CategoryBreakdown: React.FC<CategoryBreakdownProps> = ({
    data,
    total,
    onCategoryClick,
    maxVisible = 4,
    nameMap,
}) => {
    const [expanded, setExpanded] = useState(false)
    const entries = Object.entries(data).sort((a, b) => b[1] - a[1])
    const displayEntries = expanded ? entries : entries.slice(0, maxVisible)

    if (entries.length === 0) return null

    return (
        <div className="space-y-3">
            {/* Stacked bar visualization */}
            <div className="h-3 rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-700/50">
                {entries.map(([category, count], i) => {
                    const displayName = nameMap?.[category] || category
                    return (
                        <Tooltip
                            key={category}
                            content={`${displayName}: ${count} (${((count / total) * 100).toFixed(0)}%)`}
                        >
                            <div
                                className={`${BREAKDOWN_COLORS[i % BREAKDOWN_COLORS.length]} first:rounded-l-full last:rounded-r-full transition-all hover:brightness-110 cursor-pointer`}
                                style={{ width: `${(count / total) * 100}%` }}
                                onClick={() => onCategoryClick?.(category)}
                            />
                        </Tooltip>
                    )
                })}
            </div>

            {/* Legend */}
            <div className="space-y-2">
                {displayEntries.map(([category, count], i) => {
                    const displayName = nameMap?.[category] || category
                    return (
                        <button
                            key={category}
                            type="button"
                            onClick={() => onCategoryClick?.(category)}
                            className="flex items-center justify-between w-full text-sm hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg px-2 py-1.5 -mx-2 transition-colors"
                        >
                            <div className="flex items-center gap-2 min-w-0">
                                <span
                                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${BREAKDOWN_COLORS[i % BREAKDOWN_COLORS.length]}`}
                                />
                                <div className="min-w-0">
                                    <span className="font-medium text-slate-700 dark:text-slate-300 block truncate">
                                        {displayName}
                                    </span>
                                    {nameMap?.[category] &&
                                        nameMap[category] !== category && (
                                            <span className="text-[10px] text-slate-400 dark:text-slate-500 block truncate">
                                                {category}
                                            </span>
                                        )}
                                </div>
                            </div>
                            <span className="text-slate-500 dark:text-slate-400 font-mono text-xs shrink-0 ml-2">
                                {count}{' '}
                                <span className="text-slate-400 dark:text-slate-500">
                                    ({((count / total) * 100).toFixed(0)}%)
                                </span>
                            </span>
                        </button>
                    )
                })}
            </div>

            {entries.length > maxVisible && (
                <button
                    type="button"
                    onClick={() => setExpanded(!expanded)}
                    className="flex items-center justify-center gap-1 w-full py-2 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                >
                    {expanded ? (
                        <>
                            Show less <ChevronUp className="w-3 h-3" />
                        </>
                    ) : (
                        <>
                            Show {entries.length - maxVisible} more{' '}
                            <ChevronDown className="w-3 h-3" />
                        </>
                    )}
                </button>
            )}
        </div>
    )
}

// ============================================================================
// EXPORTS
// ============================================================================
export type {
    PageHeaderProps,
    PageHeaderAction,
    InsightCardProps,
    InsightGridProps,
    InsightGridItem,
    ActionCardProps,
    SmartActionsProps,
    SectionHeaderProps,
    CategoryBreakdownProps,
    StatusIndicatorProps,
}
