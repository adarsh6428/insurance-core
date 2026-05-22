/**
 * ClaimsFinancialOverview
 *
 * Financial comparison bar chart (Claimed vs Approved vs Paid vs Outstanding)
 * + SI Utilization & Avg LOS panel (with LOS by Relationship table).
 */
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { VerticalBarChart } from '../../components/charts/VerticalBarChart'
import {
    formatCurrencyShort,
    formatPercentage,
    CHART_COLORS,
} from '../../utils/chartUtils'
import type { IFinancialOverview } from '../../services/ghiClaimsAnalyticsService'
import { MetricWithTooltip } from './MetricWithTooltip'

// ============================================================================
// Types
// ============================================================================

interface IClaimsFinancialOverviewProps {
    financials: IFinancialOverview
}

// ============================================================================
// Component
// ============================================================================

export const ClaimsFinancialOverview: React.FC<
    IClaimsFinancialOverviewProps
> = ({ financials }) => {
    const { t } = useTranslation()
    const { claimedVsPaid, avgLOS, avgLOSByRelationship, siUtilization } =
        financials

    const barData = [
        {
            name: 'Claimed',
            value: claimedVsPaid.claimed,
            color: CHART_COLORS[0],
        },
        {
            name: 'Approved',
            value: claimedVsPaid.approved,
            color: CHART_COLORS[1],
        },
        { name: 'Paid', value: claimedVsPaid.paid, color: CHART_COLORS[4] },
        {
            name: 'Outstanding',
            value: claimedVsPaid.outstanding,
            color: CHART_COLORS[3],
        },
    ]

    const losEntries = Object.entries(avgLOSByRelationship)

    return (
        <div className="space-y-3">
            <MetricWithTooltip
                metricKey="financialOverview"
                label={t(
                    'ghi.claimsAnalytics.financialOverview',
                    'Financial Overview'
                )}
                className="text-sm font-semibold text-slate-700 dark:text-slate-300"
            />
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {/* Bar Chart */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <h4 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                        {t(
                            'ghi.claimsAnalytics.claimedVsPaid',
                            'Claimed vs Approved vs Paid vs Outstanding'
                        )}
                    </h4>
                    <VerticalBarChart
                        data={barData}
                        height={260}
                        valueFormatter={formatCurrencyShort}
                    />
                </div>

                {/* SI Utilization & LOS Panel */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <h4 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                        {t(
                            'ghi.claimsAnalytics.siAndLOS',
                            'SI Utilization & Length of Stay'
                        )}
                    </h4>
                    <div className="space-y-4">
                        {/* SI Utilization gauge */}
                        <div className="flex items-center gap-4">
                            <div className="flex-1">
                                <MetricWithTooltip
                                    metricKey="siUtilization"
                                    label={t(
                                        'ghi.claimsAnalytics.siUtilization',
                                        'SI Utilization'
                                    )}
                                    className="text-xs text-slate-500 dark:text-slate-400"
                                />
                                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                                    {formatPercentage(siUtilization)}
                                </p>
                                <div className="mt-1 h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700">
                                    <div
                                        className="h-2 rounded-full bg-gradient-to-r from-blue-500 to-blue-600"
                                        style={{
                                            width: `${Math.min(siUtilization, 100)}%`,
                                        }}
                                    />
                                </div>
                            </div>
                            <div className="flex-1">
                                <MetricWithTooltip
                                    metricKey="avgLOS"
                                    label={t(
                                        'ghi.claimsAnalytics.avgLOS',
                                        'Avg Length of Stay'
                                    )}
                                    className="text-xs text-slate-500 dark:text-slate-400"
                                />
                                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                                    {avgLOS}{' '}
                                    {t('ghi.claimsAnalytics.days', 'days')}
                                </p>
                            </div>
                        </div>

                        {/* LOS by Relationship */}
                        {losEntries.length > 0 && (
                            <div>
                                <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                                    {t(
                                        'ghi.claimsAnalytics.avgLOSByRelationship',
                                        'Avg LOS by Relationship'
                                    )}
                                </p>
                                <div className="space-y-1">
                                    {losEntries.map(([rel, days]) => (
                                        <div
                                            key={rel}
                                            className="flex items-center justify-between text-xs"
                                        >
                                            <span className="text-slate-600 dark:text-slate-300">
                                                {rel}
                                            </span>
                                            <span className="font-medium text-slate-800 dark:text-slate-200">
                                                {days}{' '}
                                                {t(
                                                    'ghi.claimsAnalytics.days',
                                                    'days'
                                                )}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
