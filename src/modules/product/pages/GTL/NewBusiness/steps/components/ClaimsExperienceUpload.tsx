/**
 * ClaimsExperienceUpload - Upload claims experience data for Buhlmann credibility
 *
 * Configure years, download template, upload Excel, parse, show validation,
 * and apply EMR to pricing config.
 */
import clsx from 'clsx'
import {
    Download,
    Upload,
    FileSpreadsheet,
    AlertTriangle,
    CheckCircle2,
    Sliders,
} from 'lucide-react'
import React, { useState, useCallback, useRef } from 'react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/i18n'

import { GTL_EXPERIENCE_LIMITS } from '../../../constants/gtl'
import type {
    IGTLClaimsExperienceData,
    IGTLClaimsExperienceYear,
} from '../../../types/gtl.types'

interface IClaimsExperienceUploadProps {
    experienceData: IGTLClaimsExperienceData | null
    isUploading: boolean
    onDownloadTemplate: (years: number) => void
    onUpload: (file: File) => void
    onApplyEMR?: () => void
    onClear?: () => void
    emr?: number
    errors?: string[]
    warnings?: string[]
}

export const ClaimsExperienceUpload: React.FC<IClaimsExperienceUploadProps> = ({
    experienceData,
    isUploading,
    onDownloadTemplate,
    onUpload,
    onApplyEMR,
    onClear,
    emr,
    errors = [],
    warnings = [],
}) => {
    const { t } = useTranslation()
    const [years, setYears] = useState(GTL_EXPERIENCE_LIMITS.DEFAULT_YEARS)
    const fileInputRef = useRef<HTMLInputElement>(null)

    const handleFileSelect = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0]
            if (file) {
                onUpload(file)
            }
            if (fileInputRef.current) {
                fileInputRef.current.value = ''
            }
        },
        [onUpload]
    )

    const handleDrop = useCallback(
        (e: React.DragEvent) => {
            e.preventDefault()
            const file = e.dataTransfer.files[0]
            if (file) {
                onUpload(file)
            }
        },
        [onUpload]
    )

    const formatCurrency = (val: number): string =>
        val.toLocaleString('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0,
        })

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    {t(
                        'gtl.wizard.plans.claimsExperience',
                        'Claims Experience Data'
                    )}
                </h4>
            </div>

            {!experienceData ? (
                <>
                    {/* Years slider */}
                    <div className="flex items-center gap-3">
                        <Sliders className="w-3.5 h-3.5 text-gray-400" />
                        <label className="text-xs text-gray-600 dark:text-gray-400 whitespace-nowrap">
                            {t(
                                'gtl.wizard.plans.experienceYears',
                                'Years of data'
                            )}
                        </label>
                        <input
                            type="range"
                            min={GTL_EXPERIENCE_LIMITS.MIN_YEARS}
                            max={GTL_EXPERIENCE_LIMITS.MAX_YEARS}
                            value={years}
                            onChange={(e) => setYears(Number(e.target.value))}
                            className="flex-1 h-1 accent-primary-500"
                        />
                        <span className="text-xs font-semibold text-gray-900 dark:text-gray-100 w-6 text-center">
                            {years}
                        </span>
                    </div>

                    {/* Actions row */}
                    <div className="flex items-center gap-3">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onDownloadTemplate(years)}
                            className="text-xs!"
                        >
                            <Download className="w-3.5 h-3.5" />
                            {t(
                                'gtl.wizard.plans.downloadTemplate',
                                'Download Template'
                            )}
                        </Button>
                    </div>

                    {/* Upload dropzone */}
                    <div
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={handleDrop}
                        className="flex flex-col items-center justify-center py-8 border-2 border-dashed border-gray-200 dark:border-slate-700 rounded-xl hover:border-primary-300 dark:hover:border-primary-600 transition-colors cursor-pointer"
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".xlsx,.xls"
                            onChange={handleFileSelect}
                            className="hidden"
                        />
                        {isUploading ? (
                            <Loader2 className="w-8 h-8 text-primary-500 animate-spin mb-2" />
                        ) : (
                            <Upload className="w-8 h-8 text-gray-300 dark:text-gray-600 mb-2" />
                        )}
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            {isUploading
                                ? t(
                                      'gtl.wizard.plans.parsing',
                                      'Parsing claims data...'
                                  )
                                : t(
                                      'gtl.wizard.plans.dropOrBrowse',
                                      'Drop Excel file or click to browse'
                                  )}
                        </p>
                    </div>
                </>
            ) : (
                <>
                    {/* Parsed summary table */}
                    <div className="rounded-lg border border-gray-200 dark:border-slate-700 overflow-x-auto">
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700">
                                    <th className="px-3 py-2 text-left font-medium text-gray-500">
                                        Year
                                    </th>
                                    <th className="px-3 py-2 text-right font-medium text-gray-500">
                                        Lives
                                    </th>
                                    <th className="px-3 py-2 text-right font-medium text-gray-500">
                                        Premium
                                    </th>
                                    <th className="px-3 py-2 text-right font-medium text-gray-500">
                                        Claims
                                    </th>
                                    <th className="px-3 py-2 text-right font-medium text-gray-500">
                                        ICR
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {experienceData.summaryByYear.map(
                                    (year: IGTLClaimsExperienceYear) => (
                                        <tr
                                            key={year.policyYear}
                                            className="border-b border-gray-100 dark:border-slate-800 last:border-0"
                                        >
                                            <td className="px-3 py-2 text-gray-900 dark:text-gray-100 font-medium">
                                                {year.policyYear}
                                            </td>
                                            <td className="px-3 py-2 text-right text-gray-700 dark:text-gray-300">
                                                {year.totalLives.toLocaleString(
                                                    'en-IN'
                                                )}
                                            </td>
                                            <td className="px-3 py-2 text-right text-gray-700 dark:text-gray-300">
                                                {formatCurrency(
                                                    year.premiumPaid
                                                )}
                                            </td>
                                            <td className="px-3 py-2 text-right text-gray-700 dark:text-gray-300">
                                                {formatCurrency(
                                                    year.incurredClaims
                                                )}
                                            </td>
                                            <td className="px-3 py-2 text-right">
                                                <span
                                                    className={clsx(
                                                        'text-[10px] font-semibold px-1.5 py-0.5 rounded',
                                                        year.icr < 65
                                                            ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                                            : year.icr < 80
                                                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                                              : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                                    )}
                                                >
                                                    {year.icr.toFixed(1)}%
                                                </span>
                                            </td>
                                        </tr>
                                    )
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* EMR result and apply */}
                    {emr !== undefined && (
                        <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800/40">
                            <div className="flex-1">
                                <p className="text-[10px] text-primary-600 dark:text-primary-400 uppercase tracking-wider font-medium">
                                    {t(
                                        'gtl.wizard.plans.buhlmannEMR',
                                        'Buhlmann EMR'
                                    )}
                                </p>
                                <p className="text-lg font-bold text-primary-700 dark:text-primary-300">
                                    {emr.toFixed(3)}
                                </p>
                            </div>
                            {onApplyEMR && (
                                <Button
                                    size="sm"
                                    onClick={onApplyEMR}
                                    className="text-xs!"
                                >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    {t(
                                        'gtl.wizard.plans.applyToPricing',
                                        'Apply to Pricing'
                                    )}
                                </Button>
                            )}
                        </div>
                    )}

                    {/* Clear button */}
                    {onClear && (
                        <Button
                            variant="link"
                            size="sm"
                            onClick={onClear}
                            className="text-xs! text-gray-500! dark:text-gray-400! hover:text-red-500! dark:hover:text-red-400!"
                        >
                            {t(
                                'gtl.wizard.plans.clearData',
                                'Clear claims data'
                            )}
                        </Button>
                    )}
                </>
            )}

            {/* Errors */}
            {errors.length > 0 && (
                <div className="space-y-1">
                    {errors.map((err, i) => (
                        <div
                            key={`err-${i}`}
                            className="flex items-start gap-1.5 text-[11px] text-red-600 dark:text-red-400"
                        >
                            <AlertTriangle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                            <span>{err}</span>
                        </div>
                    ))}
                </div>
            )}

            {/* Warnings */}
            {warnings.length > 0 && (
                <div className="space-y-1">
                    {warnings.map((warn, i) => (
                        <div
                            key={`warn-${i}`}
                            className="flex items-start gap-1.5 text-[11px] text-amber-600 dark:text-amber-400"
                        >
                            <AlertTriangle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                            <span>{warn}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
