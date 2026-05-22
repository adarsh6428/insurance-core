/**
 * DataQualityPanel — Orchestrator for DQ display.
 *
 * Accepts raw data + keywords, computes DQ, renders summary cards + field table.
 * Reusable for both member & claims data.
 */
import React, { useMemo, useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { computeDataQualitySummary } from '../../services/ghiDataQualityService'
import type { IDQKeywordInfo } from '../../services/ghiDataQualityService'
import { DQSummaryCards } from './DQSummaryCards'
import { DQFieldTable } from './DQFieldTable'

interface DataQualityPanelProps {
    title: string
    data: Record<string, string | number>[]
    keywords: IDQKeywordInfo[]
    compact?: boolean
}

export const DataQualityPanel: React.FC<DataQualityPanelProps> = ({
    title,
    data,
    keywords,
    compact,
}) => {
    const [expanded, setExpanded] = useState(!compact)

    const summary = useMemo(
        () => computeDataQualitySummary(data, keywords),
        [data, keywords]
    )

    if (data.length === 0) {
        return (
            <div className="text-center py-6 text-sm text-gray-500 dark:text-gray-400">
                No data available for quality analysis.
            </div>
        )
    }

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {title}
                </h4>
                {compact && (
                    <button
                        type="button"
                        onClick={() => setExpanded(!expanded)}
                        className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors inline-flex items-center gap-0.5"
                    >
                        {expanded ? 'Collapse' : 'Expand'}
                        {expanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                        )}
                    </button>
                )}
            </div>

            <DQSummaryCards summary={summary} compact={compact} />

            {expanded && (
                <DQFieldTable
                    stats={summary.fieldStats}
                    compact={compact}
                    maxRows={compact ? 10 : undefined}
                />
            )}
        </div>
    )
}
