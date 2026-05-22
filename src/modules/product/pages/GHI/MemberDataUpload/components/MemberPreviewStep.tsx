/**
 * MemberPreviewStep — Step 4: Preview transformed data
 *
 * Shows transformed data in a table (first 100 rows), validation errors,
 * summary counts with all relationship types, demography generation checkbox.
 * Save button is rendered by the unified footer in MemberUploadWizard.
 */
import React, { useMemo, useState, useEffect } from 'react'
import {
    AlertTriangle,
    AlertCircle,
    CheckCircle2,
    Users,
    BarChart3,
    Pencil,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Card } from '@/components/ui/Card'
import { Tooltip } from '@/components/ui/Tooltip'
import type {
    TransformedMemberRecord,
    ITransformValidationError,
    IMemberDataKeyword,
} from '../../types/ghiMemberUpload.types'
import type { IDemographyRow } from '../../types/ghi.types'

interface MemberPreviewStepProps {
    data: TransformedMemberRecord[]
    errors: ITransformValidationError[]
    keywords: IMemberDataKeyword[]
    generateDemography: boolean
    onToggleDemography: (generate: boolean) => void
    generatedDemography: IDemographyRow[]
    onUpdateField?: (
        rowIndex: number,
        keyword: string,
        newValue: string | number
    ) => void
}

const PREVIEW_ROW_LIMIT = 100

const FIX_MODE_ROW_LIMIT = 100

export const MemberPreviewStep: React.FC<MemberPreviewStepProps> = ({
    data,
    errors,
    keywords,
    generateDemography,
    onToggleDemography,
    generatedDemography,
    onUpdateField,
}) => {
    const { t } = useTranslation()
    const [showErrors, setShowErrors] = useState(true)
    const [fixMode, setFixMode] = useState(false)

    const hardErrors = useMemo(
        () => errors.filter((e) => e.severity === 'hard'),
        [errors]
    )
    const warnings = useMemo(
        () => errors.filter((e) => e.severity === 'warning'),
        [errors]
    )

    // Auto-exit fix mode when all hard errors are resolved
    useEffect(() => {
        if (fixMode && hardErrors.length === 0) {
            setFixMode(false)
        }
    }, [fixMode, hardErrors.length])

    // Group hard errors by rowIndex for the fix table
    const errorsByRow = useMemo(() => {
        const map = new Map<number, ITransformValidationError[]>()
        for (const err of hardErrors) {
            const list = map.get(err.rowIndex) || []
            list.push(err)
            map.set(err.rowIndex, list)
        }
        return map
    }, [hardErrors])

    // Get columns to display — keyword columns first (by sequence), then _EXTRA_ columns
    const displayColumns = useMemo(() => {
        const keysWithData = new Set<string>()
        for (const row of data.slice(0, PREVIEW_ROW_LIMIT)) {
            for (const [key, val] of Object.entries(row)) {
                if (val !== '' && val !== undefined && val !== null) {
                    keysWithData.add(key)
                }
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

    // Summary stats
    const summary = useMemo(() => {
        const relationshipBreakdown: Record<string, number> = {}
        for (const row of data) {
            const rel = String(row['MEMBERDATARELATIONSHIP'] || 'Unknown')
            relationshipBreakdown[rel] = (relationshipBreakdown[rel] || 0) + 1
        }
        return { total: data.length, relationshipBreakdown }
    }, [data])

    const kwCaptionMap = useMemo(
        () => new Map(keywords.map((k) => [k.keyword, k.caption])),
        [keywords]
    )

    return (
        <Card variant="default" padding="none">
            <div className="space-y-4 p-4">
                {/* Summary cards — show all relationship types */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                    <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                        <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300">
                            <Users className="w-4 h-4" />
                            <span className="text-xs font-medium uppercase">
                                {t(
                                    'ghi.memberUpload.totalMembers',
                                    'Total Members'
                                )}
                            </span>
                        </div>
                        <p className="text-2xl font-bold text-blue-900 dark:text-blue-100 mt-1">
                            {summary.total}
                        </p>
                    </div>

                    {Object.entries(summary.relationshipBreakdown).map(
                        ([rel, count]) => (
                            <div
                                key={rel}
                                className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3"
                            >
                                <p
                                    className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase truncate"
                                    title={rel}
                                >
                                    {rel}
                                </p>
                                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1">
                                    {count}
                                </p>
                            </div>
                        )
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
                                        ? t(
                                              'ghi.memberUpload.hardErrors',
                                              '{{count}} error(s) must be fixed',
                                              {
                                                  count: String(
                                                      hardErrors.length
                                                  ),
                                              }
                                          )
                                        : t(
                                              'ghi.memberUpload.warnings',
                                              '{{count}} warning(s)',
                                              { count: String(warnings.length) }
                                          )}
                                </span>
                            </div>
                            <div className="flex items-center gap-2">
                                {hardErrors.length > 0 && onUpdateField && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setFixMode(!fixMode)
                                            setShowErrors(true)
                                        }}
                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                                            fixMode
                                                ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                                                : 'bg-white text-gray-600 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
                                        }`}
                                    >
                                        <Pencil className="w-3.5 h-3.5" />
                                        {fixMode
                                            ? t(
                                                  'ghi.memberUpload.fixingErrors',
                                                  'Fixing Errors'
                                              )
                                            : t(
                                                  'ghi.memberUpload.fixErrorsBtn',
                                                  'Fix Errors'
                                              )}
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setShowErrors(!showErrors)}
                                    className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                                >
                                    {showErrors ? 'Hide' : 'Show'}
                                </button>
                            </div>
                        </div>

                        {showErrors && !fixMode && (
                            <div className="max-h-48 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-700">
                                {errors.slice(0, 50).map((err, idx) => (
                                    <div
                                        key={idx}
                                        className={`px-4 py-2 text-sm ${
                                            err.severity === 'hard'
                                                ? 'text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950'
                                                : 'text-amber-700 dark:text-amber-300'
                                        }`}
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

                        {/* Inline error correction table */}
                        {showErrors && fixMode && hardErrors.length > 0 && (
                            <div className="max-h-80 overflow-y-auto">
                                <table className="w-full text-sm">
                                    <thead className="sticky top-0 bg-red-50 dark:bg-red-950">
                                        <tr>
                                            <th className="text-left px-3 py-2 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap w-16">
                                                {t(
                                                    'ghi.memberUpload.row',
                                                    'Row'
                                                )}
                                            </th>
                                            <th className="text-left px-3 py-2 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                                                {t(
                                                    'ghi.memberUpload.field',
                                                    'Field'
                                                )}
                                            </th>
                                            <th className="text-left px-3 py-2 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap w-56">
                                                {t(
                                                    'ghi.memberUpload.value',
                                                    'Value'
                                                )}
                                            </th>
                                            <th className="text-left px-3 py-2 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                                                {t(
                                                    'ghi.memberUpload.error',
                                                    'Error'
                                                )}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                        {[...errorsByRow.entries()]
                                            .slice(0, FIX_MODE_ROW_LIMIT)
                                            .map(([rowIdx, rowErrors]) =>
                                                rowErrors.map((err, errIdx) => (
                                                    <tr
                                                        key={`${rowIdx}-${err.keyword}`}
                                                        className={`${errIdx === 0 ? 'border-t-2 border-t-red-100 dark:border-t-red-900' : ''} bg-red-50/50 dark:bg-red-950/50`}
                                                    >
                                                        <td className="px-3 py-1.5 text-gray-500 whitespace-nowrap">
                                                            {errIdx === 0
                                                                ? rowIdx + 1
                                                                : ''}
                                                        </td>
                                                        <td className="px-3 py-1.5 text-gray-700 dark:text-gray-300 whitespace-nowrap">
                                                            {kwCaptionMap.get(
                                                                err.keyword
                                                            ) || err.keyword}
                                                        </td>
                                                        <td className="px-3 py-1.5">
                                                            <input
                                                                type="text"
                                                                defaultValue={String(
                                                                    data[
                                                                        rowIdx
                                                                    ]?.[
                                                                        err
                                                                            .keyword
                                                                    ] ?? ''
                                                                )}
                                                                onBlur={(e) =>
                                                                    onUpdateField?.(
                                                                        rowIdx,
                                                                        err.keyword,
                                                                        e.target
                                                                            .value
                                                                    )
                                                                }
                                                                onKeyDown={(
                                                                    e
                                                                ) => {
                                                                    if (
                                                                        e.key ===
                                                                        'Enter'
                                                                    ) {
                                                                        ;(
                                                                            e.target as HTMLInputElement
                                                                        ).blur()
                                                                    }
                                                                }}
                                                                className="w-full px-2 py-1 text-sm border border-red-300 dark:border-red-700 rounded bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                                            />
                                                        </td>
                                                        <td className="px-3 py-1.5 text-red-600 dark:text-red-400 text-xs">
                                                            {err.message}
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                    </tbody>
                                </table>
                                {errorsByRow.size > FIX_MODE_ROW_LIMIT && (
                                    <div className="px-4 py-2 text-xs text-gray-500 bg-gray-50 dark:bg-gray-800">
                                        ... and{' '}
                                        {errorsByRow.size - FIX_MODE_ROW_LIMIT}{' '}
                                        more rows with errors
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* Demography generation */}
                <div className="flex items-center gap-3 p-3 bg-purple-50 dark:bg-purple-950 border border-purple-200 dark:border-purple-800 rounded-lg">
                    <BarChart3 className="w-5 h-5 text-purple-600 dark:text-purple-400 flex-shrink-0" />
                    <div className="flex-1">
                        <p className="text-sm font-medium text-purple-800 dark:text-purple-200">
                            {t(
                                'ghi.memberUpload.autoDemography',
                                'Auto-generate demography from member data'
                            )}
                        </p>
                        {generateDemography &&
                            generatedDemography.length > 0 && (
                                <p className="text-xs text-purple-600 dark:text-purple-300 mt-0.5">
                                    {t(
                                        'ghi.memberUpload.demographyPreview',
                                        '{{rows}} age-band rows will be created',
                                        {
                                            rows: String(
                                                generatedDemography.length
                                            ),
                                        }
                                    )}
                                </p>
                            )}
                    </div>
                    <Tooltip
                        content="When enabled, demography (age-band x SI grid) will be auto-generated from member data and saved alongside"
                        position="left"
                    >
                        <label className="flex items-center gap-2 cursor-pointer flex-shrink-0">
                            <input
                                type="checkbox"
                                checked={generateDemography}
                                onChange={(e) =>
                                    onToggleDemography(e.target.checked)
                                }
                                className="rounded border-purple-400 text-purple-600 focus:ring-purple-500"
                            />
                            <span className="text-sm text-purple-700 dark:text-purple-300">
                                {t('ghi.memberUpload.generate', 'Generate')}
                            </span>
                        </label>
                    </Tooltip>
                </div>

                {/* Data preview table */}
                <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                    <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                        <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                            {t('ghi.memberUpload.dataPreview', 'Data Preview')}
                        </h4>
                        <span className="text-xs text-gray-500">
                            {data.length > PREVIEW_ROW_LIMIT
                                ? t(
                                      'ghi.memberUpload.showingRows',
                                      'Showing first {{limit}} of {{total}} rows',
                                      {
                                          limit: String(PREVIEW_ROW_LIMIT),
                                          total: String(data.length),
                                      }
                                  )
                                : t(
                                      'ghi.memberUpload.showingAllRows',
                                      '{{total}} rows',
                                      { total: String(data.length) }
                                  )}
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

                {/* Validation status (informational — save button is in the unified footer) */}
                {hardErrors.length > 0 ? (
                    <p className="text-sm text-red-600 dark:text-red-400">
                        {t(
                            'ghi.memberUpload.fixErrors',
                            'Fix all errors before saving.'
                        )}
                    </p>
                ) : (
                    <div className="flex items-center gap-1.5 text-sm text-green-600 dark:text-green-400">
                        <CheckCircle2 className="w-4 h-4" />
                        {t('ghi.memberUpload.readyToSave', 'Ready to save')}
                    </div>
                )}
            </div>
        </Card>
    )
}
