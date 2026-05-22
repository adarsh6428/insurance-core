/**
 * ValueMappingCard — Card for mapping source values to target options
 * for a single List-type keyword field.
 *
 * Features: frequency counts per source value, "Skip" option.
 */
import React, { useMemo } from 'react'
import { Check, AlertCircle, Info } from 'lucide-react'
import { Tooltip } from '@/components/ui/Tooltip'
import { SKIP_VALUE } from '../hooks/useValueMapping'
import type {
    IValueMapping,
    IMemberDataKeyword,
} from '../../types/ghiMemberUpload.types'

interface ValueMappingCardProps {
    mapping: IValueMapping
    keyword: IMemberDataKeyword
    /** Frequency count per source value (sourceValue → row count) */
    valueCounts?: Record<string, number>
    onUpdateMapping: (
        keyword: string,
        sourceValue: string,
        targetValue: string
    ) => void
}

export const ValueMappingCard: React.FC<ValueMappingCardProps> = ({
    mapping,
    keyword,
    valueCounts,
    onUpdateMapping,
}) => {
    const allSourceValues = [
        ...Object.keys(mapping.mappings),
        ...mapping.unmappedValues,
    ].sort()

    const isComplete = mapping.unmappedValues.length === 0

    // Compute dropdown options: grouped base + any pre-numbered pass-throughs
    const displayOptions = useMemo(() => {
        const base = keyword.groupedOptions || keyword.options
        if (!keyword.groupedOptions) return base

        // If any current mapping targets a numbered variant (not in grouped options),
        // include those original options so the dropdown shows them correctly
        const baseValues = new Set(base.map((o) => o.value))
        const mappedTargets = Object.values(mapping.mappings).filter(
            (v) => v && v !== SKIP_VALUE
        )
        const extras: typeof base = []

        for (const target of mappedTargets) {
            if (
                !baseValues.has(target) &&
                !extras.some((e) => e.value === target)
            ) {
                const orig = keyword.options.find((o) => o.value === target)
                if (orig) extras.push(orig)
            }
        }

        return extras.length > 0 ? [...base, ...extras] : base
    }, [keyword, mapping])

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

            {/* Auto-numbering info note */}
            {keyword.groupedOptions && (
                <div className="flex items-center gap-1.5 px-4 py-2 bg-blue-50 dark:bg-blue-950 border-b border-gray-200 dark:border-gray-700">
                    <Info className="w-3.5 h-3.5 text-blue-500 flex-shrink-0" />
                    <p className="text-xs text-blue-600 dark:text-blue-400">
                        Numbered variants (e.g., Dependent Child 1, 2, 3) will
                        be auto-assigned per employee.
                    </p>
                </div>
            )}

            {/* Value mapping table */}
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
                                →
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
                                    <option value="">— Select —</option>
                                    <option value={SKIP_VALUE}>
                                        — Skip (leave empty) —
                                    </option>
                                    {displayOptions.map((opt) => (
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
