/**
 * ClaimsKPIRow
 *
 * 5 hero KPI cards: Total Lives, Total Claims, Claim Rate per 1000,
 * ICR, Average Claim Amount.
 * GTL-specific: mortality rate, cause of death distribution.
 */
import { Users, FileText, Activity, TrendingUp, DollarSign } from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'

import type { IGTLClaimsAnalytics } from '../../services/gtlClaimsAnalyticsService'
import { formatCurrencyShort, formatPercentage } from '../utils/chartUtils'

import { MetricWithTooltip } from './MetricWithTooltip'

// ============================================================================
// Types
// ============================================================================

interface IClaimsKPIRowProps {
    analytics: IGTLClaimsAnalytics | null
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
    subtitle?: string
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
            <p className="mt-0.5 truncate text-lg font-bold text-slate-900 dark:text-slate-100">
                {card.value}
            </p>
            {card.subtitle && (
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {card.subtitle}
                </p>
            )}
        </div>
    </div>
)

// ============================================================================
// Component
// ============================================================================

export const ClaimsKPIRow: React.FC<IClaimsKPIRowProps> = ({ analytics }) => {
    const { t } = useTranslation()

    const cards: IKPICardData[] = [
        {
            key: 'totalLives',
            metricKey: 'totalLives',
            icon: (
                <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            ),
            label: t('gtl.claimsAnalytics.totalLives', 'Total Lives'),
            value: analytics ? String(analytics.totalLives) : '--',
            accentColor: 'border-l-blue-500',
            bgColor: 'bg-blue-50',
            darkBgColor: 'dark:bg-blue-900/30',
        },
        {
            key: 'totalClaims',
            metricKey: 'totalClaims',
            icon: (
                <FileText className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            ),
            label: t('gtl.claimsAnalytics.totalClaims', 'Total Claims'),
            value: analytics ? String(analytics.totalClaims) : '--',
            accentColor: 'border-l-amber-500',
            bgColor: 'bg-amber-50',
            darkBgColor: 'dark:bg-amber-900/30',
        },
        {
            key: 'mortalityRate',
            metricKey: 'mortalityRate',
            icon: (
                <Activity className="h-5 w-5 text-rose-600 dark:text-rose-400" />
            ),
            label: t('gtl.claimsAnalytics.claimRatePM', 'Claim Rate /1000'),
            value: analytics ? `${analytics.mortalityRatePM.toFixed(2)}` : '--',
            accentColor: 'border-l-rose-500',
            bgColor: 'bg-rose-50',
            darkBgColor: 'dark:bg-rose-900/30',
            subtitle: t('gtl.claimsAnalytics.perMille', 'per mille'),
        },
        {
            key: 'icr',
            metricKey: 'icr',
            icon: (
                <TrendingUp className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            ),
            label: t('gtl.claimsAnalytics.icr', 'ICR'),
            value: analytics ? formatPercentage(analytics.icr) : '--',
            accentColor: 'border-l-purple-500',
            bgColor: 'bg-purple-50',
            darkBgColor: 'dark:bg-purple-900/30',
        },
        {
            key: 'avgClaimSize',
            metricKey: 'avgClaimSize',
            icon: (
                <DollarSign className="h-5 w-5 text-teal-600 dark:text-teal-400" />
            ),
            label: t('gtl.claimsAnalytics.avgClaim', 'Avg Claim'),
            value: analytics
                ? formatCurrencyShort(analytics.avgClaimSize)
                : '--',
            accentColor: 'border-l-teal-500',
            bgColor: 'bg-teal-50',
            darkBgColor: 'dark:bg-teal-900/30',
        },
    ]

    return (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {cards.map((card) => (
                <KPICard key={card.key} card={card} />
            ))}
        </div>
    )
}
