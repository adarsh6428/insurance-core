/**
 * ProgramVariationTable Component
 * Table for parameter-based program variations
 */
import { Plus, Trash2 } from 'lucide-react'

import { Select } from '@/components/ui'
import { DatePicker } from '@/components/ui/form-inputs/DatePicker'
import { useTranslation } from '@/context/LanguageContext'

import type { IParameterVariation } from '../../types'

interface ProgramVariationTableProps {
    parameterType: string
    variations: IParameterVariation[]
    availablePrograms: Array<{ id: string; code: string; name: string }>
    onParameterTypeChange: (value: string) => void
    onAddVariation: () => void
    onUpdateVariation: (
        variationId: string,
        updates: Partial<IParameterVariation>
    ) => void
    onDeleteVariation: (variationId: string) => void
    hasError?: boolean
}

const PARAMETER_TYPE_OPTIONS = [
    { value: 'TERRITORY', label: 'Territory' },
    { value: 'OCCUPATION', label: 'Occupation Class' },
    { value: 'SUMASSURED_BAND', label: 'Sum Assured Band' },
    { value: 'AGE_BAND', label: 'Age Band' },
    { value: 'COVERAGE', label: 'Coverage' },
]

export function ProgramVariationTable({
    parameterType,
    variations,
    availablePrograms,
    onParameterTypeChange,
    onAddVariation,
    onUpdateVariation,
    onDeleteVariation,
    hasError,
}: ProgramVariationTableProps) {
    const { t } = useTranslation()

    const programOptions = availablePrograms.map((p) => ({
        value: p.id,
        label: `${p.code} - ${p.name}`,
    }))

    return (
        <div className="space-y-4">
            {/* Parameter Type Selection */}
            <div className="flex items-center gap-4">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                    {t(
                        'reinsurance.reinsuranceProduct.parameterType',
                        'Parameter Type'
                    )}
                    :
                </label>
                <Select
                    value={parameterType}
                    onChange={(value) => onParameterTypeChange(value as string)}
                    options={PARAMETER_TYPE_OPTIONS}
                    placeholder={t('common.select', 'Select...')}
                    className="w-48"
                    size="sm"
                />
            </div>

            {/* Variations Table */}
            <div
                className={`bg-white dark:bg-slate-800 rounded-lg border overflow-hidden ${
                    hasError
                        ? 'border-rose-200 dark:border-rose-800'
                        : 'border-gray-200 dark:border-slate-700'
                }`}
            >
                <table className="w-full">
                    <thead>
                        <tr className="bg-gray-50 dark:bg-slate-900/50 border-b border-gray-200 dark:border-slate-700">
                            <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                                {t(
                                    'reinsurance.reinsuranceProduct.parameter',
                                    'Parameter'
                                )}
                            </th>
                            <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                                {t(
                                    'reinsurance.reinsuranceProduct.program',
                                    'Program'
                                )}
                            </th>
                            <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider w-32">
                                {t('common.fromDate', 'From Date')}
                            </th>
                            <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider w-32">
                                {t('common.toDate', 'To Date')}
                            </th>
                            <th className="px-4 py-2.5 w-12" />
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                        {variations.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={5}
                                    className="px-4 py-6 text-center text-sm text-gray-500 dark:text-gray-400"
                                >
                                    {t(
                                        'reinsurance.reinsuranceProduct.noVariations',
                                        'No variations added. Click "Add Row" to add a parameter variation.'
                                    )}
                                </td>
                            </tr>
                        ) : (
                            variations.map((variation) => (
                                <tr key={variation.id}>
                                    {/* Parameter Value */}
                                    <td className="px-4 py-2">
                                        <input
                                            type="text"
                                            value={variation.parameterValue}
                                            onChange={(e) =>
                                                onUpdateVariation(
                                                    variation.id,
                                                    {
                                                        parameterValue:
                                                            e.target.value,
                                                    }
                                                )
                                            }
                                            placeholder={t(
                                                'reinsurance.reinsuranceProduct.enterValue',
                                                'Enter value...'
                                            )}
                                            className="w-full h-9 px-3 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                                        />
                                    </td>

                                    {/* Program */}
                                    <td className="px-4 py-2">
                                        <Select
                                            value={variation.programId}
                                            onChange={(value) => {
                                                const program =
                                                    availablePrograms.find(
                                                        (p) => p.id === value
                                                    )
                                                onUpdateVariation(
                                                    variation.id,
                                                    {
                                                        programId:
                                                            value as string,
                                                        programCode:
                                                            program?.code,
                                                        programName:
                                                            program?.name,
                                                    }
                                                )
                                            }}
                                            options={programOptions}
                                            placeholder={t(
                                                'common.select',
                                                'Select...'
                                            )}
                                            searchable
                                            className="w-full"
                                            size="sm"
                                        />
                                    </td>

                                    {/* From Date */}
                                    <td className="px-4 py-2">
                                        <DatePicker
                                            value={null}
                                            onChange={() => {}}
                                            stringValue={variation.fromDate}
                                            onStringChange={(value) =>
                                                onUpdateVariation(
                                                    variation.id,
                                                    {
                                                        fromDate: value,
                                                    }
                                                )
                                            }
                                            placeholder={t(
                                                'common.selectDate',
                                                'Select date'
                                            )}
                                            size="sm"
                                        />
                                    </td>

                                    {/* To Date */}
                                    <td className="px-4 py-2">
                                        <DatePicker
                                            value={null}
                                            onChange={() => {}}
                                            stringValue={variation.toDate}
                                            onStringChange={(value) =>
                                                onUpdateVariation(
                                                    variation.id,
                                                    {
                                                        toDate: value,
                                                    }
                                                )
                                            }
                                            placeholder={t(
                                                'common.selectDate',
                                                'Select date'
                                            )}
                                            size="sm"
                                        />
                                    </td>

                                    {/* Delete */}
                                    <td className="px-4 py-2">
                                        <button
                                            onClick={() =>
                                                onDeleteVariation(variation.id)
                                            }
                                            className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded transition-colors"
                                            title={t('common.delete', 'Delete')}
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Add Row Button */}
            <button
                onClick={onAddVariation}
                className="flex items-center gap-2 px-4 py-2 text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-lg transition-colors"
            >
                <Plus className="w-4 h-4" />
                {t('reinsurance.reinsuranceProduct.addRow', 'Add Row')}
            </button>
        </div>
    )
}

export default ProgramVariationTable
