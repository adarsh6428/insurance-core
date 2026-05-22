/**
 * MemberPreviewStep -- Step 4: Preview transformed data
 *
 * Shows transformed member data in a table, validation errors,
 * GTL-specific summary stats (total members, valid/invalid, total SA,
 * above-FCL count), nomination validation summary, and
 * auto-generate demography option.
 *
 * Save button is rendered by the unified footer in MemberUploadWizard.
 */
import {
    AlertTriangle,
    AlertCircle,
    CheckCircle2,
    Users,
    BarChart3,
    Shield,
    Pencil,
    DollarSign,
} from 'lucide-react'
import React, { useMemo, useState, useEffect } from 'react'

import { Card } from '@/components/ui/Card'
import { Tooltip } from '@/components/ui/Tooltip'
import { useTranslation } from '@/context/LanguageContext'

import type { IGTLDemographyRow } from '../../types/gtl.types'

import type {
    TransformedMemberRecord,
    ITransformValidationError,
    IMemberDataKeyword,
} from '@/shared/types/ghiMemberUpload.types'

interface IMemberPreviewStepProps {
    data: TransformedMemberRecord[]
    errors: ITransformValidationError[]
    keywords: IMemberDataKeyword[]
    generateDemography: boolean
    onToggleDemography: (generate: boolean) => void
    generatedDemography: IGTLDemographyRow[]
    onUpdateField?: (
        rowIndex: number,
        keyword: string,
        newValue: string | number
    ) => void
    hideDemography?: boolean
}

const PREVIEW_ROW_LIMIT = 100
const FIX_MODE_ROW_LIMIT = 100

export const MemberPreviewStep: React.FC<IMemberPreviewStepProps> = ({
    data,
    errors,
    keywords,
    generateDemography,
    onToggleDemography,
    generatedDemography,
    onUpdateField,
    hideDemography,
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

    // Get columns to display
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

    // GTL-specific summary stats
    const summary = useMemo(() => {
        let totalSA = 0
        let aboveFCLCount = 0
        const genderBreakdown: Record<string, number> = {}
        const occClassBreakdown: Record<string, number> = {}
        const nominationIssues: string[] = []

        // Track nomination shares per employee
        const empNomShares = new Map<
            string,
            { total: number; rows: number[] }
        >()

        for (let i = 0; i < data.length; i++) {
            const row = data[i]

            // Sum assured
            const sa =
                typeof row['SUMASSURED'] === 'number'
                    ? row['SUMASSURED']
                    : parseFloat(String(row['SUMASSURED'] || '0'))
            if (!isNaN(sa)) totalSA += sa

            // FCL tracking
            if (row['isAboveFCL'] === true || row['isAboveFCL'] === 'true') {
                aboveFCLCount++
            }

            // Gender breakdown
            const gender = String(row['GENDER'] || 'Unknown').trim()
            if (gender)
                genderBreakdown[gender] = (genderBreakdown[gender] || 0) + 1

            // Occupation class breakdown
            const occClass = String(row['OCCUPATIONCLASS'] || '').trim()
            if (occClass)
                occClassBreakdown[occClass] =
                    (occClassBreakdown[occClass] || 0) + 1

            // Nomination shares tracking
            const empId = String(row['EMPLOYEEID'] || `__ROW_${i}__`).trim()
            const nomShare =
                typeof row['NOMINEECONTRIBUTION'] === 'number'
                    ? row['NOMINEECONTRIBUTION']
                    : parseFloat(String(row['NOMINEECONTRIBUTION'] || '0'))
            if (nomShare > 0) {
                const existing = empNomShares.get(empId)
                if (existing) {
                    existing.total += nomShare
                    existing.rows.push(i)
                } else {
                    empNomShares.set(empId, { total: nomShare, rows: [i] })
                }
            }
        }

        // Check nomination share totals
        for (const [empId, info] of empNomShares) {
            if (info.total > 0 && Math.abs(info.total - 100) > 0.01) {
                const display = empId.startsWith('__ROW_')
                    ? `Row ${info.rows[0] + 1}`
                    : empId
                nominationIssues.push(`${display}: ${info.total}%`)
            }
        }

        const validCount =
            data.length - new Set(hardErrors.map((e) => e.rowIndex)).size

        return {
            total: data.length,
            validCount,
            invalidCount: data.length - validCount,
            totalSA,
            aboveFCLCount,
            genderBreakdown,
            occClassBreakdown,
            nominationIssues,
        }
    }, [data, hardErrors])

    const kwCaptionMap = useMemo(
        () => new Map(keywords.map((k) => [k.keyword, k.caption])),
        [keywords]
    )

    /** Format large numbers with commas */
    const formatNumber = (n: number): string => {
        return n.toLocaleString('en-IN')
    }

    return (
        <Card variant="default" padding="none">
            <div className="space-y-4 p-4">
                {/* Summary cards -- GTL-specific stats */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                    <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                        <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300">
                            <Users className="w-4 h-4" />
                            <span className="text-xs font-medium uppercase">
                                {t(
                                    'gtl.memberUpload.totalMembers',
                                    'Total Members'
                                )}
                            </span>
                        </div>
                        <p className="text-2xl font-bold text-blue-900 dark:text-blue-100 mt-1">
                            {summary.total}
                        </p>
                    </div>

                    <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg p-3">
                        <div className="flex items-center gap-2 text-green-700 dark:text-green-300">
                            <CheckCircle2 className="w-4 h-4" />
                            <span className="text-xs font-medium uppercase">
                                {t('gtl.memberUpload.valid', 'Valid')}
                            </span>
                        </div>
                        <p className="text-2xl font-bold text-green-900 dark:text-green-100 mt-1">
                            {summary.validCount}
                        </p>
                    </div>

                    {summary.invalidCount > 0 && (
                        <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg p-3">
                            <div className="flex items-center gap-2 text-red-700 dark:text-red-300">
                                <AlertCircle className="w-4 h-4" />
                                <span className="text-xs font-medium uppercase">
                                    {t('gtl.memberUpload.invalid', 'Invalid')}
                                </span>
                            </div>
                            <p className="text-2xl font-bold text-red-900 dark:text-red-100 mt-1">
                                {summary.invalidCount}
                            </p>
                        </div>
                    )}

                    <div className="bg-purple-50 dark:bg-purple-950 border border-purple-200 dark:border-purple-800 rounded-lg p-3">
                        <div className="flex items-center gap-2 text-purple-700 dark:text-purple-300">
                            <DollarSign className="w-4 h-4" />
                            <span className="text-xs font-medium uppercase">
                                {t('gtl.memberUpload.totalSA', 'Total SA')}
                            </span>
                        </div>
                        <p className="text-lg font-bold text-purple-900 dark:text-purple-100 mt-1">
                            {formatNumber(summary.totalSA)}
                        </p>
                    </div>

                    {summary.aboveFCLCount > 0 && (
                        <div className="bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
                            <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300">
                                <Shield className="w-4 h-4" />
                                <span className="text-xs font-medium uppercase">
                                    {t(
                                        'gtl.memberUpload.aboveFCL',
                                        'Above FCL'
                                    )}
                                </span>
                            </div>
                            <p className="text-2xl font-bold text-amber-900 dark:text-amber-100 mt-1">
                                {summary.aboveFCLCount}
                            </p>
                        </div>
                    )}
                </div>

                {/* Nomination validation summary */}
                {summary.nominationIssues.length > 0 && (
                    <div className="flex items-start gap-2 p-3 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg">
                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
                        <div>
                            <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
                                {t(
                                    'gtl.memberUpload.nominationIssues',
                                    'Nomination share issues (must total 100%)'
                                )}
                            </p>
                            <ul className="mt-1 text-xs text-amber-700 dark:text-amber-300 space-y-0.5">
                                {summary.nominationIssues
                                    .slice(0, 5)
                                    .map((issue, idx) => (
                                        <li key={idx}>{issue}</li>
                                    ))}
                                {summary.nominationIssues.length > 5 && (
                                    <li>
                                        ... and{' '}
                                        {summary.nominationIssues.length - 5}{' '}
                                        more
                                    </li>
                                )}
                            </ul>
                        </div>
                    </div>
                )}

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
                                              'gtl.memberUpload.hardErrors',
                                              '{{count}} error(s) must be fixed',
                                              {
                                                  count: String(
                                                      hardErrors.length
                                                  ),
                                              }
                                          )
                                        : t(
                                              'gtl.memberUpload.warnings',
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
                                                  'gtl.memberUpload.fixingErrors',
                                                  'Fixing Errors'
                                              )
                                            : t(
                                                  'gtl.memberUpload.fixErrorsBtn',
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
                                                    'gtl.memberUpload.row',
                                                    'Row'
                                                )}
                                            </th>
                                            <th className="text-left px-3 py-2 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                                                {t(
                                                    'gtl.memberUpload.field',
                                                    'Field'
                                                )}
                                            </th>
                                            <th className="text-left px-3 py-2 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap w-56">
                                                {t(
                                                    'gtl.memberUpload.value',
                                                    'Value'
                                                )}
                                            </th>
                                            <th className="text-left px-3 py-2 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                                                {t(
                                                    'gtl.memberUpload.error',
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
                {!hideDemography && (
                    <div className="flex items-center gap-3 p-3 bg-purple-50 dark:bg-purple-950 border border-purple-200 dark:border-purple-800 rounded-lg">
                        <BarChart3 className="w-5 h-5 text-purple-600 dark:text-purple-400 flex-shrink-0" />
                        <div className="flex-1">
                            <p className="text-sm font-medium text-purple-800 dark:text-purple-200">
                                {t(
                                    'gtl.memberUpload.autoDemography',
                                    'Auto-generate demography from member data'
                                )}
                            </p>
                            {generateDemography &&
                                generatedDemography.length > 0 && (
                                    <p className="text-xs text-purple-600 dark:text-purple-300 mt-0.5">
                                        {t(
                                            'gtl.memberUpload.demographyPreview',
                                            '{{rows}} age-band x occupation class rows will be created',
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
                            content="When enabled, demography (age-band x occupation class x SA grid) will be auto-generated from member data and saved alongside"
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
                                    {t('gtl.memberUpload.generate', 'Generate')}
                                </span>
                            </label>
                        </Tooltip>
                    </div>
                )}

                {/* Data preview table */}
                <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                    <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                        <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                            {t('gtl.memberUpload.dataPreview', 'Data Preview')}
                        </h4>
                        <span className="text-xs text-gray-500">
                            {data.length > PREVIEW_ROW_LIMIT
                                ? t(
                                      'gtl.memberUpload.showingRows',
                                      'Showing first {{limit}} of {{total}} rows',
                                      {
                                          limit: String(PREVIEW_ROW_LIMIT),
                                          total: String(data.length),
                                      }
                                  )
                                : t(
                                      'gtl.memberUpload.showingAllRows',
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
                                    .map((row, idx) => {
                                        const hasError = errorsByRow.has(idx)
                                        return (
                                            <tr
                                                key={idx}
                                                className={`hover:bg-gray-50 dark:hover:bg-gray-800 ${
                                                    hasError
                                                        ? 'bg-red-50/30 dark:bg-red-950/20'
                                                        : ''
                                                }`}
                                            >
                                                <td className="px-3 py-1.5 text-gray-400 whitespace-nowrap">
                                                    {idx + 1}
                                                </td>
                                                {displayColumns.map((col) => (
                                                    <td
                                                        key={col}
                                                        className="px-3 py-1.5 text-gray-700 dark:text-gray-300 whitespace-nowrap max-w-[200px] truncate"
                                                    >
                                                        {row[col] !==
                                                            undefined &&
                                                        row[col] !== null
                                                            ? String(row[col])
                                                            : ''}
                                                    </td>
                                                ))}
                                            </tr>
                                        )
                                    })}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Validation status */}
                {hardErrors.length > 0 ? (
                    <p className="text-sm text-red-600 dark:text-red-400">
                        {t(
                            'gtl.memberUpload.fixErrors',
                            'Fix all errors before saving.'
                        )}
                    </p>
                ) : (
                    <div className="flex items-center gap-1.5 text-sm text-green-600 dark:text-green-400">
                        <CheckCircle2 className="w-4 h-4" />
                        {t('gtl.memberUpload.readyToSave', 'Ready to save')}
                    </div>
                )}
            </div>
        </Card>
    )
}
