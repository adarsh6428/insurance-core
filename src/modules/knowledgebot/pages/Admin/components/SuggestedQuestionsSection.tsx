/**
 * SuggestedQuestionsSection - Manage suggested questions for chat
 */
import React, { useState, useCallback, useEffect } from 'react'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from '@/context/LanguageContext'
import {
    MessageCircle,
    Plus,
    Pencil,
    Trash2,
    X,
    Save,
    RefreshCw,
} from 'lucide-react'
import { Card, SectionLoader, Select } from '@/components/ui'
import { Button } from '@/components/ui/Button'
import { Table, type Column } from '@/components/ui/Table'
import {
    RHFTextInput,
    RHFDropdown,
    RHFNumberInput,
    RHFCheckbox,
} from '@/components/ui/form-inputs/rhf'
import { toast } from '@/utils/toast'
import { chatService } from '../../../services/knowledgeBotService'
import { useCategories } from '../../../hooks'
import type { SuggestedQuestionAdmin } from '../../../types'
import {
    suggestedQuestionSchema,
    type SuggestedQuestionFormData,
} from '../../../schemas/suggestedQuestion.schema'

const DEFAULT_VALUES: SuggestedQuestionFormData = {
    question: '',
    categorycode: '',
    sortorder: 0,
    isactive: true,
}

export const SuggestedQuestionsSection: React.FC = () => {
    const { t } = useTranslation()
    const { data: categories = [] } = useCategories()

    const [questions, setQuestions] = useState<SuggestedQuestionAdmin[]>([])
    const [loading, setLoading] = useState(false)
    const [categoryFilter, setCategoryFilter] = useState('')
    const [showForm, setShowForm] = useState(false)
    const [editing, setEditing] = useState<SuggestedQuestionAdmin | null>(null)
    const [saving, setSaving] = useState(false)

    const form = useForm<SuggestedQuestionFormData>({
        resolver: zodResolver(suggestedQuestionSchema),
        defaultValues: DEFAULT_VALUES,
    })

    // Reset form whenever the form panel opens or the editing item changes
    useEffect(() => {
        if (showForm) {
            form.reset(
                editing
                    ? {
                          question: editing.question,
                          categorycode: editing.categorycode || '',
                          sortorder: editing.sortorder || 0,
                          isactive: editing.isactive ?? true,
                      }
                    : DEFAULT_VALUES
            )
        }
    }, [showForm, editing])

    const loadQuestions = useCallback(async () => {
        setLoading(true)
        try {
            const data = await chatService.getSuggestedQuestionsAdmin(
                categoryFilter || undefined
            )
            setQuestions(data)
        } catch {
            toast.error(
                t(
                    'knowledgehub.admin.sqLoadFailed',
                    'Failed to load suggested questions'
                )
            )
        } finally {
            setLoading(false)
        }
    }, [categoryFilter, t])

    useEffect(() => {
        loadQuestions()
    }, [loadQuestions])

    const onValid = useCallback(
        async (data: SuggestedQuestionFormData) => {
            setSaving(true)
            try {
                await chatService.saveSuggestedQuestion({
                    ...data,
                    id: editing?.id,
                })
                setShowForm(false)
                setEditing(null)
                loadQuestions()
                toast.success(
                    editing
                        ? t('knowledgehub.admin.sqUpdated', 'Question updated')
                        : t('knowledgehub.admin.sqCreated', 'Question created')
                )
            } catch {
                toast.error(
                    t(
                        'knowledgehub.admin.sqSaveFailed',
                        'Failed to save question'
                    )
                )
            } finally {
                setSaving(false)
            }
        },
        [editing, loadQuestions, t]
    )

    const handleEdit = useCallback((sq: SuggestedQuestionAdmin) => {
        setEditing(sq)
        setShowForm(true)
    }, [])

    const handleDelete = useCallback(
        async (id: number) => {
            try {
                await chatService.deleteSuggestedQuestion(id)
                loadQuestions()
                toast.success(
                    t('knowledgehub.admin.sqDeleted', 'Question deleted')
                )
            } catch {
                toast.error(
                    t(
                        'knowledgehub.admin.sqDeleteFailed',
                        'Failed to delete question'
                    )
                )
            }
        },
        [loadQuestions, t]
    )

    const handleCancel = useCallback(() => {
        setShowForm(false)
        setEditing(null)
    }, [])

    const categoryOptions = [
        { value: '', label: t('common.none', 'None') },
        ...categories.map((c) => ({
            value: c.code || c.categorycode || '',
            label: c.name || c.displayname,
        })),
    ]

    const columns: Column<SuggestedQuestionAdmin>[] = [
        {
            key: 'question',
            header: t('knowledgehub.admin.sqQuestion', 'Question'),
            sortable: true,
            render: (item) => (
                <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {item.question}
                    </p>
                    {item.categorycode && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {item.categorycode}
                        </p>
                    )}
                </div>
            ),
        },
        {
            key: 'sortorder',
            header: t('knowledgehub.admin.sqOrder', 'Order'),
            sortable: true,
            className: 'w-20 text-center',
        },
        {
            key: 'isactive',
            header: t('knowledgehub.admin.sqStatus', 'Status'),
            className: 'w-24',
            render: (item) => (
                <span
                    className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                        item.isactive
                            ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400'
                            : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                    }`}
                >
                    {item.isactive
                        ? t('common.active', 'Active')
                        : t('common.inactive', 'Inactive')}
                </span>
            ),
        },
        {
            key: 'id',
            header: '',
            className: 'w-24',
            render: (item) => (
                <div className="flex items-center gap-1">
                    <button
                        onClick={() => handleEdit(item)}
                        aria-label={t(
                            'ui.suggestedQuestions.editQuestion',
                            'Edit'
                        )}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                    >
                        <Pencil className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => handleDelete(item.id)}
                        aria-label={t(
                            'ui.suggestedQuestions.removeQuestion',
                            'Remove question'
                        )}
                        className="p-1.5 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            ),
        },
    ]

    return (
        <Card className="p-6 bg-white dark:bg-slate-800/50 border-slate-200/60 dark:border-slate-700/60">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-violet-100 dark:bg-violet-900/40 rounded-xl ring-1 ring-violet-200/60 dark:ring-violet-800/40">
                        <MessageCircle className="w-5 h-5 text-violet-600 dark:text-violet-400" />
                    </div>
                    <div>
                        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                            {t(
                                'knowledgehub.admin.suggestedQuestions',
                                'Suggested Questions'
                            )}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {t(
                                'knowledgehub.admin.sqDesc',
                                'Manage quick-start questions for chat'
                            )}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <Select
                        value={categoryFilter}
                        onChange={(val) => setCategoryFilter(val as string)}
                        options={[
                            {
                                value: '',
                                label: t(
                                    'knowledgehub.admin.allCategories',
                                    'All Categories'
                                ),
                            },
                            ...categories.map((c) => ({
                                value: c.code || c.categorycode || '',
                                label: c.name || c.displayname,
                            })),
                        ]}
                        className="w-40"
                    />
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={loadQuestions}
                        disabled={loading}
                        icon={
                            <RefreshCw
                                className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
                            />
                        }
                    />
                    <Button
                        size="sm"
                        onClick={() => {
                            setEditing(null)
                            setShowForm(true)
                        }}
                        icon={<Plus className="w-4 h-4" />}
                    >
                        {t('common.add', 'Add')}
                    </Button>
                </div>
            </div>

            {/* Add/Edit Form */}
            {showForm && (
                <div className="mb-5 p-4 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-medium text-slate-900 dark:text-slate-100">
                            {editing
                                ? t(
                                      'knowledgehub.admin.sqEdit',
                                      'Edit Question'
                                  )
                                : t('knowledgehub.admin.sqAdd', 'Add Question')}
                        </h3>
                        <Button
                            variant="ghost"
                            size="xs"
                            onClick={handleCancel}
                            icon={<X className="w-4 h-4" />}
                        />
                    </div>
                    <FormProvider {...form}>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="md:col-span-2">
                                <RHFTextInput
                                    name="question"
                                    label={t(
                                        'knowledgehub.admin.sqQuestion',
                                        'Question'
                                    )}
                                    placeholder={t(
                                        'knowledgehub.admin.sqQuestionPlaceholder',
                                        'Enter question text...'
                                    )}
                                    required
                                />
                            </div>
                            <RHFDropdown
                                name="categorycode"
                                label={t(
                                    'knowledgehub.admin.sqCategory',
                                    'Category'
                                )}
                                options={categoryOptions}
                            />
                            <RHFNumberInput
                                name="sortorder"
                                label={t(
                                    'knowledgehub.admin.sqOrder',
                                    'Sort Order'
                                )}
                                integer
                                min={0}
                            />
                            <div className="flex items-end">
                                <RHFCheckbox
                                    name="isactive"
                                    label={t(
                                        'knowledgehub.admin.sqActive',
                                        'Active'
                                    )}
                                />
                            </div>
                        </div>
                        <div className="flex justify-end gap-2 mt-4">
                            <Button variant="outline" onClick={handleCancel}>
                                {t('common.cancel', 'Cancel')}
                            </Button>
                            <Button
                                onClick={form.handleSubmit(onValid)}
                                loading={saving}
                                icon={<Save className="w-4 h-4" />}
                            >
                                {t('common.save', 'Save')}
                            </Button>
                        </div>
                    </FormProvider>
                </div>
            )}

            {/* Questions List */}
            {loading ? (
                <SectionLoader size="md" />
            ) : questions.length === 0 ? (
                <div className="text-center py-8">
                    <MessageCircle className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'knowledgehub.admin.sqEmpty',
                            'No suggested questions yet'
                        )}
                    </p>
                </div>
            ) : (
                <div className="max-h-[400px] overflow-y-auto">
                    <Table data={questions} columns={columns} keyField="id" />
                </div>
            )}
        </Card>
    )
}

export default SuggestedQuestionsSection
