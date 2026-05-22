import React, { useMemo, useCallback } from 'react'
import clsx from 'clsx'
import { RotateCcw, DollarSign, Layers, BarChart3 } from 'lucide-react'

import { formatCurrency } from '@/constants/currency'
import { SectionCard } from '@/components/ui/SectionCard'
import type { IUWCoverPremiumItem, IUWLoadingItem } from '../types/ghiUW.types'

// =============================================================================
// Types
// =============================================================================

interface UWCoverPremiumTabProps {
    coverPremiums: IUWCoverPremiumItem[]
    loadings: IUWLoadingItem[]
    totalLives: number
    onUpdatePremium: (coverCode: string, newPremium: number) => void
    onResetPremium: (coverCode: string) => void
}

// =============================================================================
// Sub-components
// =============================================================================

const CoverRow: React.FC<{
    item: IUWCoverPremiumItem
    onUpdate: (coverCode: string, val: number) => void
    onReset: (coverCode: string) => void
}> = ({ item, onUpdate, onReset }) => {
    const isModified = item.modifiedPremium !== item.originalPremium

    const handleChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const val = parseFloat(e.target.value)
            if (!isNaN(val)) onUpdate(item.coverCode, val)
        },
        [item.coverCode, onUpdate]
    )

    return (
        <tr className="border-b border-slate-100 dark:border-slate-700/50 last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-700/20 transition-colors">
            <td className="py-3 px-4 text-sm text-slate-700 dark:text-slate-300">
                {item.label}
            </td>
            <td className="py-3 px-4 text-center">
                <span
                    className={clsx(
                        'inline-block w-5 h-5 rounded-full text-xs leading-5 text-center',
                        item.isEnabled
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                            : 'bg-slate-100 text-slate-400 dark:bg-slate-700 dark:text-slate-500'
                    )}
                >
                    {item.isEnabled ? '\u2713' : '\u2717'}
                </span>
            </td>
            <td className="py-3 px-4 text-right text-sm font-medium text-slate-600 dark:text-slate-400">
                {formatCurrency(item.originalPremium)}
            </td>
            <td className="py-3 px-4">
                {item.isEditable ? (
                    <input
                        type="number"
                        step="100"
                        value={Math.round(item.modifiedPremium)}
                        onChange={handleChange}
                        className={clsx(
                            'w-28 px-2.5 py-1.5 text-xs text-right rounded-xl border transition-all',
                            isModified
                                ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-500 dark:bg-amber-900/20 dark:text-amber-300 ring-1 ring-amber-400/30'
                                : 'border-slate-200 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300',
                            'focus:outline-none focus:ring-2 focus:ring-primary-500/30'
                        )}
                    />
                ) : (
                    <span className="text-xs text-slate-400 dark:text-slate-500">
                        &mdash;
                    </span>
                )}
            </td>
            <td className="py-3 w-10">
                {item.isEditable && isModified && (
                    <button
                        type="button"
                        onClick={() => onReset(item.coverCode)}
                        className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                        title="Reset to original"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                )}
            </td>
        </tr>
    )
}

// =============================================================================
// Component
// =============================================================================

export const UWCoverPremiumTab: React.FC<UWCoverPremiumTabProps> = ({
    coverPremiums,
    loadings,
    totalLives,
    onUpdatePremium,
    onResetPremium,
}) => {
    const basePremium = coverPremiums.find((c) => c.coverCode === 'BASIC')
    const addonCovers = coverPremiums.filter((c) => c.coverCode !== 'BASIC')

    const addonTotal = useMemo(
        () => addonCovers.reduce((sum, c) => sum + c.originalPremium, 0),
        [addonCovers]
    )

    const riskTotal = useMemo(
        () =>
            loadings
                .filter((l) => l.category === 'risk')
                .reduce((sum, l) => sum + l.originalPremium, 0),
        [loadings]
    )

    const adjustmentTotal = useMemo(
        () =>
            loadings
                .filter((l) => l.category === 'adjustment')
                .reduce((sum, l) => sum + l.originalPremium, 0),
        [loadings]
    )

    const commercialTotal = useMemo(
        () =>
            loadings
                .filter((l) => l.category === 'commercial')
                .reduce((sum, l) => sum + l.originalPremium, 0),
        [loadings]
    )

    const grossPremium =
        (basePremium?.originalPremium ?? 0) +
        addonTotal +
        riskTotal +
        adjustmentTotal +
        commercialTotal
    // GST and total premium values come from backend API, not computed on frontend

    return (
        <div className="space-y-6">
            {/* Base Premium */}
            {basePremium && (
                <SectionCard icon={DollarSign} title="Base Premium">
                    <div className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-r from-primary-50 to-primary-100/50 dark:from-primary-900/20 dark:to-primary-800/10 border border-primary-200/60 dark:border-primary-700/40">
                        <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                            Base Premium (Portfolio)
                        </span>
                        <span className="text-xl font-bold text-primary-700 dark:text-primary-400">
                            {formatCurrency(basePremium.originalPremium)}
                        </span>
                    </div>
                </SectionCard>
            )}

            {/* Cover-wise Premiums */}
            <SectionCard icon={Layers} title="Add-on Cover Premiums">
                <div className="overflow-hidden rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                    <table className="w-full">
                        <thead>
                            <tr className="text-xs font-semibold uppercase tracking-wider text-white bg-gradient-to-r from-slate-600 to-slate-700 dark:from-slate-600 dark:to-slate-700">
                                <th className="py-2.5 px-4 text-left">Cover</th>
                                <th className="py-2.5 px-4 text-center">
                                    Enabled
                                </th>
                                <th className="py-2.5 px-4 text-right">
                                    Original Premium
                                </th>
                                <th className="py-2.5 px-4 text-left">
                                    Override
                                </th>
                                <th className="py-2.5 w-10" />
                            </tr>
                        </thead>
                        <tbody>
                            {addonCovers.map((item) => (
                                <CoverRow
                                    key={item.coverCode}
                                    item={item}
                                    onUpdate={onUpdatePremium}
                                    onReset={onResetPremium}
                                />
                            ))}
                        </tbody>
                        <tfoot>
                            <tr className="bg-gradient-to-r from-primary-50 to-primary-100/50 dark:from-primary-900/20 dark:to-primary-800/10 font-bold text-slate-800 dark:text-slate-200">
                                <td className="py-3 px-4" colSpan={2}>
                                    Add-on Cover Total
                                </td>
                                <td className="py-3 px-4 text-right text-primary-700 dark:text-primary-400">
                                    {formatCurrency(addonTotal)}
                                </td>
                                <td colSpan={2} />
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </SectionCard>

            {/* Premium Waterfall */}
            <SectionCard icon={BarChart3} title="Total Premium Waterfall">
                <div className="space-y-2 text-sm">
                    <WaterfallRow
                        label="Base Premium"
                        amount={basePremium?.originalPremium ?? 0}
                    />
                    <WaterfallRow label="+ Add-on Covers" amount={addonTotal} />
                    <WaterfallRow label="+ Risk Loadings" amount={riskTotal} />
                    <WaterfallRow
                        label="+ Adjustments"
                        amount={adjustmentTotal}
                    />
                    <WaterfallRow
                        label="+ Commercials"
                        amount={commercialTotal}
                    />
                    <div className="border-t border-slate-200/60 dark:border-slate-700/60 pt-2 mt-2">
                        <WaterfallRow
                            label="Gross Premium"
                            amount={grossPremium}
                            isBold
                        />
                    </div>
                    <div className="pt-1">
                        <WaterfallRow
                            label="Per Life Cost"
                            amount={
                                totalLives > 0 ? grossPremium / totalLives : 0
                            }
                        />
                    </div>
                </div>
            </SectionCard>
        </div>
    )
}

// =============================================================================
// Waterfall Row
// =============================================================================

const WaterfallRow: React.FC<{
    label: string
    amount: number
    isBold?: boolean
    isHighlighted?: boolean
}> = ({ label, amount, isBold = false, isHighlighted = false }) => (
    <div className="flex items-center justify-between">
        <span
            className={clsx(
                isBold ? 'font-bold' : 'font-medium',
                isHighlighted
                    ? 'text-primary-700 dark:text-primary-400'
                    : 'text-slate-600 dark:text-slate-400'
            )}
        >
            {label}
        </span>
        <span
            className={clsx(
                isBold ? 'font-bold text-base' : 'font-medium',
                isHighlighted
                    ? 'text-primary-700 dark:text-primary-400'
                    : 'text-slate-800 dark:text-slate-200'
            )}
        >
            {formatCurrency(amount)}
        </span>
    </div>
)
