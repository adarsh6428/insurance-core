/**
 * HRKPICards Component
 *
 * Displays a row of KPI cards showing key HR analytics metrics:
 * Total Lives, Claims Filed, ICR (%), Avg Claim Size, Claim Frequency.
 * Each card has an icon, label, value, and optional trend indicator.
 */
import React from 'react'
import {
    Users,
    FileText,
    TrendingUp,
    IndianRupee,
    Activity,
} from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'
import type { IClaimsAnalytics } from '../../services/ghiClaimsAnalyticsService'
import { formatPercentage } from '../../utils/chartUtils'

// ============================================================================
// Types
// ============================================================================

interface IHRKPICardsProps {
    analytics: IClaimsAnalytics | null
}

interface IKPICardData {
    key: string
    icon: React.ReactNode
    label: string
    value: string
    trend?: 'up' | 'down' | 'neutral'
    trendLabel?: string
    color: string
    bgColor: string
    darkBgColor: string
}

// ============================================================================
// Single KPI Card
// ============================================================================

const KPICard: React.FC<{ card: IKPICardData }> = ({ card }) => (
    <div
        className={
            'flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 ' +
            'shadow-sm transition-shadow hover:shadow-md ' +
            'dark:border-slate-700 dark:bg-slate-800'
        }
    >
        <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${card.bgColor} ${card.darkBgColor}`}
        >
            {card.icon}
        </div>
        <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {card.label}
            </p>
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
                    {card.trend === 'up' && '+ '}
                    {card.trend === 'down' && '- '}
                    {card.trendLabel}
                </p>
            )}
        </div>
    </div>
)

// ============================================================================
// Component
// ============================================================================

export const HRKPICards: React.FC<IHRKPICardsProps> = ({ analytics }) => {
    const { t } = useTranslation()

    const cards: IKPICardData[] = [
        {
            key: 'totalLives',
            icon: (
                <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            ),
            label: t('ghi.hrAnalytics.totalLives', 'Total Lives'),
            value: analytics ? String(analytics.totalLives) : '--',
            color: 'text-blue-600',
            bgColor: 'bg-blue-50',
            darkBgColor: 'dark:bg-blue-900/30',
        },
        {
            key: 'claimsFiled',
            icon: (
                <FileText className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            ),
            label: t('ghi.hrAnalytics.claimsFiled', 'Claims Filed'),
            value: analytics ? String(analytics.totalClaims) : '--',
            color: 'text-amber-600',
            bgColor: 'bg-amber-50',
            darkBgColor: 'dark:bg-amber-900/30',
        },
        {
            key: 'icr',
            icon: (
                <TrendingUp className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            ),
            label: t('ghi.hrAnalytics.icr', 'ICR (%)'),
            value: analytics ? formatPercentage(analytics.icr) : '--',
            trend: analytics
                ? analytics.icr > 80
                    ? 'down'
                    : analytics.icr > 60
                      ? 'neutral'
                      : 'up'
                : undefined,
            trendLabel: analytics
                ? analytics.icr > 80
                    ? t('ghi.hrAnalytics.highRisk', 'High risk')
                    : analytics.icr > 60
                      ? t('ghi.hrAnalytics.moderate', 'Moderate')
                      : t('ghi.hrAnalytics.healthy', 'Healthy')
                : undefined,
            color: 'text-emerald-600',
            bgColor: 'bg-emerald-50',
            darkBgColor: 'dark:bg-emerald-900/30',
        },
        {
            key: 'avgClaimSize',
            icon: (
                <IndianRupee className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            ),
            label: t('ghi.hrAnalytics.avgClaimSize', 'Avg Claim Size'),
            value: analytics ? formatAmount(analytics.avgClaimSize) : '--',
            color: 'text-violet-600',
            bgColor: 'bg-violet-50',
            darkBgColor: 'dark:bg-violet-900/30',
        },
        {
            key: 'claimFrequency',
            icon: (
                <Activity className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />
            ),
            label: t('ghi.hrAnalytics.claimFrequency', 'Claim Frequency'),
            value: analytics
                ? formatPercentage(analytics.claimFrequency)
                : '--',
            color: 'text-cyan-600',
            bgColor: 'bg-cyan-50',
            darkBgColor: 'dark:bg-cyan-900/30',
        },
    ]

    return (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {cards.map((card) => (
                <KPICard key={card.key} card={card} />
            ))}
        </div>
    )
}
