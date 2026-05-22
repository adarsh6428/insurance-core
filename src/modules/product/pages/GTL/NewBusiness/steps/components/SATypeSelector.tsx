/**
 * SATypeSelector - Sum Assured structure selector for GTL plans
 *
 * Radio buttons: Flat, Graded, Salary Multiple, Designation, Custom Upload
 * with corresponding config inputs and preview of resulting SA distribution.
 */
import clsx from 'clsx'
import React, { useMemo } from 'react'

import { useTranslation } from '@/i18n'
import { formatAmount } from '@/utils/formatters'

import { GTL_SA_TYPES } from '../../../constants/gtl'
import type { IGTLDesignationMapping } from '../../../types/gtl.types'

import { DesignationMappingTable } from './DesignationMappingTable'

interface ISATypeSelectorProps {
    saType: string
    onSATypeChange: (type: string) => void
    flatAmount?: number
    onFlatAmountChange?: (amount: number) => void
    salaryMultiplier?: number
    onSalaryMultiplierChange?: (multiplier: number) => void
    totalMembers?: number
    readOnly?: boolean
    designationMappings?: IGTLDesignationMapping[]
    onDesignationMappingsChange?: (mappings: IGTLDesignationMapping[]) => void
}

const SA_TYPE_OPTIONS = [
    {
        value: GTL_SA_TYPES.FLAT,
        label: 'Flat SA',
        description: 'Same sum assured for all members',
    },
    {
        value: GTL_SA_TYPES.MULTIPLE_OF_SALARY,
        label: 'Multiple of Salary',
        description: 'SA as multiplier of annual salary',
    },
    {
        value: GTL_SA_TYPES.DESIGNATION,
        label: 'Designation SA',
        description: 'Sum assured based on member designation/grade',
    },
    {
        value: GTL_SA_TYPES.CUSTOM_UPLOAD,
        label: 'Custom Upload',
        description: 'SA provided per member in upload template',
    },
]

const MULTIPLIER_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 10]

export const SATypeSelector: React.FC<ISATypeSelectorProps> = ({
    saType,
    onSATypeChange,
    flatAmount = 0,
    onFlatAmountChange,
    salaryMultiplier = 1,
    onSalaryMultiplierChange,
    totalMembers,
    readOnly,
    designationMappings = [],
    onDesignationMappingsChange,
}) => {
    const { t } = useTranslation()

    const previewText = useMemo(() => {
        if (saType === GTL_SA_TYPES.FLAT && flatAmount > 0) {
            const totalSA = totalMembers
                ? flatAmount * totalMembers
                : flatAmount
            return `${formatAmount(flatAmount)} per member${totalMembers ? ` | Total SA: ${formatAmount(totalSA)}` : ''}`
        }
        if (
            saType === GTL_SA_TYPES.MULTIPLE_OF_SALARY &&
            salaryMultiplier > 0
        ) {
            return `${salaryMultiplier}x annual salary`
        }
        if (
            saType === GTL_SA_TYPES.DESIGNATION &&
            designationMappings.length > 0
        ) {
            const amounts = designationMappings
                .map((m) => m.sumAssured)
                .filter((a) => a > 0)
            if (amounts.length > 0) {
                const min = Math.min(...amounts)
                const max = Math.max(...amounts)
                return `${designationMappings.length} designations | SA range: ${formatAmount(min)} - ${formatAmount(max)}`
            }
            return `${designationMappings.length} designations configured`
        }
        if (saType === GTL_SA_TYPES.CUSTOM_UPLOAD) {
            return 'Per-member SA from upload'
        }
        return null
    }, [
        saType,
        flatAmount,
        salaryMultiplier,
        totalMembers,
        designationMappings,
    ])

    return (
        <div className="space-y-4">
            <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                {t('gtl.wizard.plans.saType', 'Sum Assured Type')}
            </label>

            {/* SA Type radio buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {SA_TYPE_OPTIONS.map((opt) => (
                    <button
                        key={opt.value}
                        type="button"
                        onClick={() => !readOnly && onSATypeChange(opt.value)}
                        disabled={readOnly}
                        className={clsx(
                            'flex flex-col p-3 rounded-lg border-2 text-left transition-all',
                            saType === opt.value
                                ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                                : 'border-gray-200 dark:border-slate-700 hover:border-gray-300 dark:hover:border-slate-600',
                            readOnly && 'cursor-not-allowed opacity-60'
                        )}
                    >
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {opt.label}
                        </span>
                        <span className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                            {opt.description}
                        </span>
                    </button>
                ))}
            </div>

            {/* Config input based on SA type */}
            {saType === GTL_SA_TYPES.FLAT && (
                <div className="flex items-center gap-3">
                    <label className="text-xs text-gray-600 dark:text-gray-400 whitespace-nowrap">
                        {t('gtl.wizard.plans.flatSA', 'Flat Sum Assured')}
                    </label>
                    <input
                        type="number"
                        value={flatAmount || ''}
                        onChange={(e) =>
                            onFlatAmountChange?.(Number(e.target.value))
                        }
                        disabled={readOnly}
                        placeholder="e.g. 1000000"
                        className="flex-1 text-sm border border-gray-300 dark:border-slate-600 rounded-md px-3 py-1.5 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 disabled:opacity-50"
                    />
                </div>
            )}

            {saType === GTL_SA_TYPES.MULTIPLE_OF_SALARY && (
                <div className="space-y-2">
                    <label className="text-xs text-gray-600 dark:text-gray-400 whitespace-nowrap">
                        {t('gtl.wizard.plans.multiplier', 'Salary Multiplier')}
                    </label>
                    <div className="flex items-center gap-3">
                        <div className="flex gap-1.5 flex-wrap">
                            {MULTIPLIER_OPTIONS.map((m) => (
                                <button
                                    key={m}
                                    type="button"
                                    onClick={() =>
                                        !readOnly &&
                                        onSalaryMultiplierChange?.(m)
                                    }
                                    disabled={readOnly}
                                    className={clsx(
                                        'px-3 py-1.5 text-xs font-medium rounded-md border transition-colors',
                                        salaryMultiplier === m
                                            ? 'border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-900/20 dark:text-primary-300'
                                            : 'border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800',
                                        readOnly &&
                                            'cursor-not-allowed opacity-60'
                                    )}
                                >
                                    {m}x
                                </button>
                            ))}
                        </div>
                        <div className="flex items-center gap-1.5">
                            <span className="text-xs text-gray-400">or</span>
                            <input
                                type="number"
                                value={salaryMultiplier}
                                onChange={(e) =>
                                    onSalaryMultiplierChange?.(
                                        Number(e.target.value)
                                    )
                                }
                                disabled={readOnly}
                                step="0.5"
                                min="0.5"
                                placeholder="Custom"
                                className="w-20 text-xs border border-gray-300 dark:border-slate-600 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 disabled:opacity-50"
                            />
                            <span className="text-xs text-gray-500">x</span>
                        </div>
                    </div>
                </div>
            )}

            {saType === GTL_SA_TYPES.DESIGNATION && (
                <DesignationMappingTable
                    mappings={designationMappings}
                    onMappingsChange={(updated) =>
                        onDesignationMappingsChange?.(updated)
                    }
                    readOnly={readOnly}
                />
            )}

            {saType === GTL_SA_TYPES.CUSTOM_UPLOAD && (
                <div className="text-xs text-gray-500 dark:text-gray-400 italic px-3 py-2 rounded-lg bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800/30">
                    {t(
                        'gtl.wizard.plans.customUploadNote',
                        'Sum assured will be provided per member in the upload template.'
                    )}
                </div>
            )}

            {/* SA distribution preview */}
            {previewText && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700">
                    <span className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-wider font-medium">
                        {t('gtl.wizard.plans.saPreview', 'Preview')}
                    </span>
                    <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                        {previewText}
                    </span>
                </div>
            )}
        </div>
    )
}
