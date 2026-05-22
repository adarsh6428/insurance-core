/**
 * ColumnMappingRow — Single row in the column mapping table.
 * Shows source column name, sample values, confidence badge, and target keyword dropdown.
 */
import { Check, AlertCircle, Minus } from 'lucide-react'
import React, { useMemo } from 'react'

import { Tooltip } from '@/components/ui/Tooltip'
import type {
    IColumnMapping,
    IMemberDataKeyword,
} from '../../types/ghiMemberUpload.types'

interface ColumnMappingRowProps {
    mapping: IColumnMapping
    keywords: IMemberDataKeyword[]
    sampleValues: string[]
    assignedKeywords: Set<string>
    onChangeTarget: (sourceIndex: number, targetKeyword: string) => void
}

export const ColumnMappingRow: React.FC<ColumnMappingRowProps> = ({
    mapping,
    keywords,
    sampleValues,
    assignedKeywords,
    onChangeTarget,
}) => {
    /** Available keywords = all keywords minus those already assigned to other columns */
    const availableKeywords = useMemo(() => {
        return keywords.filter(
            (kw) =>
                kw.keyword === mapping.targetKeyword ||
                !assignedKeywords.has(kw.keyword)
        )
    }, [keywords, assignedKeywords, mapping.targetKeyword])

    const confidenceBadge = useMemo(() => {
        if (!mapping.targetKeyword) {
            return (
                <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400">
                    <Minus className="w-3 h-3" /> Unmapped
                </span>
            )
        }
        if (mapping.confidence >= 0.9) {
            return (
                <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">
                    <Check className="w-3 h-3" /> High
                </span>
            )
        }
        if (mapping.confidence >= 0.7) {
            return (
                <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300">
                    <AlertCircle className="w-3 h-3" /> Medium
                </span>
            )
        }
        return (
            <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300">
                <AlertCircle className="w-3 h-3" /> Low
            </span>
        )
    }, [mapping.targetKeyword, mapping.confidence])

    return (
        <tr className="border-b border-gray-200 dark:border-gray-700">
            {/* Source Column */}
            <td className="px-4 py-3">
                <div className="font-medium text-sm text-gray-900 dark:text-gray-100">
                    {mapping.sourceColumn}
                </div>
                {sampleValues.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                        {sampleValues.map((val, idx) => (
                            <span
                                key={idx}
                                className="text-xs px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded truncate max-w-[120px]"
                                title={val}
                            >
                                {val}
                            </span>
                        ))}
                    </div>
                )}
            </td>

            {/* Arrow */}
            <td className="px-2 py-3 text-center text-gray-400">→</td>

            {/* Target Keyword Dropdown */}
            <td className="px-4 py-3">
                <select
                    className="w-full text-sm border border-gray-300 dark:border-gray-600 rounded-md px-2 py-1.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={mapping.targetKeyword}
                    onChange={(e) =>
                        onChangeTarget(mapping.sourceIndex, e.target.value)
                    }
                >
                    <option value="">— Not Mapped —</option>
                    {availableKeywords.map((kw) => (
                        <option key={kw.keyword} value={kw.keyword}>
                            {kw.caption} {kw.isMandatory ? '*' : ''} (
                            {kw.keyword})
                        </option>
                    ))}
                </select>
                {mapping.targetKeyword &&
                    (() => {
                        const kw = keywords.find(
                            (k) => k.keyword === mapping.targetKeyword
                        )
                        return kw ? (
                            <span className="text-2xs text-gray-400 dark:text-gray-500 mt-0.5 block">
                                {kw.type}
                                {kw.isMandatory ? ' · Required' : ''}
                                {kw.options.length > 0
                                    ? ` · ${kw.options.length} options`
                                    : ''}
                            </span>
                        ) : null
                    })()}
            </td>

            {/* Confidence */}
            <td className="px-4 py-3 text-center">
                <Tooltip
                    content={
                        !mapping.targetKeyword
                            ? 'This column is not mapped to any field'
                            : mapping.confidence >= 0.9
                              ? 'High confidence auto-match'
                              : mapping.confidence >= 0.7
                                ? 'Medium confidence — please verify'
                                : 'Low confidence — manual review recommended'
                    }
                    position="left"
                >
                    {confidenceBadge}
                </Tooltip>
            </td>
        </tr>
    )
}
