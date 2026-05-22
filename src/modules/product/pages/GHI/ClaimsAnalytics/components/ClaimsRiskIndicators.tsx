/**
 * ClaimsRiskIndicators
 *
 * 4 color-coded cards (Pre-Existing, Maternity, High Severity, Denials)
 * + Top Denial Reasons collapsible table.
 * Color logic: >10% = red, >5% = amber, else green.
 */
import React, { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { formatCurrencyShort } from '../../utils/chartUtils'
import type {
    IRiskIndicators,
    IRiskIndicatorItem,
} from '../../services/ghiClaimsAnalyticsService'
import { MetricWithTooltip } from './MetricWithTooltip'

// ============================================================================
// Types
// ============================================================================

interface IClaimsRiskIndicatorsProps {
    riskIndicators: IRiskIndicators
    totalClaims: number
}

// ============================================================================
// Helpers
// ============================================================================

function getSeverityColor(percentage: number): {
    border: string
    bg: string
    text: string
    dot: string
} {
    if (percentage > 10)
        return {
            border: 'border-red-300 dark:border-red-700',
            bg: 'bg-red-50 dark:bg-red-950/30',
            text: 'text-red-700 dark:text-red-300',
            dot: 'bg-red-500',
        }
    if (percentage > 5)
        return {
            border: 'border-amber-300 dark:border-amber-700',
            bg: 'bg-amber-50 dark:bg-amber-950/30',
            text: 'text-amber-700 dark:text-amber-300',
            dot: 'bg-amber-500',
        }
    return {
        border: 'border-emerald-300 dark:border-emerald-700',
        bg: 'bg-emerald-50 dark:bg-emerald-950/30',
        text: 'text-emerald-700 dark:text-emerald-300',
        dot: 'bg-emerald-500',
    }
}

// ============================================================================
// Risk card
// ============================================================================

const RiskCard: React.FC<{
    label: string
    metricKey: string
    indicator: IRiskIndicatorItem
}> = ({ label, metricKey, indicator }) => {
    const colors = getSeverityColor(indicator.percentage)
    return (
        <div className={`rounded-xl border ${colors.border} ${colors.bg} p-3`}>
            <div className="flex items-center gap-2 mb-1">
                <div className={`h-2 w-2 rounded-full ${colors.dot}`} />
                <MetricWithTooltip
                    metricKey={metricKey}
                    label={label}
                    className="text-xs font-medium text-slate-600 dark:text-slate-400"
                />
            </div>
            <p className={`text-lg font-bold ${colors.text}`}>
                {indicator.count}{' '}
                <span className="text-xs font-normal">
                    ({indicator.percentage.toFixed(1)}%)
                </span>
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
                {formatCurrencyShort(indicator.amount)}
            </p>
        </div>
    )
}

// ============================================================================
// Component
// ============================================================================

export const ClaimsRiskIndicators: React.FC<IClaimsRiskIndicatorsProps> = ({
    riskIndicators,
    totalClaims,
}) => {
    const { t } = useTranslation()
    const [showDenialReasons, setShowDenialReasons] = useState(false)

    if (totalClaims === 0) return null

    const { denials } = riskIndicators

    return (
        <div className="space-y-3">
            <MetricWithTooltip
                metricKey="riskIndicators"
                label={t(
                    'ghi.claimsAnalytics.riskIndicators',
                    'Risk Indicators'
                )}
                className="text-sm font-semibold text-slate-700 dark:text-slate-300"
            />

            {/* 4-card grid */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <RiskCard
                    label={t('ghi.claimsAnalytics.preExisting', 'Pre-Existing')}
                    metricKey="preExisting"
                    indicator={riskIndicators.preExisting}
                />
                <RiskCard
                    label={t('ghi.claimsAnalytics.maternity', 'Maternity')}
                    metricKey="maternity"
                    indicator={riskIndicators.maternity}
                />
                <RiskCard
                    label={t(
                        'ghi.claimsAnalytics.highSeverity',
                        'High Severity (>5L)'
                    )}
                    metricKey="highSeverity"
                    indicator={riskIndicators.highSeverity}
                />
                <RiskCard
                    label={t('ghi.claimsAnalytics.denials', 'Denials')}
                    metricKey="denials"
                    indicator={denials}
                />
            </div>

            {/* Denial reasons collapsible */}
            {denials.topReasons.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <button
                        type="button"
                        onClick={() => setShowDenialReasons((prev) => !prev)}
                        className="flex w-full items-center justify-between px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-700/50"
                    >
                        {t(
                            'ghi.claimsAnalytics.topDenialReasons',
                            'Top Denial Reasons'
                        )}
                        {showDenialReasons ? (
                            <ChevronUp className="h-4 w-4" />
                        ) : (
                            <ChevronDown className="h-4 w-4" />
                        )}
                    </button>
                    {showDenialReasons && (
                        <div className="border-t border-slate-200 dark:border-slate-700 px-4 pb-3">
                            <table className="w-full text-xs">
                                <thead>
                                    <tr className="border-b border-slate-100 dark:border-slate-700">
                                        <th className="py-2 text-left font-medium text-slate-500 dark:text-slate-400">
                                            Reason
                                        </th>
                                        <th className="py-2 text-right font-medium text-slate-500 dark:text-slate-400">
                                            Count
                                        </th>
                                        <th className="py-2 text-right font-medium text-slate-500 dark:text-slate-400">
                                            Amount
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {denials.topReasons.map((reason) => (
                                        <tr
                                            key={reason.name}
                                            className="border-b border-slate-50 dark:border-slate-800"
                                        >
                                            <td
                                                className="py-1.5 text-slate-700 dark:text-slate-300 max-w-[200px] truncate"
                                                title={reason.name}
                                            >
                                                {reason.name}
                                            </td>
                                            <td className="py-1.5 text-right text-slate-600 dark:text-slate-400">
                                                {reason.count}
                                            </td>
                                            <td className="py-1.5 text-right text-slate-600 dark:text-slate-400">
                                                {formatCurrencyShort(
                                                    reason.totalAmount
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
