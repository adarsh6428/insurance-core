/**
 * ClaimsPreviewStep — Step 4: Preview transformed claims data
 *
 * Shows summary cards (total claims, status breakdown, amounts),
 * validation errors, and data table preview.
 */
import React, { useMemo, useState } from 'react'
import {
    AlertTriangle,
    AlertCircle,
    CheckCircle2,
    FileSpreadsheet,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Card } from '@/components/ui/Card'
import { computeClaimsUploadSummary } from '../../services/ghiSmartClaimsService'
import type {
    TransformedClaimsRecord,
    IClaimsDataKeyword,
} from '../../types/ghiClaimsUpload.types'
import type { ITransformValidationError } from '../../types/ghiMemberUpload.types'

interface ClaimsPreviewStepProps {
    data: TransformedClaimsRecord[]
    errors: ITransformValidationError[]
    keywords: IClaimsDataKeyword[]
}

const PREVIEW_ROW_LIMIT = 100

export const ClaimsPreviewStep: React.FC<ClaimsPreviewStepProps> = ({
    data,
    errors,
    keywords,
}) => {
    const { t } = useTranslation()
    const [showErrors, setShowErrors] = useState(true)

    const hardErrors = useMemo(
        () => errors.filter((e) => e.severity === 'hard'),
        [errors]
    )
    const warnings = useMemo(
        () => errors.filter((e) => e.severity === 'warning'),
        [errors]
    )

    const summary = useMemo(() => computeClaimsUploadSummary(data), [data])

    const kwCaptionMap = useMemo(
        () => new Map(keywords.map((k) => [k.keyword, k.caption])),
        [keywords]
    )

    // Get columns to display — keyword columns first, then _EXTRA_ columns
    const displayColumns = useMemo(() => {
        const keysWithData = new Set<string>()
        for (const row of data.slice(0, PREVIEW_ROW_LIMIT)) {
            for (const [key, val] of Object.entries(row)) {
                if (val !== '' && val !== undefined && val !== null)
                    keysWithData.add(key)
            }
        }
        const kwMap = new Map(keywords.map((k) => [k.keyword, k]))
        return [...keysWithData].sort((a, b) => {
            const aExtra = a.startsWith('_EXTRA_')
            const bExtra = b.startsWith('_EXTRA_')
            if (aExtra && !bExtra) return 1
            if (!aExtra && bExtra) return -1
            if (aExtra && bExtra) return a.localeCompare(b)
            const seqA = kwMap.get(a)?.sequence ?? 999
            const seqB = kwMap.get(b)?.sequence ?? 999
            return seqA - seqB || a.localeCompare(b)
        })
    }, [data, keywords])

    const formatAmount = (n: number) => {
        if (n >= 10000000) return `${(n / 10000000).toFixed(1)}Cr`
        if (n >= 100000) return `${(n / 100000).toFixed(1)}L`
        if (n >= 1000) return `${(n / 1000).toFixed(1)}K`
        return String(Math.round(n))
    }

    return (
        <Card variant="default" padding="none">
            <div className="space-y-4 p-4">
                {/* Summary cards */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                    <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                        <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300">
                            <FileSpreadsheet className="w-4 h-4" />
                            <span className="text-xs font-medium uppercase">
                                Total Claims
                            </span>
                        </div>
                        <p className="text-2xl font-bold text-blue-900 dark:text-blue-100 mt-1">
                            {summary.totalClaims}
                        </p>
                    </div>

                    {Object.entries(summary.statusBreakdown).map(
                        ([status, count]) => (
                            <div
                                key={status}
                                className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3"
                            >
                                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase truncate">
                                    {status}
                                </p>
                                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1">
                                    {count}
                                </p>
                            </div>
                        )
                    )}

                    {summary.totalClaimedAmount > 0 && (
                        <div className="bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
                            <p className="text-xs font-medium text-amber-600 dark:text-amber-400 uppercase">
                                Claimed
                            </p>
                            <p className="text-2xl font-bold text-amber-900 dark:text-amber-100 mt-1">
                                {formatAmount(summary.totalClaimedAmount)}
                            </p>
                        </div>
                    )}

                    {summary.totalPaidAmount > 0 && (
                        <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg p-3">
                            <p className="text-xs font-medium text-green-600 dark:text-green-400 uppercase">
                                Paid
                            </p>
                            <p className="text-2xl font-bold text-green-900 dark:text-green-100 mt-1">
                                {formatAmount(summary.totalPaidAmount)}
                            </p>
                        </div>
                    )}
                </div>

                {/* Validation errors */}
                {errors.length > 0 && (
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                        <div className="flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-gray-800">
                            <div className="flex items-center gap-2">
                                {hardErrors.length > 0 ? (
                                    <AlertCircle className="w-4 h-4 text-red-500" />
                                ) : (
                                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                                )}
                                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                    {hardErrors.length > 0
                                        ? `${hardErrors.length} error(s) must be fixed`
                                        : `${warnings.length} warning(s)`}
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowErrors(!showErrors)}
                                className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                            >
                                {showErrors ? 'Hide' : 'Show'}
                            </button>
                        </div>

                        {showErrors && (
                            <div className="max-h-48 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-700">
                                {errors.slice(0, 50).map((err, idx) => (
                                    <div
                                        key={idx}
                                        className={`px-4 py-2 text-sm ${err.severity === 'hard' ? 'text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950' : 'text-amber-700 dark:text-amber-300'}`}
                                    >
                                        {err.message}
                                    </div>
                                ))}
                                {errors.length > 50 && (
                                    <div className="px-4 py-2 text-xs text-gray-500">
                                        ... and {errors.length - 50} more
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* Data table */}
                <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                    <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                        <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                            {t(
                                'ghi.claimsUpload.dataPreview',
                                'Claims Data Preview'
                            )}
                        </h4>
                        <span className="text-xs text-gray-500">
                            {data.length > PREVIEW_ROW_LIMIT
                                ? `Showing first ${PREVIEW_ROW_LIMIT} of ${data.length} rows`
                                : `${data.length} rows`}
                        </span>
                    </div>

                    <div className="overflow-x-auto max-h-96">
                        <table className="w-full text-sm">
                            <thead className="sticky top-0 bg-gray-100 dark:bg-gray-750">
                                <tr>
                                    <th className="text-left px-3 py-2 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                                        #
                                    </th>
                                    {displayColumns.map((col) => {
                                        const isExtra =
                                            col.startsWith('_EXTRA_')
                                        const label = isExtra
                                            ? `${col.replace('_EXTRA_', '')} (extra)`
                                            : kwCaptionMap.get(col) || col
                                        return (
                                            <th
                                                key={col}
                                                className={`text-left px-3 py-2 text-xs font-semibold uppercase whitespace-nowrap ${isExtra ? 'text-gray-400 italic' : 'text-gray-500'}`}
                                                title={col}
                                            >
                                                {label}
                                            </th>
                                        )
                                    })}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                {data
                                    .slice(0, PREVIEW_ROW_LIMIT)
                                    .map((row, idx) => (
                                        <tr
                                            key={idx}
                                            className="hover:bg-gray-50 dark:hover:bg-gray-800"
                                        >
                                            <td className="px-3 py-1.5 text-gray-400 whitespace-nowrap">
                                                {idx + 1}
                                            </td>
                                            {displayColumns.map((col) => (
                                                <td
                                                    key={col}
                                                    className="px-3 py-1.5 text-gray-700 dark:text-gray-300 whitespace-nowrap max-w-[200px] truncate"
                                                >
                                                    {row[col] !== undefined &&
                                                    row[col] !== null
                                                        ? String(row[col])
                                                        : ''}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Status */}
                {hardErrors.length > 0 ? (
                    <p className="text-sm text-red-600 dark:text-red-400">
                        Fix all errors before saving.
                    </p>
                ) : (
                    <div className="flex items-center gap-1.5 text-sm text-green-600 dark:text-green-400">
                        <CheckCircle2 className="w-4 h-4" />
                        Ready to save
                    </div>
                )}
            </div>
        </Card>
    )
}
