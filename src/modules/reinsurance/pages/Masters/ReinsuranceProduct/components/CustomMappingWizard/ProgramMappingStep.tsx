/**
 * ProgramMappingStep Component
 * Step 2: Map reinsurance programs to cessions
 */
import { Info, GitBranch } from 'lucide-react'

import { Select } from '@/components/ui'
import { DatePicker } from '@/components/ui/form-inputs/DatePicker'
import { useTranslation } from '@/context/LanguageContext'

import type { ICessionProgramMapping, IParameterVariation } from '../../types'

import { ProgramVariationTable } from './ProgramVariationTable'

interface ProgramMappingStepProps {
    programMappings: ICessionProgramMapping[]
    availablePrograms: Array<{ id: string; code: string; name: string }>
    errors: Record<string, string>
    onUpdateMapping: (
        cessionId: string,
        updates: Partial<ICessionProgramMapping>
    ) => void
    onToggleVariation: (cessionId: string, hasVariation: boolean) => void
    onAddVariation: (cessionId: string) => void
    onUpdateVariation: (
        cessionId: string,
        variationId: string,
        updates: Partial<IParameterVariation>
    ) => void
    onDeleteVariation: (cessionId: string, variationId: string) => void
}

export function ProgramMappingStep({
    programMappings,
    availablePrograms,
    errors,
    onUpdateMapping,
    onToggleVariation,
    onAddVariation,
    onUpdateVariation,
    onDeleteVariation,
}: ProgramMappingStepProps) {
    const { t } = useTranslation()

    const programOptions = availablePrograms.map((p) => ({
        value: p.id,
        label: `${p.code} - ${p.name}`,
    }))

    return (
        <div className="space-y-6">
            {/* Info Banner */}
            <div className="flex items-start gap-3 p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg border border-emerald-100 dark:border-emerald-900">
                <Info className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                    <h3 className="font-medium text-emerald-800 dark:text-emerald-300">
                        {t(
                            'reinsurance.reinsuranceProduct.programMappingTitle',
                            'Map Reinsurance Programs to Cessions'
                        )}
                    </h3>
                    <p className="text-sm text-emerald-600 dark:text-emerald-400 mt-1">
                        {t(
                            'reinsurance.reinsuranceProduct.programMappingDesc',
                            'For each cession, select the reinsurance program. You can also set up parameter-based variations if the program varies based on factors like territory or sum assured.'
                        )}
                    </p>
                </div>
            </div>

            {/* Cession Program Mappings */}
            <div className="space-y-6">
                {programMappings.map((mapping, index) => (
                    <div
                        key={mapping.cessionId}
                        className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden"
                    >
                        {/* Cession Header */}
                        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-900/50">
                            <div className="flex items-center gap-3">
                                <span className="flex items-center justify-center w-7 h-7 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 text-sm font-semibold">
                                    {index + 1}
                                </span>
                                <div>
                                    <div className="font-medium text-gray-900 dark:text-white">
                                        {mapping.cessionName}
                                    </div>
                                    <div className="text-xs text-gray-500 dark:text-gray-400">
                                        {mapping.ruleCount}{' '}
                                        {mapping.ruleCount === 1
                                            ? t(
                                                  'reinsurance.reinsuranceProduct.condition',
                                                  'condition'
                                              )
                                            : t(
                                                  'reinsurance.reinsuranceProduct.conditions',
                                                  'conditions'
                                              )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Mapping Content */}
                        <div className="p-4 space-y-4">
                            {/* Variation Question */}
                            {!mapping.hasVariation && !mapping.programId && (
                                <div className="p-4 border-2 border-dashed border-gray-200 dark:border-slate-700 rounded-lg">
                                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                                        {t(
                                            'reinsurance.reinsuranceProduct.variationQuestion',
                                            'Does the program vary based on any parameter?'
                                        )}
                                    </p>
                                    <div className="flex items-center gap-3">
                                        <button
                                            onClick={() =>
                                                onToggleVariation(
                                                    mapping.cessionId,
                                                    true
                                                )
                                            }
                                            className="flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700 rounded-lg transition-colors"
                                        >
                                            <GitBranch className="w-4 h-4" />
                                            {t(
                                                'reinsurance.reinsuranceProduct.yesItVaries',
                                                'Yes, it varies'
                                            )}
                                        </button>
                                        <button
                                            onClick={() =>
                                                onToggleVariation(
                                                    mapping.cessionId,
                                                    false
                                                )
                                            }
                                            className="px-4 py-2 border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700 rounded-lg transition-colors"
                                        >
                                            {t(
                                                'reinsurance.reinsuranceProduct.noSingleProgram',
                                                'No, single program'
                                            )}
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Single Program Selection */}
                            {!mapping.hasVariation &&
                                (mapping.programId ||
                                    mapping.programId === '') && (
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                                {t(
                                                    'reinsurance.reinsuranceProduct.singleProgram',
                                                    'Single Program'
                                                )}
                                            </span>
                                            <button
                                                onClick={() => {
                                                    onUpdateMapping(
                                                        mapping.cessionId,
                                                        {
                                                            programId:
                                                                undefined,
                                                            programCode:
                                                                undefined,
                                                        }
                                                    )
                                                }}
                                                className="text-sm text-primary-600 dark:text-primary-400 hover:underline"
                                            >
                                                {t('common.change', 'Change')}
                                            </button>
                                        </div>

                                        <div className="grid grid-cols-3 gap-4">
                                            <div>
                                                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                                                    {t(
                                                        'reinsurance.reinsuranceProduct.program',
                                                        'Program'
                                                    )}{' '}
                                                    <span className="text-rose-500">
                                                        *
                                                    </span>
                                                </label>
                                                <Select
                                                    value={
                                                        mapping.programId || ''
                                                    }
                                                    onChange={(value) => {
                                                        const program =
                                                            availablePrograms.find(
                                                                (p) =>
                                                                    p.id ===
                                                                    value
                                                            )
                                                        onUpdateMapping(
                                                            mapping.cessionId,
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
                                                {errors[
                                                    `mapping_${index}_program`
                                                ] && (
                                                    <p className="text-xs text-rose-500 mt-1">
                                                        {
                                                            errors[
                                                                `mapping_${index}_program`
                                                            ]
                                                        }
                                                    </p>
                                                )}
                                            </div>

                                            <div>
                                                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                                                    {t(
                                                        'common.fromDate',
                                                        'From Date'
                                                    )}
                                                </label>
                                                <DatePicker
                                                    value={null}
                                                    onChange={() => {}}
                                                    stringValue={
                                                        mapping.fromDate || ''
                                                    }
                                                    onStringChange={(value) =>
                                                        onUpdateMapping(
                                                            mapping.cessionId,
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
                                            </div>

                                            <div>
                                                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                                                    {t(
                                                        'common.toDate',
                                                        'To Date'
                                                    )}
                                                </label>
                                                <DatePicker
                                                    value={null}
                                                    onChange={() => {}}
                                                    stringValue={
                                                        mapping.toDate || ''
                                                    }
                                                    onStringChange={(value) =>
                                                        onUpdateMapping(
                                                            mapping.cessionId,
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
                                            </div>
                                        </div>
                                    </div>
                                )}

                            {/* Variation Table */}
                            {mapping.hasVariation && (
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                            {t(
                                                'reinsurance.reinsuranceProduct.parameterVariations',
                                                'Parameter-based Variations'
                                            )}
                                        </span>
                                        <button
                                            onClick={() =>
                                                onToggleVariation(
                                                    mapping.cessionId,
                                                    false
                                                )
                                            }
                                            className="text-sm text-primary-600 dark:text-primary-400 hover:underline"
                                        >
                                            {t('common.change', 'Change')}
                                        </button>
                                    </div>

                                    <ProgramVariationTable
                                        parameterType={
                                            mapping.parameterType || ''
                                        }
                                        variations={mapping.variations || []}
                                        availablePrograms={availablePrograms}
                                        onParameterTypeChange={(value) =>
                                            onUpdateMapping(mapping.cessionId, {
                                                parameterType: value,
                                                parameterTypeLabel: value,
                                            })
                                        }
                                        onAddVariation={() =>
                                            onAddVariation(mapping.cessionId)
                                        }
                                        onUpdateVariation={(
                                            variationId,
                                            updates
                                        ) =>
                                            onUpdateVariation(
                                                mapping.cessionId,
                                                variationId,
                                                updates
                                            )
                                        }
                                        onDeleteVariation={(variationId) =>
                                            onDeleteVariation(
                                                mapping.cessionId,
                                                variationId
                                            )
                                        }
                                        hasError={
                                            !!errors[
                                                `mapping_${index}_variations`
                                            ]
                                        }
                                    />

                                    {errors[
                                        `mapping_${index}_parameterType`
                                    ] && (
                                        <p className="text-xs text-rose-500">
                                            {
                                                errors[
                                                    `mapping_${index}_parameterType`
                                                ]
                                            }
                                        </p>
                                    )}
                                    {errors[`mapping_${index}_variations`] && (
                                        <p className="text-xs text-rose-500">
                                            {
                                                errors[
                                                    `mapping_${index}_variations`
                                                ]
                                            }
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {programMappings.length === 0 && (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                    <p>
                        {t(
                            'reinsurance.reinsuranceProduct.noCessions',
                            'No cessions defined. Go back to Step 1 to add cession rules.'
                        )}
                    </p>
                </div>
            )}
        </div>
    )
}

export default ProgramMappingStep
