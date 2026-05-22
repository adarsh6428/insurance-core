/**
 * ValueMappingStep — Step 3: Map source values to target option values
 *
 * Shows a card per List-type keyword field. Each card displays the unique
 * source values found in the data and a dropdown to map to the target option.
 */
import { CheckCircle2, AlertTriangle, Info } from 'lucide-react'
import React, { useMemo } from 'react'

import { Card } from '@/components/ui/Card'
import { useTranslation } from '@/context/LanguageContext'
import type {
    IValueMapping,
    IMemberDataKeyword,
    IRawExcelData,
} from '../../types/ghiMemberUpload.types'

import { ValueMappingCard } from './ValueMappingCard'

interface ValueMappingStepProps {
    valueMappings: IValueMapping[]
    keywords: IMemberDataKeyword[]
    /** Raw data for computing frequency counts per source value */
    rawData?: IRawExcelData | null
    /** Column mappings to resolve source column names for value frequency */
    columnMappings?: Array<{ sourceColumn: string; targetKeyword: string }>
    onUpdateMapping: (
        keyword: string,
        sourceValue: string,
        targetValue: string
    ) => void
}

export const ValueMappingStep: React.FC<ValueMappingStepProps> = ({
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

    /** Compute frequency counts: keyword → { sourceValue → count } */
    const valueCountsMap = useMemo(() => {
        if (!rawData || !columnMappings)
            return new Map<string, Record<string, number>>()
        const result = new Map<string, Record<string, number>>()
        // Build keyword → sourceColumn lookup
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
                    <Info className="w-4 h-4 text-blue-500 shrink-0" />
                    <p className="text-sm text-gray-600 dark:text-gray-300">
                        {t(
                            'ghi.memberUpload.valueMappingInfo',
                            'Map the values found in your data to the system-expected values for dropdown fields.'
                        )}
                    </p>
                    <div className="ml-auto shrink-0">
                        {allComplete ? (
                            <span className="inline-flex items-center gap-1 text-sm text-green-600 dark:text-green-400">
                                <CheckCircle2 className="w-4 h-4" />
                                {t(
                                    'ghi.memberUpload.allValuesMapped',
                                    'All values mapped'
                                )}
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1 text-sm text-amber-600 dark:text-amber-400">
                                <AlertTriangle className="w-4 h-4" />
                                {t(
                                    'ghi.memberUpload.unmappedCount',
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
