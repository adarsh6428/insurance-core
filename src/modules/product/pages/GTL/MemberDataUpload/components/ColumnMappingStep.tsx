/**
 * ColumnMappingStep -- Step 2: Map source columns to target keywords
 *
 * Two-column table: source columns (with sample values) -> target keyword (dropdown).
 * Shows confidence badges and flags missing mandatory fields.
 * Auto-mapped columns are highlighted with confidence scores.
 */
import {
    AlertTriangle,
    CheckCircle2,
    Info,
    Check,
    AlertCircle,
    Minus,
} from 'lucide-react'
import React, { useMemo, useCallback } from 'react'

import { Card } from '@/components/ui/Card'
import { Tooltip } from '@/components/ui/Tooltip'
import { useTranslation } from '@/context/LanguageContext'

import { getSampleValues } from '../../services/gtlSmartMemberService'

import type {
    IColumnMapping,
    IMemberDataKeyword,
    IRawExcelData,
} from '@/shared/types/ghiMemberUpload.types'

interface IColumnMappingStepProps {
    mappings: IColumnMapping[]
    keywords: IMemberDataKeyword[]
    rawData: IRawExcelData
    stats: {
        total: number
        mapped: number
        autoDetected: number
        mandatoryMissing: string[]
    }
    onChangeTarget: (sourceIndex: number, targetKeyword: string) => void
}

/** Confidence badge renderer */
const ConfidenceBadge: React.FC<{ mapping: IColumnMapping }> = ({
    mapping,
}) => {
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
}

export const ColumnMappingStep: React.FC<IColumnMappingStepProps> = ({
    mappings,
    keywords,
    rawData,
    stats,
    onChangeTarget,
}) => {
    const { t } = useTranslation()

    /** Set of keywords already assigned */
    const assignedKeywords = useMemo(
        () =>
            new Set(
                mappings
                    .filter((m) => m.targetKeyword)
                    .map((m) => m.targetKeyword)
            ),
        [mappings]
    )

    /** Sample values cache per source column */
    const sampleValuesMap = useMemo(() => {
        const map = new Map<string, string[]>()
        for (const m of mappings) {
            map.set(m.sourceColumn, getSampleValues(rawData, m.sourceColumn, 3))
        }
        return map
    }, [mappings, rawData])

    /** Available keywords for a given mapping row */
    const getAvailableKeywords = useCallback(
        (currentTarget: string) => {
            return keywords.filter(
                (kw) =>
                    kw.keyword === currentTarget ||
                    !assignedKeywords.has(kw.keyword)
            )
        },
        [keywords, assignedKeywords]
    )

    return (
        <Card variant="default" padding="none">
            <div className="space-y-4 p-4">
                {/* Stats banner */}
                <div className="flex items-center gap-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="flex items-center gap-2 text-sm">
                        <Info className="w-4 h-4 text-blue-500" />
                        <span className="text-gray-600 dark:text-gray-300">
                            {t(
                                'gtl.memberUpload.mappingStats',
                                '{{mapped}} of {{total}} columns mapped ({{auto}} auto-detected)',
                                {
                                    mapped: String(stats.mapped),
                                    total: String(stats.total),
                                    auto: String(stats.autoDetected),
                                }
                            )}
                        </span>
                    </div>

                    {stats.mandatoryMissing.length > 0 ? (
                        <div className="flex items-center gap-1.5 text-sm text-amber-600 dark:text-amber-400 ml-auto">
                            <AlertTriangle className="w-4 h-4" />
                            <span>
                                {t(
                                    'gtl.memberUpload.missingRequired',
                                    'Missing required: {{fields}}',
                                    {
                                        fields: stats.mandatoryMissing.join(
                                            ', '
                                        ),
                                    }
                                )}
                            </span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-1.5 text-sm text-green-600 dark:text-green-400 ml-auto">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>
                                {t(
                                    'gtl.memberUpload.allRequiredMapped',
                                    'All required fields mapped'
                                )}
                            </span>
                        </div>
                    )}
                </div>

                {/* Mapping table */}
                <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                                <th className="text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase px-4 py-2.5">
                                    {t(
                                        'gtl.memberUpload.yourColumn',
                                        'Your Column'
                                    )}
                                </th>
                                <th className="text-center text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase px-2 py-2.5 w-8">
                                    &nbsp;
                                </th>
                                <th className="text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase px-4 py-2.5">
                                    {t('gtl.memberUpload.mapsTo', 'Maps To')}
                                </th>
                                <th className="text-center text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase px-4 py-2.5 w-28">
                                    {t(
                                        'gtl.memberUpload.confidence',
                                        'Confidence'
                                    )}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {mappings.map((mapping) => {
                                const sampleValues =
                                    sampleValuesMap.get(mapping.sourceColumn) ||
                                    []
                                const available = getAvailableKeywords(
                                    mapping.targetKeyword
                                )

                                return (
                                    <tr
                                        key={mapping.sourceIndex}
                                        className="border-b border-gray-200 dark:border-gray-700"
                                    >
                                        {/* Source Column */}
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-sm text-gray-900 dark:text-gray-100">
                                                {mapping.sourceColumn}
                                            </div>
                                            {sampleValues.length > 0 && (
                                                <div className="flex flex-wrap gap-1 mt-1">
                                                    {sampleValues.map(
                                                        (val, idx) => (
                                                            <span
                                                                key={idx}
                                                                className="text-xs px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded truncate max-w-[120px]"
                                                                title={val}
                                                            >
                                                                {val}
                                                            </span>
                                                        )
                                                    )}
                                                </div>
                                            )}
                                        </td>

                                        {/* Arrow */}
                                        <td className="px-2 py-3 text-center text-gray-400">
                                            &rarr;
                                        </td>

                                        {/* Target Keyword Dropdown */}
                                        <td className="px-4 py-3">
                                            <select
                                                className="w-full text-sm border border-gray-300 dark:border-gray-600 rounded-md px-2 py-1.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                value={mapping.targetKeyword}
                                                onChange={(e) =>
                                                    onChangeTarget(
                                                        mapping.sourceIndex,
                                                        e.target.value
                                                    )
                                                }
                                            >
                                                <option value="">
                                                    -- Not Mapped --
                                                </option>
                                                {available.map((kw) => (
                                                    <option
                                                        key={kw.keyword}
                                                        value={kw.keyword}
                                                    >
                                                        {kw.caption}{' '}
                                                        {kw.isMandatory
                                                            ? '*'
                                                            : ''}{' '}
                                                        ({kw.keyword})
                                                    </option>
                                                ))}
                                            </select>
                                            {mapping.targetKeyword &&
                                                (() => {
                                                    const kw = keywords.find(
                                                        (k) =>
                                                            k.keyword ===
                                                            mapping.targetKeyword
                                                    )
                                                    return kw ? (
                                                        <span className="text-2xs text-gray-400 dark:text-gray-500 mt-0.5 block">
                                                            {kw.type}
                                                            {kw.isMandatory
                                                                ? ' - Required'
                                                                : ''}
                                                            {kw.options.length >
                                                            0
                                                                ? ` - ${kw.options.length} options`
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
                                                        : mapping.confidence >=
                                                            0.9
                                                          ? 'High confidence auto-match'
                                                          : mapping.confidence >=
                                                              0.7
                                                            ? 'Medium confidence -- please verify'
                                                            : 'Low confidence -- manual review recommended'
                                                }
                                                position="left"
                                            >
                                                <ConfidenceBadge
                                                    mapping={mapping}
                                                />
                                            </Tooltip>
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </Card>
    )
}
