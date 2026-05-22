/**
 * GTLDataQualityPanel — Orchestrator for DQ display.
 *
 * Accepts raw data + keywords, computes DQ, renders summary cards + field table.
 * Reusable for both member & claims data.
 */
import { ChevronDown, ChevronUp } from 'lucide-react'
import React, { useMemo, useState } from 'react'

import { computeDataQualitySummary } from '../../services/gtlDataQualityService'
import type { IDQKeywordInfo } from '../../services/gtlDataQualityService'

import { GTLDQFieldTable } from './GTLDQFieldTable'
import { GTLDQSummaryCards } from './GTLDQSummaryCards'

interface GTLDataQualityPanelProps {
    title: string
    data: Record<string, string | number>[]
    keywords: IDQKeywordInfo[]
    compact?: boolean
}

export const GTLDataQualityPanel: React.FC<GTLDataQualityPanelProps> = ({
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
            <div className="border border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 text-center text-sm text-gray-500 dark:text-gray-400">
                No {title.toLowerCase()} available. Upload data to see quality
                metrics.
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

            <GTLDQSummaryCards summary={summary} compact={compact} />

            {expanded && (
                <GTLDQFieldTable
                    stats={summary.fieldStats}
                    compact={compact}
                    maxRows={compact ? 10 : undefined}
                />
            )}
        </div>
    )
}
