/**
 * ReinsuranceCostBreakdown - Visual reinsurance cost display
 *
 * Shows proportional bar for retained vs ceded SA, cost table breakdown,
 * and retention limit display.
 */
import clsx from 'clsx'
import { Shield, ArrowRightLeft } from 'lucide-react'
import React, { useMemo } from 'react'

import { useTranslation } from '@/i18n'
import { formatAmount } from '@/utils/formatters'

interface IReinsuranceCostBreakdownProps {
    totalSA: number
    retainedSA: number
    cededSA: number
    retentionLimit: number
    insuranceCost: number
    reinsuranceCost: number
    netPremium: number
    gstAmount: number
    totalPremium: number
    membersAboveFCL?: number
    onRetentionLimitChange?: (limit: number) => void
    isEditable?: boolean
}

export const ReinsuranceCostBreakdown: React.FC<
    IReinsuranceCostBreakdownProps
> = ({
    totalSA,
    retainedSA,
    cededSA,
    retentionLimit,
    insuranceCost,
    reinsuranceCost,
    netPremium,
    gstAmount,
    totalPremium,
    membersAboveFCL,
    onRetentionLimitChange,
    isEditable,
}) => {
    const { t } = useTranslation()

    const retainedPercent = useMemo(() => {
        if (totalSA === 0) return 100
        return Math.round((retainedSA / totalSA) * 100)
    }, [retainedSA, totalSA])

    const cededPercent = useMemo(() => {
        return 100 - retainedPercent
    }, [retainedPercent])

    const costRows = useMemo(
        () => [
            {
                label: t(
                    'gtl.wizard.plans.grossPremium',
                    'Gross Premium (Net + GST)'
                ),
                value: totalPremium,
                highlight: true,
            },
            {
                label: t(
                    'gtl.wizard.plans.retentionPremium',
                    'Retention Premium (Insurer)'
                ),
                value: insuranceCost,
                color: 'text-blue-600 dark:text-blue-400',
            },
            {
                label: t(
                    'gtl.wizard.plans.riPremium',
                    'Reinsurance Premium (Ceded)'
                ),
                value: reinsuranceCost,
                color: 'text-purple-600 dark:text-purple-400',
            },
            {
                label: t(
                    'gtl.wizard.plans.netPremium',
                    'Net Premium (excl. GST)'
                ),
                value: netPremium,
            },
            {
                label: t('gtl.wizard.plans.gst', 'GST'),
                value: gstAmount,
            },
        ],
        [insuranceCost, reinsuranceCost, netPremium, gstAmount, totalPremium, t]
    )

    return (
        <div className="rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-4">
            {/* Header */}
            <div className="flex items-center gap-2">
                <ArrowRightLeft className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    {t(
                        'gtl.wizard.plans.reinsuranceBreakdown',
                        'Reinsurance Cost Breakdown'
                    )}
                </h4>
            </div>

            {/* Retention limit */}
            <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-gray-50 dark:bg-slate-750 border border-gray-200 dark:border-slate-700">
                <Shield className="w-4 h-4 text-blue-500 flex-shrink-0" />
                <div className="flex-1">
                    <p className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        {t(
                            'gtl.wizard.plans.retentionLimit',
                            'Retention Limit'
                        )}
                    </p>
                    {isEditable && onRetentionLimitChange ? (
                        <input
                            type="number"
                            value={retentionLimit}
                            onChange={(e) =>
                                onRetentionLimitChange(Number(e.target.value))
                            }
                            className="text-sm font-semibold border border-gray-300 dark:border-slate-600 rounded px-2 py-0.5 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 w-40"
                        />
                    ) : (
                        <p className="text-sm font-bold text-gray-900 dark:text-gray-100">
                            {formatAmount(retentionLimit)}
                        </p>
                    )}
                </div>
                {membersAboveFCL !== undefined && membersAboveFCL > 0 && (
                    <div className="text-right flex-shrink-0">
                        <p className="text-sm font-bold text-amber-600 dark:text-amber-400">
                            {membersAboveFCL}
                        </p>
                        <p className="text-[10px] text-gray-500 dark:text-gray-400">
                            {t(
                                'gtl.wizard.plans.membersAboveRetention',
                                'above retention'
                            )}
                        </p>
                    </div>
                )}
            </div>

            {/* Proportional bar */}
            <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px] text-gray-500 dark:text-gray-400">
                    <span>
                        {t('gtl.wizard.plans.retained', 'Retained')}:{' '}
                        {formatAmount(retainedSA)} ({retainedPercent}%)
                    </span>
                    <span>
                        {t('gtl.wizard.plans.ceded', 'Ceded')}:{' '}
                        {formatAmount(cededSA)} ({cededPercent}%)
                    </span>
                </div>
                <div className="h-4 rounded-full overflow-hidden flex bg-gray-100 dark:bg-slate-700">
                    <div
                        className="h-full bg-blue-500 dark:bg-blue-400 transition-all flex items-center justify-center"
                        style={{ width: `${retainedPercent}%` }}
                    >
                        {retainedPercent > 15 && (
                            <span className="text-[9px] font-bold text-white">
                                {retainedPercent}%
                            </span>
                        )}
                    </div>
                    <div
                        className="h-full bg-purple-500 dark:bg-purple-400 transition-all flex items-center justify-center"
                        style={{ width: `${cededPercent}%` }}
                    >
                        {cededPercent > 15 && (
                            <span className="text-[9px] font-bold text-white">
                                {cededPercent}%
                            </span>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-4 text-[10px]">
                    <div className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full bg-blue-500" />
                        <span className="text-gray-500 dark:text-gray-400">
                            {t(
                                'gtl.wizard.plans.retainedByInsurer',
                                'Retained by Insurer'
                            )}
                        </span>
                    </div>
                    <div className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full bg-purple-500" />
                        <span className="text-gray-500 dark:text-gray-400">
                            {t(
                                'gtl.wizard.plans.cededToRI',
                                'Ceded to Reinsurer'
                            )}
                        </span>
                    </div>
                </div>
            </div>

            {/* Cost table */}
            <div className="rounded-lg border border-gray-200 dark:border-slate-700 overflow-hidden">
                <table className="w-full text-xs">
                    <tbody>
                        {costRows.map((row) => (
                            <tr
                                key={row.label}
                                className={clsx(
                                    'border-b border-gray-100 dark:border-slate-700 last:border-0',
                                    row.highlight &&
                                        'bg-gray-50 dark:bg-slate-750'
                                )}
                            >
                                <td className="px-3 py-2 text-gray-600 dark:text-gray-400">
                                    {row.label}
                                </td>
                                <td
                                    className={clsx(
                                        'px-3 py-2 text-right font-medium',
                                        row.color ||
                                            (row.highlight
                                                ? 'text-gray-900 dark:text-gray-100 font-bold'
                                                : 'text-gray-900 dark:text-gray-100')
                                    )}
                                >
                                    {formatAmount(row.value)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}
