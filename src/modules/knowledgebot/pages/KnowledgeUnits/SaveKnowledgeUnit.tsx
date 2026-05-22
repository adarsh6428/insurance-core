/**
 * Save Knowledge Unit Modal - Create/Edit knowledge unit form
 * Uses shared Modal component with premium styling
 * Migrated to React Hook Form + Zod (Phase 6)
 */
import React, { useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from '@/context/LanguageContext'
import { logger } from '@/utils/logger'
import {
    X,
    Save,
    Sparkles,
    AlertCircle,
    CheckCircle,
    Loader2,
} from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import {
    RHFSelect,
    RHFTextInput,
    RHFTextarea,
} from '@/components/ui/form-inputs/rhf'
import { knowledgeBotService } from '@/modules/knowledgebot/services'
import type {
    KnowledgeUnit,
    Category,
    SaveKnowledgeUnitRequest,
} from '@/modules/knowledgebot/types'
import {
    knowledgeUnitSchema,
    type KnowledgeUnitFormData,
} from './schemas/knowledgeUnit.schema'

interface Props {
    unit: KnowledgeUnit | null
    isNew: boolean
    categories: Category[]
    onClose: () => void
    onSave: () => void
}

export const SaveKnowledgeUnit: React.FC<Props> = ({
    unit,
    isNew,
    categories,
    onClose,
    onSave,
}) => {
    const { t } = useTranslation()
    const [saving, setSaving] = useState(false)
    const [submitSuccess, setSubmitSuccess] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const form = useForm<KnowledgeUnitFormData>({
        resolver: zodResolver(knowledgeUnitSchema),
        defaultValues: {
            title: unit?.title || '',
            summary: unit?.summary || '',
            content: unit?.content || '',
            categorycode: unit?.categorycode || '',
            tags: (unit?.tags || []).join(', '),
            questions: (unit?.questions || []).join('\n'),
        },
    })

    const categoryOptions = categories.map((cat) => ({
        value: cat.code,
        label: cat.displayname,
    }))

    const handleFormSubmit = async (data: KnowledgeUnitFormData) => {
        setSaving(true)
        setError(null)
        try {
            const request: SaveKnowledgeUnitRequest = {
                id: unit?.id,
                title: data.title,
                summary: data.summary,
                content: data.content,
                sourcetype: unit?.sourcetype || 'text',
                categorycode: data.categorycode,
                questions: data.questions.split('\n').filter((s) => s.trim()),
                tags: data.tags
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                keywords: unit?.keywords || [],
                applicablewhen: unit?.applicablewhen || [],
                notapplicablewhen: unit?.notapplicablewhen || [],
                prerequisites: unit?.prerequisites || [],
                status: unit?.status || 'pending',
            }
            await knowledgeBotService.saveKnowledgeUnit(request)
            setSubmitSuccess(true)
            onSave()
            setTimeout(() => {
                onClose()
            }, 500)
        } catch (err) {
            setError(
                t(
                    'knowledgehub.units.form.saveError',
                    'Failed to save knowledge unit'
                )
            )
            logger.error(
                'SaveKnowledgeUnit',
                'Failed to save knowledge unit:',
                err
            )
        } finally {
            setSaving(false)
        }
    }

    // Custom gradient header matching banking modals
    const customHeader = (
        <div className="relative overflow-hidden rounded-xl p-3 bg-linear-to-br from-primary-500 to-primary-600">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
            <div className="relative flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur-xs flex items-center justify-center shadow-lg">
                        <Sparkles className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h4 className="font-display text-base font-semibold text-white">
                            {isNew
                                ? t(
                                      'knowledgehub.units.form.createTitle',
                                      'Create Knowledge Unit'
                                  )
                                : t(
                                      'knowledgehub.units.form.editTitle',
                                      'Edit Knowledge Unit'
                                  )}
                        </h4>
                        <p className="text-xs text-white/80 font-body">
                            {t(
                                'knowledgehub.units.form.subtitle',
                                'Knowledge base entry'
                            )}
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors shrink-0"
                >
                    <X className="w-4 h-4 text-white" />
                </button>
            </div>
        </div>
    )

    // Footer with pill-style buttons matching banking modals
    const footer = (
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3">
            <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="px-5 py-2 border border-slate-300 dark:border-slate-600 rounded-full text-gray-700 dark:text-gray-300 font-medium hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 text-sm"
            >
                {t('common.cancel', 'Cancel')}
            </button>
            <button
                type="submit"
                form="knowledge-unit-form"
                disabled={saving || submitSuccess}
                className="px-5 py-2 bg-linear-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white rounded-full font-medium transition-all duration-200 hover:shadow-lg disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
            >
                {saving ? (
                    <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        {t('common.saving', 'Saving...')}
                    </>
                ) : submitSuccess ? (
                    <>
                        <CheckCircle className="w-4 h-4" />
                        {t('common.saved', 'Saved')}
                    </>
                ) : (
                    <>
                        <Save className="w-4 h-4" />
                        {t('common.save', 'Save')}
                    </>
                )}
            </button>
        </div>
    )

    return (
        <FormProvider {...form}>
            <Modal
                isOpen={true}
                onClose={onClose}
                size="xl"
                customHeader={customHeader}
                footer={footer}
                showCloseButton={false}
            >
                <form
                    id="knowledge-unit-form"
                    onSubmit={form.handleSubmit(handleFormSubmit)}
                    className="space-y-5"
                >
                    {/* Error Alert */}
                    {error && (
                        <div className="flex items-start gap-3 p-4 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 rounded-xl">
                            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                            <p className="text-sm text-rose-700 dark:text-rose-400">
                                {error}
                            </p>
                        </div>
                    )}

                    {/* Success Alert */}
                    {submitSuccess && (
                        <div className="flex items-start gap-3 p-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl">
                            <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                            <p className="text-sm text-emerald-700 dark:text-emerald-400">
                                {t(
                                    'knowledgehub.units.form.saved',
                                    'Knowledge unit saved successfully'
                                )}
                            </p>
                        </div>
                    )}

                    {/* Basic Info */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                            <RHFTextInput
                                name="title"
                                label={t(
                                    'knowledgehub.units.form.title',
                                    'Title'
                                )}
                                helperText={t(
                                    'knowledgehub.units.form.titleHelper',
                                    'Tip: Use descriptive keywords users might search for'
                                )}
                                placeholder={t(
                                    'knowledgehub.units.form.titlePlaceholder',
                                    'Enter a descriptive title'
                                )}
                                required
                            />
                        </div>

                        <RHFSelect
                            name="categorycode"
                            label={t(
                                'knowledgehub.units.form.category',
                                'Category'
                            )}
                            options={categoryOptions}
                            placeholder={t(
                                'knowledgehub.units.form.selectCategory',
                                'Select category'
                            )}
                            clearable
                            searchable
                        />

                        <RHFTextInput
                            name="tags"
                            label={t('knowledgehub.units.form.tags', 'Tags')}
                            helperText={t(
                                'common.commaSeparated',
                                'comma-separated'
                            )}
                            placeholder="tag1, tag2, tag3"
                        />
                    </div>

                    {/* Summary */}
                    <RHFTextarea
                        name="summary"
                        label={t('knowledgehub.units.form.summary', 'Summary')}
                        helperText={t(
                            'knowledgehub.units.form.summaryHelper',
                            'Tip: Summarize the main points - this helps users find relevant content'
                        )}
                        rows={2}
                        placeholder={t(
                            'knowledgehub.units.form.summaryPlaceholder',
                            'Brief summary of this knowledge unit'
                        )}
                        inputClassName="min-h-[60px]"
                    />

                    {/* Content */}
                    <RHFTextarea
                        name="content"
                        label={t('knowledgehub.units.form.content', 'Content')}
                        helperText={t(
                            'knowledgehub.units.form.contentHelper',
                            'Detailed content goes here - long text is searchable too'
                        )}
                        rows={8}
                        placeholder={t(
                            'knowledgehub.units.form.contentPlaceholder',
                            'Main content of this knowledge unit. Supports markdown formatting.'
                        )}
                        inputClassName="font-mono text-sm"
                        required
                    />

                    {/* Questions */}
                    <RHFTextarea
                        name="questions"
                        label={t(
                            'knowledgehub.units.form.questions',
                            'Questions This Answers'
                        )}
                        helperText={t('common.onePerLine', 'one per line')}
                        rows={3}
                        placeholder={t(
                            'knowledgehub.units.form.questionsPlaceholder',
                            'How do I configure a product?\nWhat are the steps for policy creation?'
                        )}
                    />
                </form>
            </Modal>
        </FormProvider>
    )
}
