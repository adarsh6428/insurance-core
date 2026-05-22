import clsx from 'clsx'
import {
    ChevronDown,
    ChevronRight,
    RotateCcw,
    AlertTriangle,
    FileDown,
    FileUp,
    DollarSign,
    Users,
    Scale,
    BarChart3,
    TrendingUp,
    Activity,
    Shield,
    Layers,
} from 'lucide-react'
import React, { useState, useMemo, useCallback, useRef } from 'react'

import { Button } from '@/components/ui/Button'
import { Switch } from '@/components/ui/form-inputs/Switch'
import InformationSidebar from '@/components/ui/InformationSidebar'
import { SectionCard } from '@/components/ui/SectionCard'
import { formatCurrency } from '@/constants/currency'
import { PRICING_METHOD_ORDER } from '../constants/ghi'
import {
    generateRateSheetExcel,
    parseRateSheetExcel,
} from '../services/ghiRateSheetExcelService'
import type { IRateSheetChanges } from '../services/ghiRateSheetExcelService'
import type {
    IUWLoadingItem,
    IUWCoverRateGroup,
    IUWMethodPremium,
    IUWBlendingConfig,
    IUWPremiumPipelineStep,
    IUWRelationshipPremium,
    IUWRelationshipAgeBand,
    PricingMethod,
} from '../types/ghiUW.types'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'
const METHOD_ICONS: Record<PricingMethod, React.FC<{ className?: string }>> = {
    PORTFOLIOMETHOD: BarChart3,
    BURN: TrendingUp,
    FREQUENCY: Activity,
    PERLIFECOST: Users,
}

const PRICING_METHODS_SET = new Set<string>(PRICING_METHOD_ORDER)

// =============================================================================
// Helpers
// =============================================================================

function formatRateLabel(keyword: string, coverCode: string): string {
    const label = keyword.replace(`${coverCode}_`, '').replace(/_RATE$/, '')
    if (label === 'IR' || label === 'IRRATE') return 'IR Rate'
    return label
        .replace(/_/g, ' ')
        .toLowerCase()
        .replace(/\b\w/g, (c) => c.toUpperCase())
}

// =============================================================================
// Types
// =============================================================================

interface UWPricingRateSheetProps {
    methodPremiums: IUWMethodPremium[]
    totalLives: number
    activeCalcMethod: string
    relationshipPremiums: IUWRelationshipPremium[]
    relationshipAgeBands: IUWRelationshipAgeBand[]
    loadings: IUWLoadingItem[]
    onUpdateRate: (rateKey: string, newRate: number) => void
    onUpdateLoadingPremium: (premKeyword: string, newPremium: number) => void
    onResetLoading: (rateKey: string) => void
    coverRateGroups: IUWCoverRateGroup[]
    onUpdateCoverRate: (compositeKey: string, newValue: number) => void
    onResetCoverRate: (compositeKey: string) => void
    onUpdateCoverPremium: (
        coverCode: string,
        premKeyword: string,
        newPremium: number
    ) => void
    onUpdateDimensionalPremium: (
        coverCode: string,
        dimKey: string,
        newPremium: number
    ) => void
    premiumPipeline: IUWPremiumPipelineStep[]
    blending: IUWBlendingConfig
    onUpdateWeight: (method: PricingMethod, weight: number) => void
    onToggleBlending: (enabled: boolean) => void
    // Method comparison matrix
    onUpdateMethodPremium: (method: PricingMethod, newPremium: number) => void
    onUpdateMethodRiskBase: (method: PricingMethod, newValue: number) => void
    addlDiscount: number
    onSetAddlDiscount: (value: number) => void
    portfolioPremExclGST: number
}

// =============================================================================
// Sub-components (private)
// =============================================================================

const SectionHeader: React.FC<{
    title: string
    colorClass: string
    accentColor?: string
    icon?: React.ReactNode
}> = ({ title, colorClass, accentColor, icon }) => (
    <tr>
        <td
            colSpan={4}
            className={clsx(
                'py-2 px-4 text-xs font-bold uppercase tracking-wider',
                accentColor && `border-l-[3px] ${accentColor}`,
                colorClass
            )}
        >
            <div className="flex items-center gap-1.5">
                {icon}
                {title}
            </div>
        </td>
    </tr>
)

const RateInput: React.FC<{
    value: number
    originalValue: number
    onChange: (val: number) => void
    isPercent?: boolean
}> = ({ value, originalValue, onChange, isPercent = true }) => {
    const isModified = value !== originalValue
    const displayValue = isPercent
        ? parseFloat((value * 100).toFixed(2))
        : parseFloat(value.toFixed(2))

    const handleChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const val = parseFloat(e.target.value)
            if (!isNaN(val)) {
                onChange(isPercent ? val / 100 : val)
            }
        },
        [onChange, isPercent]
    )

    return (
        <div className="flex items-center justify-end gap-0.5">
            <input
                type="number"
                step={isPercent ? '0.1' : '1'}
                value={displayValue}
                onChange={handleChange}
                className={clsx(
                    'w-24 px-2 py-1 text-xs text-right rounded-lg border transition-all tabular-nums',
                    isModified
                        ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-500 dark:bg-amber-900/20 dark:text-amber-300 ring-1 ring-amber-400/30'
                        : 'border-slate-200 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300',
                    'focus:outline-hidden focus:ring-2 focus:ring-primary-500/30'
                )}
            />
            {isPercent && <span className="text-[10px] text-slate-400">%</span>}
        </div>
    )
}

const PremiumInput: React.FC<{
    value: number
    originalValue: number
    onChange: (val: number) => void
}> = ({ value, originalValue, onChange }) => {
    const isModified = value !== originalValue

    const handleChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const val = parseFloat(e.target.value)
            if (!isNaN(val)) {
                onChange(val)
            }
        },
        [onChange]
    )

    return (
        <div className="flex justify-end">
            <input
                type="number"
                step="1"
                value={parseFloat(value.toFixed(2))}
                onChange={handleChange}
                className={clsx(
                    'w-28 px-2 py-1 text-xs text-right rounded-lg border transition-all tabular-nums',
                    isModified
                        ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-500 dark:bg-amber-900/20 dark:text-amber-300 ring-1 ring-amber-400/30'
                        : 'border-slate-200 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300',
                    'focus:outline-hidden focus:ring-2 focus:ring-primary-500/30'
                )}
            />
        </div>
    )
}

const ReadOnlyPremium: React.FC<{ value: number }> = ({ value }) => (
    <div className="flex justify-end">
        <span className="w-28 px-2 py-1 text-xs text-right rounded-lg border border-slate-200 bg-slate-50 text-slate-700 tabular-nums dark:border-slate-600 dark:bg-slate-800/50 dark:text-slate-300 inline-block">
            {formatCurrency(value)}
        </span>
    </div>
)

const DataRow: React.FC<{
    label: string
    rate: number
    originalRate: number
    premium: number
    originalPremium: number
    onRateChange: (val: number) => void
    onPremiumChange: (val: number) => void
    onReset: () => void
    isModified: boolean
}> = ({
    label,
    rate,
    originalRate,
    premium,
    originalPremium,
    onRateChange,
    onPremiumChange,
    onReset,
    isModified,
}) => (
    <tr className="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50/50 dark:hover:bg-slate-700/20 transition-colors">
        <td className="py-2.5 px-4 text-sm text-slate-700 dark:text-slate-300">
            {label}
        </td>
        <td className="py-2.5 px-4">
            <RateInput
                value={rate}
                originalValue={originalRate}
                onChange={onRateChange}
            />
        </td>
        <td className="py-2.5 px-4">
            <PremiumInput
                value={premium}
                originalValue={originalPremium}
                onChange={onPremiumChange}
            />
        </td>
        <td className="py-2.5 px-4 w-10">
            {isModified && (
                <button
                    type="button"
                    onClick={onReset}
                    className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                    title="Reset to original"
                >
                    <RotateCcw className="w-3.5 h-3.5" />
                </button>
            )}
        </td>
    </tr>
)

const ExpandableRow: React.FC<{
    group: IUWCoverRateGroup
    onUpdateCoverRate: (compositeKey: string, newValue: number) => void
    onResetCoverRate: (compositeKey: string) => void
    onUpdateCoverPremium: (
        coverCode: string,
        premKeyword: string,
        newPremium: number
    ) => void
    onUpdateDimensionalPremium: (
        coverCode: string,
        dimKey: string,
        newPremium: number
    ) => void
}> = ({
    group,
    onUpdateCoverRate,
    onResetCoverRate,
    onUpdateCoverPremium,
    onUpdateDimensionalPremium,
}) => {
    const [isExpanded, setIsExpanded] = useState(false)
    const hasModified = group.rateEntries.some(
        (e) => e.modifiedValue !== e.value
    )
    const isMultiKeyword = group.rateKeywords.length > 1

    const handleToggle = useCallback(() => setIsExpanded((prev) => !prev), [])

    const handleResetAll = useCallback(() => {
        for (const entry of group.rateEntries) {
            if (entry.modifiedValue !== entry.value) {
                onResetCoverRate(entry.compositeKey)
            }
        }
        if (group.premium !== group.originalPremium) {
            onUpdateCoverPremium(
                group.coverCode,
                group.premiumKeyword,
                group.originalPremium
            )
        }
        if (group.dimensionalPremiums && group.originalDimensionalPremiums) {
            for (const [dimKey, origValue] of Object.entries(
                group.originalDimensionalPremiums
            )) {
                if (group.dimensionalPremiums[dimKey] !== origValue) {
                    onUpdateDimensionalPremium(
                        group.coverCode,
                        dimKey,
                        origValue
                    )
                }
            }
        }
    }, [
        group.rateEntries,
        group.premium,
        group.originalPremium,
        group.coverCode,
        group.premiumKeyword,
        group.dimensionalPremiums,
        group.originalDimensionalPremiums,
        onResetCoverRate,
        onUpdateCoverPremium,
        onUpdateDimensionalPremium,
    ])

    // Group entries by dimension combination for multi-keyword side-by-side display
    const dimensionRows = useMemo(() => {
        if (!isMultiKeyword) return null
        const dimMap = new Map<
            string,
            Map<string, (typeof group.rateEntries)[0]>
        >()
        for (const entry of group.rateEntries) {
            const dimKey = Object.values(entry.dimensions).join('|')
            if (!dimMap.has(dimKey)) dimMap.set(dimKey, new Map())
            dimMap.get(dimKey)!.set(entry.rateKeyword, entry)
        }
        return dimMap
    }, [group.rateEntries, isMultiKeyword])

    return (
        <>
            <tr
                className={clsx(
                    'border-b border-slate-100 dark:border-slate-700/50 transition-colors cursor-pointer',
                    isExpanded
                        ? 'bg-slate-50/80 dark:bg-slate-700/30'
                        : 'hover:bg-slate-50/50 dark:hover:bg-slate-700/20'
                )}
                onClick={handleToggle}
            >
                <td className="py-2.5 px-4 text-sm text-slate-700 dark:text-slate-300">
                    <div className="flex items-center gap-1.5">
                        {isExpanded ? (
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        ) : (
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        )}
                        <span className="font-medium">{group.label}</span>
                        {hasModified && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                                modified
                            </span>
                        )}
                    </div>
                </td>
                <td className="py-2.5 px-4 text-xs text-slate-500 dark:text-slate-400 tabular-nums text-right">
                    {isMultiKeyword ? (
                        <span className="text-slate-400 dark:text-slate-500">
                            {group.rateKeywords.length} rates
                        </span>
                    ) : (
                        `${((group.rateEntries[0]?.modifiedValue ?? 0) * 100).toFixed(1)}%`
                    )}
                </td>
                <td
                    className="py-2.5 px-4"
                    onClick={(e) => e.stopPropagation()}
                >
                    <PremiumInput
                        value={group.premium}
                        originalValue={group.originalPremium}
                        onChange={(val) =>
                            onUpdateCoverPremium(
                                group.coverCode,
                                group.premiumKeyword,
                                val
                            )
                        }
                    />
                </td>
                <td className="py-2.5 px-4 w-10">
                    {(hasModified ||
                        group.premium !== group.originalPremium) && (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation()
                                handleResetAll()
                            }}
                            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                            title="Reset to original"
                        >
                            <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                    )}
                </td>
            </tr>
            {isExpanded &&
                isMultiKeyword &&
                dimensionRows &&
                [...dimensionRows.entries()].map(([dimKey, kwEntries]) => {
                    const firstEntry = [...kwEntries.values()][0]
                    const dimLabel = firstEntry
                        ? Object.values(firstEntry.dimensions).join(', ')
                        : dimKey
                    const hasRowModified = [...kwEntries.values()].some(
                        (e) => e.modifiedValue !== e.value
                    )
                    return (
                        <tr
                            key={dimKey}
                            className="border-b border-slate-50 dark:border-slate-700/30 bg-slate-50/40 dark:bg-slate-800/40"
                        >
                            <td className="py-2.5 pl-10 pr-4 text-xs text-slate-500 dark:text-slate-400">
                                <span className="text-slate-300 dark:text-slate-600 mr-1.5">
                                    {'\u2514'}
                                </span>
                                {dimLabel}
                            </td>
                            <td className="py-2.5 px-4">
                                <div className="flex flex-wrap justify-end gap-2">
                                    {group.rateKeywords.map((rateKw) => {
                                        const entry = kwEntries.get(rateKw)
                                        if (!entry) return null
                                        return (
                                            <div
                                                key={rateKw}
                                                className="flex items-center gap-1"
                                            >
                                                <span className="text-[10px] text-slate-400 dark:text-slate-500 whitespace-nowrap">
                                                    {formatRateLabel(
                                                        rateKw,
                                                        group.coverCode
                                                    )}
                                                    :
                                                </span>
                                                <RateInput
                                                    value={entry.modifiedValue}
                                                    originalValue={entry.value}
                                                    onChange={(val) =>
                                                        onUpdateCoverRate(
                                                            entry.compositeKey,
                                                            val
                                                        )
                                                    }
                                                />
                                            </div>
                                        )
                                    })}
                                </div>
                            </td>
                            <td
                                className="py-2.5 px-4"
                                onClick={(e) => e.stopPropagation()}
                            >
                                {(() => {
                                    if (
                                        !firstEntry ||
                                        !group.dimensionalPremiums
                                    )
                                        return null
                                    const dimKey = Object.entries(
                                        firstEntry.dimensions
                                    )
                                        .map(([k, v]) => `${k}_${v}`)
                                        .join(',')
                                    const prem =
                                        group.dimensionalPremiums[dimKey]
                                    const origPrem =
                                        group.originalDimensionalPremiums?.[
                                            dimKey
                                        ]
                                    if (prem == null) return null
                                    return (
                                        <PremiumInput
                                            value={prem}
                                            originalValue={origPrem ?? prem}
                                            onChange={(val) =>
                                                onUpdateDimensionalPremium(
                                                    group.coverCode,
                                                    dimKey,
                                                    val
                                                )
                                            }
                                        />
                                    )
                                })()}
                            </td>
                            <td className="py-2.5 px-4 w-10">
                                {hasRowModified && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            for (const e of kwEntries.values()) {
                                                if (e.modifiedValue !== e.value)
                                                    onResetCoverRate(
                                                        e.compositeKey
                                                    )
                                            }
                                        }}
                                        className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                                        title="Reset to original"
                                    >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                    </button>
                                )}
                            </td>
                        </tr>
                    )
                })}
            {isExpanded &&
                !isMultiKeyword &&
                group.rateEntries.map((entry) => {
                    const dimLabel = Object.values(entry.dimensions).join(', ')
                    const isEntryModified = entry.modifiedValue !== entry.value
                    return (
                        <tr
                            key={entry.compositeKey}
                            className="border-b border-slate-50 dark:border-slate-700/30 bg-slate-50/40 dark:bg-slate-800/40"
                        >
                            <td className="py-2.5 pl-10 pr-4 text-xs text-slate-500 dark:text-slate-400">
                                <span className="text-slate-300 dark:text-slate-600 mr-1.5">
                                    {'\u2514'}
                                </span>
                                {dimLabel}
                            </td>
                            <td className="py-2.5 px-4">
                                <RateInput
                                    value={entry.modifiedValue}
                                    originalValue={entry.value}
                                    onChange={(val) =>
                                        onUpdateCoverRate(
                                            entry.compositeKey,
                                            val
                                        )
                                    }
                                />
                            </td>
                            <td className="py-2.5 px-4">
                                {(() => {
                                    if (!group.dimensionalPremiums) return null
                                    const dimKey = Object.entries(
                                        entry.dimensions
                                    )
                                        .map(([k, v]) => `${k}_${v}`)
                                        .join(',')
                                    const prem =
                                        group.dimensionalPremiums[dimKey]
                                    const origPrem =
                                        group.originalDimensionalPremiums?.[
                                            dimKey
                                        ]
                                    if (prem == null) return null
                                    return (
                                        <PremiumInput
                                            value={prem}
                                            originalValue={origPrem ?? prem}
                                            onChange={(val) =>
                                                onUpdateDimensionalPremium(
                                                    group.coverCode,
                                                    dimKey,
                                                    val
                                                )
                                            }
                                        />
                                    )
                                })()}
                            </td>
                            <td className="py-2.5 px-4 w-10">
                                {isEntryModified && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            onResetCoverRate(entry.compositeKey)
                                        }
                                        className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                                        title="Reset to original"
                                    >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                    </button>
                                )}
                            </td>
                        </tr>
                    )
                })}
        </>
    )
}

const ScalarCoverRow: React.FC<{
    group: IUWCoverRateGroup
    onUpdateCoverRate: (compositeKey: string, newValue: number) => void
    onResetCoverRate: (compositeKey: string) => void
    onUpdateCoverPremium: (
        coverCode: string,
        premKeyword: string,
        newPremium: number
    ) => void
}> = ({ group, onUpdateCoverRate, onResetCoverRate, onUpdateCoverPremium }) => {
    const entry = group.rateEntries[0]
    if (!entry) return null

    const isModified = entry.modifiedValue !== entry.value

    return (
        <tr className="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50/50 dark:hover:bg-slate-700/20 transition-colors">
            <td className="py-2.5 px-4 text-sm text-slate-700 dark:text-slate-300">
                {group.label}
            </td>
            <td className="py-2.5 px-4">
                <RateInput
                    value={entry.modifiedValue}
                    originalValue={entry.value}
                    onChange={(val) =>
                        onUpdateCoverRate(entry.compositeKey, val)
                    }
                />
            </td>
            <td className="py-2.5 px-4">
                <PremiumInput
                    value={group.premium}
                    originalValue={group.originalPremium}
                    onChange={(val) =>
                        onUpdateCoverPremium(
                            group.coverCode,
                            group.premiumKeyword,
                            val
                        )
                    }
                />
            </td>
            <td className="py-2.5 px-4 w-10">
                {isModified && (
                    <button
                        type="button"
                        onClick={() => onResetCoverRate(entry.compositeKey)}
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

const PipelineStepRow: React.FC<{ step: IUWPremiumPipelineStep }> = ({
    step,
}) => (
    <tr
        className={clsx(
            'border-b border-slate-100 dark:border-slate-700/50',
            step.isSubtotal
                ? 'border-t-2 border-primary-200/60 dark:border-primary-700/40 bg-linear-to-r from-primary-50 to-primary-100/50 dark:from-primary-900/20 dark:to-primary-800/10'
                : 'hover:bg-slate-50/50 dark:hover:bg-slate-700/20'
        )}
    >
        <td
            className={clsx(
                'py-2.5 px-4 text-sm',
                step.indent > 0 && 'pl-8',
                step.isSubtotal
                    ? 'font-bold text-primary-700 dark:text-primary-400'
                    : 'text-slate-600 dark:text-slate-400'
            )}
        >
            {step.label}
        </td>
        <td className="py-2.5 px-4" />
        <td
            className={clsx(
                'py-2.5 px-4 text-right tabular-nums',
                step.isSubtotal
                    ? 'text-sm font-bold text-primary-700 dark:text-primary-400'
                    : 'text-sm font-medium text-slate-700 dark:text-slate-300'
            )}
        >
            {formatCurrency(step.amount)}
        </td>
        <td className="py-2.5 px-4" />
    </tr>
)

// =============================================================================
// Method Card (pricing method summary cards above the rate sheet)
// =============================================================================

const MethodCard: React.FC<{
    method: IUWMethodPremium
    isActive: boolean
    totalLives: number
}> = ({ method, isActive, totalLives }) => {
    const MethodIcon = METHOD_ICONS[method.method] || DollarSign
    return (
        <div
            className={clsx(
                'relative flex flex-col items-center gap-2 p-5 rounded-2xl border-2 transition-all duration-300',
                'bg-white/80 dark:bg-slate-800/80',
                'shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]',
                isActive
                    ? 'border-primary-500 dark:border-primary-400 ring-4 ring-primary-500/10 dark:ring-primary-400/10'
                    : method.isAvailable
                      ? 'border-slate-200/60 dark:border-slate-700/60 hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-[0_8px_32px_rgba(15,23,42,0.08)]'
                      : 'border-slate-200/60 dark:border-slate-700/60 opacity-50'
            )}
        >
            {isActive && (
                <div className="absolute top-0 inset-x-0 h-1 rounded-t-xl bg-linear-to-r from-primary-400 via-secondary-400 to-primary-500" />
            )}
            <div
                className={clsx(
                    'w-10 h-10 rounded-xl flex items-center justify-center shadow-xs mb-1',
                    isActive
                        ? 'bg-linear-to-br from-primary-500 to-primary-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                )}
            >
                <MethodIcon className="w-5 h-5" />
            </div>
            <span
                className={clsx(
                    'text-xs font-bold uppercase tracking-wider',
                    isActive
                        ? 'text-primary-600 dark:text-primary-400'
                        : 'text-slate-500 dark:text-slate-400'
                )}
            >
                {method.label}
            </span>
            {method.isAvailable ? (
                <>
                    <span className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                        {formatCurrency(method.premiumExclGST)}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                        excl. GST
                    </span>
                    <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 w-full text-center">
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                            Per Life:{' '}
                        </span>
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            {formatCurrency(
                                totalLives > 0
                                    ? method.premiumExclGST / totalLives
                                    : 0
                            )}
                        </span>
                    </div>
                </>
            ) : (
                <>
                    <span className="text-lg font-bold text-slate-400 dark:text-slate-500">
                        N/A
                    </span>
                    <span className="text-xs text-slate-400 dark:text-slate-500">
                        (no data)
                    </span>
                </>
            )}
        </div>
    )
}

// =============================================================================
// Relationship Breakdown Content (used inside the drawer)
// =============================================================================

const RelationshipBreakdownContent: React.FC<{
    premiums: IUWRelationshipPremium[]
    ageBands: IUWRelationshipAgeBand[]
}> = ({ premiums, ageBands }) => {
    const [showDetail, setShowDetail] = useState(false)

    const totalPremium = premiums.reduce((sum, p) => sum + p.premium, 0)

    const groupedBands = useMemo(() => {
        const map = new Map<string, IUWRelationshipAgeBand[]>()
        for (const band of ageBands) {
            const key = band.relationship
            const list = map.get(key) || []
            list.push(band)
            map.set(key, list)
        }
        return map
    }, [ageBands])

    return (
        <div className="space-y-4">
            {/* Summary table */}
            <div className="overflow-hidden rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                <table className="w-full">
                    <thead>
                        <tr className="text-xs font-semibold uppercase tracking-wider text-white bg-linear-to-r from-primary-600 to-primary-700 dark:from-primary-700 dark:to-primary-800">
                            <th className="py-2.5 px-4 text-left rounded-tl-lg">
                                Relationship
                            </th>
                            <th className="py-2.5 px-4 text-right">Premium</th>
                            <th className="py-2.5 px-4 text-right rounded-tr-lg">
                                Share
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {premiums.map((item) => (
                            <tr
                                key={item.relationship}
                                className="border-b border-slate-100 dark:border-slate-700/50 last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-700/20 transition-colors"
                            >
                                <td className="py-3 px-4 text-sm text-slate-700 dark:text-slate-300 font-medium">
                                    {item.relationship}
                                </td>
                                <td className="py-3 px-4 text-right text-sm font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                                    {formatCurrency(item.premium)}
                                </td>
                                <td className="py-3 px-4 text-right text-sm text-slate-500 dark:text-slate-400 tabular-nums">
                                    {item.percentage.toFixed(1)}%
                                </td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot>
                        <tr className="bg-linear-to-r from-primary-50 to-primary-100/50 dark:from-primary-900/20 dark:to-primary-800/10 font-bold text-slate-800 dark:text-slate-200">
                            <td className="py-3 px-4">Total</td>
                            <td className="py-3 px-4 text-right text-primary-700 dark:text-primary-400 tabular-nums">
                                {formatCurrency(totalPremium)}
                            </td>
                            <td className="py-3 px-4 text-right tabular-nums">
                                100.0%
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>

            {/* Detail toggle */}
            {ageBands.length > 0 && (
                <div>
                    <button
                        type="button"
                        onClick={() => setShowDetail((prev) => !prev)}
                        className="text-xs font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 transition-colors flex items-center gap-1"
                    >
                        {showDetail ? (
                            <ChevronDown className="w-3.5 h-3.5" />
                        ) : (
                            <ChevronRight className="w-3.5 h-3.5" />
                        )}
                        {showDetail ? 'Hide' : 'Show'} Age Band Details
                    </button>

                    {showDetail && (
                        <div className="mt-3 space-y-4">
                            {[...groupedBands.entries()].map(([rel, bands]) => (
                                <div key={rel}>
                                    <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                                        {rel}
                                    </h4>
                                    <div className="overflow-hidden rounded-lg border border-slate-200/60 dark:border-slate-700/60">
                                        <table className="w-full">
                                            <thead>
                                                <tr className="text-[10px] font-semibold uppercase tracking-wider text-white bg-linear-to-r from-primary-600 to-primary-700 dark:from-primary-700 dark:to-primary-800">
                                                    <th className="py-2 px-3 text-left">
                                                        SI
                                                    </th>
                                                    <th className="py-2 px-3 text-center">
                                                        Age Band
                                                    </th>
                                                    <th className="py-2 px-3 text-center">
                                                        Count
                                                    </th>
                                                    <th className="py-2 px-3 text-right">
                                                        Premium
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {bands.map((band, idx) => (
                                                    <tr
                                                        key={`${band.si}-${band.fromAge}-${band.toAge}-${idx}`}
                                                        className="border-b border-slate-100 dark:border-slate-700/50 last:border-0 text-xs"
                                                    >
                                                        <td className="py-2 px-3 text-slate-700 dark:text-slate-300 tabular-nums">
                                                            {formatCurrency(
                                                                parseFloat(
                                                                    band.si
                                                                ) || 0
                                                            )}
                                                        </td>
                                                        <td className="py-2 px-3 text-center text-slate-600 dark:text-slate-400 tabular-nums">
                                                            {band.fromAge}{' '}
                                                            &ndash; {band.toAge}
                                                        </td>
                                                        <td className="py-2 px-3 text-center text-slate-600 dark:text-slate-400 tabular-nums">
                                                            {band.count}
                                                        </td>
                                                        <td className="py-2 px-3 text-right text-slate-700 dark:text-slate-300 font-medium tabular-nums">
                                                            {formatCurrency(
                                                                band.premium
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}

// =============================================================================
// Method Premium Matrix
// =============================================================================

const MethodComparisonMatrix: React.FC<{
    methodPremiums: IUWMethodPremium[]
    loadings: IUWLoadingItem[]
    blending: IUWBlendingConfig
    totalLives: number
    addlDiscount: number
    portfolioPremExclGST: number
    onUpdateMethodPremium: (method: PricingMethod, newPremium: number) => void
    onUpdateMethodRiskBase: (method: PricingMethod, newValue: number) => void
    onSetAddlDiscount: (value: number) => void
    onUpdateRate: (rateKey: string, newRate: number) => void
    onUpdateLoadingPremium: (premKeyword: string, newPremium: number) => void
    onUpdateWeight: (method: PricingMethod, weight: number) => void
    onToggleBlending: (enabled: boolean) => void
}> = ({
    methodPremiums,
    loadings,
    blending,
    totalLives,
    addlDiscount,
    portfolioPremExclGST,
    onUpdateMethodPremium,
    onUpdateMethodRiskBase,
    onSetAddlDiscount,
    onUpdateRate,
    onUpdateLoadingPremium,
    onUpdateWeight,
    onToggleBlending,
}) => {
    // Order methods consistently
    const orderedMethods = useMemo(
        () =>
            PRICING_METHOD_ORDER.filter((m) =>
                methodPremiums.some((mp) => mp.method === m)
            ),
        [methodPremiums]
    )
    const methodMap = useMemo(() => {
        const map = new Map<PricingMethod, IUWMethodPremium>()
        for (const mp of methodPremiums) map.set(mp.method, mp)
        return map
    }, [methodPremiums])

    // Group commercial loadings by rateKey (4 groups: one per rate keyword)
    const commercialGroups = useMemo(() => {
        const groups = new Map<
            string,
            {
                rateKey: string
                label: string
                premiums: Map<PricingMethod, IUWLoadingItem>
            }
        >()
        for (const l of loadings) {
            if (l.category !== 'commercial' || !l.calcmethod) continue
            if (!PRICING_METHODS_SET.has(l.calcmethod)) continue
            const pm = l.calcmethod as PricingMethod
            let group = groups.get(l.rateKey)
            if (!group) {
                group = {
                    rateKey: l.rateKey,
                    label: l.label,
                    premiums: new Map(),
                }
                groups.set(l.rateKey, group)
            }
            // Prefer PORTFOLIOMETHOD's label (cleanest — "TPA", "Brokerage", etc.)
            if (l.calcmethod === 'PORTFOLIOMETHOD') group.label = l.label
            group.premiums.set(pm, l)
        }
        return [...groups.values()]
    }, [loadings])

    const handleDiscountChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const val = parseFloat(e.target.value)
            if (!isNaN(val)) onSetAddlDiscount(val)
        },
        [onSetAddlDiscount]
    )

    // Blending computations
    const weightSum = useMemo(
        () => Object.values(blending.weights).reduce((s, w) => s + w, 0),
        [blending.weights]
    )
    const isWeightValid = Math.abs(weightSum - 100) < 0.01
    const blendedExcl = useMemo(() => {
        if (!blending.isBlendingEnabled) return 0
        return methodPremiums.reduce(
            (sum, mp) =>
                sum +
                mp.premiumExclGST * ((blending.weights[mp.method] ?? 0) / 100),
            0
        )
    }, [blending, methodPremiums])

    if (orderedMethods.length === 0) return null

    return (
        <div className="space-y-4">
            {/* Method comparison table */}
            <div className="overflow-hidden rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                <table className="w-full">
                    <thead>
                        <tr className="text-xs font-semibold uppercase tracking-wider text-white bg-linear-to-r from-indigo-600 to-indigo-700 dark:from-indigo-700 dark:to-indigo-800">
                            <th className="py-2.5 px-4 text-left w-[26%]">
                                Method Premium
                            </th>
                            <th className="py-2.5 px-3 text-right w-[14%]">
                                Rate (%)
                            </th>
                            {orderedMethods.map((m) => {
                                const mp = methodMap.get(m)
                                return (
                                    <th
                                        key={m}
                                        className="py-2.5 px-3 text-right"
                                    >
                                        {mp?.label ?? m}
                                    </th>
                                )
                            })}
                        </tr>
                    </thead>
                    <tbody>
                        {/* Risk Base row */}
                        <tr className="border-b border-slate-100 dark:border-slate-700/50 bg-amber-50/30 dark:bg-amber-900/5">
                            <td className="py-2.5 px-4 text-sm font-medium text-slate-700 dark:text-slate-300">
                                Risk Base Premium
                            </td>
                            <td className="py-2.5 px-3" />
                            {orderedMethods.map((m) => {
                                const mp = methodMap.get(m)
                                if (!mp)
                                    return (
                                        <td key={m} className="py-2.5 px-3" />
                                    )
                                return (
                                    <td key={m} className="py-2.5 px-3">
                                        {mp.isRiskEditable ? (
                                            <PremiumInput
                                                value={mp.riskBase}
                                                originalValue={
                                                    mp.originalRiskBase
                                                }
                                                onChange={(val) =>
                                                    onUpdateMethodRiskBase(
                                                        m,
                                                        val
                                                    )
                                                }
                                            />
                                        ) : (
                                            <ReadOnlyPremium
                                                value={mp.riskBase}
                                            />
                                        )}
                                    </td>
                                )
                            })}
                        </tr>

                        {/* Commercial loading rows — grouped by rateKey */}
                        {commercialGroups.map((group) => {
                            const anyLoading = group.premiums
                                .values()
                                .next().value
                            if (!anyLoading) return null
                            return (
                                <tr
                                    key={group.rateKey}
                                    className="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50/50 dark:hover:bg-slate-700/20"
                                >
                                    <td className="py-2 px-4 text-xs text-slate-600 dark:text-slate-400 pl-6">
                                        {group.label}
                                    </td>
                                    <td className="py-2 px-3">
                                        <RateInput
                                            value={anyLoading.modifiedRate}
                                            originalValue={
                                                anyLoading.originalRate
                                            }
                                            onChange={(val) =>
                                                onUpdateRate(group.rateKey, val)
                                            }
                                        />
                                    </td>
                                    {orderedMethods.map((m) => {
                                        const item = group.premiums.get(m)
                                        if (!item) {
                                            return (
                                                <td
                                                    key={m}
                                                    className="py-2 px-3 text-xs text-slate-400 tabular-nums text-right"
                                                >
                                                    {'\u2014'}
                                                </td>
                                            )
                                        }
                                        return (
                                            <td key={m} className="py-2 px-3">
                                                <PremiumInput
                                                    value={item.modifiedPremium}
                                                    originalValue={
                                                        item.originalPremium
                                                    }
                                                    onChange={(val) =>
                                                        onUpdateLoadingPremium(
                                                            item.premiumKeyword,
                                                            val
                                                        )
                                                    }
                                                />
                                            </td>
                                        )
                                    })}
                                </tr>
                            )
                        })}

                        {/* Method Premium row (editable) */}
                        <tr className="border-b border-slate-100 dark:border-slate-700/50 bg-indigo-50/40 dark:bg-indigo-900/10">
                            <td className="py-2.5 px-4 text-sm font-semibold text-indigo-700 dark:text-indigo-400">
                                Method Premium (excl. GST)
                            </td>
                            <td className="py-2.5 px-3" />
                            {orderedMethods.map((m) => {
                                const mp = methodMap.get(m)
                                if (!mp)
                                    return (
                                        <td key={m} className="py-2.5 px-3" />
                                    )
                                return (
                                    <td key={m} className="py-2.5 px-3">
                                        {mp.isEditable ? (
                                            <PremiumInput
                                                value={mp.premiumExclGST}
                                                originalValue={
                                                    mp.originalPremiumExclGST
                                                }
                                                onChange={(val) =>
                                                    onUpdateMethodPremium(
                                                        m,
                                                        val
                                                    )
                                                }
                                            />
                                        ) : (
                                            <ReadOnlyPremium
                                                value={mp.premiumExclGST}
                                            />
                                        )}
                                    </td>
                                )
                            })}
                        </tr>

                        {/* Per Life Cost row */}
                        <tr className="border-b border-slate-100 dark:border-slate-700/50">
                            <td className="py-2 px-4 text-xs text-slate-500 dark:text-slate-400">
                                Per Life Cost
                            </td>
                            <td className="py-2 px-3" />
                            {orderedMethods.map((m) => {
                                const mp = methodMap.get(m)
                                const perLife =
                                    mp && totalLives > 0
                                        ? mp.premiumExclGST / totalLives
                                        : 0
                                return (
                                    <td
                                        key={m}
                                        className="py-2 px-3 text-xs text-slate-600 dark:text-slate-400 tabular-nums text-right"
                                    >
                                        {perLife > 0
                                            ? formatCurrency(perLife)
                                            : '\u2014'}
                                    </td>
                                )
                            })}
                        </tr>
                    </tbody>
                </table>
            </div>

            {/* Blending section — distinct violet box */}
            <div className="rounded-xl border-2 border-violet-200 dark:border-violet-800/60 bg-violet-50/30 dark:bg-violet-900/10 p-4 space-y-4">
                <Switch
                    checked={blending.isBlendingEnabled}
                    onChange={onToggleBlending}
                    label="Blending"
                    size="sm"
                />

                {blending.isBlendingEnabled && (
                    <div className="space-y-3">
                        {/* Blending weights */}
                        <div className="overflow-hidden rounded-lg border border-violet-200/60 dark:border-violet-700/60">
                            <table className="w-full">
                                <thead>
                                    <tr className="text-[10px] font-semibold uppercase tracking-wider text-violet-700 dark:text-violet-400 bg-violet-100/50 dark:bg-violet-900/20">
                                        <th className="py-2 px-4 text-left">
                                            Method
                                        </th>
                                        <th className="py-2 px-3 text-right">
                                            Weight
                                        </th>
                                        <th className="py-2 px-3 text-right">
                                            Contribution
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {orderedMethods.map((m) => {
                                        const weight = blending.weights[m] ?? 0
                                        const mp = methodMap.get(m)
                                        const contribution =
                                            (mp?.premiumExclGST ?? 0) *
                                            (weight / 100)
                                        return (
                                            <tr
                                                key={m}
                                                className="border-b border-violet-100 dark:border-violet-800/30 last:border-0"
                                            >
                                                <td className="py-2 px-4 text-xs text-slate-700 dark:text-slate-300 font-medium">
                                                    {mp?.label ?? m}
                                                </td>
                                                <td className="py-2 px-3 text-right">
                                                    <div className="flex items-center justify-end gap-0.5">
                                                        <input
                                                            type="number"
                                                            min={0}
                                                            max={100}
                                                            step={5}
                                                            disabled={
                                                                !mp?.isAvailable
                                                            }
                                                            value={weight}
                                                            onChange={(e) => {
                                                                const val =
                                                                    parseFloat(
                                                                        e.target
                                                                            .value
                                                                    )
                                                                if (
                                                                    !isNaN(
                                                                        val
                                                                    ) &&
                                                                    val >= 0 &&
                                                                    val <= 100
                                                                )
                                                                    onUpdateWeight(
                                                                        m,
                                                                        val
                                                                    )
                                                            }}
                                                            className={clsx(
                                                                'w-16 px-1.5 py-0.5 text-xs text-right rounded-lg border transition-all tabular-nums',
                                                                !mp?.isAvailable
                                                                    ? 'bg-slate-100 text-slate-400 border-slate-200 dark:bg-slate-700 dark:text-slate-500 dark:border-slate-600 cursor-not-allowed'
                                                                    : 'border-violet-300 bg-white text-violet-700 dark:border-violet-600 dark:bg-slate-800 dark:text-violet-300 focus:outline-hidden focus:ring-2 focus:ring-violet-500/30'
                                                            )}
                                                        />
                                                        <span className="text-[10px] text-slate-400">
                                                            %
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="py-2 px-3 text-right text-[10px] text-slate-400 tabular-nums">
                                                    {formatCurrency(
                                                        contribution
                                                    )}
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Weight validation warning */}
                        {!isWeightValid && (
                            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200/60 dark:bg-amber-900/20 dark:border-amber-700/60">
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                                <span className="text-xs text-amber-700 dark:text-amber-300">
                                    Weights must sum to 100% (currently{' '}
                                    {weightSum.toFixed(0)}%)
                                </span>
                            </div>
                        )}

                        {/* Blended Premium total */}
                        <div className="flex items-center justify-between px-4 py-2.5 rounded-lg bg-violet-100/50 dark:bg-violet-900/20">
                            <span className="text-sm font-bold text-violet-700 dark:text-violet-400">
                                Blended Premium (excl. GST)
                            </span>
                            <div className="flex items-center gap-3">
                                <span
                                    className={clsx(
                                        'text-xs font-semibold',
                                        isWeightValid
                                            ? 'text-emerald-600 dark:text-emerald-400'
                                            : 'text-red-600 dark:text-red-400'
                                    )}
                                >
                                    {weightSum.toFixed(0)}%
                                </span>
                                <span className="text-sm font-bold text-violet-700 dark:text-violet-400 tabular-nums">
                                    {formatCurrency(blendedExcl)}
                                </span>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Additional Discount */}
            <div className="flex items-center justify-between px-4 py-2.5 rounded-lg border border-slate-200/60 dark:border-slate-700/60 bg-white dark:bg-slate-800">
                <span className="text-sm text-slate-700 dark:text-slate-300">
                    Additional Discount (%)
                </span>
                <div className="flex items-center gap-0.5">
                    <input
                        type="number"
                        step="0.5"
                        min={0}
                        max={100}
                        value={addlDiscount}
                        onChange={handleDiscountChange}
                        className={clsx(
                            'w-24 px-2 py-1 text-xs text-right rounded-lg border transition-all tabular-nums',
                            addlDiscount !== 0
                                ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-500 dark:bg-amber-900/20 dark:text-amber-300 ring-1 ring-amber-400/30'
                                : 'border-slate-200 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300',
                            'focus:outline-hidden focus:ring-2 focus:ring-primary-500/30'
                        )}
                    />
                    <span className="text-[10px] text-slate-400">%</span>
                </div>
            </div>

            {/* Final Premium — highlighted box */}
            <div className="rounded-xl bg-linear-to-r from-primary-50 to-primary-100/50 dark:from-primary-900/20 dark:to-primary-800/10 p-4 flex items-center justify-between">
                <span className="text-sm font-bold text-primary-700 dark:text-primary-400">
                    Final Premium (excl. GST)
                </span>
                <span className="text-lg font-bold text-primary-700 dark:text-primary-400 tabular-nums">
                    {formatCurrency(portfolioPremExclGST)}
                </span>
            </div>
        </div>
    )
}

// =============================================================================
// Main Component
// =============================================================================

export const UWPricingRateSheet: React.FC<UWPricingRateSheetProps> = ({
    methodPremiums,
    totalLives,
    activeCalcMethod,
    relationshipPremiums,
    relationshipAgeBands,
    loadings,
    onUpdateRate,
    onUpdateLoadingPremium,
    onResetLoading,
    coverRateGroups,
    onUpdateCoverRate,
    onResetCoverRate,
    onUpdateCoverPremium,
    onUpdateDimensionalPremium,
    premiumPipeline,
    blending,
    onUpdateWeight,
    onToggleBlending,
    onUpdateMethodPremium,
    onUpdateMethodRiskBase,
    addlDiscount,
    onSetAddlDiscount,
    portfolioPremExclGST,
}) => {
    const [isRelationshipDrawerOpen, setIsRelationshipDrawerOpen] =
        useState(false)
    // Build sections from data
    const { coverRows, riskLoadings } = useMemo(() => {
        const covers = coverRateGroups.filter((g) => g.isEnabled)
        const risk = loadings.filter((l) => l.category === 'risk')
        return { coverRows: covers, riskLoadings: risk }
    }, [coverRateGroups, loadings])

    // Pipeline step lookup
    const pipelineMap = useMemo(() => {
        const map = new Map<string, IUWPremiumPipelineStep>()
        for (const step of premiumPipeline) map.set(step.keyword, step)
        return map
    }, [premiumPipeline])

    // Common loadings (no calcmethod = shared across methods)
    const commonLoadings = useMemo(
        () =>
            loadings.filter(
                (l) =>
                    !l.calcmethod &&
                    l.category !== 'cover' &&
                    l.category !== 'risk' &&
                    l.category !== 'commercial'
            ),
        [loadings]
    )

    // ── Download / Upload state ──
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [isExporting, setIsExporting] = useState(false)
    const [isImporting, setIsImporting] = useState(false)

    const handleDownload = useCallback(async () => {
        setIsExporting(true)
        try {
            const blob = await generateRateSheetExcel({
                coverRateGroups,
                loadings,
                methodPremiums,
                blending,
                premiumPipeline,
            })
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = 'UW_Rate_Sheet.xlsx'
            document.body.appendChild(a)
            a.click()
            document.body.removeChild(a)
            URL.revokeObjectURL(url)
            toast.success('Rate sheet downloaded')
        } catch (err) {
            logger.error('RateSheet', 'Download failed', err)
            toast.error('Failed to download rate sheet')
        } finally {
            setIsExporting(false)
        }
    }, [coverRateGroups, loadings, methodPremiums, blending, premiumPipeline])

    const applyChanges = useCallback(
        (changes: IRateSheetChanges) => {
            let count = 0
            for (const c of changes.coverRateChanges) {
                onUpdateCoverRate(c.compositeKey, c.newValue)
                count++
            }
            for (const c of changes.coverPremiumChanges) {
                onUpdateCoverPremium(c.coverCode, c.premKeyword, c.newPremium)
                count++
            }
            for (const c of changes.loadingRateChanges) {
                onUpdateRate(c.rateKey, c.newRate)
                count++
            }
            for (const c of changes.loadingPremiumChanges) {
                onUpdateLoadingPremium(c.premKeyword, c.newPremium)
                count++
            }
            for (const c of changes.blendingWeightChanges) {
                onUpdateWeight(c.method, c.weight)
                count++
            }
            for (const c of changes.methodPremiumChanges) {
                onUpdateMethodPremium(c.method, c.newPremium)
                count++
            }
            for (const c of changes.methodRiskBaseChanges) {
                onUpdateMethodRiskBase(c.method, c.newValue)
                count++
            }
            return count
        },
        [
            onUpdateCoverRate,
            onUpdateCoverPremium,
            onUpdateRate,
            onUpdateLoadingPremium,
            onUpdateWeight,
            onUpdateMethodPremium,
            onUpdateMethodRiskBase,
        ]
    )

    const handleUpload = useCallback(
        async (e: React.ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0]
            if (!file) return
            // Reset input so the same file can be re-uploaded
            e.target.value = ''

            setIsImporting(true)
            try {
                const changes = await parseRateSheetExcel(file, {
                    coverRateGroups,
                    loadings,
                    blending,
                    methodPremiums,
                })
                const totalChanges =
                    changes.coverRateChanges.length +
                    changes.loadingRateChanges.length +
                    changes.loadingPremiumChanges.length +
                    changes.coverPremiumChanges.length +
                    changes.blendingWeightChanges.length +
                    changes.methodPremiumChanges.length +
                    changes.methodRiskBaseChanges.length

                if (totalChanges === 0) {
                    toast.warning('No changes detected in uploaded file')
                    return
                }

                const applied = applyChanges(changes)
                toast.success(
                    `Applied ${applied} rate change(s) from uploaded file`
                )
            } catch (err) {
                logger.error('RateSheet', 'Upload failed', err)
                toast.error(
                    err instanceof Error
                        ? err.message
                        : 'Failed to parse uploaded file'
                )
            } finally {
                setIsImporting(false)
            }
        },
        [coverRateGroups, loadings, blending, methodPremiums, applyChanges]
    )

    return (
        <>
            <div className="space-y-6">
                {/* ── Card 1: Pricing Methods Overview ── */}
                <SectionCard
                    icon={DollarSign}
                    title="Pricing Methods"
                    variant="primary"
                    size="sm"
                    showCounter={false}
                    headerAction={
                        <div className="flex items-center gap-2">
                            <Button
                                variant="ghost"
                                size="xs"
                                icon={<FileDown className="w-3.5 h-3.5" />}
                                loading={isExporting}
                                onClick={handleDownload}
                            >
                                Download
                            </Button>
                            <Button
                                variant="ghost"
                                size="xs"
                                icon={<FileUp className="w-3.5 h-3.5" />}
                                loading={isImporting}
                                onClick={() => fileInputRef.current?.click()}
                            >
                                Upload
                            </Button>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".xlsx,.xls"
                                className="hidden"
                                onChange={handleUpload}
                            />
                        </div>
                    }
                >
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        {methodPremiums.map((method) => (
                            <MethodCard
                                key={method.method}
                                method={method}
                                isActive={method.method === activeCalcMethod}
                                totalLives={totalLives}
                            />
                        ))}
                    </div>
                    {relationshipPremiums.length > 0 && (
                        <button
                            type="button"
                            onClick={() => setIsRelationshipDrawerOpen(true)}
                            className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-violet-600 dark:text-violet-400 hover:text-violet-700 dark:hover:text-violet-300 transition-colors"
                        >
                            <Users className="w-3.5 h-3.5" />
                            View Relationship Breakdown
                        </button>
                    )}
                </SectionCard>

                {/* ── Card 2: Premium Build-Up ── */}
                <SectionCard
                    icon={BarChart3}
                    title="Premium Build-Up"
                    variant="emerald"
                    size="sm"
                    showCounter={false}
                >
                    <div className="overflow-hidden rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                        <table className="w-full">
                            <thead>
                                <tr className="text-xs font-semibold uppercase tracking-wider text-white bg-linear-to-r from-primary-600 to-primary-700 dark:from-primary-700 dark:to-primary-800">
                                    <th className="py-2.5 px-4 text-left w-[40%]">
                                        Name
                                    </th>
                                    <th className="py-2.5 px-4 text-right w-[25%]">
                                        Rate
                                    </th>
                                    <th className="py-2.5 px-4 text-right w-[25%]">
                                        Premium
                                    </th>
                                    <th className="py-2.5 px-4 w-[10%]" />
                                </tr>
                            </thead>
                            <tbody>
                                {/* ── BASE PREMIUM (pipeline) ── */}
                                {pipelineMap.has('BASIC_PREM') && (
                                    <PipelineStepRow
                                        step={pipelineMap.get('BASIC_PREM')!}
                                    />
                                )}

                                {/* ── COVER RATES & PREMIUMS ── */}
                                {coverRows.length > 0 && (
                                    <>
                                        <SectionHeader
                                            title="Cover Rates & Premiums"
                                            colorClass="bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400 border-b border-blue-100 dark:border-blue-800/30"
                                            accentColor="border-l-blue-500"
                                            icon={
                                                <Shield className="w-3.5 h-3.5" />
                                            }
                                        />
                                        {coverRows.map((group) =>
                                            group.rateShape ===
                                            'dimensional' ? (
                                                <ExpandableRow
                                                    key={group.coverCode}
                                                    group={group}
                                                    onUpdateCoverRate={
                                                        onUpdateCoverRate
                                                    }
                                                    onResetCoverRate={
                                                        onResetCoverRate
                                                    }
                                                    onUpdateCoverPremium={
                                                        onUpdateCoverPremium
                                                    }
                                                    onUpdateDimensionalPremium={
                                                        onUpdateDimensionalPremium
                                                    }
                                                />
                                            ) : (
                                                <ScalarCoverRow
                                                    key={group.coverCode}
                                                    group={group}
                                                    onUpdateCoverRate={
                                                        onUpdateCoverRate
                                                    }
                                                    onResetCoverRate={
                                                        onResetCoverRate
                                                    }
                                                    onUpdateCoverPremium={
                                                        onUpdateCoverPremium
                                                    }
                                                />
                                            )
                                        )}
                                    </>
                                )}

                                {/* ── SUB-TOTAL EXCL. MATERNITY (pipeline, conditional) ── */}
                                {pipelineMap.has(
                                    'TOTAL_PREM_EXCL_MATERNITY'
                                ) && (
                                    <PipelineStepRow
                                        step={
                                            pipelineMap.get(
                                                'TOTAL_PREM_EXCL_MATERNITY'
                                            )!
                                        }
                                    />
                                )}

                                {/* ── RISK LOADINGS ── */}
                                {riskLoadings.length > 0 && (
                                    <>
                                        <SectionHeader
                                            title="Risk Loadings"
                                            colorClass="bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400 border-b border-amber-100 dark:border-amber-800/30"
                                            accentColor="border-l-amber-500"
                                            icon={
                                                <AlertTriangle className="w-3.5 h-3.5" />
                                            }
                                        />
                                        {riskLoadings.map((loading) => {
                                            const isModified =
                                                loading.modifiedRate !==
                                                    loading.originalRate ||
                                                loading.modifiedPremium !==
                                                    loading.originalPremium
                                            return (
                                                <DataRow
                                                    key={loading.rateKey}
                                                    label={loading.label}
                                                    rate={loading.modifiedRate}
                                                    originalRate={
                                                        loading.originalRate
                                                    }
                                                    premium={
                                                        loading.modifiedPremium
                                                    }
                                                    originalPremium={
                                                        loading.originalPremium
                                                    }
                                                    onRateChange={(val) =>
                                                        onUpdateRate(
                                                            loading.rateKey,
                                                            val
                                                        )
                                                    }
                                                    onPremiumChange={(val) =>
                                                        onUpdateLoadingPremium(
                                                            loading.premiumKeyword,
                                                            val
                                                        )
                                                    }
                                                    onReset={() =>
                                                        onResetLoading(
                                                            loading.rateKey
                                                        )
                                                    }
                                                    isModified={isModified}
                                                />
                                            )
                                        })}
                                    </>
                                )}

                                {/* ── OTHER LOADINGS (no specific calcmethod) ── */}
                                {commonLoadings.length > 0 && (
                                    <>
                                        <SectionHeader
                                            title="Other Loadings"
                                            colorClass="bg-slate-100 text-slate-600 dark:bg-slate-700/40 dark:text-slate-400 border-b border-slate-200 dark:border-slate-600/30"
                                            accentColor="border-l-slate-400"
                                            icon={
                                                <Layers className="w-3.5 h-3.5" />
                                            }
                                        />
                                        {commonLoadings.map((loading) => {
                                            const isModified =
                                                loading.modifiedRate !==
                                                    loading.originalRate ||
                                                loading.modifiedPremium !==
                                                    loading.originalPremium
                                            return (
                                                <DataRow
                                                    key={loading.rateKey}
                                                    label={loading.label}
                                                    rate={loading.modifiedRate}
                                                    originalRate={
                                                        loading.originalRate
                                                    }
                                                    premium={
                                                        loading.modifiedPremium
                                                    }
                                                    originalPremium={
                                                        loading.originalPremium
                                                    }
                                                    onRateChange={(val) =>
                                                        onUpdateRate(
                                                            loading.rateKey,
                                                            val
                                                        )
                                                    }
                                                    onPremiumChange={(val) =>
                                                        onUpdateLoadingPremium(
                                                            loading.premiumKeyword,
                                                            val
                                                        )
                                                    }
                                                    onReset={() =>
                                                        onResetLoading(
                                                            loading.rateKey
                                                        )
                                                    }
                                                    isModified={isModified}
                                                />
                                            )
                                        })}
                                    </>
                                )}

                                {/* ── PIPELINE SUBTOTALS (Risk Premium → Risk Adj) ── */}
                                {pipelineMap.has('RISK_PREM') && (
                                    <PipelineStepRow
                                        step={pipelineMap.get('RISK_PREM')!}
                                    />
                                )}
                            </tbody>
                        </table>
                    </div>
                </SectionCard>

                {/* ── Card 3: Method Comparison & Blending ── */}
                <SectionCard
                    icon={Scale}
                    title="Method Comparison & Blending"
                    variant="purple"
                    size="sm"
                    showCounter={false}
                >
                    <MethodComparisonMatrix
                        methodPremiums={methodPremiums}
                        loadings={loadings}
                        blending={blending}
                        totalLives={totalLives}
                        addlDiscount={addlDiscount}
                        portfolioPremExclGST={portfolioPremExclGST}
                        onUpdateMethodPremium={onUpdateMethodPremium}
                        onUpdateMethodRiskBase={onUpdateMethodRiskBase}
                        onSetAddlDiscount={onSetAddlDiscount}
                        onUpdateRate={onUpdateRate}
                        onUpdateLoadingPremium={onUpdateLoadingPremium}
                        onUpdateWeight={onUpdateWeight}
                        onToggleBlending={onToggleBlending}
                    />
                </SectionCard>
            </div>

            {/* ── Relationship Breakdown Drawer ── */}
            <InformationSidebar
                isOpen={isRelationshipDrawerOpen}
                onClose={() => setIsRelationshipDrawerOpen(false)}
                title="Relationship Premium Breakdown"
                size="lg"
            >
                <RelationshipBreakdownContent
                    premiums={relationshipPremiums}
                    ageBands={relationshipAgeBands}
                />
            </InformationSidebar>
        </>
    )
}
