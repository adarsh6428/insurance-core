/**
 * VariantDependencySection
 * Repeater section for managing variant dependencies when variationtype is MULTIPLE.
 * Uses useFieldArray for RHF integration with per-row validation.
 * Each row has: pill toggle (INPUT/CUSTOM/OUTPUT), keyword field, and comparer dropdown.
 */

import { clsx } from 'clsx'
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form'
import { Plus, Trash2, Save, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import {
    RHFSearchableSelect,
    RHFTextInput,
} from '@/components/ui/form-inputs/rhf'
import { useTranslation } from '@/context/LanguageContext'
import type { DocConfigEditorFormData } from '../schemas/docConfigEditor.schema'
import { DEFAULT_DEPENDENCY_ROW } from '../schemas/docConfigEditor.schema'
import { IO_OPTIONS_FALLBACK } from '../constants'
import type {
    IVariantDependencySectionProps,
    IPillToggleProps,
    IDependencyRowProps,
} from '../types'

// ============================================================================
// Component
// ============================================================================

export function VariantDependencySection({
    keywordOptions,
    comparerOptions,
    onSave,
    isSaving,
    isSaved,
    configdocmappingcode,
    ioOptions = IO_OPTIONS_FALLBACK,
}: IVariantDependencySectionProps) {
    const { t } = useTranslation()
    const { control } = useFormContext<DocConfigEditorFormData>()

    const { fields, append, remove } = useFieldArray({
        control,
        name: 'dependencies',
    })

    const handleAdd = () => {
        append({ ...DEFAULT_DEPENDENCY_ROW, id: crypto.randomUUID() })
    }

    const watchedDeps = useWatch({ control, name: 'dependencies' })
    const canSave =
        fields.length > 0 &&
        !!configdocmappingcode &&
        (watchedDeps ?? []).every((d) => d.dependencykeyword && d.comparer)

    return (
        <div className="space-y-4">
            {/* Section Header */}
            <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {t(
                        'config.docConfig.variantDependencies',
                        'Variant Dependencies'
                    )}
                </h4>
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleAdd}
                        disabled={isSaving}
                    >
                        <Plus className="w-3.5 h-3.5 mr-1" />
                        {t('common.add', 'Add')}
                    </Button>
                    {fields.length > 0 ? (
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={onSave}
                            disabled={!canSave || isSaving}
                            loading={isSaving}
                        >
                            {isSaving ? (
                                <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                            ) : (
                                <Save className="w-3.5 h-3.5 mr-1" />
                            )}
                            {isSaved
                                ? t(
                                      'config.docConfig.resaveDependencies',
                                      'Re-save Dependencies'
                                  )
                                : t(
                                      'config.docConfig.saveDependencies',
                                      'Save Dependencies'
                                  )}
                        </Button>
                    ) : null}
                </div>
            </div>

            {/* Repeater Rows */}
            <div className="space-y-3">
                {fields.map((field, index) => (
                    <DependencyRow
                        key={field.id}
                        index={index}
                        keywordOptions={keywordOptions}
                        comparerOptions={comparerOptions}
                        ioOptions={ioOptions}
                        onRemove={() => remove(index)}
                        disabled={isSaving}
                        canRemove={fields.length > 1}
                    />
                ))}
            </div>

            {isSaved ? (
                <p className="text-xs text-emerald-600 font-medium">
                    {t(
                        'config.docConfig.dependenciesSaved',
                        'Dependencies saved successfully.'
                    )}
                </p>
            ) : null}
        </div>
    )
}

// ============================================================================
// Pill Toggle for Input/Custom/Output
// ============================================================================

function PillToggle({ value, options, onChange, disabled }: IPillToggleProps) {
    return (
        <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-700/50 p-0.5">
            {options.map((opt) => {
                const isActive = value === opt.value
                return (
                    <Button
                        key={opt.value}
                        variant="ghost"
                        size="sm"
                        onClick={() => onChange(opt.value)}
                        disabled={disabled}
                        className={clsx(
                            'px-3 py-1 text-xs font-medium rounded-md transition-all duration-150',
                            isActive
                                ? 'bg-white dark:bg-slate-600 text-primary-700 dark:text-primary-300 shadow-sm'
                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300',
                            disabled && 'opacity-50 cursor-not-allowed'
                        )}
                    >
                        {opt.label}
                    </Button>
                )
            })}
        </div>
    )
}

// ============================================================================
// Dependency Row
// ============================================================================

function DependencyRow({
    index,
    keywordOptions,
    comparerOptions,
    ioOptions,
    onRemove,
    disabled,
    canRemove,
}: IDependencyRowProps) {
    const { t } = useTranslation()
    const { control, setValue } = useFormContext<DocConfigEditorFormData>()

    const inputoroutput = useWatch({
        control,
        name: `dependencies.${index}.inputoroutput` as const,
    })
    const isInput = inputoroutput === 'INPUT'

    const handleTypeChange = (val: string) => {
        setValue(
            `dependencies.${index}.inputoroutput`,
            val as 'INPUT' | 'CUSTOM' | 'OUTPUT'
        )
        // Clear keyword when switching type
        setValue(`dependencies.${index}.dependencykeyword`, '')
    }

    return (
        <div className="flex items-start gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
            {/* Row number */}
            <span className="text-xs font-medium text-slate-400 mt-2.5 shrink-0 w-5 text-center">
                {index + 1}
            </span>

            {/* Input/Custom/Output pill toggle */}
            <div className="shrink-0">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5 block">
                    {t('config.docConfig.type', 'Type')}
                    <span className="text-rose-500 ml-0.5">*</span>
                </label>
                <PillToggle
                    value={inputoroutput}
                    options={ioOptions}
                    onChange={handleTypeChange}
                    disabled={disabled}
                />
            </div>

            {/* Keyword: searchable select (INPUT) or text input (CUSTOM/OUTPUT) */}
            <div className="flex-1 min-w-0">
                {isInput ? (
                    <RHFSearchableSelect
                        name={`dependencies.${index}.dependencykeyword`}
                        label={t('config.docConfig.keyword', 'Keyword')}
                        options={keywordOptions}
                        placeholder={t(
                            'config.docConfig.selectKeyword',
                            'Select keyword'
                        )}
                        required
                        disabled={disabled}
                        size="sm"
                    />
                ) : (
                    <RHFTextInput
                        name={`dependencies.${index}.dependencykeyword`}
                        label={t('config.docConfig.keyword', 'Keyword')}
                        placeholder={t(
                            'config.docConfig.enterKeyword',
                            'Enter keyword'
                        )}
                        required
                        disabled={disabled}
                        size="sm"
                    />
                )}
            </div>

            {/* Comparer dropdown (RTCD) */}
            <div className="w-40 shrink-0">
                <RHFSearchableSelect
                    name={`dependencies.${index}.comparer`}
                    label={t('config.docConfig.operator', 'Operator')}
                    options={comparerOptions}
                    placeholder={t(
                        'config.docConfig.selectOperator',
                        'Select operator'
                    )}
                    required
                    disabled={disabled}
                    size="sm"
                />
            </div>

            {/* Remove button */}
            <Button
                variant="ghost"
                size="sm"
                onClick={onRemove}
                disabled={disabled || !canRemove}
                className="mt-5 shrink-0"
                title={t('common.remove', 'Remove')}
            >
                <Trash2
                    className={clsx(
                        'w-3.5 h-3.5',
                        canRemove ? 'text-rose-500' : 'text-slate-300'
                    )}
                />
            </Button>
        </div>
    )
}
