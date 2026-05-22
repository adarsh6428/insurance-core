/**
 * ColumnMappingStep — Step 2: Map source columns to target keywords
 *
 * Two-column table: source columns (with sample values) → target keyword (dropdown).
 * Shows confidence badges and flags missing mandatory fields.
 */
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react'
import React, { useMemo } from 'react'

import { Card } from '@/components/ui/Card'
import { useTranslation } from '@/context/LanguageContext'
import { getSampleValues } from '../../services/ghiSmartMemberService'
import type {
    IColumnMapping,
    IMemberDataKeyword,
    IRawExcelData,
} from '../../types/ghiMemberUpload.types'

import { ColumnMappingRow } from './ColumnMappingRow'

interface ColumnMappingStepProps {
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

export const ColumnMappingStep: React.FC<ColumnMappingStepProps> = ({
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

    return (
        <Card variant="default" padding="none">
            <div className="space-y-4 p-4">
                {/* Stats banner */}
                <div className="flex items-center gap-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="flex items-center gap-2 text-sm">
                        <Info className="w-4 h-4 text-blue-500" />
                        <span className="text-gray-600 dark:text-gray-300">
                            {t(
                                'ghi.memberUpload.mappingStats',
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
                                    'ghi.memberUpload.missingRequired',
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
                                    'ghi.memberUpload.allRequiredMapped',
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
                                        'ghi.memberUpload.yourColumn',
                                        'Your Column'
                                    )}
                                </th>
                                <th className="text-center text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase px-2 py-2.5 w-8">
                                    &nbsp;
                                </th>
                                <th className="text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase px-4 py-2.5">
                                    {t('ghi.memberUpload.mapsTo', 'Maps To')}
                                </th>
                                <th className="text-center text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase px-4 py-2.5 w-28">
                                    {t(
                                        'ghi.memberUpload.confidence',
                                        'Confidence'
                                    )}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {mappings.map((mapping) => (
                                <ColumnMappingRow
                                    key={mapping.sourceIndex}
                                    mapping={mapping}
                                    keywords={keywords}
                                    sampleValues={
                                        sampleValuesMap.get(
                                            mapping.sourceColumn
                                        ) || []
                                    }
                                    assignedKeywords={assignedKeywords}
                                    onChangeTarget={onChangeTarget}
                                />
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </Card>
    )
}
