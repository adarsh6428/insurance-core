import React, { useState, useMemo, useCallback } from 'react'
import clsx from 'clsx'
import {
    TableProperties,
    Save,
    RefreshCw,
    ChevronDown,
    ChevronRight,
    AlertTriangle,
    Loader2,
    Wrench,
    X,
} from 'lucide-react'

import { formatCurrency } from '@/constants/currency'
import { Button } from '@/components/ui/Button'
import { SectionLoader } from '@/components/ui/loading'
import { SectionCard } from '@/components/ui/SectionCard'
import { useUWRateTableData } from '../hooks/useUWRateTableData'
import type { IParsedRateEntry } from '../hooks/useUWRateTableData'

// =============================================================================
// Types
// =============================================================================

interface UWRatesTabProps {
    quotationId: string
    basisOfRating?: string
}

// =============================================================================
// Constants
// =============================================================================

const BASIS_OF_RATING_OPTIONS = [
    { value: 'SIAGEBAND_PERLIFE', label: 'SI Age Band \u2014 Per Life' },
    { value: 'SIAGEBAND_PERFAMILY', label: 'SI Age Band \u2014 Per Family' },
    { value: 'FLAT_PERLIFE', label: 'Flat \u2014 Per Life' },
    { value: 'FLAT_PERFAMILY', label: 'Flat \u2014 Per Family' },
    { value: 'FLAT_SIWISE_PERLIFE', label: 'Flat SI-wise \u2014 Per Life' },
    { value: 'FLAT_SIWISE_PERFAMILY', label: 'Flat SI-wise \u2014 Per Family' },
    { value: 'PERLAKH_PERFAMILY', label: 'Per Lakh \u2014 Per Family' },
    { value: 'PERMILLE_PERFAMILY', label: 'Per Mille \u2014 Per Family' },
    {
        value: 'PERLAKH_PERFAMILY_HIGHESTAGE',
        label: 'Per Lakh \u2014 Per Family (Highest Age)',
    },
    {
        value: 'PERMILLE_PERFAMILY_HIGHESTAGE',
        label: 'Per Mille \u2014 Per Family (Highest Age)',
    },
]

// =============================================================================
// Sub-components
// =============================================================================

/** Renders SIAGEBAND_PERLIFE / SIAGEBAND_PERFAMILY as a pivot table */
const RateMatrixTable: React.FC<{
    entry: IParsedRateEntry
    onUpdateCell: (
        entryIndex: number,
        cellIndex: number,
        field: string,
        newValue: number
    ) => void
}> = ({ entry, onUpdateCell }) => {
    const [isExpanded, setIsExpanded] = useState(true)

    if (entry.parsed.shape !== 'siAgeBand') return null
    const { rows } = entry.parsed
    const entryIndex = entry._localIndex

    // Build pivot: unique SI levels as columns, age bands as rows
    const siLevels = useMemo(() => {
        const set = new Set<number>()
        for (const r of rows) set.add(r.si)
        return [...set].sort((a, b) => a - b)
    }, [rows])

    const ageBands = useMemo(() => {
        const map = new Map<string, { fromage: number; toage: number }>()
        for (const r of rows) {
            const key = `${r.fromage}-${r.toage}`
            if (!map.has(key))
                map.set(key, { fromage: r.fromage, toage: r.toage })
        }
        return [...map.values()].sort((a, b) => a.fromage - b.fromage)
    }, [rows])

    // Lookup: "fromage-toage-si" → row index in the flat array
    const cellIndex = useMemo(() => {
        const m = new Map<string, number>()
        rows.forEach((r, idx) => m.set(`${r.fromage}-${r.toage}-${r.si}`, idx))
        return m
    }, [rows])

    const handleRateChange = useCallback(
        (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
            const val = parseFloat(e.target.value)
            if (!isNaN(val)) onUpdateCell(entryIndex, idx, 'rate', val)
        },
        [entryIndex, onUpdateCell]
    )

    return (
        <div className="space-y-2">
            <button
                type="button"
                onClick={() => setIsExpanded((p) => !p)}
                className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
            >
                {isExpanded ? (
                    <ChevronDown className="w-4 h-4" />
                ) : (
                    <ChevronRight className="w-4 h-4" />
                )}
                <span>{entry.raw.basisofrating}</span>
                <span className="text-xs text-slate-400 font-normal">
                    ({ageBands.length} age bands x {siLevels.length} SI levels)
                </span>
                {entry.isModified && (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                        modified
                    </span>
                )}
            </button>

            {isExpanded && (
                <div className="overflow-x-auto rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                    <table className="w-full min-w-[500px]">
                        <thead>
                            <tr className="text-[10px] font-semibold uppercase tracking-wider text-white bg-gradient-to-r from-primary-600 to-primary-700 dark:from-primary-700 dark:to-primary-800">
                                <th className="py-2.5 px-3 text-left sticky left-0 bg-primary-600 dark:bg-primary-700 z-10">
                                    Age Band
                                </th>
                                {siLevels.map((si) => (
                                    <th
                                        key={si}
                                        className="py-2.5 px-3 text-center whitespace-nowrap"
                                    >
                                        SI {formatCurrency(si)}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {ageBands.map((band) => (
                                <tr
                                    key={`${band.fromage}-${band.toage}`}
                                    className="border-b border-slate-100 dark:border-slate-700/50 last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-700/20"
                                >
                                    <td className="py-2 px-3 text-xs font-medium text-slate-700 dark:text-slate-300 sticky left-0 bg-white dark:bg-slate-800 z-10 tabular-nums">
                                        {band.fromage} &ndash; {band.toage}
                                    </td>
                                    {siLevels.map((si) => {
                                        const idx = cellIndex.get(
                                            `${band.fromage}-${band.toage}-${si}`
                                        )
                                        if (idx === undefined) {
                                            return (
                                                <td
                                                    key={si}
                                                    className="py-2 px-3 text-center text-xs text-slate-300 dark:text-slate-600"
                                                >
                                                    &mdash;
                                                </td>
                                            )
                                        }
                                        const row = rows[idx]
                                        return (
                                            <td
                                                key={si}
                                                className="py-2 px-3 text-center"
                                            >
                                                <div className="flex flex-col items-center gap-0.5">
                                                    <input
                                                        type="number"
                                                        step="0.01"
                                                        value={row.rate}
                                                        onChange={(e) =>
                                                            handleRateChange(
                                                                idx,
                                                                e
                                                            )
                                                        }
                                                        className={clsx(
                                                            'w-20 px-1.5 py-1 text-[11px] text-right rounded-lg border transition-all tabular-nums',
                                                            'border-slate-200 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300',
                                                            'focus:outline-none focus:ring-2 focus:ring-primary-500/30'
                                                        )}
                                                    />
                                                    <span className="text-[9px] text-slate-400 tabular-nums">
                                                        {row.count}L &middot;{' '}
                                                        {formatCurrency(
                                                            row.premium
                                                        )}
                                                    </span>
                                                </div>
                                            </td>
                                        )
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}

/** Renders a single scalar cover-specific rate row */
const ScalarRateRow: React.FC<{
    entry: IParsedRateEntry
    onUpdateScalar: (entryIndex: number, newValue: string) => void
}> = ({ entry, onUpdateScalar }) => {
    if (entry.parsed.shape !== 'scalar') return null
    const entryIndex = entry._localIndex

    const handleChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            onUpdateScalar(entryIndex, e.target.value)
        },
        [entryIndex, onUpdateScalar]
    )

    return (
        <tr className="border-b border-slate-100 dark:border-slate-700/50 last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-700/20 transition-colors">
            <td className="py-3 px-4 text-sm text-slate-700 dark:text-slate-300 font-medium">
                {entry.raw.covercode}
            </td>
            <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400">
                {entry.raw.basisofrating}
            </td>
            <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400">
                {entry.raw.rateunit}
            </td>
            <td className="py-3 px-4">
                <input
                    type="number"
                    step="0.01"
                    value={entry.parsed.value}
                    onChange={handleChange}
                    className={clsx(
                        'w-24 px-2 py-1.5 text-xs text-right rounded-lg border transition-all tabular-nums',
                        entry.isModified
                            ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-500 dark:bg-amber-900/20 dark:text-amber-300 ring-1 ring-amber-400/30'
                            : 'border-slate-200 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300',
                        'focus:outline-none focus:ring-2 focus:ring-primary-500/30'
                    )}
                />
            </td>
            <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400">
                {entry.raw.baseorincrement}
            </td>
        </tr>
    )
}

/** Renders flatamt tiered rate rows */
const TieredRateSection: React.FC<{
    entry: IParsedRateEntry
    onUpdateCell: (
        entryIndex: number,
        cellIndex: number,
        field: string,
        newValue: number
    ) => void
}> = ({ entry, onUpdateCell }) => {
    if (entry.parsed.shape !== 'flatAmt') return null
    const { rows } = entry.parsed
    const entryIndex = entry._localIndex

    return (
        <>
            <tr className="bg-slate-50/80 dark:bg-slate-800/50">
                <td
                    colSpan={5}
                    className="py-2 px-4 text-xs font-semibold text-slate-600 dark:text-slate-400"
                >
                    {entry.raw.covercode} — {entry.raw.basisofrating} (tiered)
                    {entry.isModified && (
                        <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                            modified
                        </span>
                    )}
                </td>
            </tr>
            {rows.map((tier, idx) => (
                <tr
                    key={`${entryIndex}-tier-${idx}`}
                    className="border-b border-slate-100 dark:border-slate-700/50 last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-700/20"
                >
                    <td className="py-2 px-4 pl-8 text-xs text-slate-500 dark:text-slate-400">
                        {tier.isbase ? 'Base' : 'Increment'}
                    </td>
                    <td className="py-2 px-4 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {formatCurrency(tier.limitamount)}
                    </td>
                    <td className="py-2 px-4" />
                    <td className="py-2 px-4">
                        <input
                            type="number"
                            step="0.01"
                            value={tier.differentialpremium}
                            onChange={(e) => {
                                const val = parseFloat(e.target.value)
                                if (!isNaN(val))
                                    onUpdateCell(
                                        entryIndex,
                                        idx,
                                        'differentialpremium',
                                        val
                                    )
                            }}
                            className={clsx(
                                'w-24 px-2 py-1 text-xs text-right rounded-lg border transition-all tabular-nums',
                                'border-slate-200 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300',
                                'focus:outline-none focus:ring-2 focus:ring-primary-500/30'
                            )}
                        />
                    </td>
                    <td />
                </tr>
            ))}
        </>
    )
}

/** Renders FLAT_PERLIFE overall rate */
const FlatPerLifeCard: React.FC<{
    entry: IParsedRateEntry
    onUpdateCell: (
        entryIndex: number,
        cellIndex: number,
        field: string,
        newValue: number
    ) => void
}> = ({ entry, onUpdateCell }) => {
    if (entry.parsed.shape !== 'flatPerLife') return null
    const { rows } = entry.parsed
    const entryIndex = entry._localIndex

    return (
        <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                <span>{entry.raw.basisofrating}</span>
                {entry.isModified && (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                        modified
                    </span>
                )}
            </div>
            <div className="overflow-hidden rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                <table className="w-full">
                    <thead>
                        <tr className="text-[10px] font-semibold uppercase tracking-wider text-white bg-gradient-to-r from-primary-600 to-primary-700 dark:from-primary-700 dark:to-primary-800">
                            <th className="py-2 px-4 text-left">Rate</th>
                            <th className="py-2 px-4 text-center">Count</th>
                            <th className="py-2 px-4 text-right">Premium</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row, idx) => (
                            <tr
                                key={`flat-${entryIndex}-${idx}`}
                                className="border-b border-slate-100 dark:border-slate-700/50 last:border-0"
                            >
                                <td className="py-3 px-4">
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={row.rate}
                                        onChange={(e) => {
                                            const val = parseFloat(
                                                e.target.value
                                            )
                                            if (!isNaN(val))
                                                onUpdateCell(
                                                    entryIndex,
                                                    idx,
                                                    'rate',
                                                    val
                                                )
                                        }}
                                        className="w-24 px-2 py-1.5 text-xs text-right rounded-lg border border-slate-200 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-primary-500/30 tabular-nums"
                                    />
                                </td>
                                <td className="py-3 px-4 text-center text-sm text-slate-600 dark:text-slate-400 tabular-nums">
                                    {row.count}
                                </td>
                                <td className="py-3 px-4 text-right text-sm font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                                    {formatCurrency(row.premium)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

/** Generate rates empty-state panel */
const GenerateRatesPanel: React.FC<{
    defaultBasis?: string
    isGenerating: boolean
    onGenerate: (basisofrating: string) => Promise<void>
}> = ({ defaultBasis, isGenerating, onGenerate }) => {
    const [selectedBasis, setSelectedBasis] = useState(() =>
        defaultBasis &&
        BASIS_OF_RATING_OPTIONS.some((o) => o.value === defaultBasis)
            ? defaultBasis
            : BASIS_OF_RATING_OPTIONS[0].value
    )

    const handleGenerate = useCallback(() => {
        onGenerate(selectedBasis)
    }, [selectedBasis, onGenerate])

    return (
        <SectionCard icon={Wrench} title="Generate Endorsement Rates">
            <div className="flex flex-col items-center justify-center py-10 gap-5">
                <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center">
                    <TableProperties className="w-6 h-6 text-indigo-500 dark:text-indigo-400" />
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 text-center max-w-md">
                    No saved rates found. Select a basis of rating and generate
                    rates from the premium calculation output.
                </p>

                <div className="flex flex-col sm:flex-row items-center gap-3 w-full max-w-md">
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        Basis of Rating
                    </label>
                    <select
                        value={selectedBasis}
                        onChange={(e) => setSelectedBasis(e.target.value)}
                        disabled={isGenerating}
                        className={clsx(
                            'flex-1 w-full sm:w-auto px-3 py-2 text-sm rounded-lg border transition-colors',
                            'border-slate-200 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300',
                            'focus:outline-none focus:ring-2 focus:ring-primary-500/30',
                            isGenerating && 'opacity-60 cursor-not-allowed'
                        )}
                    >
                        {BASIS_OF_RATING_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>

                <Button
                    variant="primary"
                    size="sm"
                    onClick={handleGenerate}
                    disabled={isGenerating}
                    loading={isGenerating}
                    icon={
                        isGenerating ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : undefined
                    }
                >
                    {isGenerating ? 'Generating...' : 'Generate Rates'}
                </Button>
            </div>
        </SectionCard>
    )
}

// =============================================================================
// Main Component
// =============================================================================

export const UWRatesTab: React.FC<UWRatesTabProps> = ({
    quotationId,
    basisOfRating,
}) => {
    const {
        overallRates,
        coverSpecificRates,
        isLoading,
        isGenerating,
        error,
        isEmpty,
        isGenerated,
        isDirty,
        isSaving,
        updateScalarRate,
        updateMatrixCell,
        generateRates,
        save,
        refresh,
    } = useUWRateTableData(quotationId)

    // Separate cover-specific entries by shape for rendering
    const { scalarEntries, tieredEntries } = useMemo(() => {
        const scalar: typeof coverSpecificRates = []
        const tiered: typeof coverSpecificRates = []
        for (const e of coverSpecificRates) {
            if (e.parsed.shape === 'flatAmt') tiered.push(e)
            else scalar.push(e)
        }
        return { scalarEntries: scalar, tieredEntries: tiered }
    }, [coverSpecificRates])

    if (isLoading) {
        return <SectionLoader size="md" padding="lg" />
    }

    if (error) {
        return (
            <SectionCard icon={AlertTriangle} title="Error Loading Rates">
                <p className="text-sm text-red-600 dark:text-red-400">
                    {error}
                </p>
                <Button
                    variant="outline"
                    size="sm"
                    icon={<RefreshCw />}
                    onClick={refresh}
                    className="mt-3"
                >
                    Retry
                </Button>
            </SectionCard>
        )
    }

    // Empty state — show generate UI
    if (isEmpty) {
        return (
            <GenerateRatesPanel
                defaultBasis={basisOfRating}
                isGenerating={isGenerating}
                onGenerate={generateRates}
            />
        )
    }

    return (
        <div className="space-y-6">
            {/* Generated (unsaved) rates banner */}
            {isGenerated && (
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50">
                    <div className="flex items-start gap-3">
                        <AlertTriangle className="w-5 h-5 text-amber-500 mt-0.5 shrink-0" />
                        <div>
                            <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
                                Generated rates (not yet saved)
                            </p>
                            <p className="text-xs text-amber-600 dark:text-amber-500 mt-0.5">
                                Review and edit the rates below, then save to
                                persist them.
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <Button
                            variant="outline"
                            size="sm"
                            icon={<X />}
                            onClick={refresh}
                            disabled={isSaving}
                        >
                            Discard
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            icon={<Save />}
                            onClick={save}
                            disabled={isSaving}
                            loading={isSaving}
                        >
                            Save Rates
                        </Button>
                    </div>
                </div>
            )}

            {/* Dirty bar for edited DB rates (not generated) */}
            {!isGenerated && isDirty && (
                <div className="flex items-center justify-between p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50">
                    <span className="text-sm text-amber-700 dark:text-amber-400 font-medium">
                        You have unsaved rate changes
                    </span>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={refresh}
                            disabled={isSaving}
                        >
                            Discard
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            icon={<Save />}
                            onClick={save}
                            disabled={isSaving}
                            loading={isSaving}
                        >
                            Save Rates
                        </Button>
                    </div>
                </div>
            )}

            {/* Overall Rates Section */}
            {overallRates.length > 0 && (
                <SectionCard
                    icon={TableProperties}
                    title="Overall Rates"
                    subtitle={`${overallRates.length} rate ${overallRates.length === 1 ? 'entry' : 'entries'}`}
                    headerAction={
                        <Button
                            variant="ghost"
                            size="xs"
                            icon={<RefreshCw />}
                            onClick={refresh}
                        >
                            Refresh
                        </Button>
                    }
                >
                    <div className="space-y-4">
                        {overallRates.map((entry) => {
                            const key =
                                entry.raw.id ??
                                `${entry._localIndex}-${entry.raw.covercode}-${entry.raw.basisofrating}`
                            if (entry.parsed.shape === 'siAgeBand') {
                                return (
                                    <RateMatrixTable
                                        key={key}
                                        entry={entry}
                                        onUpdateCell={updateMatrixCell}
                                    />
                                )
                            }
                            if (entry.parsed.shape === 'flatPerLife') {
                                return (
                                    <FlatPerLifeCard
                                        key={key}
                                        entry={entry}
                                        onUpdateCell={updateMatrixCell}
                                    />
                                )
                            }
                            // Scalar overall rate (unlikely but handle)
                            return (
                                <div
                                    key={key}
                                    className="flex items-center gap-4 py-2"
                                >
                                    <span className="text-sm text-slate-700 dark:text-slate-300">
                                        {entry.raw.basisofrating} —{' '}
                                        {entry.raw.covercode}
                                    </span>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={
                                            entry.parsed.shape === 'scalar'
                                                ? entry.parsed.value
                                                : ''
                                        }
                                        onChange={(e) =>
                                            updateScalarRate(
                                                entry._localIndex,
                                                e.target.value
                                            )
                                        }
                                        className="w-24 px-2 py-1.5 text-xs text-right rounded-lg border border-slate-200 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-primary-500/30 tabular-nums"
                                    />
                                </div>
                            )
                        })}
                    </div>
                </SectionCard>
            )}

            {/* Cover-Specific Rates Section */}
            {coverSpecificRates.length > 0 && (
                <SectionCard
                    icon={TableProperties}
                    title="Cover-Specific Rates"
                    subtitle={`${coverSpecificRates.length} rate ${coverSpecificRates.length === 1 ? 'entry' : 'entries'}`}
                >
                    <div className="overflow-hidden rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                        <table className="w-full">
                            <thead>
                                <tr className="text-xs font-semibold uppercase tracking-wider text-white bg-gradient-to-r from-primary-600 to-primary-700 dark:from-primary-700 dark:to-primary-800">
                                    <th className="py-2.5 px-4 text-left">
                                        Cover Code
                                    </th>
                                    <th className="py-2.5 px-4 text-left">
                                        Basis of Rating
                                    </th>
                                    <th className="py-2.5 px-4 text-left">
                                        Rate Unit
                                    </th>
                                    <th className="py-2.5 px-4 text-left">
                                        Rate Value
                                    </th>
                                    <th className="py-2.5 px-4 text-left">
                                        Base / Incr
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {scalarEntries.map((entry) => (
                                    <ScalarRateRow
                                        key={
                                            entry.raw.id ??
                                            `${entry._localIndex}-${entry.raw.covercode}`
                                        }
                                        entry={entry}
                                        onUpdateScalar={updateScalarRate}
                                    />
                                ))}
                                {tieredEntries.map((entry) => (
                                    <TieredRateSection
                                        key={
                                            entry.raw.id ??
                                            `${entry._localIndex}-${entry.raw.covercode}`
                                        }
                                        entry={entry}
                                        onUpdateCell={updateMatrixCell}
                                    />
                                ))}
                            </tbody>
                        </table>
                    </div>
                </SectionCard>
            )}
        </div>
    )
}
