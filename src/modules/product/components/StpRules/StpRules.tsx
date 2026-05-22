/**
 * StpRules - Premium STP validation rules display component
 *
 * Design: Refined luxury fintech with glassmorphism and sophisticated micro-interactions
 * Features: Premium stats header, animated cards, shimmer skeletons, severity-based styling
 */
import { clsx } from 'clsx'
import {
    AlertCircle,
    AlertTriangle,
    Info,
    XCircle,
    ShieldCheck,
    ShieldAlert,
} from 'lucide-react'
import React, { useMemo } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import type { StpRulesProps, StpRule } from '@/types/stpRules.types'

// Severity configuration with premium styling
const severityConfig = {
    error: {
        icon: XCircle,
        gradient: 'from-rose-500 to-rose-600',
        bg: 'bg-white/70 dark:bg-slate-800/70',
        border: 'border-rose-200/60 dark:border-rose-800/40',
        accentBorder: 'border-l-rose-500 dark:border-l-rose-400',
        iconBg: 'bg-gradient-to-br from-rose-500 to-rose-600',
        iconColor: 'text-white',
        textColor: 'text-rose-800 dark:text-rose-200',
        descColor: 'text-rose-600 dark:text-rose-300',
        badge: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300 border-rose-200/50 dark:border-rose-700/30',
        statBg: 'bg-rose-100 dark:bg-rose-900/30',
        statIcon: 'text-rose-600 dark:text-rose-400',
    },
    warning: {
        icon: AlertTriangle,
        gradient: 'from-amber-500 to-amber-600',
        bg: 'bg-white/70 dark:bg-slate-800/70',
        border: 'border-amber-200/60 dark:border-amber-800/40',
        accentBorder: 'border-l-amber-500 dark:border-l-amber-400',
        iconBg: 'bg-gradient-to-br from-amber-500 to-amber-600',
        iconColor: 'text-white',
        textColor: 'text-amber-800 dark:text-amber-200',
        descColor: 'text-amber-600 dark:text-amber-300',
        badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 border-amber-200/50 dark:border-amber-700/30',
        statBg: 'bg-amber-100 dark:bg-amber-900/30',
        statIcon: 'text-amber-600 dark:text-amber-400',
    },
    info: {
        icon: Info,
        gradient: 'from-blue-500 to-blue-600',
        bg: 'bg-white/70 dark:bg-slate-800/70',
        border: 'border-blue-200/60 dark:border-blue-800/40',
        accentBorder: 'border-l-blue-500 dark:border-l-blue-400',
        iconBg: 'bg-gradient-to-br from-blue-500 to-blue-600',
        iconColor: 'text-white',
        textColor: 'text-blue-800 dark:text-blue-200',
        descColor: 'text-blue-600 dark:text-blue-300',
        badge: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 border-blue-200/50 dark:border-blue-700/30',
        statBg: 'bg-blue-100 dark:bg-blue-900/30',
        statIcon: 'text-blue-600 dark:text-blue-400',
    },
}

/**
 * Stat badge component for header
 */
interface StatBadgeProps {
    icon: React.ReactNode
    label: string
    value: number
    colorClass: string
    show?: boolean
}

const StatBadge: React.FC<StatBadgeProps> = ({
    icon,
    label,
    value,
    colorClass,
    show = true,
}) => {
    if (!show || value === 0) return null

    return (
        <div
            className={clsx(
                'flex items-center gap-2.5 px-3 py-2 rounded-xl',
                'bg-white/60 dark:bg-slate-800/60',
                'backdrop-blur-sm',
                'border border-slate-200/40 dark:border-slate-700/40',
                'transition-all duration-200',
                'hover:scale-[1.02] hover:shadow-md'
            )}
        >
            <div
                className={clsx(
                    'w-8 h-8 rounded-lg flex items-center justify-center',
                    colorClass
                )}
            >
                {icon}
            </div>
            <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-none mb-0.5">
                    {label}
                </p>
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    {value}
                </p>
            </div>
        </div>
    )
}

/**
 * Premium header with stats
 */
interface PremiumHeaderProps {
    totalRules: number
    errorCount: number
    warningCount: number
    infoCount: number
}

const PremiumHeader: React.FC<PremiumHeaderProps> = ({
    totalRules,
    errorCount,
    warningCount,
    infoCount,
}) => {
    const { t } = useTranslation()

    return (
        <div
            className={clsx(
                'relative overflow-hidden rounded-2xl p-5 mb-4',
                'bg-gradient-to-br from-slate-50 via-white to-amber-50/30',
                'dark:from-slate-800 dark:via-slate-800/95 dark:to-amber-900/10',
                'border border-slate-200/60 dark:border-slate-700/50',
                'shadow-sm'
            )}
        >
            {/* Background pattern */}
            <div className="absolute inset-0 opacity-[0.015] dark:opacity-[0.02] pointer-events-none">
                <div
                    className="absolute inset-0"
                    style={{
                        backgroundImage:
                            'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
                        backgroundSize: '20px 20px',
                    }}
                />
            </div>

            {/* Decorative gradient blob */}
            <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-gradient-to-br from-amber-300/20 to-rose-300/10 blur-2xl pointer-events-none" />

            <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                {/* Title section */}
                <div className="flex items-center gap-3">
                    <div
                        className={clsx(
                            'w-12 h-12 rounded-xl flex items-center justify-center',
                            'bg-gradient-to-br from-amber-500 to-amber-600',
                            'shadow-lg shadow-amber-500/25'
                        )}
                    >
                        <ShieldAlert className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 font-display">
                            {t('stpRules.title', 'STP Rules')}
                        </h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t(
                                'stpRules.subtitle',
                                '{{count}} validation issue(s) detected',
                                { count: totalRules }
                            )}
                        </p>
                    </div>
                </div>

                {/* Stats badges */}
                <div className="flex items-center gap-2 flex-wrap">
                    <StatBadge
                        icon={
                            <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                        }
                        label={t('stpRules.errors', 'Errors')}
                        value={errorCount}
                        colorClass="bg-rose-100 dark:bg-rose-900/30"
                        show={errorCount > 0}
                    />
                    <StatBadge
                        icon={
                            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        }
                        label={t('stpRules.warnings', 'Warnings')}
                        value={warningCount}
                        colorClass="bg-amber-100 dark:bg-amber-900/30"
                        show={warningCount > 0}
                    />
                    <StatBadge
                        icon={
                            <Info className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        }
                        label={t('stpRules.information', 'Info')}
                        value={infoCount}
                        colorClass="bg-blue-100 dark:bg-blue-900/30"
                        show={infoCount > 0}
                    />
                </div>
            </div>
        </div>
    )
}

/**
 * Premium rule card component - Compact version
 */
const RuleCard: React.FC<{ rule: StpRule; index: number }> = ({
    rule,
    index,
}) => {
    const { t } = useTranslation()
    const config = severityConfig[rule?.severity] || severityConfig.info
    const IconComponent = config.icon

    return (
        <div
            className={clsx(
                'group relative overflow-hidden rounded-xl',
                'backdrop-blur-sm',
                config.bg,
                'border-l-[3px]',
                config.accentBorder,
                'border',
                config.border,
                'shadow-sm hover:shadow-md',
                'transition-all duration-200',
                'animate-fade-in'
            )}
            style={{ animationDelay: `${index * 40}ms` }}
            role="article"
            aria-label={`${rule?.severity} rule: ${rule?.name}`}
        >
            <div className="relative px-3 py-2.5 sm:px-4 sm:py-3">
                <div className="flex items-center gap-3">
                    {/* Icon with gradient background - smaller */}
                    <div
                        className={clsx(
                            'relative w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0',
                            'shadow-md',
                            config.iconBg,
                            'group-hover:scale-105 transition-transform duration-200'
                        )}
                    >
                        <IconComponent
                            className={clsx('w-4 h-4', config.iconColor)}
                        />
                        {/* Shine effect */}
                        <div className="absolute inset-0 rounded-lg bg-gradient-to-tr from-white/20 to-transparent pointer-events-none" />
                    </div>

                    {/* Content area */}
                    <div className="min-w-0 flex-1">
                        {/* Rule name + severity badge */}
                        <div className="flex items-center justify-between gap-2">
                            <h4
                                className={clsx(
                                    'text-xs sm:text-sm font-semibold leading-tight',
                                    config.textColor
                                )}
                            >
                                {rule?.name}
                            </h4>
                            <span
                                className={clsx(
                                    'inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded shrink-0',
                                    'text-[9px] uppercase font-bold tracking-wider',
                                    'border',
                                    config.badge
                                )}
                            >
                                <IconComponent className="w-2.5 h-2.5" />
                                {rule?.severity === 'error' &&
                                    t('common.error', 'Error')}
                                {rule?.severity === 'warning' &&
                                    t('common.warning', 'Warning')}
                                {rule?.severity === 'info' &&
                                    t('common.information', 'Info')}
                            </span>
                        </div>

                        {/* Description - only show if present and different from name */}
                        {rule?.description &&
                            rule.description !== rule.name && (
                                <p
                                    className={clsx(
                                        'text-xs leading-snug mt-0.5',
                                        config.descColor,
                                        'line-clamp-2'
                                    )}
                                >
                                    {rule.description}
                                </p>
                            )}
                    </div>
                </div>
            </div>
        </div>
    )
}

/**
 * Premium shimmer loading skeleton - Compact version
 */
const LoadingSkeleton: React.FC = () => (
    <div className="space-y-3">
        {/* Header skeleton */}
        <div
            className={clsx(
                'relative overflow-hidden rounded-2xl p-5',
                'bg-gradient-to-br from-slate-100 via-slate-50 to-slate-100',
                'dark:from-slate-800 dark:via-slate-800/80 dark:to-slate-800'
            )}
        >
            <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-slate-200 dark:bg-slate-700 skeleton-shimmer" />
                <div className="flex-1 space-y-2">
                    <div className="h-5 w-32 bg-slate-200 dark:bg-slate-700 rounded-lg skeleton-shimmer" />
                    <div className="h-3 w-48 bg-slate-200 dark:bg-slate-700 rounded skeleton-shimmer" />
                </div>
            </div>
            <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/20 to-transparent dark:via-white/5" />
        </div>

        {/* Card skeletons - compact */}
        {[0, 1, 2].map((i) => (
            <div
                key={i}
                className={clsx(
                    'relative overflow-hidden rounded-xl px-3 py-2.5',
                    'bg-white dark:bg-slate-800/50',
                    'border-l-[3px] border-slate-300 dark:border-slate-600',
                    'border border-slate-200/60 dark:border-slate-700/60'
                )}
            >
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-slate-200 dark:bg-slate-700 skeleton-shimmer" />
                    <div className="flex-1 space-y-2">
                        <div className="flex gap-1.5">
                            <div className="h-4 w-14 bg-slate-200 dark:bg-slate-700 rounded skeleton-shimmer" />
                            <div className="h-4 w-16 bg-slate-200 dark:bg-slate-700 rounded skeleton-shimmer" />
                        </div>
                        <div className="h-4 w-3/4 bg-slate-200 dark:bg-slate-700 rounded skeleton-shimmer" />
                        <div className="h-3 w-full bg-slate-200 dark:bg-slate-700 rounded skeleton-shimmer" />
                    </div>
                </div>
                <div
                    className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/40 to-transparent dark:via-white/5"
                    style={{ animationDelay: `${i * 150}ms` }}
                />
            </div>
        ))}
    </div>
)

/**
 * Premium empty state
 */
const EmptyState: React.FC = () => {
    const { t } = useTranslation()

    return (
        <div
            className={clsx(
                'relative overflow-hidden',
                'flex flex-col items-center justify-center py-16 px-8',
                'bg-gradient-to-br from-emerald-50 via-white to-slate-50',
                'dark:from-slate-800/50 dark:via-slate-800 dark:to-emerald-900/10',
                'rounded-2xl',
                'border border-dashed border-emerald-300/60 dark:border-emerald-700/40',
                'animate-fade-in'
            )}
        >
            {/* Decorative background pattern */}
            <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.02] pointer-events-none">
                <div
                    className="absolute inset-0"
                    style={{
                        backgroundImage:
                            'radial-gradient(circle at 2px 2px, #10b981 1px, transparent 0)',
                        backgroundSize: '24px 24px',
                    }}
                />
            </div>

            {/* Decorative floating elements */}
            <div className="absolute top-6 right-8 w-16 h-16 rounded-full bg-gradient-to-br from-emerald-200/30 to-transparent blur-xl pointer-events-none" />
            <div className="absolute bottom-8 left-6 w-20 h-20 rounded-full bg-gradient-to-br from-emerald-200/20 to-transparent blur-xl pointer-events-none" />

            {/* Icon container with layered effect */}
            <div className="relative mb-6">
                <div className="absolute inset-0 w-20 h-20 rounded-2xl bg-emerald-200/30 dark:bg-emerald-800/20 blur-lg transform scale-110" />
                <div
                    className={clsx(
                        'relative w-20 h-20 rounded-2xl flex items-center justify-center',
                        'bg-gradient-to-br from-emerald-500 to-emerald-600',
                        'shadow-lg shadow-emerald-500/30'
                    )}
                >
                    <ShieldCheck className="w-10 h-10 text-white" />
                    {/* Shine effect */}
                    <div className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-white/20 to-transparent pointer-events-none" />
                </div>
            </div>

            <h3 className="text-lg font-semibold text-emerald-800 dark:text-emerald-200 mb-2 font-display">
                {t('stpRules.noRules', 'All Clear!')}
            </h3>
            <p className="text-sm text-emerald-600 dark:text-emerald-400 text-center max-w-sm leading-relaxed">
                {t(
                    'stpRules.noRulesDescription',
                    'No STP validation rules were triggered. This application passed all automated checks.'
                )}
            </p>
        </div>
    )
}

/**
 * Premium error state
 */
const ErrorState: React.FC<{ error: Error | unknown }> = ({ error }) => {
    const { t } = useTranslation()
    const errorMessage = error instanceof Error ? error.message : String(error)

    return (
        <div
            className={clsx(
                'relative overflow-hidden',
                'flex flex-col items-center justify-center py-16 px-8',
                'bg-gradient-to-br from-rose-50 via-white to-rose-50/50',
                'dark:from-rose-900/10 dark:via-slate-800 dark:to-rose-900/5',
                'rounded-2xl',
                'border border-dashed border-rose-200/60 dark:border-rose-800/40',
                'animate-fade-in'
            )}
        >
            {/* Decorative background pattern */}
            <div className="absolute inset-0 opacity-[0.02] pointer-events-none">
                <div
                    className="absolute inset-0"
                    style={{
                        backgroundImage:
                            'radial-gradient(circle at 2px 2px, #f43f5e 1px, transparent 0)',
                        backgroundSize: '20px 20px',
                    }}
                />
            </div>

            {/* Icon container */}
            <div className="relative mb-6">
                <div className="absolute inset-0 w-20 h-20 rounded-2xl bg-rose-300/30 dark:bg-rose-800/20 blur-lg transform scale-110" />
                <div
                    className={clsx(
                        'relative w-20 h-20 rounded-2xl flex items-center justify-center',
                        'bg-gradient-to-br from-rose-500 to-rose-600',
                        'shadow-lg shadow-rose-500/30'
                    )}
                >
                    <AlertCircle className="w-10 h-10 text-white" />
                    {/* Shine effect */}
                    <div className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-white/20 to-transparent pointer-events-none" />
                </div>
            </div>

            <h3 className="text-lg font-semibold text-rose-800 dark:text-rose-300 mb-2 font-display">
                {t('stpRules.loadError', 'Failed to Load Rules')}
            </h3>
            <p className="text-sm text-rose-600 dark:text-rose-400 text-center max-w-sm mb-4 leading-relaxed">
                {errorMessage ||
                    t(
                        'stpRules.loadErrorDesc',
                        'There was a problem loading the STP rules. Please try again.'
                    )}
            </p>
        </div>
    )
}

// Severity order for sorting: error first, then warning, then info
const severityOrder: Record<string, number> = {
    error: 0,
    warning: 1,
    info: 2,
}

/**
 * Main StpRules component
 */
export const StpRules: React.FC<StpRulesProps> = ({
    stpRulesList,
    isLoading,
    isError,
    error,
}) => {
    const { t } = useTranslation()

    // Sort rules by severity: error → warning → info
    const sortedRules = useMemo(() => {
        if (!stpRulesList) return []
        return [...stpRulesList].sort((a, b) => {
            const orderA = severityOrder[a?.severity] ?? 99
            const orderB = severityOrder[b?.severity] ?? 99
            return orderA - orderB
        })
    }, [stpRulesList])

    // Count by severity
    const counts = useMemo(() => {
        if (!stpRulesList) return { errors: 0, warnings: 0, infos: 0 }
        return stpRulesList.reduce(
            (acc, rule) => {
                if (rule?.severity === 'error') acc.errors++
                else if (rule?.severity === 'warning') acc.warnings++
                else acc.infos++
                return acc
            },
            { errors: 0, warnings: 0, infos: 0 }
        )
    }, [stpRulesList])

    // Show loading state
    if (isLoading) {
        return <LoadingSkeleton />
    }

    // Show error state
    if (isError) {
        return <ErrorState error={error} />
    }

    // Show empty state
    if (!stpRulesList || stpRulesList.length === 0) {
        return <EmptyState />
    }

    // Render rules list
    return (
        <div className="space-y-3">
            <PremiumHeader
                totalRules={stpRulesList.length}
                errorCount={counts.errors}
                warningCount={counts.warnings}
                infoCount={counts.infos}
            />

            <div
                className="space-y-2"
                role="list"
                aria-label={t(
                    'stpRules.validationRules',
                    'STP validation rules'
                )}
            >
                {sortedRules.map((rule, idx) => (
                    <RuleCard
                        key={rule?.id || `rule-${idx}`}
                        rule={rule}
                        index={idx}
                    />
                ))}
            </div>
        </div>
    )
}

export default StpRules
