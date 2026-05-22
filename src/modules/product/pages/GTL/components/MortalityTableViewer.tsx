/**
 * MortalityTableViewer -- Age-band mortality comparison for GTL UW Review.
 *
 * Displays age-band distribution with member counts, SA totals, and
 * mortality rate indicators. Helps underwriters assess age-related risk
 * concentration in the group.
 *
 * GTL-specific: mortality risk is the primary pricing factor. Age-band
 * distribution drives the rate per mille calculation.
 */
import clsx from 'clsx'
import { Activity, TrendingUp, Users } from 'lucide-react'
import React, { useMemo } from 'react'

import { SectionCard } from '@/components/ui/SectionCard'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'

import { GTL_AGE_BANDS, GTL_OCCUPATION_CLASS_LABELS } from '../constants/gtl'
import type { IGTLUWDemographyRow } from '../types/gtlUW.types'

// =============================================================================
// Types
// =============================================================================

interface IMortalityTableViewerProps {
    demography: IGTLUWDemographyRow[]
    totalLives: number
    totalSA: number
    avgAge: number
}

interface IAgeBandSummary {
    label: string
    fromAge: number
    toAge: number
    lives: number
    totalSA: number
    avgSA: number
    percentage: number
    riskCategory: 'low' | 'medium' | 'high'
    occupationBreakdown: Record<string, number>
}

// =============================================================================
// Helpers
// =============================================================================

function getRiskCategory(
    fromAge: number,
    toAge: number
): 'low' | 'medium' | 'high' {
    const midAge = (fromAge + toAge) / 2
    if (midAge <= 35) return 'low'
    if (midAge <= 50) return 'medium'
    return 'high'
}

const RISK_BAR_COLORS: Record<string, string> = {
    low: 'bg-emerald-500',
    medium: 'bg-amber-500',
    high: 'bg-red-500',
}

const RISK_TEXT_COLORS: Record<string, string> = {
    low: 'text-emerald-600 dark:text-emerald-400',
    medium: 'text-amber-600 dark:text-amber-400',
    high: 'text-red-600 dark:text-red-400',
}

const RISK_LABELS: Record<string, string> = {
    low: 'Low',
    medium: 'Medium',
    high: 'High',
}

// =============================================================================
// Component
// =============================================================================

export const MortalityTableViewer: React.FC<IMortalityTableViewerProps> = ({
    demography,
    totalLives,
    totalSA,
    avgAge,
}) => {
    const { t } = useTranslation()

    const ageBandSummaries = useMemo<IAgeBandSummary[]>(() => {
        return GTL_AGE_BANDS.map((band) => {
            const rows = demography.filter(
                (row) =>
                    row.fromAge === band.fromAge && row.toAge === band.toAge
            )

            let lives = 0
            let bandSA = 0
            const occupationBreakdown: Record<string, number> = {}

            for (const row of rows) {
                lives += row.count
                bandSA += row.sumAssured * row.count
                if (row.occupationClass) {
                    occupationBreakdown[row.occupationClass] =
                        (occupationBreakdown[row.occupationClass] || 0) +
                        row.count
                }
            }

            return {
                label: `${band.fromAge}-${band.toAge}`,
                fromAge: band.fromAge,
                toAge: band.toAge,
                lives,
                totalSA: bandSA,
                avgSA: lives > 0 ? bandSA / lives : 0,
                percentage: totalLives > 0 ? (lives / totalLives) * 100 : 0,
                riskCategory: getRiskCategory(band.fromAge, band.toAge),
                occupationBreakdown,
            }
        })
    }, [demography, totalLives])

    const maxLives = useMemo(
        () => Math.max(...ageBandSummaries.map((b) => b.lives), 1),
        [ageBandSummaries]
    )

    return (
        <div className="space-y-5">
            {/* Summary KPIs */}
            <div className="grid grid-cols-3 gap-4">
                <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 p-4 text-center">
                    <Users className="w-5 h-5 text-primary-500 mx-auto mb-1" />
                    <span className="text-lg font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                        {totalLives}
                    </span>
                    <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                        {t('gtl.uw.mortality.totalLives', 'Total Lives')}
                    </p>
                </div>
                <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 p-4 text-center">
                    <Activity className="w-5 h-5 text-primary-500 mx-auto mb-1" />
                    <span className="text-lg font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                        {avgAge.toFixed(1)} yrs
                    </span>
                    <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                        {t('gtl.uw.mortality.avgAge', 'Average Age')}
                    </p>
                </div>
                <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 p-4 text-center">
                    <TrendingUp className="w-5 h-5 text-primary-500 mx-auto mb-1" />
                    <span className="text-lg font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                        {totalLives > 0
                            ? formatCurrency(totalSA / totalLives)
                            : '\u2014'}
                    </span>
                    <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                        {t('gtl.uw.mortality.avgSAPerLife', 'Avg SA / Life')}
                    </p>
                </div>
            </div>

            {/* Age Band Table */}
            <SectionCard
                icon={Activity}
                iconColor="text-primary-600 dark:text-primary-400"
                title={t(
                    'gtl.uw.mortality.ageBandDistribution',
                    'Age Band Distribution'
                )}
            >
                <div className="overflow-hidden rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-xs font-semibold uppercase tracking-wider text-white bg-gradient-to-r from-slate-600 to-slate-700">
                                <th className="py-2.5 px-4 text-left">
                                    {t('gtl.uw.mortality.ageBand', 'Age Band')}
                                </th>
                                <th className="py-2.5 px-4 text-right">
                                    {t('gtl.uw.mortality.lives', 'Lives')}
                                </th>
                                <th className="py-2.5 px-4 text-right">
                                    {t(
                                        'gtl.uw.mortality.pctOfTotal',
                                        '% of Total'
                                    )}
                                </th>
                                <th className="py-2.5 px-4 text-right">
                                    {t('gtl.uw.mortality.totalSA', 'Total SA')}
                                </th>
                                <th className="py-2.5 px-4 text-right">
                                    {t('gtl.uw.mortality.avgSA', 'Avg SA')}
                                </th>
                                <th className="py-2.5 px-4 text-center">
                                    {t('gtl.uw.mortality.risk', 'Risk')}
                                </th>
                                <th className="py-2.5 px-4 w-32">
                                    {t(
                                        'gtl.uw.mortality.distribution',
                                        'Distribution'
                                    )}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {ageBandSummaries.map((band) => (
                                <tr
                                    key={band.label}
                                    className={clsx(
                                        'border-b border-slate-100 dark:border-slate-700/50 last:border-0 transition-colors',
                                        band.lives > 0
                                            ? 'hover:bg-slate-50/50 dark:hover:bg-slate-700/20'
                                            : 'opacity-40'
                                    )}
                                >
                                    <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300 font-medium">
                                        {band.label} yrs
                                    </td>
                                    <td className="py-2.5 px-4 text-right tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                                        {band.lives}
                                    </td>
                                    <td className="py-2.5 px-4 text-right tabular-nums text-slate-600 dark:text-slate-400">
                                        {band.percentage.toFixed(1)}%
                                    </td>
                                    <td className="py-2.5 px-4 text-right tabular-nums text-slate-700 dark:text-slate-300">
                                        {formatCurrency(band.totalSA)}
                                    </td>
                                    <td className="py-2.5 px-4 text-right tabular-nums text-slate-600 dark:text-slate-400">
                                        {band.lives > 0
                                            ? formatCurrency(band.avgSA)
                                            : '\u2014'}
                                    </td>
                                    <td className="py-2.5 px-4 text-center">
                                        <span
                                            className={clsx(
                                                'text-[10px] font-semibold',
                                                RISK_TEXT_COLORS[
                                                    band.riskCategory
                                                ]
                                            )}
                                        >
                                            {RISK_LABELS[band.riskCategory]}
                                        </span>
                                    </td>
                                    <td className="py-2.5 px-4">
                                        <div className="w-full h-2 rounded-full bg-slate-200/60 dark:bg-slate-700/40 overflow-hidden">
                                            <div
                                                className={clsx(
                                                    'h-full rounded-full transition-all',
                                                    RISK_BAR_COLORS[
                                                        band.riskCategory
                                                    ]
                                                )}
                                                style={{
                                                    width: `${maxLives > 0 ? (band.lives / maxLives) * 100 : 0}%`,
                                                }}
                                            />
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot>
                            <tr className="bg-gradient-to-r from-primary-50 to-primary-100/50 dark:from-primary-900/20 dark:to-primary-800/10 font-bold text-slate-800 dark:text-slate-200">
                                <td className="py-3 px-4">
                                    {t('gtl.uw.mortality.total', 'Total')}
                                </td>
                                <td className="py-3 px-4 text-right tabular-nums">
                                    {totalLives}
                                </td>
                                <td className="py-3 px-4 text-right tabular-nums">
                                    100%
                                </td>
                                <td className="py-3 px-4 text-right tabular-nums text-primary-700 dark:text-primary-400">
                                    {formatCurrency(totalSA)}
                                </td>
                                <td className="py-3 px-4 text-right tabular-nums">
                                    {totalLives > 0
                                        ? formatCurrency(totalSA / totalLives)
                                        : '\u2014'}
                                </td>
                                <td colSpan={2} />
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </SectionCard>
        </div>
    )
}
