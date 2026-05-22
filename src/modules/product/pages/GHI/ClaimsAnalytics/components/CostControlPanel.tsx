/**
 * CostControlPanel
 *
 * Two-card grid displaying cost control metrics and repeat claimant analysis.
 * Card 1: CCI %, PMPM, Admission Rate, Avg LOS by claim type
 * Card 2: Repeat claimants count, %, amount %, avg claims per repeater
 */
import React from 'react'
import { DollarSign, Users } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'
import { formatPercentage, formatCurrencyShort } from '../../utils/chartUtils'
import type {
    ICostControlMetrics,
    IRepeatClaimantSummary,
} from '../../services/ghiClaimsAnalyticsService'
import { MetricWithTooltip } from './MetricWithTooltip'

// ============================================================================
// Types
// ============================================================================

interface ICostControlPanelProps {
    costControl: ICostControlMetrics
    repeatClaimants: IRepeatClaimantSummary
}

// ============================================================================
// Helpers
// ============================================================================

function getCCIColor(cci: number): string {
    if (cci > 90) return 'text-emerald-600 dark:text-emerald-400'
    if (cci > 70) return 'text-amber-600 dark:text-amber-400'
    return 'text-rose-600 dark:text-rose-400'
}

const NA = 'N/A'

// ============================================================================
// Sub-components
// ============================================================================

const MetricLine: React.FC<{
    label: string
    metricKey?: string
    value: string
    className?: string
}> = ({ label, metricKey, value, className }) => (
    <div className="flex items-center justify-between py-1.5 border-b border-slate-50 dark:border-slate-700/50 last:border-0">
        {metricKey ? (
            <MetricWithTooltip
                metricKey={metricKey}
                label={label}
                className="text-xs text-slate-500 dark:text-slate-400"
            />
        ) : (
            <span className="text-xs text-slate-500 dark:text-slate-400">
                {label}
            </span>
        )}
        <span
            className={`text-sm font-semibold ${className || 'text-slate-800 dark:text-slate-200'}`}
        >
            {value}
        </span>
    </div>
)

// ============================================================================
// Component
// ============================================================================

export const CostControlPanel: React.FC<ICostControlPanelProps> = ({
    costControl,
    repeatClaimants,
}) => {
    const { t } = useTranslation()

    const losEntries = Object.entries(costControl.avgLOSByClaimType)

    return (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Card 1: Cost Control */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                <div className="flex items-center gap-2 mb-3">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 dark:bg-teal-900/30">
                        <DollarSign className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                    </div>
                    <MetricWithTooltip
                        metricKey="costControl"
                        label={t('ghi.analytics.costControl', 'Cost Control')}
                        className="text-sm font-semibold text-slate-700 dark:text-slate-300"
                    />
                </div>
                <div>
                    <MetricLine
                        label="Cost Control Index"
                        metricKey="cci"
                        value={formatPercentage(costControl.costControlIndex)}
                        className={getCCIColor(costControl.costControlIndex)}
                    />
                    <MetricLine
                        label="PMPM"
                        metricKey="pmpm"
                        value={formatCurrencyShort(costControl.pmpm)}
                    />
                    <MetricLine
                        label="Admission Rate (per 1000)"
                        metricKey="admissionRate"
                        value={
                            costControl.admissionRate !== null
                                ? costControl.admissionRate.toFixed(1)
                                : NA
                        }
                    />
                    {losEntries.length > 0 && (
                        <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                            <p className="text-xs text-slate-400 dark:text-slate-500 mb-1">
                                Avg LOS by Type
                            </p>
                            {losEntries.map(([type, days]) => (
                                <MetricLine
                                    key={type}
                                    label={type}
                                    value={`${days} days`}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Card 2: Repeat Claimants */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                <div className="flex items-center gap-2 mb-3">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-50 dark:bg-violet-900/30">
                        <Users className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                    </div>
                    <MetricWithTooltip
                        metricKey="repeatClaimants"
                        label={t(
                            'ghi.analytics.repeatClaimants',
                            'Repeat Claimants'
                        )}
                        className="text-sm font-semibold text-slate-700 dark:text-slate-300"
                    />
                </div>
                <div>
                    <MetricLine
                        label="Repeat Claimants"
                        metricKey="repeatClaimants"
                        value={String(repeatClaimants.repeatClaimants)}
                    />
                    <MetricLine
                        label="% of Total Claimants"
                        metricKey="repeatClaimantPercent"
                        value={formatPercentage(
                            repeatClaimants.repeatClaimantPercent
                        )}
                    />
                    <MetricLine
                        label="Repeat Claims Amount"
                        value={formatAmount(repeatClaimants.repeatClaimsAmount)}
                    />
                    <MetricLine
                        label="% of Total Amount"
                        value={formatPercentage(
                            repeatClaimants.repeatClaimsAmountPercent
                        )}
                    />
                    <MetricLine
                        label="Avg Claims per Repeater"
                        metricKey="avgClaimsPerRepeater"
                        value={repeatClaimants.avgClaimsPerRepeater.toFixed(1)}
                    />
                </div>
            </div>
        </div>
    )
}
