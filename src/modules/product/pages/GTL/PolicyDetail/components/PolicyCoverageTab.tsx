/**
 * PolicyCoverageTab
 *
 * Base coverage + riders table + coverage by occupation class.
 */
import React from 'react'

import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'

import type { ICoverageItem, IOccupationCoverage } from '../types'

// ============================================================================
// Component
// ============================================================================

interface IPolicyCoverageTabProps {
    coverage: ICoverageItem[]
    occupationCoverage: IOccupationCoverage[]
}

export const PolicyCoverageTab: React.FC<IPolicyCoverageTabProps> = ({
    coverage,
    occupationCoverage,
}) => {
    const { t } = useTranslation()

    const baseCover = coverage.find((c) => c.type === 'BASE')
    const riders = coverage.filter((c) => c.type === 'RIDER')

    return (
        <div className="space-y-6">
            {/* Base Coverage Card */}
            {baseCover && (
                <div className="rounded-xl border border-primary-200 dark:border-primary-800 bg-primary-50/50 dark:bg-primary-900/10 p-4">
                    <div className="flex items-center gap-2 mb-3">
                        <span className="inline-block w-2 h-2 rounded-full bg-primary-500" />
                        <h4 className="text-sm font-semibold text-primary-800 dark:text-primary-300">
                            {baseCover.name}
                        </h4>
                        <span className="ml-auto text-xs font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 px-2 py-0.5 rounded-full">
                            {baseCover.status}
                        </span>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                        <div>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                Sum Assured
                            </span>
                            <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                                {formatCurrency(baseCover.sumAssured)}
                            </p>
                        </div>
                        <div>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                Premium
                            </span>
                            <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                                {formatCurrency(baseCover.premium)}
                            </p>
                        </div>
                        <div>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                Rate per Mille
                            </span>
                            <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                                {baseCover.ratePerMille}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Riders Table */}
            <div>
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                    {t('gtl.policyDetail.ridersConfig', 'Riders Configuration')}
                </h3>
                <div className="overflow-hidden rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-xs font-semibold uppercase tracking-wider text-white bg-gradient-to-r from-slate-600 to-slate-700">
                                <th className="py-2.5 px-4 text-left">Rider</th>
                                <th className="py-2.5 px-4 text-center">
                                    Status
                                </th>
                                <th className="py-2.5 px-4 text-right">
                                    Sum Assured
                                </th>
                                <th className="py-2.5 px-4 text-right">
                                    Premium
                                </th>
                                <th className="py-2.5 px-4 text-right">
                                    Rate/Mille
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {riders.map((rider) => (
                                <tr
                                    key={rider.code}
                                    className="border-b border-slate-100 dark:border-slate-700/50 last:border-0"
                                >
                                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                                        <span className="font-medium">
                                            {rider.name}
                                        </span>
                                        <span className="ml-2 text-xs text-slate-400">
                                            ({rider.code})
                                        </span>
                                    </td>
                                    <td className="py-3 px-4 text-center">
                                        <span
                                            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                rider.status === 'ACTIVE'
                                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                                    : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                                            }`}
                                        >
                                            {rider.status === 'ACTIVE'
                                                ? 'Active'
                                                : 'Inactive'}
                                        </span>
                                    </td>
                                    <td className="py-3 px-4 text-right tabular-nums font-medium text-slate-800 dark:text-slate-200">
                                        {rider.status === 'ACTIVE'
                                            ? formatCurrency(rider.sumAssured)
                                            : '--'}
                                    </td>
                                    <td className="py-3 px-4 text-right tabular-nums font-medium text-slate-800 dark:text-slate-200">
                                        {rider.status === 'ACTIVE'
                                            ? formatCurrency(rider.premium)
                                            : '--'}
                                    </td>
                                    <td className="py-3 px-4 text-right tabular-nums text-slate-600 dark:text-slate-400">
                                        {rider.status === 'ACTIVE'
                                            ? rider.ratePerMille
                                            : '--'}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Occupation Coverage */}
            <div>
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                    {t(
                        'gtl.policyDetail.coverageByOccupation',
                        'Coverage by Occupation Class'
                    )}
                </h3>
                <div className="overflow-hidden rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="bg-slate-50 dark:bg-slate-700/30 text-xs font-medium text-slate-500 dark:text-slate-400">
                                <th className="py-2.5 px-4 text-left">Class</th>
                                <th className="py-2.5 px-4 text-right">
                                    Lives
                                </th>
                                <th className="py-2.5 px-4 text-right">
                                    Total SA
                                </th>
                                <th className="py-2.5 px-4 text-right">
                                    Avg SA
                                </th>
                                <th className="py-2.5 px-4 text-right">
                                    Loading %
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {occupationCoverage.map((occ) => (
                                <tr
                                    key={occ.class}
                                    className="border-t border-slate-100 dark:border-slate-700/50"
                                >
                                    <td className="py-2.5 px-4 font-medium text-slate-700 dark:text-slate-300">
                                        {occ.class}
                                    </td>
                                    <td className="py-2.5 px-4 text-right tabular-nums text-slate-800 dark:text-slate-200">
                                        {occ.lives}
                                    </td>
                                    <td className="py-2.5 px-4 text-right tabular-nums text-slate-800 dark:text-slate-200">
                                        {formatCurrency(occ.totalSA)}
                                    </td>
                                    <td className="py-2.5 px-4 text-right tabular-nums text-slate-600 dark:text-slate-400">
                                        {formatCurrency(occ.avgSA)}
                                    </td>
                                    <td className="py-2.5 px-4 text-right tabular-nums text-slate-600 dark:text-slate-400">
                                        {occ.loading}%
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}
