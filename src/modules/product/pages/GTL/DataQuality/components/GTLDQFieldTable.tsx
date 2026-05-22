/**
 * GTLDQFieldTable — Table showing per-field data quality statistics.
 *
 * Columns: Field, Fill Rate, Top Value, Unique, Type, Acceptability, Score.
 * Supports compact mode (limits rows) for condensed views.
 */
import clsx from 'clsx'
import { ChevronDown, ChevronUp } from 'lucide-react'
import React, { useMemo, useState } from 'react'

import type { IFieldStats } from '../../services/gtlDataQualityService'

import { GTLDQScoreBadge } from './GTLDQScoreBadge'

interface GTLDQFieldTableProps {
    stats: IFieldStats[]
    compact?: boolean
    maxRows?: number
}

type SortKey =
    | 'caption'
    | 'fillRate'
    | 'score'
    | 'uniqueCount'
    | 'acceptabilityRate'

export const GTLDQFieldTable: React.FC<GTLDQFieldTableProps> = ({
    stats,
    compact,
    maxRows = 10,
}) => {
    const [sortKey, setSortKey] = useState<SortKey>('score')
    const [sortAsc, setSortAsc] = useState(false)

    const sortedStats = useMemo(() => {
        const sorted = [...stats].sort((a, b) => {
            const aVal = a[sortKey]
            const bVal = b[sortKey]
            if (typeof aVal === 'string' && typeof bVal === 'string') {
                return sortAsc
                    ? aVal.localeCompare(bVal)
                    : bVal.localeCompare(aVal)
            }
            return sortAsc
                ? (aVal as number) - (bVal as number)
                : (bVal as number) - (aVal as number)
        })
        return compact ? sorted.slice(0, maxRows) : sorted
    }, [stats, sortKey, sortAsc, compact, maxRows])

    const handleSort = (key: SortKey) => {
        if (sortKey === key) {
            setSortAsc(!sortAsc)
        } else {
            setSortKey(key)
            setSortAsc(false)
        }
    }

    const SortIcon: React.FC<{ column: SortKey }> = ({ column }) => {
        if (sortKey !== column) return null
        return sortAsc ? (
            <ChevronUp className="w-3 h-3 inline ml-0.5" />
        ) : (
            <ChevronDown className="w-3 h-3 inline ml-0.5" />
        )
    }

    if (stats.length === 0) return null

    return (
        <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-800">
                        <tr>
                            <th
                                className="text-left px-3 py-2 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap cursor-pointer hover:text-gray-700 dark:hover:text-gray-300"
                                onClick={() => handleSort('caption')}
                            >
                                Field <SortIcon column="caption" />
                            </th>
                            <th
                                className="text-right px-3 py-2 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap cursor-pointer hover:text-gray-700 dark:hover:text-gray-300"
                                onClick={() => handleSort('fillRate')}
                            >
                                Fill Rate <SortIcon column="fillRate" />
                            </th>
                            {!compact && (
                                <th className="text-left px-3 py-2 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                                    Top Value
                                </th>
                            )}
                            <th
                                className="text-right px-3 py-2 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap cursor-pointer hover:text-gray-700 dark:hover:text-gray-300"
                                onClick={() => handleSort('uniqueCount')}
                            >
                                Unique <SortIcon column="uniqueCount" />
                            </th>
                            {!compact && (
                                <th className="text-left px-3 py-2 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                                    Type
                                </th>
                            )}
                            <th
                                className="text-right px-3 py-2 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap cursor-pointer hover:text-gray-700 dark:hover:text-gray-300"
                                onClick={() => handleSort('acceptabilityRate')}
                            >
                                Acceptability{' '}
                                <SortIcon column="acceptabilityRate" />
                            </th>
                            <th
                                className="text-right px-3 py-2 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap cursor-pointer hover:text-gray-700 dark:hover:text-gray-300"
                                onClick={() => handleSort('score')}
                            >
                                Score <SortIcon column="score" />
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                        {sortedStats.map((fs) => (
                            <tr
                                key={fs.keyword}
                                className="hover:bg-gray-50 dark:hover:bg-gray-800"
                            >
                                <td className="px-3 py-2 whitespace-nowrap">
                                    <div>
                                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                            {fs.caption}
                                        </span>
                                        <span className="text-[10px] text-gray-400 ml-1">
                                            ({fs.keyword})
                                        </span>
                                    </div>
                                </td>
                                <td className="px-3 py-2 text-right whitespace-nowrap">
                                    <div className="flex items-center justify-end gap-2">
                                        <div className="w-16 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                                            <div
                                                className={clsx(
                                                    'h-full rounded-full',
                                                    fs.fillRate >= 95
                                                        ? 'bg-green-500'
                                                        : fs.fillRate >= 75
                                                          ? 'bg-blue-500'
                                                          : fs.fillRate >= 50
                                                            ? 'bg-amber-500'
                                                            : 'bg-red-500'
                                                )}
                                                style={{
                                                    width: `${Math.min(fs.fillRate, 100)}%`,
                                                }}
                                            />
                                        </div>
                                        <span className="text-xs text-gray-600 dark:text-gray-300 tabular-nums">
                                            {fs.fillRate}%
                                        </span>
                                    </div>
                                </td>
                                {!compact && (
                                    <td className="px-3 py-2 whitespace-nowrap max-w-[150px] truncate text-xs text-gray-600 dark:text-gray-400">
                                        {fs.topValues[0]?.value || '\u2014'}
                                        {fs.topValues[0] && (
                                            <span className="text-gray-400 ml-1">
                                                (
                                                {fs.topValues[0].percentage.toFixed(
                                                    0
                                                )}
                                                %)
                                            </span>
                                        )}
                                    </td>
                                )}
                                <td className="px-3 py-2 text-right text-xs text-gray-600 dark:text-gray-300 tabular-nums">
                                    {fs.uniqueCount}
                                </td>
                                {!compact && (
                                    <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-500">
                                        {fs.inferredType}
                                    </td>
                                )}
                                <td className="px-3 py-2 text-right whitespace-nowrap">
                                    {fs.unfitValues.length > 0 ? (
                                        <span className="text-xs text-red-600 dark:text-red-400">
                                            {fs.acceptabilityRate}%
                                        </span>
                                    ) : (
                                        <span className="text-xs text-green-600 dark:text-green-400">
                                            {fs.acceptabilityRate}%
                                        </span>
                                    )}
                                </td>
                                <td className="px-3 py-2 text-right">
                                    <GTLDQScoreBadge
                                        score={fs.score}
                                        label={fs.scoreLabel}
                                        size="sm"
                                    />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {compact && stats.length > maxRows && (
                <div className="px-3 py-2 text-center text-xs text-gray-400 border-t border-gray-100 dark:border-gray-700">
                    Showing {maxRows} of {stats.length} fields
                </div>
            )}
        </div>
    )
}
