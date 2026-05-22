/**
 * AddSectionSidebar
 * Full DCAS implementation — SlidePanel form for adding/editing sections, headers, or footers.
 * Includes: section name, sub-type (for STANDARD), variation type,
 * variant dependencies (keyword/comparer repeater), and save.
 */

import { useEffect, useMemo, useCallback } from 'react'
import {
    FormProvider,
    useForm,
    useFieldArray,
    useWatch,
    useFormContext,
} from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { clsx } from 'clsx'
import { Layers, Loader2, Plus, Trash2, Save } from 'lucide-react'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { Button } from '@/components/ui/Button'
import {
    RHFTextInput,
    RHFSearchableSelect,
    RHFRadio,
} from '@/components/ui/form-inputs/rhf'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useTranslation } from '@/context/LanguageContext'
import {
    addSectionSchema,
    DEFAULT_SECTION_VALUES,
    DEFAULT_SECTION_DEPENDENCY,
    type AddSectionFormData,
} from '../schemas/addSection.schema'
import { useAddSection } from '../hooks/useAddSection'
import type { SectionType } from '../types'

// ============================================================================
// Props
// ============================================================================

interface AddSectionSidebarProps {
    isOpen: boolean
    onClose: () => void
    sectionType: SectionType
    configdocmappingcode: string
    editSectionCode?: string | null
}

// ============================================================================
// Component
// ============================================================================

export function AddSectionSidebar({
    isOpen,
    onClose,
    sectionType,
    configdocmappingcode,
    editSectionCode = null,
}: AddSectionSidebarProps) {
    const { t } = useTranslation()

    const {
        isMastersLoading,
        isEditMode,
        variationOptions,
        keywordOptions,
        comparerOptions,
        ioOptions,
        existingDependencies,
        handleSaveSection,
        isSavingSection,
        handleSaveDependencies,
        isSavingDependency,
        isDependencySaved,
        resetState,
    } = useAddSection(
        configdocmappingcode,
        sectionType,
        isOpen,
        editSectionCode
    )

    // ─── Form
    const form = useForm<AddSectionFormData>({
        resolver: zodResolver(addSectionSchema),
        defaultValues: { ...DEFAULT_SECTION_VALUES, sectiontype: sectionType },
    })

    const [variationtype, sectionmode] = useWatch({
        control: form.control,
        name: ['variationtype', 'sectionmode'],
    })
    const showMultiple = variationtype === 'MULTIPLE'
    const showSubType = sectionType === 'STANDARD' && sectionmode === 'STANDARD'

    // ─── Field array for dependencies
    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: 'dependencies',
    })

    // ─── Map existing deps for edit mode
    const mappedExistingDeps = useMemo(() => {
        if (!existingDependencies || existingDependencies.length === 0)
            return null
        return existingDependencies.map((dep) => ({
            id: String(dep.id),
            inputoroutput:
                (dep.inputoroutput as 'INPUT' | 'CUSTOM' | 'OUTPUT') || 'INPUT',
            dependencykeyword: dep.dependencykeyword || '',
            comparer: dep.comparer || '',
        }))
    }, [existingDependencies])

    // ─── Reset form when drawer opens
    useEffect(() => {
        if (isOpen) {
            form.reset({
                ...DEFAULT_SECTION_VALUES,
                sectiontype: sectionType,
                dependencies:
                    mappedExistingDeps && mappedExistingDeps.length > 0
                        ? mappedExistingDeps
                        : [
                              {
                                  ...DEFAULT_SECTION_DEPENDENCY,
                                  id: crypto.randomUUID(),
                              },
                          ],
            })
            resetState()
        }
    }, [isOpen, sectionType, form, resetState, mappedExistingDeps])

    // ─── Title based on section type and mode
    const label =
        sectionType === 'HEADER'
            ? 'Header'
            : sectionType === 'FOOTER'
              ? 'Footer'
              : 'Section'
    const title = isEditMode
        ? t('config.docConfig.editSection', `Edit ${label}`)
        : t(`config.docConfig.addNew${label}`, `Add New ${label}`)

    // ─── Save section
    const onValid = async (data: AddSectionFormData) => {
        await handleSaveSection(data)
    }

    // ─── Save dependencies
    const onSaveDependencies = useCallback(() => {
        const deps = form.getValues('dependencies')
        handleSaveDependencies(deps)
    }, [form, handleSaveDependencies])

    const canSaveDeps =
        fields.length > 0 &&
        form
            .getValues('dependencies')
            .every((d) => d.dependencykeyword && d.comparer)
    const isBusy = isSavingSection || isSavingDependency

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            headerIcon={<Layers className="w-5 h-5" />}
            size="lg"
            position="right"
            showCloseButton={!isBusy}
            footer={
                <div className="flex items-center justify-end gap-3">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isBusy}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        onClick={form.handleSubmit(onValid)}
                        loading={isSavingSection}
                        icon={
                            isSavingSection ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : undefined
                        }
                    >
                        {t('config.docConfig.saveAndNext', 'Save & Next')}
                    </Button>
                </div>
            }
        >
            {isMastersLoading ? (
                <SectionLoader />
            ) : (
                <FormProvider {...form}>
                    <div className="p-5 space-y-5">
                        {/* ── Section Name & Type Card ── */}
                        <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-4">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                                {t(
                                    'config.docConfig.sectionNameType',
                                    'Section Name & Type'
                                )}
                            </h4>

                            {/* Section Name */}
                            <RHFTextInput
                                name="sectionname"
                                label={t(
                                    `config.docConfig.${label.toLowerCase()}Name`,
                                    `${label} Name`
                                )}
                                required
                                size="sm"
                            />

                            {/* Section Type */}
                            <RHFRadio
                                name="sectionmode"
                                label={t(
                                    'config.docConfig.sectionType',
                                    'Section Type'
                                )}
                                options={[
                                    {
                                        value: 'STANDARD',
                                        label: t(
                                            'config.docConfig.standard',
                                            'Standard'
                                        ),
                                    },
                                    {
                                        value: 'CREATE_NEW',
                                        label: t(
                                            'config.docConfig.createNew',
                                            'Create New'
                                        ),
                                    },
                                ]}
                                orientation="horizontal"
                            />

                            {/* Section Sub-Type (only for Standard) */}
                            {showSubType ? (
                                <RHFRadio
                                    name="sectionsubtype"
                                    label={t(
                                        'config.docConfig.sectionSubType',
                                        'Section Sub-Type'
                                    )}
                                    options={[
                                        { value: 'GENERIC', label: 'Generic' },
                                        {
                                            value: 'BI TEMPLATE',
                                            label: 'BI Template',
                                        },
                                    ]}
                                    orientation="horizontal"
                                />
                            ) : null}
                        </div>

                        {/* ── Variations Card (edit mode only) ── */}
                        {isEditMode ? (
                            <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-4">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                                    {t(
                                        'config.docConfig.variations',
                                        'Variations'
                                    )}
                                </h4>
                                <RHFRadio
                                    name="variationtype"
                                    options={variationOptions}
                                    orientation="horizontal"
                                />
                            </div>
                        ) : null}

                        {/* Variant Dependencies (MULTIPLE only, edit mode) */}
                        {isEditMode && showMultiple ? (
                            <div className="border-t border-slate-200 dark:border-slate-700 pt-4 space-y-4">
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
                                            onClick={() =>
                                                append({
                                                    ...DEFAULT_SECTION_DEPENDENCY,
                                                    id: crypto.randomUUID(),
                                                })
                                            }
                                            disabled={
                                                isBusy || isDependencySaved
                                            }
                                        >
                                            <Plus className="w-3.5 h-3.5 mr-1" />
                                            {t('common.add', 'Add')}
                                        </Button>
                                        {fields.length > 0 &&
                                        !isDependencySaved ? (
                                            <Button
                                                variant="primary"
                                                size="sm"
                                                onClick={onSaveDependencies}
                                                disabled={
                                                    !canSaveDeps ||
                                                    isSavingDependency
                                                }
                                                loading={isSavingDependency}
                                            >
                                                <Save className="w-3.5 h-3.5 mr-1" />
                                                {t(
                                                    'config.docConfig.saveDependencies',
                                                    'Save Dependencies'
                                                )}
                                            </Button>
                                        ) : null}
                                    </div>
                                </div>

                                {/* Dependency Rows */}
                                <div className="space-y-3">
                                    {fields.map((field, index) => (
                                        <DependencyRow
                                            key={field.id}
                                            index={index}
                                            keywordOptions={keywordOptions}
                                            comparerOptions={comparerOptions}
                                            ioOptions={ioOptions}
                                            onRemove={() => remove(index)}
                                            disabled={
                                                isBusy || isDependencySaved
                                            }
                                            canRemove={fields.length > 1}
                                        />
                                    ))}
                                </div>

                                {isDependencySaved ? (
                                    <p className="text-xs text-emerald-600 font-medium">
                                        {t(
                                            'config.docConfig.dependenciesSaved',
                                            'Dependencies saved successfully.'
                                        )}
                                    </p>
                                ) : null}
                            </div>
                        ) : null}
                    </div>
                </FormProvider>
            )}
        </SlidePanel>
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
}: {
    index: number
    keywordOptions: { value: string; label: string }[]
    comparerOptions: { value: string; label: string }[]
    ioOptions: { value: string; label: string }[]
    onRemove: () => void
    disabled: boolean
    canRemove: boolean
}) {
    const { t } = useTranslation()
    const { control, setValue } = useFormContext<AddSectionFormData>()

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
        setValue(`dependencies.${index}.dependencykeyword`, '')
    }

    return (
        <div className="flex items-start gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
            <span className="text-xs font-medium text-slate-400 mt-2.5 shrink-0 w-5 text-center">
                {index + 1}
            </span>

            {/* IO Toggle */}
            <div className="shrink-0">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5 block">
                    {t('config.docConfig.type', 'Type')}
                    <span className="text-rose-500 ml-0.5">*</span>
                </label>
                <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-700/50 p-0.5">
                    {ioOptions.map((opt) => (
                        <Button
                            key={opt.value}
                            variant="ghost"
                            size="sm"
                            onClick={() => handleTypeChange(opt.value)}
                            disabled={disabled}
                            className={clsx(
                                'px-3 py-1 text-xs font-medium rounded-md transition-all duration-150',
                                inputoroutput === opt.value
                                    ? 'bg-white dark:bg-slate-600 text-primary-700 dark:text-primary-300 shadow-sm'
                                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700',
                                disabled && 'opacity-50 cursor-not-allowed'
                            )}
                        >
                            {opt.label}
                        </Button>
                    ))}
                </div>
            </div>

            {/* Keyword */}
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

            {/* Comparer */}
            <div className="w-40 shrink-0">
                <RHFSearchableSelect
                    name={`dependencies.${index}.comparer`}
                    label={t('config.docConfig.operator', 'Operator')}
                    options={comparerOptions}
                    placeholder={t('config.docConfig.selectOperator', 'Select')}
                    required
                    disabled={disabled}
                    size="sm"
                />
            </div>

            {/* Remove */}
            <Button
                variant="ghost"
                size="sm"
                onClick={onRemove}
                disabled={disabled || !canRemove}
                className="mt-5 shrink-0"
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
