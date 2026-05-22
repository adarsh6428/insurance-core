/**
 * DemographyTable - Age-band x SA x Occupation Class editable grid
 *
 * Rows: age bands (18-25, 26-35, ..., 61-65)
 * Columns: Occupation Class I-IV counts, Total, Sum Assured
 * Supports editable cells, auto-totals, and import from member data.
 */
import clsx from 'clsx'
import { Upload, RotateCcw, Users } from 'lucide-react'
import React, { useMemo, useCallback } from 'react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/i18n'
import { formatAmount } from '@/utils/formatters'

import {
    GTL_AGE_BANDS,
    GTL_OCCUPATION_CLASS_LABELS,
} from '../../../constants/gtl'
import type { IGTLDemographyRow } from '../../../types/gtl.types'

interface IDemographyTableProps {
    rows: IGTLDemographyRow[]
    onRowsChange: (rows: IGTLDemographyRow[]) => void
    onImportFromMembers?: () => void
    readOnly?: boolean
    showOccupationBreakdown?: boolean
    occupationCounts?: Record<string, Record<string, number>>
}

const OCC_COLUMNS = ['CLASS1', 'CLASS2', 'CLASS3', 'CLASS4'] as const

const initializeRows = (): IGTLDemographyRow[] => {
    return GTL_AGE_BANDS.map((band) => ({
        fromAge: band.fromAge,
        toAge: band.toAge,
        sumAssured: 0,
        countOfMembers: 0,
    }))
}

export const DemographyTable: React.FC<IDemographyTableProps> = ({
    rows,
    onRowsChange,
    onImportFromMembers,
    readOnly,
    showOccupationBreakdown,
    occupationCounts,
}) => {
    const { t } = useTranslation()

    const displayRows = useMemo(() => {
        if (rows.length > 0) return rows
        return initializeRows()
    }, [rows])

    const totals = useMemo(() => {
        const totalMembers = displayRows.reduce(
            (sum, r) => sum + r.countOfMembers,
            0
        )
        const totalSA = displayRows.reduce(
            (sum, r) => sum + r.sumAssured * r.countOfMembers,
            0
        )
        const occTotals: Record<string, number> = {}
        if (showOccupationBreakdown && occupationCounts) {
            for (const cls of OCC_COLUMNS) {
                occTotals[cls] = Object.values(occupationCounts).reduce(
                    (sum, bandCounts) => sum + (bandCounts[cls] || 0),
                    0
                )
            }
        }
        return { totalMembers, totalSA, occTotals }
    }, [displayRows, showOccupationBreakdown, occupationCounts])

    const handleCellChange = useCallback(
        (
            index: number,
            field: 'sumAssured' | 'countOfMembers',
            value: number
        ) => {
            const updated = [...displayRows]
            updated[index] = { ...updated[index], [field]: value }
            onRowsChange(updated)
        },
        [displayRows, onRowsChange]
    )

    const handleReset = useCallback(() => {
        onRowsChange(initializeRows())
    }, [onRowsChange])

    return (
        <div className="space-y-3">
            {/* Header with actions */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                    <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                        {t('gtl.wizard.plans.demography', 'Demography')}
                    </h4>
                    <span className="text-[10px] text-gray-400 dark:text-gray-500">
                        ({totals.totalMembers}{' '}
                        {t('gtl.wizard.plans.lives', 'lives')})
                    </span>
                </div>
                {!readOnly && (
                    <div className="flex items-center gap-2">
                        {onImportFromMembers && (
                            <Button
                                size="sm"
                                onClick={onImportFromMembers}
                                className="text-[11px]! bg-primary-50! dark:bg-primary-900/20! text-primary-700! dark:text-primary-300! hover:bg-primary-100! dark:hover:bg-primary-900/30!"
                            >
                                <Upload className="w-3 h-3" />
                                {t(
                                    'gtl.wizard.plans.importMembers',
                                    'Import from Members'
                                )}
                            </Button>
                        )}
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleReset}
                            className="text-[11px]!"
                        >
                            <RotateCcw className="w-3 h-3" />
                            {t('gtl.wizard.plans.reset', 'Reset')}
                        </Button>
                    </div>
                )}
            </div>

            {/* Table */}
            <div className="rounded-lg border border-gray-200 dark:border-slate-700 overflow-x-auto overflow-y-hidden">
                <table className="w-full text-xs">
                    <thead>
                        <tr className="bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700">
                            <th className="px-3 py-2 text-left font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap">
                                {t('gtl.wizard.plans.ageBand', 'Age Band')}
                            </th>
                            {showOccupationBreakdown &&
                                OCC_COLUMNS.map((cls) => (
                                    <th
                                        key={cls}
                                        className="px-3 py-2 text-center font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap"
                                        title={GTL_OCCUPATION_CLASS_LABELS[cls]}
                                    >
                                        {cls.replace('CLASS', 'Class ')}
                                    </th>
                                ))}
                            <th className="px-3 py-2 text-center font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap">
                                {t(
                                    'gtl.wizard.plans.totalLives',
                                    'Total Lives'
                                )}
                            </th>
                            <th className="px-3 py-2 text-right font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap">
                                {t(
                                    'gtl.wizard.plans.sumAssured',
                                    'Sum Assured'
                                )}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {displayRows.map((row, idx) => {
                            const bandKey = `${row.fromAge}-${row.toAge}`
                            const bandOccCounts = occupationCounts?.[bandKey]

                            return (
                                <tr
                                    key={bandKey}
                                    className={clsx(
                                        'border-b border-gray-100 dark:border-slate-800 last:border-0',
                                        idx % 2 === 1 &&
                                            'bg-gray-50/50 dark:bg-slate-800/30'
                                    )}
                                >
                                    <td className="px-3 py-2 font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                                        {row.fromAge} - {row.toAge}
                                    </td>
                                    {showOccupationBreakdown &&
                                        OCC_COLUMNS.map((cls) => (
                                            <td
                                                key={cls}
                                                className="px-3 py-1.5 text-center"
                                            >
                                                <span className="text-gray-600 dark:text-gray-400">
                                                    {bandOccCounts?.[cls] ?? 0}
                                                </span>
                                            </td>
                                        ))}
                                    <td className="px-3 py-1.5 text-center">
                                        {readOnly ? (
                                            <span className="font-medium text-gray-900 dark:text-gray-100">
                                                {row.countOfMembers}
                                            </span>
                                        ) : (
                                            <input
                                                type="number"
                                                min={0}
                                                value={row.countOfMembers || ''}
                                                onChange={(e) =>
                                                    handleCellChange(
                                                        idx,
                                                        'countOfMembers',
                                                        Math.max(
                                                            0,
                                                            parseInt(
                                                                e.target.value
                                                            ) || 0
                                                        )
                                                    )
                                                }
                                                className="w-16 text-center text-xs border border-gray-300 dark:border-slate-600 rounded px-1.5 py-1 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
                                            />
                                        )}
                                    </td>
                                    <td className="px-3 py-1.5 text-right">
                                        {readOnly ? (
                                            <span className="font-medium text-gray-900 dark:text-gray-100">
                                                {formatAmount(row.sumAssured)}
                                            </span>
                                        ) : (
                                            <input
                                                type="number"
                                                min={0}
                                                value={row.sumAssured || ''}
                                                onChange={(e) =>
                                                    handleCellChange(
                                                        idx,
                                                        'sumAssured',
                                                        Math.max(
                                                            0,
                                                            parseInt(
                                                                e.target.value
                                                            ) || 0
                                                        )
                                                    )
                                                }
                                                className="w-28 text-right text-xs border border-gray-300 dark:border-slate-600 rounded px-1.5 py-1 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
                                            />
                                        )}
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                    <tfoot>
                        <tr className="bg-gray-100 dark:bg-slate-700 border-t border-gray-200 dark:border-slate-600 font-semibold">
                            <td className="px-3 py-2 text-gray-700 dark:text-gray-300">
                                {t('gtl.wizard.plans.total', 'Total')}
                            </td>
                            {showOccupationBreakdown &&
                                OCC_COLUMNS.map((cls) => (
                                    <td
                                        key={cls}
                                        className="px-3 py-2 text-center text-gray-700 dark:text-gray-300"
                                    >
                                        {totals.occTotals[cls] ?? 0}
                                    </td>
                                ))}
                            <td className="px-3 py-2 text-center text-gray-900 dark:text-gray-100">
                                {totals.totalMembers}
                            </td>
                            <td className="px-3 py-2 text-right text-gray-900 dark:text-gray-100">
                                {formatAmount(totals.totalSA)}
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
    )
}
