/**
 * MortalityRateDisplay - Age-band mortality rate table for GTL plans
 *
 * Shows industry standard vs company-specific mortality rates by age band
 * and the weighted average rate.
 */
import clsx from 'clsx'
import { BarChart3 } from 'lucide-react'
import React, { useMemo } from 'react'

import { useTranslation } from '@/i18n'

import { GTL_AGE_BANDS } from '../../../constants/gtl'

interface IMortalityRate {
    fromAge: number
    toAge: number
    industryRate: number
    companyRate?: number
    lives?: number
}

interface IMortalityRateDisplayProps {
    rates: IMortalityRate[]
    weightedAverageRate?: number
    showCompanyRates?: boolean
}

export const MortalityRateDisplay: React.FC<IMortalityRateDisplayProps> = ({
    rates,
    weightedAverageRate,
    showCompanyRates = true,
}) => {
    const { t } = useTranslation()

    const displayRates = useMemo(() => {
        if (rates.length > 0) return rates
        // Fall back to default age bands with zero rates if no data
        return GTL_AGE_BANDS.map((band) => ({
            fromAge: band.fromAge,
            toAge: band.toAge,
            industryRate: 0,
            companyRate: undefined,
            lives: undefined,
        }))
    }, [rates])

    const maxRate = useMemo(() => {
        return Math.max(
            ...displayRates.map((r) =>
                Math.max(r.industryRate, r.companyRate ?? 0)
            ),
            0.01
        )
    }, [displayRates])

    const hasCompanyRates =
        showCompanyRates &&
        displayRates.some((r) => r.companyRate !== undefined)

    return (
        <div className="space-y-3">
            <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    {t('gtl.wizard.plans.mortalityRates', 'Mortality Rates')}
                </h4>
            </div>

            {/* Rate table */}
            <div className="rounded-lg border border-gray-200 dark:border-slate-700 overflow-hidden">
                <table className="w-full text-xs">
                    <thead>
                        <tr className="bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700">
                            <th className="px-3 py-2 text-left font-medium text-gray-500 dark:text-gray-400">
                                {t('gtl.wizard.plans.ageBand', 'Age Band')}
                            </th>
                            <th className="px-3 py-2 text-right font-medium text-gray-500 dark:text-gray-400">
                                {t(
                                    'gtl.wizard.plans.industryRate',
                                    'Industry Rate'
                                )}
                            </th>
                            {hasCompanyRates && (
                                <th className="px-3 py-2 text-right font-medium text-gray-500 dark:text-gray-400">
                                    {t(
                                        'gtl.wizard.plans.companyRate',
                                        'Company Rate'
                                    )}
                                </th>
                            )}
                            {displayRates.some(
                                (r) => r.lives !== undefined
                            ) && (
                                <th className="px-3 py-2 text-right font-medium text-gray-500 dark:text-gray-400">
                                    {t('gtl.wizard.plans.lives', 'Lives')}
                                </th>
                            )}
                            <th className="px-3 py-2 text-left font-medium text-gray-500 dark:text-gray-400 w-24">
                                {/* Visual bar column */}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {displayRates.map((rate, idx) => {
                            const barWidth =
                                maxRate > 0
                                    ? (rate.industryRate / maxRate) * 100
                                    : 0
                            const companyBarWidth =
                                rate.companyRate && maxRate > 0
                                    ? (rate.companyRate / maxRate) * 100
                                    : 0

                            return (
                                <tr
                                    key={`${rate.fromAge}-${rate.toAge}`}
                                    className={clsx(
                                        'border-b border-gray-100 dark:border-slate-800 last:border-0',
                                        idx % 2 === 1 &&
                                            'bg-gray-50/50 dark:bg-slate-800/30'
                                    )}
                                >
                                    <td className="px-3 py-2 font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                                        {rate.fromAge} - {rate.toAge}
                                    </td>
                                    <td className="px-3 py-2 text-right text-gray-900 dark:text-gray-100 font-mono">
                                        {rate.industryRate.toFixed(3)}
                                    </td>
                                    {hasCompanyRates && (
                                        <td className="px-3 py-2 text-right font-mono">
                                            {rate.companyRate !== undefined ? (
                                                <span
                                                    className={clsx(
                                                        rate.companyRate >
                                                            rate.industryRate
                                                            ? 'text-red-600 dark:text-red-400'
                                                            : 'text-green-600 dark:text-green-400'
                                                    )}
                                                >
                                                    {rate.companyRate.toFixed(
                                                        3
                                                    )}
                                                </span>
                                            ) : (
                                                <span className="text-gray-400">
                                                    -
                                                </span>
                                            )}
                                        </td>
                                    )}
                                    {displayRates.some(
                                        (r) => r.lives !== undefined
                                    ) && (
                                        <td className="px-3 py-2 text-right text-gray-700 dark:text-gray-300">
                                            {rate.lives ?? '-'}
                                        </td>
                                    )}
                                    <td className="px-3 py-2">
                                        <div className="flex flex-col gap-0.5">
                                            <div
                                                className="h-1.5 rounded-full bg-primary-400 dark:bg-primary-500"
                                                style={{
                                                    width: `${barWidth}%`,
                                                }}
                                            />
                                            {hasCompanyRates &&
                                                rate.companyRate !==
                                                    undefined && (
                                                    <div
                                                        className={clsx(
                                                            'h-1.5 rounded-full',
                                                            rate.companyRate >
                                                                rate.industryRate
                                                                ? 'bg-red-400 dark:bg-red-500'
                                                                : 'bg-green-400 dark:bg-green-500'
                                                        )}
                                                        style={{
                                                            width: `${companyBarWidth}%`,
                                                        }}
                                                    />
                                                )}
                                        </div>
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>

            {/* Weighted average */}
            {weightedAverageRate !== undefined && (
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-primary-50 dark:bg-primary-900/10 border border-primary-200 dark:border-primary-800/40">
                    <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                        {t(
                            'gtl.wizard.plans.weightedAvg',
                            'Weighted Average Rate'
                        )}
                    </span>
                    <span className="text-sm font-bold text-primary-700 dark:text-primary-400 font-mono">
                        {weightedAverageRate.toFixed(3)}
                    </span>
                </div>
            )}

            {/* Legend */}
            {hasCompanyRates && (
                <div className="flex items-center gap-4 text-[10px] text-gray-500 dark:text-gray-400">
                    <div className="flex items-center gap-1">
                        <div className="w-3 h-1.5 rounded-full bg-primary-400" />
                        {t('gtl.wizard.plans.industry', 'Industry')}
                    </div>
                    <div className="flex items-center gap-1">
                        <div className="w-3 h-1.5 rounded-full bg-green-400" />
                        {t(
                            'gtl.wizard.plans.companyBetter',
                            'Company (better)'
                        )}
                    </div>
                    <div className="flex items-center gap-1">
                        <div className="w-3 h-1.5 rounded-full bg-red-400" />
                        {t('gtl.wizard.plans.companyWorse', 'Company (worse)')}
                    </div>
                </div>
            )}
        </div>
    )
}
