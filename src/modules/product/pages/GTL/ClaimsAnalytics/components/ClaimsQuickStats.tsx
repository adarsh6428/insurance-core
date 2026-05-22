/**
 * ClaimsQuickStats
 *
 * Quick stats panel for GTL claim workspace.
 * Shows total claims, pending, approved, settled, outstanding amounts.
 */
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'

import type {
    IGTLClaimsAnalytics,
    IGTLActuarialMetrics,
} from '../../services/gtlClaimsAnalyticsService'
import { formatPercentage } from '../utils/chartUtils'

import { MetricWithTooltip } from './MetricWithTooltip'

// ============================================================================
// Types
// ============================================================================

interface IClaimsQuickStatsProps {
    analytics: IGTLClaimsAnalytics
    actuarial: IGTLActuarialMetrics | null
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
    actuarial,
}) => {
    const { t } = useTranslation()

    return (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl bg-slate-50/80 px-4 py-2.5 dark:bg-slate-800/50">
            <StatItem
                metricKey="claimFrequency"
                label={t('gtl.claimsAnalytics.frequency', 'Frequency')}
                value={`${analytics.claimFrequency.toFixed(2)}/1000`}
            />
            <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />
            <StatItem
                metricKey="avgClaimSize"
                label={t('gtl.claimsAnalytics.avgClaim', 'Avg Claim')}
                value={formatAmount(analytics.avgClaimSize)}
            />
            <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />
            <StatItem
                metricKey="accidentalPercent"
                label={t('gtl.claimsAnalytics.accidental', 'Accidental')}
                value={
                    actuarial
                        ? formatPercentage(
                              analytics.totalClaims > 0
                                  ? (actuarial.accidentalDeathCount /
                                        analytics.totalClaims) *
                                        100
                                  : 0
                          )
                        : '--'
                }
            />
            <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />
            <StatItem
                metricKey="investigationPercent"
                label={t('gtl.claimsAnalytics.investigation', 'Investigation')}
                value={
                    actuarial
                        ? formatPercentage(actuarial.investigationRate)
                        : '--'
                }
            />
            <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />
            <StatItem
                metricKey="avgAge"
                label={t('gtl.claimsAnalytics.avgTAT', 'Avg TAT')}
                value={`${analytics.avgTurnaroundDays}d`}
            />
            <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />
            <StatItem
                metricKey="totalClaims"
                label={t('gtl.claimsAnalytics.outstanding', 'Outstanding')}
                value={formatAmount(analytics.totalOutstandingAmount)}
            />
        </div>
    )
}
