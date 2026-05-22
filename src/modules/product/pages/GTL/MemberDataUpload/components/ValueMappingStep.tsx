/**
 * ValueMappingStep -- Step 3: Map source values to target option values
 *
 * Shows a card per List-type keyword field. Each card displays the unique
 * source values found in the data and a dropdown to map to the target option.
 *
 * Auto-detected mappings are shown with override capability.
 * GTL-specific: Gender, Occupation Class, Nominee Relationship mappings.
 */
import {
    CheckCircle2,
    AlertTriangle,
    Info,
    Check,
    AlertCircle,
} from 'lucide-react'
import React, { useMemo } from 'react'

import { Card } from '@/components/ui/Card'
import { Tooltip } from '@/components/ui/Tooltip'
import { useTranslation } from '@/context/LanguageContext'

import { SKIP_VALUE } from '../hooks/useValueMapping'

import type {
    IValueMapping,
    IMemberDataKeyword,
    IRawExcelData,
} from '@/shared/types/ghiMemberUpload.types'

interface IValueMappingStepProps {
    valueMappings: IValueMapping[]
    keywords: IMemberDataKeyword[]
    rawData?: IRawExcelData | null
    columnMappings?: Array<{ sourceColumn: string; targetKeyword: string }>
    onUpdateMapping: (
        keyword: string,
        sourceValue: string,
        targetValue: string
    ) => void
}

/** Single value mapping card for a keyword */
const ValueMappingCard: React.FC<{
    mapping: IValueMapping
    keyword: IMemberDataKeyword
    valueCounts?: Record<string, number>
    onUpdateMapping: (
        keyword: string,
        sourceValue: string,
        targetValue: string
    ) => void
}> = ({ mapping, keyword, valueCounts, onUpdateMapping }) => {
    const allSourceValues = [
        ...Object.keys(mapping.mappings),
        ...mapping.unmappedValues,
    ].sort()

    const isComplete = mapping.unmappedValues.length === 0

    return (
        <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
            {/* Card header */}
            <div className="flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-2">
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {keyword.caption}
                    </h4>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                        ({keyword.keyword})
                    </span>
                </div>
                {isComplete ? (
                    <span className="inline-flex items-center gap-1 text-xs text-green-600 dark:text-green-400">
                        <Check className="w-3.5 h-3.5" /> All mapped
                    </span>
                ) : (
                    <span className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
                        <AlertCircle className="w-3.5 h-3.5" />{' '}
                        {mapping.unmappedValues.length} unmapped
                    </span>
                )}
            </div>

            {/* Value mapping rows */}
            <div className="divide-y divide-gray-100 dark:divide-gray-700">
                {allSourceValues.map((sourceValue) => {
                    const currentTarget = mapping.mappings[sourceValue] || ''
                    const isUnmapped = !currentTarget
                    const isSkipped = currentTarget === SKIP_VALUE
                    const count = valueCounts?.[sourceValue]

                    return (
                        <div
                            key={sourceValue}
                            className="flex items-center gap-3 px-4 py-2"
                        >
                            {/* Source value with frequency count */}
                            <div className="flex-1 min-w-0">
                                <Tooltip
                                    content={
                                        count !== undefined
                                            ? `Found in ${count.toLocaleString()} row(s)`
                                            : undefined
                                    }
                                    disabled={count === undefined}
                                    position="right"
                                >
                                    <span
                                        className={`text-sm ${
                                            isUnmapped
                                                ? 'text-amber-600 dark:text-amber-400 font-medium'
                                                : isSkipped
                                                  ? 'text-gray-400 dark:text-gray-500 line-through'
                                                  : 'text-gray-700 dark:text-gray-300'
                                        }`}
                                    >
                                        &quot;{sourceValue}&quot;
                                    </span>
                                </Tooltip>
                                {count !== undefined && (
                                    <span className="ml-1.5 text-2xs text-gray-400 dark:text-gray-500">
                                        ({count.toLocaleString()} rows)
                                    </span>
                                )}
                            </div>

                            {/* Arrow */}
                            <span className="text-gray-400 text-sm flex-shrink-0">
                                &rarr;
                            </span>

                            {/* Target dropdown */}
                            <div className="flex-1 min-w-0">
                                <select
                                    className={`w-full text-sm border rounded-md px-2 py-1 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                                        isUnmapped
                                            ? 'border-amber-300 dark:border-amber-600 text-amber-700 dark:text-amber-300'
                                            : isSkipped
                                              ? 'border-gray-300 dark:border-gray-600 text-gray-400 dark:text-gray-500 italic'
                                              : 'border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100'
                                    }`}
                                    value={currentTarget}
                                    onChange={(e) =>
                                        onUpdateMapping(
                                            mapping.keyword,
                                            sourceValue,
                                            e.target.value
                                        )
                                    }
                                >
                                    <option value="">-- Select --</option>
                                    <option value={SKIP_VALUE}>
                                        -- Skip (leave empty) --
                                    </option>
                                    {keyword.options.map((opt) => (
                                        <option
                                            key={opt.value}
                                            value={opt.value}
                                        >
                                            {opt.display} ({opt.value})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

export const ValueMappingStep: React.FC<IValueMappingStepProps> = ({
    valueMappings,
    keywords,
    rawData,
    columnMappings,
    onUpdateMapping,
}) => {
    const { t } = useTranslation()

    const keywordMap = useMemo(
        () => new Map(keywords.map((k) => [k.keyword, k])),
        [keywords]
    )

    /** Compute frequency counts: keyword -> { sourceValue -> count } */
    const valueCountsMap = useMemo(() => {
        if (!rawData || !columnMappings)
            return new Map<string, Record<string, number>>()
        const result = new Map<string, Record<string, number>>()
        const kwToCol = new Map<string, string>()
        for (const cm of columnMappings) {
            if (cm.targetKeyword) kwToCol.set(cm.targetKeyword, cm.sourceColumn)
        }
        for (const vm of valueMappings) {
            const sourceCol = kwToCol.get(vm.keyword)
            if (!sourceCol) continue
            const counts: Record<string, number> = {}
            for (const row of rawData.rows) {
                const val = row[sourceCol]?.trim()
                if (val) counts[val] = (counts[val] || 0) + 1
            }
            result.set(vm.keyword, counts)
        }
        return result
    }, [rawData, columnMappings, valueMappings])

    const totalUnmapped = useMemo(
        () =>
            valueMappings.reduce(
                (sum, vm) => sum + vm.unmappedValues.length,
                0
            ),
        [valueMappings]
    )

    const allComplete = totalUnmapped === 0

    return (
        <Card variant="default" padding="none">
            <div className="space-y-4 p-4">
                {/* Status banner */}
                <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <Info className="w-4 h-4 text-blue-500 flex-shrink-0" />
                    <p className="text-sm text-gray-600 dark:text-gray-300">
                        {t(
                            'gtl.memberUpload.valueMappingInfo',
                            'Map the values found in your data to the system-expected values for dropdown fields.'
                        )}
                    </p>
                    <div className="ml-auto flex-shrink-0">
                        {allComplete ? (
                            <span className="inline-flex items-center gap-1 text-sm text-green-600 dark:text-green-400">
                                <CheckCircle2 className="w-4 h-4" />
                                {t(
                                    'gtl.memberUpload.allValuesMapped',
                                    'All values mapped'
                                )}
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1 text-sm text-amber-600 dark:text-amber-400">
                                <AlertTriangle className="w-4 h-4" />
                                {t(
                                    'gtl.memberUpload.unmappedCount',
                                    '{{count}} unmapped value(s)',
                                    {
                                        count: String(totalUnmapped),
                                    }
                                )}
                            </span>
                        )}
                    </div>
                </div>

                {/* Value mapping cards */}
                <div className="space-y-4">
                    {valueMappings.map((vm) => {
                        const kw = keywordMap.get(vm.keyword)
                        if (!kw) return null

                        return (
                            <ValueMappingCard
                                key={vm.keyword}
                                mapping={vm}
                                keyword={kw}
                                valueCounts={valueCountsMap.get(vm.keyword)}
                                onUpdateMapping={onUpdateMapping}
                            />
                        )
                    })}
                </div>
            </div>
        </Card>
    )
}
