/**
 * ClaimsKPIRow
 *
 * 4 hero KPI cards: Total Lives, Claims Filed, PMPM, Cost Control Index.
 * Each card has a left accent border and MetricWithTooltip label.
 * Secondary metrics (ICR, Avg Claim, Frequency) moved to ClaimsQuickStats.
 */
import React from 'react'
import { Users, FileText, CreditCard, Shield } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import type {
    IClaimsAnalytics,
    ICostControlMetrics,
} from '../../services/ghiClaimsAnalyticsService'
import { formatPercentage, formatCurrencyShort } from '../../utils/chartUtils'
import { MetricWithTooltip } from './MetricWithTooltip'

// ============================================================================
// Types
// ============================================================================

interface IClaimsKPIRowProps {
    analytics: IClaimsAnalytics | null
    costControl: ICostControlMetrics | null
}

interface IKPICardData {
    key: string
    metricKey: string
    icon: React.ReactNode
    label: string
    value: string
    accentColor: string
    bgColor: string
    darkBgColor: string
    trend?: 'up' | 'down' | 'neutral'
    trendLabel?: string
}

// ============================================================================
// KPI Card
// ============================================================================

const KPICard: React.FC<{ card: IKPICardData }> = ({ card }) => (
    <div
        className={
            `flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 ` +
            `shadow-sm transition-shadow hover:shadow-md ` +
            `dark:border-slate-700 dark:bg-slate-800 ` +
            `border-l-4 ${card.accentColor}`
        }
    >
        <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${card.bgColor} ${card.darkBgColor}`}
        >
            {card.icon}
        </div>
        <div className="min-w-0 flex-1">
            <MetricWithTooltip
                metricKey={card.metricKey}
                label={card.label}
                className="text-xs font-medium text-slate-500 dark:text-slate-400"
            />
            <p className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
                {card.value}
            </p>
            {card.trendLabel && (
                <p
                    className={`mt-0.5 text-xs font-medium ${
                        card.trend === 'up'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : card.trend === 'down'
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-slate-500 dark:text-slate-400'
                    }`}
                >
                    {card.trendLabel}
                </p>
            )}
        </div>
    </div>
)

// ============================================================================
// Component
// ============================================================================

export const ClaimsKPIRow: React.FC<IClaimsKPIRowProps> = ({
    analytics,
    costControl,
}) => {
    const { t } = useTranslation()

    const cards: IKPICardData[] = [
        {
            key: 'totalLives',
            metricKey: 'totalLives',
            icon: (
                <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            ),
            label: t('ghi.claimsAnalytics.totalLives', 'Total Lives'),
            value: analytics ? String(analytics.totalLives) : '--',
            accentColor: 'border-l-blue-500',
            bgColor: 'bg-blue-50',
            darkBgColor: 'dark:bg-blue-900/30',
        },
        {
            key: 'claimsFiled',
            metricKey: 'totalClaims',
            icon: (
                <FileText className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            ),
            label: t('ghi.claimsAnalytics.claimsFiled', 'Claims Filed'),
            value: analytics ? String(analytics.totalClaims) : '--',
            accentColor: 'border-l-amber-500',
            bgColor: 'bg-amber-50',
            darkBgColor: 'dark:bg-amber-900/30',
        },
        {
            key: 'pmpm',
            metricKey: 'pmpm',
            icon: (
                <CreditCard className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            ),
            label: t('ghi.claimsAnalytics.pmpm', 'PMPM'),
            value: costControl ? formatCurrencyShort(costControl.pmpm) : '--',
            accentColor: 'border-l-purple-500',
            bgColor: 'bg-purple-50',
            darkBgColor: 'dark:bg-purple-900/30',
        },
        {
            key: 'cci',
            metricKey: 'cci',
            icon: (
                <Shield className="h-5 w-5 text-teal-600 dark:text-teal-400" />
            ),
            label: t('ghi.claimsAnalytics.cci', 'Cost Control Index'),
            value: costControl
                ? formatPercentage(costControl.costControlIndex)
                : '--',
            accentColor: 'border-l-teal-500',
            bgColor: 'bg-teal-50',
            darkBgColor: 'dark:bg-teal-900/30',
            trend: costControl
                ? costControl.costControlIndex > 90
                    ? 'up'
                    : costControl.costControlIndex > 70
                      ? 'neutral'
                      : 'down'
                : undefined,
            trendLabel: costControl
                ? costControl.costControlIndex > 90
                    ? t('ghi.claimsAnalytics.efficient', 'Efficient')
                    : costControl.costControlIndex > 70
                      ? t('ghi.claimsAnalytics.moderate', 'Moderate')
                      : t('ghi.claimsAnalytics.lowControl', 'Low control')
                : undefined,
        },
    ]

    return (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {cards.map((card) => (
                <KPICard key={card.key} card={card} />
            ))}
        </div>
    )
}
