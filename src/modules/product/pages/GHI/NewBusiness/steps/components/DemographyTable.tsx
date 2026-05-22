/**
 * DemographyTable - Editable grid for GHI demography data
 *
 * Renders an age-band x sum-insured matrix where users enter member counts.
 * Rows represent age bands (0-18 through 76-100), columns represent SI levels,
 * and cells are integer member count inputs.
 *
 * Includes:
 * - Download Template / Upload Excel toolbar
 * - Row totals, column totals, grand total
 * - Summary card below
 */
import { Download, Upload, Loader2 } from 'lucide-react'
import React, { useCallback, useMemo, useState, useRef } from 'react'

import { formatCurrency } from '@/constants/currency'
import { GHI_AGE_BANDS } from '../../../constants/ghi'
import { useTranslation } from '@/context/LanguageContext'
import {
    generateDemographyTemplate,
    parseDemographyExcel,
} from '../../../services'
import type { DemographyParseResult } from '../../../services'
import { useUIStore } from '@/store'
import type { IDemographyRow } from '../../../types/ghi.types'

// =============================================================================
// Types
// =============================================================================

interface DemographyTableProps {
    /** Current demography rows */
    rows: IDemographyRow[]
    /** Available SI levels from policy configuration */
    siLevels: number[]
    /** Callback when demography data changes */
    onChange: (rows: IDemographyRow[]) => void
    /** Read-only mode */
    readOnly?: boolean
}

interface AgeBand {
    readonly fromAge: number
    readonly toAge: number
}

// =============================================================================
// Helper: Format age band label
// =============================================================================

const formatAgeBandLabel = (band: AgeBand): string => {
    return `${band.fromAge} - ${band.toAge}`
}

// =============================================================================
// Component
// =============================================================================

export const DemographyTable: React.FC<DemographyTableProps> = ({
    rows,
    siLevels,
    onChange,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const { showToast } = useUIStore()
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [uploading, setUploading] = useState(false)

    // ---------------------------------------------------------------------------
    // Data access helpers
    // ---------------------------------------------------------------------------

    /** Find matching row and return its count, or 0 if not found */
    const getCellCount = useCallback(
        (fromAge: number, toAge: number, si: number): number => {
            const match = rows.find(
                (r) =>
                    r.fromAge === fromAge &&
                    r.toAge === toAge &&
                    r.sumInsured === si
            )
            return match ? match.countOfMembers : 0
        },
        [rows]
    )

    /** Update, create, or remove a row for a given (ageBand, SI) cell */
    const handleCellChange = useCallback(
        (fromAge: number, toAge: number, si: number, count: number) => {
            const sanitizedCount = Math.max(0, Math.floor(count))

            // Find existing row index
            const existingIndex = rows.findIndex(
                (r) =>
                    r.fromAge === fromAge &&
                    r.toAge === toAge &&
                    r.sumInsured === si
            )

            let updatedRows: IDemographyRow[]

            if (sanitizedCount === 0) {
                // Remove the row if count is zero
                if (existingIndex >= 0) {
                    updatedRows = rows.filter((_, i) => i !== existingIndex)
                } else {
                    // Already absent, nothing to change
                    return
                }
            } else if (existingIndex >= 0) {
                // Update existing row
                updatedRows = rows.map((r, i) =>
                    i === existingIndex
                        ? { ...r, countOfMembers: sanitizedCount }
                        : r
                )
            } else {
                // Create new row
                updatedRows = [
                    ...rows,
                    {
                        fromAge,
                        toAge,
                        sumInsured: si,
                        countOfMembers: sanitizedCount,
                    },
                ]
            }

            onChange(updatedRows)
        },
        [rows, onChange]
    )

    // ---------------------------------------------------------------------------
    // Aggregation helpers (memoized)
    // ---------------------------------------------------------------------------

    /** Sum counts across all SI levels for a given age band */
    const getRowTotal = useCallback(
        (fromAge: number, toAge: number): number => {
            return rows
                .filter((r) => r.fromAge === fromAge && r.toAge === toAge)
                .reduce((sum, r) => sum + r.countOfMembers, 0)
        },
        [rows]
    )

    /** Sum counts across all age bands for a given SI level */
    const getColumnTotal = useCallback(
        (si: number): number => {
            return rows
                .filter((r) => r.sumInsured === si)
                .reduce((sum, r) => sum + r.countOfMembers, 0)
        },
        [rows]
    )

    /** Sum of all member counts */
    const grandTotal = useMemo(() => {
        return rows.reduce((sum, r) => sum + r.countOfMembers, 0)
    }, [rows])

    // ---------------------------------------------------------------------------
    // Download / Upload handlers
    // ---------------------------------------------------------------------------

    /** Download Excel template (pre-filled with current data if any) */
    const handleDownload = useCallback(async () => {
        try {
            const blob = await generateDemographyTemplate(siLevels, rows)
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = 'GHI_Demography_Template.xlsx'
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            URL.revokeObjectURL(url)
        } catch {
            showToast(
                t(
                    'ghi.demography.downloadFailed',
                    'Failed to generate template'
                ),
                'error'
            )
        }
    }, [siLevels, rows, showToast, t])

    /** Upload Excel, parse, validate SI levels, and update demography rows */
    const handleUpload = useCallback(
        async (event: React.ChangeEvent<HTMLInputElement>) => {
            const file = event.target.files?.[0]
            if (!file) return

            setUploading(true)
            try {
                const result: DemographyParseResult =
                    await parseDemographyExcel(file)
                const { rows: parsedRows, detectedSiLevels } = result

                // Validate SI levels: filter to only include SI levels in the current config
                const configuredSiSet = new Set(siLevels)
                const unmatchedSIs = detectedSiLevels.filter(
                    (si) => !configuredSiSet.has(si)
                )
                const validRows =
                    unmatchedSIs.length > 0
                        ? parsedRows.filter((r) =>
                              configuredSiSet.has(r.sumInsured)
                          )
                        : parsedRows

                onChange(validRows)

                const totalCount = validRows.reduce(
                    (sum, r) => sum + r.countOfMembers,
                    0
                )

                if (unmatchedSIs.length > 0 && validRows.length > 0) {
                    // Partial match — imported matching columns, warned about mismatches
                    showToast(
                        t(
                            'ghi.demography.uploadPartial',
                            '{{count}} lives imported. Columns for SI {{skipped}} were skipped (not in current config).',
                            {
                                count: totalCount,
                                skipped: unmatchedSIs.join(', '),
                            }
                        ),
                        'warning'
                    )
                } else if (unmatchedSIs.length > 0 && validRows.length === 0) {
                    // No matching SI levels at all
                    showToast(
                        t(
                            'ghi.demography.uploadNoMatch',
                            'No matching Sum Insured columns. File has {{fileSI}} but policy config has {{configSI}}.',
                            {
                                fileSI: detectedSiLevels.join(', '),
                                configSI: siLevels.join(', '),
                            }
                        ),
                        'error'
                    )
                } else {
                    showToast(
                        t(
                            'ghi.demography.uploadSuccess',
                            '{{count}} lives imported successfully',
                            {
                                count: totalCount,
                            }
                        ),
                        'success'
                    )
                }
            } catch (error) {
                const msg =
                    error instanceof Error ? error.message : 'Upload failed'
                showToast(msg, 'error')
            } finally {
                setUploading(false)
                if (fileInputRef.current) {
                    fileInputRef.current.value = ''
                }
            }
        },
        [onChange, showToast, t, siLevels]
    )

    // ---------------------------------------------------------------------------
    // Render
    // ---------------------------------------------------------------------------

    return (
        <div className="space-y-4">
            {/* Toolbar: Download + Upload */}
            <div className="flex items-center gap-3">
                <button
                    type="button"
                    onClick={handleDownload}
                    className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
                >
                    <Download className="w-3.5 h-3.5" />
                    {t('ghi.demography.downloadTemplate', 'Download Template')}
                </button>

                {!readOnly && (
                    <label className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border border-primary-300 dark:border-primary-700 text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-slate-700 cursor-pointer transition-colors">
                        {uploading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                            <Upload className="w-3.5 h-3.5" />
                        )}
                        {uploading
                            ? t('ghi.demography.uploading', 'Processing...')
                            : t('ghi.demography.uploadExcel', 'Upload Excel')}
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".xlsx,.xls"
                            onChange={handleUpload}
                            className="hidden"
                            disabled={uploading || readOnly}
                        />
                    </label>
                )}
            </div>

            {/* Scrollable table container */}
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    {/* ---- Header ---- */}
                    <thead>
                        <tr className="bg-gray-50 dark:bg-slate-700">
                            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                {t('ghi.demography.ageBand', 'Age Band')}
                            </th>
                            {siLevels.map((si) => (
                                <th
                                    key={si}
                                    className="px-3 py-2 text-center text-xs font-medium text-gray-500 dark:text-gray-400"
                                >
                                    {formatCurrency(si)}
                                </th>
                            ))}
                            <th className="px-3 py-2 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase bg-gray-100 dark:bg-slate-600">
                                {t('ghi.demography.total', 'Total')}
                            </th>
                        </tr>
                    </thead>

                    {/* ---- Body: Age band rows ---- */}
                    <tbody>
                        {GHI_AGE_BANDS.map((band) => {
                            const rowTotal = getRowTotal(
                                band.fromAge,
                                band.toAge
                            )

                            return (
                                <tr
                                    key={`${band.fromAge}-${band.toAge}`}
                                    className="border-b border-gray-100 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700"
                                >
                                    {/* Age band label */}
                                    <td className="px-3 py-2 text-gray-700 dark:text-gray-300 font-medium whitespace-nowrap">
                                        {formatAgeBandLabel(band)}
                                    </td>

                                    {/* SI cells */}
                                    {siLevels.map((si) => (
                                        <td
                                            key={si}
                                            className="px-3 py-2 text-center"
                                        >
                                            <input
                                                type="number"
                                                min="0"
                                                value={
                                                    getCellCount(
                                                        band.fromAge,
                                                        band.toAge,
                                                        si
                                                    ) || ''
                                                }
                                                onChange={(e) =>
                                                    handleCellChange(
                                                        band.fromAge,
                                                        band.toAge,
                                                        si,
                                                        parseInt(
                                                            e.target.value
                                                        ) || 0
                                                    )
                                                }
                                                className="input-base input-sm w-20 text-center"
                                                disabled={readOnly}
                                                aria-label={`${formatAgeBandLabel(band)} - ${formatCurrency(si)}`}
                                            />
                                        </td>
                                    ))}

                                    {/* Row total */}
                                    <td className="px-3 py-2 text-center font-semibold text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-slate-600">
                                        {rowTotal}
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>

                    {/* ---- Footer: Column totals ---- */}
                    <tfoot>
                        <tr className="bg-gray-100 dark:bg-slate-600 font-medium">
                            <td className="px-3 py-2 text-gray-700 dark:text-gray-300 uppercase text-xs">
                                {t('ghi.demography.total', 'Total')}
                            </td>
                            {siLevels.map((si) => (
                                <td
                                    key={si}
                                    className="px-3 py-2 text-center font-semibold text-gray-900 dark:text-gray-100"
                                >
                                    {getColumnTotal(si)}
                                </td>
                            ))}
                            <td className="px-3 py-2 text-center font-bold text-primary-700 dark:text-primary-300 bg-gray-200 dark:bg-slate-500">
                                {grandTotal}
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>

            {/* ---- Summary cards ---- */}
            <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-primary-50 dark:bg-slate-700 rounded-lg p-3 text-center">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                        {t('ghi.demography.totalLives', 'Total Lives')}
                    </div>
                    <div className="text-lg font-semibold text-primary-700 dark:text-primary-300">
                        {grandTotal}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default DemographyTable
