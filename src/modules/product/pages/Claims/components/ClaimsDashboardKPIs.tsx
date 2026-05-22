/**
 * ClaimsDashboardKPIs - Supervisor dashboard KPI cards
 */
import React, { useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    Clock,
    Timer,
    DollarSign,
    Shield,
    CheckCircle,
    TrendingUp,
    TrendingDown,
} from 'lucide-react'
import { formatAmount } from '@/utils/formatters'
import type { ClaimItem } from '@/services/claimService'

interface IClaimsDashboardKPIsProps {
    claims: ClaimItem[]
}

interface IKPICard {
    label: string
    value: string
    icon: React.ElementType
    iconBg: string
    iconColor: string
    trend?: 'up' | 'down' | 'neutral'
    trendLabel?: string
}

const PENDING_STATUSES = new Set([
    'INIT',
    'OPEN',
    'INPR',
    'UNDR',
    'SURV',
    'HOLD',
    'REOP',
])

const ClaimsDashboardKPIs: React.FC<IClaimsDashboardKPIsProps> = ({
    claims,
}) => {
    const { t } = useTranslation()

    const kpis = useMemo((): IKPICard[] => {
        const totalPending = claims.filter((c) =>
            PENDING_STATUSES.has(c.status)
        ).length

        // Average TAT in days (from intimation to now for open claims)
        const openClaims = claims.filter(
            (c) => c.intimationdate && PENDING_STATUSES.has(c.status)
        )
        const avgTAT =
            openClaims.length > 0
                ? openClaims.reduce((sum, c) => {
                      const days = Math.ceil(
                          (Date.now() - new Date(c.intimationdate!).getTime()) /
                              (1000 * 60 * 60 * 24)
                      )
                      return sum + days
                  }, 0) / openClaims.length
                : 0

        // Total settled
        const totalSettled = claims
            .filter((c) => c.status === 'SETL' || c.status === 'PAID')
            .reduce(
                (sum, c) => sum + (c.settledamount || c.claimamount || 0),
                0
            )

        // Total reserve
        const totalReserve = claims.reduce(
            (sum, c) => sum + (c.reserveamount || 0),
            0
        )

        // Approval rate
        const decidedClaims = claims.filter(
            (c) =>
                c.status === 'APPR' ||
                c.status === 'REJT' ||
                c.status === 'SETL' ||
                c.status === 'PAID'
        )
        const approvedClaims = claims.filter(
            (c) =>
                c.status === 'APPR' ||
                c.status === 'SETL' ||
                c.status === 'PAID'
        )
        const approvalRate =
            decidedClaims.length > 0
                ? (approvedClaims.length / decidedClaims.length) * 100
                : 0

        return [
            {
                label: t('claims.kpi.pendingClaims', 'Pending Claims'),
                value: String(totalPending),
                icon: Clock,
                iconBg: 'bg-amber-100 dark:bg-amber-900/30',
                iconColor: 'text-amber-600 dark:text-amber-400',
                trend: totalPending > 5 ? 'up' : 'neutral',
                trendLabel: t('claims.kpi.pendingActive', '{{count}} active', {
                    count: totalPending,
                }),
            },
            {
                label: t('claims.kpi.avgTAT', 'Avg TAT (Days)'),
                value: avgTAT.toFixed(1),
                icon: Timer,
                iconBg: 'bg-blue-100 dark:bg-blue-900/30',
                iconColor: 'text-blue-600 dark:text-blue-400',
                trend: avgTAT > 30 ? 'up' : 'down',
                trendLabel:
                    avgTAT > 30
                        ? t('claims.kpi.aboveTarget', 'Above target')
                        : t('claims.kpi.withinTarget', 'Within target'),
            },
            {
                label: t('claims.kpi.totalSettled', 'Total Settled'),
                value: formatAmount(totalSettled),
                icon: DollarSign,
                iconBg: 'bg-emerald-100 dark:bg-emerald-900/30',
                iconColor: 'text-emerald-600 dark:text-emerald-400',
                trend: 'neutral',
            },
            {
                label: t('claims.kpi.totalReserve', 'Total Reserve'),
                value: formatAmount(totalReserve),
                icon: Shield,
                iconBg: 'bg-purple-100 dark:bg-purple-900/30',
                iconColor: 'text-purple-600 dark:text-purple-400',
                trend: 'neutral',
            },
            {
                label: t('claims.kpi.approvalRate', 'Approval Rate'),
                value: `${approvalRate.toFixed(0)}%`,
                icon: CheckCircle,
                iconBg: 'bg-teal-100 dark:bg-teal-900/30',
                iconColor: 'text-teal-600 dark:text-teal-400',
                trend: approvalRate >= 70 ? 'up' : 'down',
                trendLabel:
                    approvalRate >= 70
                        ? t('claims.kpi.healthy', 'Healthy')
                        : t('claims.kpi.belowBenchmark', 'Below benchmark'),
            },
        ]
    }, [claims, t])

    return (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {kpis.map((kpi) => {
                const Icon = kpi.icon
                return (
                    <div
                        key={kpi.label}
                        className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm"
                    >
                        <div className="flex items-center gap-3 mb-2">
                            <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center ${kpi.iconBg}`}
                            >
                                <Icon className={`w-4 h-4 ${kpi.iconColor}`} />
                            </div>
                        </div>
                        <p className="text-xl font-bold text-slate-800 dark:text-slate-100">
                            {kpi.value}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {kpi.label}
                        </p>
                        {kpi.trendLabel && (
                            <div className="flex items-center gap-1 mt-1.5">
                                {kpi.trend === 'up' && (
                                    <TrendingUp className="w-3 h-3 text-amber-500" />
                                )}
                                {kpi.trend === 'down' && (
                                    <TrendingDown className="w-3 h-3 text-emerald-500" />
                                )}
                                <span className="text-[10px] text-slate-400 dark:text-slate-500">
                                    {kpi.trendLabel}
                                </span>
                            </div>
                        )}
                    </div>
                )
            })}
        </div>
    )
}

export { ClaimsDashboardKPIs }
