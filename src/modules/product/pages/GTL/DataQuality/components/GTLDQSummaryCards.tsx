/**
 * GTLDQSummaryCards — Row of stat cards for data quality summary.
 * Shows Overall Score, Total Fields, Total Rows, Issues.
 */
import { BarChart3, FileText, Users, AlertTriangle } from 'lucide-react'
import React from 'react'

import type { IDataQualitySummary } from '../../services/gtlDataQualityService'

import { GTLDQScoreBadge } from './GTLDQScoreBadge'

interface GTLDQSummaryCardsProps {
    summary: IDataQualitySummary
    compact?: boolean
}

export const GTLDQSummaryCards: React.FC<GTLDQSummaryCardsProps> = ({
    summary,
    compact,
}) => {
    if (compact) {
        return (
            <div className="flex items-center gap-4 flex-wrap">
                <div className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-gray-400" />
                    <span className="text-xs text-gray-500">Score:</span>
                    <GTLDQScoreBadge
                        score={summary.overallScore}
                        label={summary.overallLabel}
                        size="sm"
                    />
                </div>
                <span className="text-xs text-gray-500">
                    {summary.totalFields} fields | {summary.totalRows} rows
                </span>
                {summary.issueCount > 0 && (
                    <span className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
                        <AlertTriangle className="w-3 h-3" />
                        {summary.issueCount} issues
                    </span>
                )}
            </div>
        )
    }

    return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg p-3">
                <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 mb-1">
                    <BarChart3 className="w-4 h-4" />
                    <span className="text-xs font-medium uppercase">
                        Overall Score
                    </span>
                </div>
                <GTLDQScoreBadge
                    score={summary.overallScore}
                    label={summary.overallLabel}
                />
            </div>

            <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg p-3">
                <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 mb-1">
                    <FileText className="w-4 h-4" />
                    <span className="text-xs font-medium uppercase">
                        Fields
                    </span>
                </div>
                <p className="text-xl font-bold text-gray-900 dark:text-gray-100">
                    {summary.totalFields}
                </p>
            </div>

            <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg p-3">
                <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 mb-1">
                    <Users className="w-4 h-4" />
                    <span className="text-xs font-medium uppercase">Rows</span>
                </div>
                <p className="text-xl font-bold text-gray-900 dark:text-gray-100">
                    {summary.totalRows}
                </p>
            </div>

            <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg p-3">
                <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 mb-1">
                    <AlertTriangle className="w-4 h-4" />
                    <span className="text-xs font-medium uppercase">
                        Issues
                    </span>
                </div>
                <p className="text-xl font-bold text-gray-900 dark:text-gray-100">
                    {summary.issueCount}
                </p>
            </div>
        </div>
    )
}
