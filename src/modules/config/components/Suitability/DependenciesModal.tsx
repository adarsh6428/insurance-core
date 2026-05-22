/**
 * DependenciesModal Component
 * Modal for managing suggestion method dependencies (CRUD)
 */

import { useState, useEffect, useRef } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Plus, Edit2, Trash2, Save, Link, Info } from 'lucide-react'
import { GradientSection } from '@/components/ui/GradientSection'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, SectionLoader } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import {
    RHFTextInput,
    RHFDropdown,
    RHFCheckbox,
} from '@/components/ui/form-inputs/rhf'
import { useFeedbackContext } from '@/components/ui/feedback/FeedbackProvider'
import type {
    ISuggestionDependency,
    IDependenciesModalProps,
} from '../../types/suggestion.types'
import {
    useSuggestDependencies,
    useSaveSuggestDependencies,
} from '../../hooks/useSuggestion'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import {
    dependencyFormSchema,
    type DependencyFormData,
} from '../../schemas/dependencyForm.schema'

function createEmptyDepForm(): DependencyFormData {
    return {
        dependencykeyword: '',
        datatype: 'STRING',
        comparer: 'EQ',
        chkfieldsource: false,
    }
}

export function DependenciesModal({
    method,
    onClose,
}: IDependenciesModalProps) {
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedbackContext()
    const [editingDep, setEditingDep] = useState<ISuggestionDependency | null>(
        null
    )
    const [showForm, setShowForm] = useState(false)
    const formRef = useRef<HTMLFormElement>(null)

    const form = useForm<DependencyFormData>({
        resolver: zodResolver(dependencyFormSchema),
        defaultValues: createEmptyDepForm(),
        mode: 'onBlur',
    })

    const { getOptions, data: keywordData } = useMasterKeywordOptions([
        'comparer',
        'COMPARERDATATYPE',
    ])

    const { data: dependencies = [], isLoading: isLoadingDeps } =
        useSuggestDependencies({
            prodsuggestmethodid: method.prodsuggestmethodid,
        })

    const saveDeps = useSaveSuggestDependencies()

    /** Resolve a value against keyword options (case-insensitive match) */
    const resolveOptionValue = (
        keywordName: string,
        rawValue: string | null | undefined,
        fallback: string
    ): string => {
        if (!rawValue) return fallback
        const options = getOptions(keywordName)
        // Exact match first
        const exact = options.find((o) => o.value === rawValue)
        if (exact) return exact.value
        // Case-insensitive match
        const lower = rawValue.toLowerCase()
        const fuzzy = options.find((o) => o.value.toLowerCase() === lower)
        return fuzzy ? fuzzy.value : rawValue
    }

    useEffect(() => {
        if (showForm) {
            if (editingDep) {
                form.reset({
                    dependencykeyword: editingDep.dependencykeyword ?? '',
                    datatype: resolveOptionValue(
                        'COMPARERDATATYPE',
                        editingDep.datatype,
                        'STRING'
                    ),
                    comparer: resolveOptionValue(
                        'comparer',
                        editingDep.comparer,
                        'EQ'
                    ),
                    chkfieldsource: editingDep.chkfieldsource ?? false,
                })
            } else {
                form.reset(createEmptyDepForm())
            }
        }
    }, [showForm, editingDep, form, keywordData])

    const handleAdd = () => {
        setEditingDep(null)
        setShowForm(true)
    }

    const handleEdit = (dep: ISuggestionDependency) => {
        setEditingDep(dep)
        setShowForm(true)
        setTimeout(() => {
            formRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
            })
        }, 0)
    }

    const handleDelete = (dep: ISuggestionDependency) => {
        if (
            !window.confirm(
                t(
                    'config.suitability.confirmDeleteDependency',
                    `Delete dependency "${dep.dependencykeyword}"? This cannot be undone.`
                )
            )
        )
            return
        saveDeps.mutate(
            [
                {
                    prodsuggestdependencyid: dep.prodsuggestdependencyid,
                    prodsuggestmethodid: dep.prodsuggestmethodid,
                    dependencykeyword: dep.dependencykeyword,
                    datatype: dep.datatype,
                    comparer: dep.comparer,
                    chkfieldsource: dep.chkfieldsource,
                    isdeleted: true,
                },
            ],
            {
                onSuccess: () =>
                    showSuccess(
                        t(
                            'config.suitability.dependencyDeleted',
                            'Dependency deleted'
                        )
                    ),
                onError: () =>
                    showError(
                        t(
                            'config.suitability.dependencyDeleteError',
                            'Failed to delete dependency'
                        )
                    ),
            }
        )
    }

    const onValid = (data: DependencyFormData) => {
        saveDeps.mutate(
            [
                {
                    prodsuggestdependencyid:
                        editingDep?.prodsuggestdependencyid,
                    prodsuggestmethodid: method.prodsuggestmethodid,
                    ...data,
                },
            ],
            {
                onSuccess: () => {
                    showSuccess(
                        t(
                            'config.suitability.dependencySaved',
                            'Dependency saved successfully'
                        )
                    )
                    setShowForm(false)
                    setEditingDep(null)
                },
                onError: () =>
                    showError(
                        t(
                            'config.suitability.dependencySaveError',
                            'Failed to save dependency'
                        )
                    ),
            }
        )
    }

    const handleCancelForm = () => {
        setShowForm(false)
        setEditingDep(null)
    }

    const footer = (
        <div className="flex items-center justify-end gap-3">
            <Button variant="outline" size="sm" onClick={onClose}>
                {t('common.close', 'Close')}
            </Button>
        </div>
    )

    return (
        <Modal
            isOpen={true}
            onClose={onClose}
            title={t(
                'config.suitability.manageDependencies',
                'Manage Dependencies'
            )}
            subtitle={`${method.displaytext} \u2022 ${method.suggestionmethod}`}
            icon={<Link className="w-4 h-4" />}
            headerVariant="gradient"
            size="2xl"
            footer={footer}
            stickyFooter
        >
            <div className="space-y-4">
                {/* Inline form */}
                {showForm && (
                    <FormProvider
                        {...form}
                        key={editingDep?.prodsuggestdependencyid ?? 'new'}
                    >
                        <div ref={formRef}>
                            <GradientSection
                                icon={Link}
                                title={
                                    editingDep
                                        ? t(
                                              'config.suitability.editDependency',
                                              'Edit Dependency'
                                          )
                                        : t(
                                              'config.suitability.newDependency',
                                              'New Dependency'
                                          )
                                }
                                color="primary"
                                contentClassName="space-y-4"
                            >
                                <div className="grid grid-cols-2 gap-4">
                                    <RHFTextInput<DependencyFormData>
                                        name="dependencykeyword"
                                        label={t(
                                            'config.suitability.dependencyKeyword',
                                            'Dependency Keyword'
                                        )}
                                        placeholder="e.g., VEHICLETYPE"
                                        required
                                        size="sm"
                                        inputClassName="font-mono"
                                    />
                                    <RHFDropdown<DependencyFormData>
                                        name="datatype"
                                        label={t(
                                            'config.suitability.dataType',
                                            'Data Type'
                                        )}
                                        options={getOptions('COMPARERDATATYPE')}
                                        size="sm"
                                    />
                                    <RHFDropdown<DependencyFormData>
                                        name="comparer"
                                        label={t(
                                            'config.suitability.comparer',
                                            'Comparer'
                                        )}
                                        options={getOptions('comparer')}
                                        size="sm"
                                    />
                                    <div className="flex items-end pb-2 gap-2">
                                        <RHFCheckbox<DependencyFormData>
                                            name="chkfieldsource"
                                            label={t(
                                                'config.suitability.checkFieldSource',
                                                'Check Field Source'
                                            )}
                                            size="sm"
                                        />
                                        <div className="relative group mb-0.5">
                                            <Info className="w-4 h-4 text-slate-400 hover:text-primary-500 cursor-help transition-colors" />
                                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 p-3 bg-slate-900 dark:bg-slate-700 text-white text-xs rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10 pointer-events-none">
                                                <p className="mb-1.5">
                                                    <span className="font-semibold text-green-300">
                                                        {t(
                                                            'common.checked',
                                                            'Checked'
                                                        )}
                                                        :
                                                    </span>{' '}
                                                    {t(
                                                        'config.suitability.fieldSourceCheckedDesc',
                                                        "Get this keyword's default value from the product config data source (via AddDefaultValuesAsync)"
                                                    )}
                                                </p>
                                                <p>
                                                    <span className="font-semibold text-amber-300">
                                                        {t(
                                                            'common.unchecked',
                                                            'Unchecked'
                                                        )}
                                                        :
                                                    </span>{' '}
                                                    {t(
                                                        'config.suitability.fieldSourceUncheckedDesc',
                                                        "Get this keyword's default value from the quotation input string"
                                                    )}
                                                </p>
                                                <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900 dark:border-t-slate-700" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 justify-end">
                                    <Button
                                        variant="outline"
                                        size="xs"
                                        type="button"
                                        onClick={handleCancelForm}
                                    >
                                        {t('common.cancel', 'Cancel')}
                                    </Button>
                                    <Button
                                        variant="primary"
                                        size="xs"
                                        icon={<Save className="w-3.5 h-3.5" />}
                                        onClick={form.handleSubmit(onValid)}
                                        disabled={saveDeps.isPending}
                                        loading={saveDeps.isPending}
                                    >
                                        {editingDep
                                            ? t('common.update', 'Update')
                                            : t('common.save', 'Save')}
                                    </Button>
                                </div>
                            </GradientSection>
                        </div>
                    </FormProvider>
                )}

                {/* Header row with Add button */}
                {!showForm && (
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                            {t(
                                'config.suitability.dependenciesDesc',
                                'Define dependency keywords with comparers for grid filtering'
                            )}
                        </p>
                        <Button
                            variant="primary"
                            size="sm"
                            icon={<Plus className="w-4 h-4" />}
                            onClick={handleAdd}
                        >
                            {t(
                                'config.suitability.addDependency',
                                'Add Dependency'
                            )}
                        </Button>
                    </div>
                )}

                {/* List */}
                {isLoadingDeps ? (
                    <SectionLoader />
                ) : dependencies.length === 0 ? (
                    <div className="text-center py-12">
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-50 to-primary-100/50 dark:from-primary-900/20 dark:to-primary-800/10 flex items-center justify-center mx-auto mb-4">
                            <Link className="w-8 h-8 text-primary-400 dark:text-primary-500" />
                        </div>
                        <h3 className="text-base font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            {t(
                                'config.suitability.noDependencies',
                                'No dependencies configured'
                            )}
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t(
                                'config.suitability.addFirstDependency',
                                'Add dependencies to enable filtering logic'
                            )}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-2">
                        {dependencies.map((dep) => (
                            <div
                                key={dep.prodsuggestdependencyid}
                                className="relative overflow-hidden p-4 border border-slate-200/80 dark:border-slate-700/60 border-l-4 border-l-primary-400 dark:border-l-primary-600 rounded-xl shadow-sm hover:shadow-md transition-all duration-200 bg-gradient-to-r from-white to-slate-50/50 dark:from-slate-800/50 dark:to-slate-800/30"
                            >
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                            <h4 className="font-semibold text-slate-900 dark:text-slate-100 font-mono">
                                                {dep.dependencykeyword}
                                            </h4>
                                            <span className="px-2 py-0.5 text-xs font-medium bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded">
                                                {dep.datatype}
                                            </span>
                                            <span className="px-2 py-0.5 text-xs font-medium bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 rounded">
                                                {dep.comparer}
                                            </span>
                                            {dep.chkfieldsource && (
                                                <span className="px-2 py-0.5 text-xs font-medium bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 rounded">
                                                    {t(
                                                        'config.suitability.checkSrc',
                                                        'Check Src'
                                                    )}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {t(
                                                'config.suitability.checkFieldSource',
                                                'Check field source'
                                            )}
                                            :{' '}
                                            {dep.chkfieldsource
                                                ? t('common.yes', 'Yes')
                                                : t('common.no', 'No')}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2 ml-4">
                                        <Button
                                            variant="ghost-primary"
                                            size="xs"
                                            icon={<Edit2 className="w-4 h-4" />}
                                            onClick={() => handleEdit(dep)}
                                            aria-label={t(
                                                'common.edit',
                                                'Edit'
                                            )}
                                        />
                                        <Button
                                            variant="ghost"
                                            size="xs"
                                            icon={
                                                <Trash2 className="w-4 h-4" />
                                            }
                                            onClick={() => handleDelete(dep)}
                                            disabled={saveDeps.isPending}
                                            aria-label={t(
                                                'common.delete',
                                                'Delete'
                                            )}
                                            className="hover:!text-red-600 dark:hover:!text-red-400"
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </Modal>
    )
}
