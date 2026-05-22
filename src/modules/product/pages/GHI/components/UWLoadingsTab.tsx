import React, { useMemo, useCallback } from 'react'
import clsx from 'clsx'
import { RotateCcw, TrendingUp, Percent, type LucideIcon } from 'lucide-react'

import { formatCurrency } from '@/constants/currency'
import { Button } from '@/components/ui/Button'
import { SectionCard } from '@/components/ui/SectionCard'
import type { IUWLoadingItem, LoadingCategory } from '../types/ghiUW.types'

// =============================================================================
// Types
// =============================================================================

interface UWLoadingsTabProps {
    loadings: IUWLoadingItem[]
    onUpdateRate: (keyword: string, newRate: number) => void
    onResetLoading: (keyword: string) => void
}

// =============================================================================
// Constants
// =============================================================================

const SECTION_CONFIG: {
    category: LoadingCategory
    title: string
    icon: LucideIcon
}[] = [
    {
        category: 'risk',
        title: 'Risk Loadings',
        icon: TrendingUp,
    },
    {
        category: 'commercial',
        title: 'Commercials',
        icon: Percent,
    },
]

// =============================================================================
// Sub-components
// =============================================================================

const LoadingRow: React.FC<{
    item: IUWLoadingItem
    onUpdateRate: (keyword: string, newRate: number) => void
    onReset: (keyword: string) => void
}> = ({ item, onUpdateRate, onReset }) => {
    const isModified = item.modifiedRate !== item.originalRate

    const handleRateChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const val = parseFloat(e.target.value)
            if (!isNaN(val)) {
                onUpdateRate(item.keyword, val / 100)
            }
        },
        [item.keyword, onUpdateRate]
    )

    return (
        <tr className="border-b border-slate-100 dark:border-slate-700/50 last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-700/20 transition-colors">
            <td className="py-3 pr-4 text-sm text-slate-700 dark:text-slate-300">
                {item.label}
            </td>
            <td className="py-3 pr-4 text-center">
                <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400">
                    {item.isEditable
                        ? `${(item.originalRate * 100).toFixed(1)}%`
                        : '—'}
                </span>
            </td>
            <td className="py-3 pr-4">
                {item.isEditable ? (
                    <div className="flex items-center gap-1">
                        <input
                            type="number"
                            step="0.1"
                            value={parseFloat(
                                (item.modifiedRate * 100).toFixed(2)
                            )}
                            onChange={handleRateChange}
                            className={clsx(
                                'w-20 px-2.5 py-1.5 text-xs text-right rounded-xl border transition-all',
                                isModified
                                    ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-500 dark:bg-amber-900/20 dark:text-amber-300 ring-1 ring-amber-400/30'
                                    : 'border-slate-200 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300',
                                'focus:outline-none focus:ring-2 focus:ring-primary-500/30'
                            )}
                        />
                        <span className="text-xs text-slate-400">%</span>
                    </div>
                ) : (
                    <span className="text-xs text-slate-400 dark:text-slate-500">
                        —
                    </span>
                )}
            </td>
            <td className="py-3 pr-4 text-right text-sm font-medium text-slate-700 dark:text-slate-300">
                {item.originalPremium !== 0
                    ? formatCurrency(item.originalPremium)
                    : '—'}
            </td>
            <td className="py-3 w-10">
                {item.isEditable && isModified && (
                    <button
                        type="button"
                        onClick={() => onReset(item.keyword)}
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

export const UWLoadingsTab: React.FC<UWLoadingsTabProps> = ({
    loadings,
    onUpdateRate,
    onResetLoading,
}) => {
    const grouped = useMemo(() => {
        const map = new Map<LoadingCategory, IUWLoadingItem[]>()
        for (const cat of SECTION_CONFIG) {
            map.set(
                cat.category,
                loadings.filter((l) => l.category === cat.category)
            )
        }
        return map
    }, [loadings])

    const sectionTotal = (items: IUWLoadingItem[]) =>
        items.reduce((sum, item) => sum + item.originalPremium, 0)

    return (
        <div className="space-y-6">
            {SECTION_CONFIG.map(({ category, title, icon }) => {
                const items = grouped.get(category) ?? []
                const hasModified = items.some(
                    (i) => i.modifiedRate !== i.originalRate
                )

                return (
                    <SectionCard
                        key={category}
                        icon={icon}
                        title={title}
                        headerAction={
                            hasModified ? (
                                <Button
                                    variant="ghost"
                                    size="xs"
                                    icon={<RotateCcw />}
                                    onClick={() =>
                                        items.forEach((i) => {
                                            if (
                                                i.modifiedRate !==
                                                i.originalRate
                                            ) {
                                                onResetLoading(i.keyword)
                                            }
                                        })
                                    }
                                >
                                    Reset All
                                </Button>
                            ) : undefined
                        }
                    >
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="text-xs font-semibold uppercase tracking-wider text-white bg-gradient-to-r from-slate-600 to-slate-700 dark:from-slate-600 dark:to-slate-700">
                                        <th className="py-2.5 px-4 text-left rounded-tl-lg">
                                            Loading
                                        </th>
                                        <th className="py-2.5 px-4 text-center">
                                            Original Rate
                                        </th>
                                        <th className="py-2.5 px-4 text-left">
                                            Modified Rate
                                        </th>
                                        <th className="py-2.5 px-4 text-right">
                                            Premium Impact
                                        </th>
                                        <th className="py-2.5 w-10 rounded-tr-lg" />
                                    </tr>
                                </thead>
                                <tbody>
                                    {items.map((item) => (
                                        <LoadingRow
                                            key={item.keyword}
                                            item={item}
                                            onUpdateRate={onUpdateRate}
                                            onReset={onResetLoading}
                                        />
                                    ))}
                                </tbody>
                                <tfoot>
                                    <tr className="bg-gradient-to-r from-primary-50 to-primary-100/50 dark:from-primary-900/20 dark:to-primary-800/10 font-bold text-slate-800 dark:text-slate-200">
                                        <td className="py-3 px-4" colSpan={3}>
                                            Section Total
                                        </td>
                                        <td className="py-3 px-4 text-right text-primary-700 dark:text-primary-400">
                                            {formatCurrency(
                                                sectionTotal(items)
                                            )}
                                        </td>
                                        <td />
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </SectionCard>
                )
            })}
        </div>
    )
}
