/**
 * ClaimsRiskSummary
 *
 * Prominent banner showing risk level, key metrics with status dots,
 * and auto-generated concerns. Gradient accent colored by risk level.
 */
import React from 'react'
import { AlertTriangle, CheckCircle, Info, ShieldAlert } from 'lucide-react'
import { clsx } from 'clsx'

import { useTranslation } from '@/context/LanguageContext'
import { Tooltip } from '@/components/ui/Tooltip'
import { METRIC_TOOLTIPS } from '../../constants/ghiClaimsTooltips'
import type { IRiskSummary } from '../../constants/ghiClaimsTooltips'
import { MetricWithTooltip } from './MetricWithTooltip'

// ============================================================================
// Types
// ============================================================================

interface IClaimsRiskSummaryProps {
    summary: IRiskSummary
}

// ============================================================================
// Color mappings
// ============================================================================

const LEVEL_STYLES: Record<
    IRiskSummary['color'],
    {
        gradient: string
        bar: string
        badge: string
        badgeText: string
        icon: string
    }
> = {
    emerald: {
        gradient: 'from-emerald-500 to-emerald-600',
        bar: 'bg-emerald-500',
        badge: 'bg-emerald-100 dark:bg-emerald-900/40',
        badgeText: 'text-emerald-700 dark:text-emerald-300',
        icon: 'text-emerald-500',
    },
    amber: {
        gradient: 'from-amber-500 to-amber-600',
        bar: 'bg-amber-500',
        badge: 'bg-amber-100 dark:bg-amber-900/40',
        badgeText: 'text-amber-700 dark:text-amber-300',
        icon: 'text-amber-500',
    },
    rose: {
        gradient: 'from-rose-500 to-rose-600',
        bar: 'bg-rose-500',
        badge: 'bg-rose-100 dark:bg-rose-900/40',
        badgeText: 'text-rose-700 dark:text-rose-300',
        icon: 'text-rose-500',
    },
}

const STATUS_DOT: Record<string, string> = {
    good: 'bg-emerald-500',
    warning: 'bg-amber-500',
    danger: 'bg-rose-500',
}

// ============================================================================
// Component
// ============================================================================

export const ClaimsRiskSummary: React.FC<IClaimsRiskSummaryProps> = ({
    summary,
}) => {
    const { t } = useTranslation()
    const styles = LEVEL_STYLES[summary.color]
    const barWidth = Math.min((summary.score / 15) * 100, 100)

    const LevelIcon =
        summary.level === 'LOW'
            ? CheckCircle
            : summary.level === 'MODERATE'
              ? AlertTriangle
              : ShieldAlert

    return (
        <div className="animate-fade-in rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden dark:border-slate-700 dark:bg-slate-800">
            {/* Gradient top accent */}
            <div className={clsx('h-1 bg-gradient-to-r', styles.gradient)} />

            <div className="p-4 space-y-3">
                {/* Level + Progress bar */}
                <div className="flex items-center gap-3">
                    <div
                        className={clsx(
                            'flex items-center gap-2 rounded-lg px-3 py-1.5',
                            styles.badge
                        )}
                    >
                        <LevelIcon className={clsx('h-4 w-4', styles.icon)} />
                        <span
                            className={clsx(
                                'text-sm font-bold',
                                styles.badgeText
                            )}
                        >
                            {summary.level}{' '}
                            {t('ghi.claimsAnalytics.risk', 'RISK')}
                        </span>
                        <Tooltip
                            content={METRIC_TOOLTIPS.riskSummary}
                            position="top"
                            maxWidth={360}
                        >
                            <Info
                                className={clsx(
                                    'h-3.5 w-3.5 cursor-help',
                                    styles.icon
                                )}
                            />
                        </Tooltip>
                    </div>
                    <div className="flex-1">
                        <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700">
                            <div
                                className={clsx(
                                    'h-2 rounded-full transition-all duration-700',
                                    styles.bar
                                )}
                                style={{ width: `${barWidth}%` }}
                            />
                        </div>
                    </div>
                </div>

                {/* Key Metrics inline */}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                    {summary.keyMetrics.map((metric) => (
                        <div
                            key={metric.label}
                            className="flex items-center gap-1.5"
                        >
                            <div
                                className={clsx(
                                    'h-2 w-2 rounded-full shrink-0',
                                    STATUS_DOT[metric.status]
                                )}
                            />
                            <MetricWithTooltip
                                metricKey={
                                    metric.label === 'LR'
                                        ? 'lrRatio'
                                        : metric.label === 'ICR'
                                          ? 'icr'
                                          : metric.label === 'Frequency'
                                            ? 'claimFrequency'
                                            : 'pmpm'
                                }
                                label={metric.label}
                                className="text-xs font-medium text-slate-500 dark:text-slate-400"
                            />
                            <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                                {metric.value}
                            </span>
                        </div>
                    ))}
                </div>

                {/* Concerns */}
                {summary.concerns.length > 0 && (
                    <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 border-t border-slate-100 dark:border-slate-700">
                        {summary.concerns.map((concern) => (
                            <div
                                key={concern}
                                className="flex items-center gap-1.5"
                            >
                                <AlertTriangle className="h-3 w-3 text-amber-500 shrink-0" />
                                <span className="text-xs text-slate-600 dark:text-slate-400">
                                    {concern}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}
