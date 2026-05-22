/**
 * PolicyCoverageTab
 *
 * Coverage items table + add-ons grid + premium summary footer.
 */
import React from 'react'

import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'

import type { IMotorPolicy } from '../../types/motor.types'

// ============================================================================
// Badge Configs
// ============================================================================

const COVER_TYPE_COLORS: Record<string, string> = {
    OD: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    TP: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    PA: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
    RIDER: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
}

const COVER_STATUS_COLORS: Record<string, string> = {
    ACTIVE: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    INACTIVE:
        'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400',
    EXCLUDED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
}

// ============================================================================
// Component
// ============================================================================

interface IPolicyCoverageTabProps {
    data: IMotorPolicy
}

export const PolicyCoverageTab: React.FC<IPolicyCoverageTabProps> = ({
    data,
}) => {
    const { t } = useTranslation()

    const odPremium = data.covers
        .filter((c) => c.type === 'OD')
        .reduce((sum, c) => sum + c.premium, 0)

    const tpPremium = data.covers
        .filter((c) => c.type === 'TP')
        .reduce((sum, c) => sum + c.premium, 0)

    const addOnTotal = data.addOns.reduce((sum, a) => sum + a.premium, 0)

    const ncbDiscount =
        data.premiumBreakdown.find((p) => p.isDiscount)?.amount ?? 0

    const netPremium =
        data.premiumBreakdown.find((p) => p.isTotal)?.amount ??
        data.totalPremium

    return (
        <div className="space-y-6">
            {/* Coverage Items Table */}
            <div>
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                    {t('motor.policyDetail.coverageItems', 'Coverage Items')}
                </h3>
                {data.covers.length === 0 ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
                        {t(
                            'motor.policyDetail.noCovers',
                            'No coverage items available.'
                        )}
                    </p>
                ) : (
                    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-xs font-semibold uppercase tracking-wider text-white bg-gradient-to-r from-slate-600 to-slate-700">
                                    <th className="py-2.5 px-4 text-left">
                                        Cover Name
                                    </th>
                                    <th className="py-2.5 px-4 text-center">
                                        Type
                                    </th>
                                    <th className="py-2.5 px-4 text-right">
                                        Sum Insured
                                    </th>
                                    <th className="py-2.5 px-4 text-right">
                                        Premium
                                    </th>
                                    <th className="py-2.5 px-4 text-center">
                                        Status
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.covers.map((cover) => (
                                    <tr
                                        key={cover.code}
                                        className="border-b border-slate-100 dark:border-slate-700/50 last:border-0"
                                    >
                                        <td className="py-3 px-4 font-medium text-slate-800 dark:text-slate-200">
                                            {cover.name}
                                        </td>
                                        <td className="py-3 px-4 text-center">
                                            <span
                                                className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                    COVER_TYPE_COLORS[
                                                        cover.type
                                                    ] || COVER_TYPE_COLORS.RIDER
                                                }`}
                                            >
                                                {cover.type}
                                            </span>
                                        </td>
                                        <td className="py-3 px-4 text-right tabular-nums text-slate-700 dark:text-slate-300">
                                            {cover.sumInsured
                                                ? formatCurrency(
                                                      cover.sumInsured
                                                  )
                                                : '—'}
                                        </td>
                                        <td className="py-3 px-4 text-right tabular-nums font-medium text-slate-800 dark:text-slate-200">
                                            {formatCurrency(cover.premium)}
                                        </td>
                                        <td className="py-3 px-4 text-center">
                                            <span
                                                className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                    COVER_STATUS_COLORS[
                                                        cover.status
                                                    ] ||
                                                    COVER_STATUS_COLORS.INACTIVE
                                                }`}
                                            >
                                                {cover.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Add-Ons Table */}
            {data.addOns.length > 0 && (
                <div>
                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                        {t('motor.policyDetail.addOns', 'Add-Ons')}
                    </h3>
                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="bg-primary-900 dark:bg-primary-950 text-white text-xs uppercase tracking-wider">
                                    <th className="px-4 py-2.5 text-left font-semibold">
                                        Add-On Name
                                    </th>
                                    <th className="px-4 py-2.5 text-left font-semibold">
                                        Category
                                    </th>
                                    <th className="px-4 py-2.5 text-right font-semibold">
                                        Coverage Limit
                                    </th>
                                    <th className="px-4 py-2.5 text-right font-semibold">
                                        Premium
                                    </th>
                                    <th className="px-4 py-2.5 text-center font-semibold">
                                        Status
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                                {data.addOns.map((addon) => (
                                    <tr
                                        key={addon.code}
                                        className="bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors"
                                    >
                                        <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                                            {addon.name}
                                        </td>
                                        <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                                            {addon.category.replace(/_/g, ' ')}
                                        </td>
                                        <td className="px-4 py-3 text-right tabular-nums text-slate-700 dark:text-slate-300">
                                            {addon.coverageLimit || '—'}
                                        </td>
                                        <td className="px-4 py-3 text-right tabular-nums font-medium text-slate-800 dark:text-slate-200">
                                            {formatCurrency(addon.premium)}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span
                                                className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                                                    addon.isActive
                                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                                        : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                                                }`}
                                            >
                                                {addon.isActive
                                                    ? 'ACTIVE'
                                                    : 'INACTIVE'}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Summary Footer */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-4">
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
                    {t('motor.policyDetail.premiumSummary', 'Premium Summary')}
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                    <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            OD Premium
                        </p>
                        <p className="text-sm font-bold tabular-nums text-slate-800 dark:text-slate-200">
                            {formatCurrency(odPremium)}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            TP Premium
                        </p>
                        <p className="text-sm font-bold tabular-nums text-slate-800 dark:text-slate-200">
                            {formatCurrency(tpPremium)}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            Add-On Total
                        </p>
                        <p className="text-sm font-bold tabular-nums text-slate-800 dark:text-slate-200">
                            {formatCurrency(addOnTotal)}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            NCB Discount
                        </p>
                        <p className="text-sm font-bold tabular-nums text-red-600 dark:text-red-400">
                            {ncbDiscount < 0
                                ? `-${formatCurrency(Math.abs(ncbDiscount))}`
                                : '—'}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            Net Premium
                        </p>
                        <p className="text-sm font-bold tabular-nums text-primary-700 dark:text-primary-300">
                            {formatCurrency(netPremium)}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}
