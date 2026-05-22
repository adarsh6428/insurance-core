/**
 * ClaimsExperienceDashboard - Analytics dashboard for claims experience data
 *
 * KPI cards, CSS charts (bars, donut), Buhlmann credibility display.
 * Only shown after claims data is uploaded/available.
 */
import clsx from 'clsx'
import {
    Activity,
    TrendingUp,
    Users,
    DollarSign,
    Clock,
    BarChart3,
} from 'lucide-react'
import React, { useMemo } from 'react'

import { useTranslation } from '@/i18n'
import { formatAmount } from '@/utils/formatters'

import type {
    IGTLClaimsExperienceAnalytics,
    IGTLBuhlmannResult,
} from '../../../types/gtl.types'

interface IClaimsExperienceDashboardProps {
    analytics: IGTLClaimsExperienceAnalytics
    buhlmannResult?: IGTLBuhlmannResult
}

const CHART_COLORS = [
    '#3b82f6',
    '#8b5cf6',
    '#ec4899',
    '#f97316',
    '#10b981',
    '#06b6d4',
    '#eab308',
    '#ef4444',
    '#6366f1',
    '#14b8a6',
]

export const ClaimsExperienceDashboard: React.FC<
    IClaimsExperienceDashboardProps
> = ({ analytics, buhlmannResult }) => {
    const { t } = useTranslation()

    // KPI data
    const kpis = useMemo(
        () => [
            {
                label: t('gtl.wizard.plans.totalClaims', 'Total Claims'),
                value: String(analytics.totalClaims),
                icon: Activity,
                color: 'text-blue-600 dark:text-blue-400',
                bg: 'bg-blue-50 dark:bg-blue-900/20',
            },
            {
                label: t('gtl.wizard.plans.avgICR', 'Avg ICR'),
                value: `${analytics.avgICR.toFixed(1)}%`,
                icon: TrendingUp,
                color:
                    analytics.avgICR > 80
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-amber-600 dark:text-amber-400',
                bg:
                    analytics.avgICR > 80
                        ? 'bg-red-50 dark:bg-red-900/20'
                        : 'bg-amber-50 dark:bg-amber-900/20',
            },
            {
                label: t('gtl.wizard.plans.avgClaimSize', 'Avg Claim Size'),
                value: formatAmount(analytics.avgClaimSize),
                icon: DollarSign,
                color: 'text-green-600 dark:text-green-400',
                bg: 'bg-green-50 dark:bg-green-900/20',
            },
            {
                label: t('gtl.wizard.plans.frequencyRate', 'Frequency Rate'),
                value: `${analytics.frequencyRate.toFixed(2)}‰`,
                icon: Users,
                color: 'text-purple-600 dark:text-purple-400',
                bg: 'bg-purple-50 dark:bg-purple-900/20',
            },
            {
                label: t('gtl.wizard.plans.settlementTAT', 'Settlement TAT'),
                value: `${Math.round(analytics.settlementTAT)}d`,
                icon: Clock,
                color: 'text-cyan-600 dark:text-cyan-400',
                bg: 'bg-cyan-50 dark:bg-cyan-900/20',
            },
        ],
        [analytics, t]
    )

    // Max amount for bar scaling
    const maxYearAmount = useMemo(() => {
        if (analytics.claimsByYear.length === 0) return 1
        return Math.max(...analytics.claimsByYear.map((y) => y.amount))
    }, [analytics.claimsByYear])

    const maxCauseAmount = useMemo(() => {
        if (analytics.claimsByCause.length === 0) return 1
        return Math.max(...analytics.claimsByCause.map((c) => c.amount))
    }, [analytics.claimsByCause])

    const totalCauseCount = useMemo(() => {
        return analytics.claimsByCause.reduce((sum, c) => sum + c.count, 0) || 1
    }, [analytics.claimsByCause])

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    {t(
                        'gtl.wizard.plans.claimsAnalytics',
                        'Claims Experience Analytics'
                    )}
                </h4>
            </div>

            {/* KPI cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                {kpis.map((kpi) => {
                    const Icon = kpi.icon
                    return (
                        <div
                            key={kpi.label}
                            className={clsx(
                                'px-3 py-2.5 rounded-lg border border-gray-200 dark:border-slate-700',
                                kpi.bg
                            )}
                        >
                            <div className="flex items-center gap-1.5 mb-1">
                                <Icon className={clsx('w-3 h-3', kpi.color)} />
                                <p className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                    {kpi.label}
                                </p>
                            </div>
                            <p className={clsx('text-sm font-bold', kpi.color)}>
                                {kpi.value}
                            </p>
                        </div>
                    )
                })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* ICR trend by year */}
                <div className="rounded-lg border border-gray-200 dark:border-slate-700 p-3">
                    <p className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-wider font-medium mb-3">
                        {t('gtl.wizard.plans.icrTrend', 'ICR Trend by Year')}
                    </p>
                    <div className="space-y-2">
                        {analytics.claimsByYear.map((year) => (
                            <div
                                key={year.year}
                                className="flex items-center gap-2"
                            >
                                <span className="text-[10px] text-gray-500 dark:text-gray-400 w-10 text-right flex-shrink-0">
                                    {year.year}
                                </span>
                                <div className="flex-1 h-4 bg-gray-100 dark:bg-slate-700 rounded-full overflow-hidden">
                                    <div
                                        className={clsx(
                                            'h-full rounded-full transition-all',
                                            year.icr < 65
                                                ? 'bg-green-500'
                                                : year.icr < 80
                                                  ? 'bg-amber-500'
                                                  : 'bg-red-500'
                                        )}
                                        style={{
                                            width: `${Math.min((year.amount / maxYearAmount) * 100, 100)}%`,
                                        }}
                                    />
                                </div>
                                <span className="text-[10px] font-semibold text-gray-700 dark:text-gray-300 w-12 text-right flex-shrink-0">
                                    {year.icr.toFixed(1)}%
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Claims by cause (donut-style horizontal bars) */}
                <div className="rounded-lg border border-gray-200 dark:border-slate-700 p-3">
                    <p className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-wider font-medium mb-3">
                        {t('gtl.wizard.plans.claimsByCause', 'Claims by Cause')}
                    </p>
                    <div className="space-y-1.5">
                        {analytics.claimsByCause
                            .slice(0, 6)
                            .map((cause, idx) => {
                                const pct = Math.round(
                                    (cause.count / totalCauseCount) * 100
                                )
                                return (
                                    <div
                                        key={cause.cause}
                                        className="flex items-center gap-2"
                                    >
                                        <div
                                            className="w-2 h-2 rounded-full flex-shrink-0"
                                            style={{
                                                backgroundColor:
                                                    CHART_COLORS[
                                                        idx %
                                                            CHART_COLORS.length
                                                    ],
                                            }}
                                        />
                                        <span className="text-[10px] text-gray-600 dark:text-gray-400 flex-1 truncate">
                                            {cause.cause}
                                        </span>
                                        <span className="text-[10px] font-medium text-gray-700 dark:text-gray-300 flex-shrink-0">
                                            {cause.count} ({pct}%)
                                        </span>
                                    </div>
                                )
                            })}
                    </div>
                </div>

                {/* Claims by age band */}
                <div className="rounded-lg border border-gray-200 dark:border-slate-700 p-3">
                    <p className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-wider font-medium mb-3">
                        {t(
                            'gtl.wizard.plans.claimsByAge',
                            'Claims by Age Band'
                        )}
                    </p>
                    <div className="space-y-2">
                        {analytics.claimsByAgeBand.map((band, idx) => {
                            const maxBandAmount =
                                Math.max(
                                    ...analytics.claimsByAgeBand.map(
                                        (b) => b.amount
                                    )
                                ) || 1
                            return (
                                <div
                                    key={band.band}
                                    className="flex items-center gap-2"
                                >
                                    <span className="text-[10px] text-gray-500 dark:text-gray-400 w-12 text-right flex-shrink-0">
                                        {band.band}
                                    </span>
                                    <div className="flex-1 h-3 bg-gray-100 dark:bg-slate-700 rounded-full overflow-hidden">
                                        <div
                                            className="h-full rounded-full transition-all"
                                            style={{
                                                width: `${(band.amount / maxBandAmount) * 100}%`,
                                                backgroundColor:
                                                    CHART_COLORS[
                                                        idx %
                                                            CHART_COLORS.length
                                                    ],
                                            }}
                                        />
                                    </div>
                                    <span className="text-[10px] font-medium text-gray-700 dark:text-gray-300 w-8 text-right flex-shrink-0">
                                        {band.count}
                                    </span>
                                </div>
                            )
                        })}
                    </div>
                </div>

                {/* Buhlmann credibility card */}
                {buhlmannResult && (
                    <div className="rounded-lg border border-primary-200 dark:border-primary-800/40 bg-primary-50/50 dark:bg-primary-900/10 p-3">
                        <p className="text-[10px] text-primary-600 dark:text-primary-400 uppercase tracking-wider font-medium mb-3">
                            {t(
                                'gtl.wizard.plans.buhlmannCredibility',
                                'Buhlmann Credibility'
                            )}
                        </p>

                        {/* Z factor gauge */}
                        <div className="flex items-center gap-3 mb-3">
                            <div className="relative w-16 h-16">
                                <svg
                                    viewBox="0 0 36 36"
                                    className="w-full h-full -rotate-90"
                                >
                                    <path
                                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="3"
                                        className="text-gray-200 dark:text-slate-700"
                                    />
                                    <path
                                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="3"
                                        strokeDasharray={`${buhlmannResult.finalZ * 100}, 100`}
                                        className="text-primary-500"
                                    />
                                </svg>
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <span className="text-xs font-bold text-primary-700 dark:text-primary-300">
                                        {buhlmannResult.finalZ.toFixed(2)}
                                    </span>
                                </div>
                            </div>
                            <div>
                                <p className="text-sm font-bold text-primary-700 dark:text-primary-300">
                                    Z = {buhlmannResult.finalZ.toFixed(3)}
                                </p>
                                <p className="text-[10px] text-gray-500 dark:text-gray-400">
                                    EMR = {buhlmannResult.emr.toFixed(3)}
                                </p>
                            </div>
                        </div>

                        {/* 3 methods table */}
                        <div className="space-y-1">
                            {[
                                buhlmannResult.methodA,
                                buhlmannResult.methodB,
                                buhlmannResult.methodC,
                            ].map((method) => (
                                <div
                                    key={method.label}
                                    className="flex items-center justify-between text-[10px]"
                                >
                                    <span className="text-gray-600 dark:text-gray-400">
                                        {method.label}
                                    </span>
                                    <span
                                        className={clsx(
                                            'font-semibold',
                                            method.z === buhlmannResult.finalZ
                                                ? 'text-primary-600 dark:text-primary-400'
                                                : 'text-gray-700 dark:text-gray-300'
                                        )}
                                    >
                                        Z = {method.z.toFixed(3)}
                                        {method.z === buhlmannResult.finalZ &&
                                            ' *'}
                                    </span>
                                </div>
                            ))}
                        </div>

                        {/* Rates */}
                        <div className="mt-2 pt-2 border-t border-primary-200/50 dark:border-primary-800/30 grid grid-cols-3 gap-2 text-[10px]">
                            <div>
                                <p className="text-gray-500 dark:text-gray-400">
                                    Tabular
                                </p>
                                <p className="font-semibold text-gray-700 dark:text-gray-300">
                                    {buhlmannResult.tabularRate.toFixed(3)}‰
                                </p>
                            </div>
                            <div>
                                <p className="text-gray-500 dark:text-gray-400">
                                    Experience
                                </p>
                                <p className="font-semibold text-gray-700 dark:text-gray-300">
                                    {buhlmannResult.experienceRate.toFixed(3)}‰
                                </p>
                            </div>
                            <div>
                                <p className="text-gray-500 dark:text-gray-400">
                                    Blended
                                </p>
                                <p className="font-semibold text-primary-600 dark:text-primary-400">
                                    {buhlmannResult.blendedRate.toFixed(3)}‰
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
