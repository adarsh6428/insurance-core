/**
 * ClaimsQuickStats
 *
 * Compact secondary metrics row below the Hero KPIs.
 * Shows 6 stats in a single muted row with MetricWithTooltip labels.
 */
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'
import { formatPercentage } from '../../utils/chartUtils'
import type {
    IClaimsAnalytics,
    ICostControlMetrics,
    IFinancialOverview,
} from '../../services/ghiClaimsAnalyticsService'
import { MetricWithTooltip } from './MetricWithTooltip'

// ============================================================================
// Types
// ============================================================================

interface IClaimsQuickStatsProps {
    analytics: IClaimsAnalytics
    costControl: ICostControlMetrics | null
    financials: IFinancialOverview | null
}

// ============================================================================
// Stat item
// ============================================================================

const StatItem: React.FC<{
    metricKey: string
    label: string
    value: string
}> = ({ metricKey, label, value }) => (
    <div className="flex items-center gap-1.5">
        <MetricWithTooltip
            metricKey={metricKey}
            label={label}
            className="text-xs text-slate-500 dark:text-slate-400"
        />
        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
            {value}
        </span>
    </div>
)

// ============================================================================
// Component
// ============================================================================

export const ClaimsQuickStats: React.FC<IClaimsQuickStatsProps> = ({
    analytics,
    costControl,
    financials,
}) => {
    const { t } = useTranslation()

    return (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 px-4 py-2.5">
            <StatItem
                metricKey="avgClaimSize"
                label={t('ghi.claimsAnalytics.avgClaimSize', 'Avg Claim')}
                value={formatAmount(analytics.avgClaimSize)}
            />
            <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />
            <StatItem
                metricKey="icr"
                label={t('ghi.claimsAnalytics.icr', 'ICR')}
                value={formatPercentage(analytics.icr)}
            />
            <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />
            <StatItem
                metricKey="cashlessPercent"
                label={t('ghi.claimsAnalytics.cashless', 'Cashless')}
                value={formatPercentage(analytics.cashlessPercent)}
            />
            <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />
            <StatItem
                metricKey="avgLOS"
                label={t('ghi.claimsAnalytics.avgLOS', 'Avg LOS')}
                value={financials ? `${financials.avgLOS}d` : '--'}
            />
            <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />
            <StatItem
                metricKey="siUtilization"
                label={t('ghi.claimsAnalytics.siUtil', 'SI Util')}
                value={
                    financials
                        ? formatPercentage(financials.siUtilization)
                        : '--'
                }
            />
            <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />
            <StatItem
                metricKey="claimFrequency"
                label={t('ghi.claimsAnalytics.frequency', 'Frequency')}
                value={formatPercentage(analytics.claimFrequency)}
            />
        </div>
    )
}
