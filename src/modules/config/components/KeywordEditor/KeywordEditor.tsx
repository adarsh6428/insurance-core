/**
 * Keyword Editor Modal
 * Modal for creating and editing product keywords
 */

import { useState, useEffect } from 'react'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from '@/context/LanguageContext'
import {
    X,
    Type,
    Hash,
    Calendar,
    List,
    ToggleLeft,
    Save,
    AlertCircle,
    Eye,
    EyeOff,
    Lock,
    Unlock,
    ChevronDown,
    Plus,
    Trash2,
    Info,
} from 'lucide-react'
import { clsx } from 'clsx'
import {
    RHFTextInput,
    RHFNumberInput,
    RHFSearchableSelect,
    RHFToggle,
} from '@/components/ui/form-inputs/rhf'
import {
    useUpsertKeyword,
    useKeywordValues,
    useUpsertKeywordValue,
    useDeleteKeywordValue,
} from '../../hooks'
import type {
    ProductKeyword,
    KeywordDataType,
    KeywordVisibility,
    KeywordAccess,
} from '../../types'
import {
    keywordEditorSchema,
    type KeywordEditorFormData,
} from '../../schemas/keywordEditor.schema'

// ============================================================================
// Types
// ============================================================================

interface KeywordEditorProps {
    isOpen: boolean
    onClose: () => void
    onSave: () => void
    productId: number
    keyword?: ProductKeyword | null
    duplicateFrom?: ProductKeyword | null
    sections: string[]
}

interface KeywordValueItem {
    id?: number
    keyvalue: string
    keytext: string
    isapplicable: boolean
    defaultselected: boolean
    sequence: number
    isNew?: boolean
    isDeleted?: boolean
}

// ============================================================================
// Constants
// ============================================================================

const DATA_TYPES: {
    value: KeywordDataType
    label: string
    icon: React.ElementType
}[] = [
    { value: 'String', label: 'String', icon: Type },
    { value: 'Integer', label: 'Integer', icon: Hash },
    { value: 'Decimal', label: 'Decimal', icon: Hash },
    { value: 'Date', label: 'Date', icon: Calendar },
    { value: 'List', label: 'List/Dropdown', icon: List },
    { value: 'Boolean', label: 'Boolean', icon: ToggleLeft },
]

const VISIBILITY_OPTIONS: {
    value: KeywordVisibility
    label: string
    icon: React.ElementType
}[] = [
    { value: 'Show', label: 'Visible', icon: Eye },
    { value: 'Hide', label: 'Hidden', icon: EyeOff },
]

const ACCESS_OPTIONS: {
    value: KeywordAccess
    label: string
    icon: React.ElementType
}[] = [
    { value: 'All', label: 'Editable', icon: Unlock },
    { value: 'ReadOnly', label: 'Read Only', icon: Lock },
    { value: 'Disabled', label: 'Disabled', icon: Lock },
]

const DEFAULT_VALUES: KeywordEditorFormData = {
    keyword: '',
    keywordcaption: '',
    keywordsection: '',
    datatype: 'String',
    listvaluedatatype: '',
    parentkeyword: '',
    keysequence: 1,
    ismandatory: false,
    regex: '',
    minvalue: '',
    maxvalue: '',
    minlength: '',
    maxlength: '',
    defaultvalue: '',
    defaultvisibility: 'Show',
    defaultaccess: 'All',
}

// ============================================================================
// Field Component
// ============================================================================

interface FieldProps {
    label: string
    required?: boolean
    error?: string
    hint?: string
    children: React.ReactNode
    className?: string
}

function Field({
    label,
    required,
    error,
    hint,
    children,
    className,
}: FieldProps) {
    return (
        <div className={clsx('space-y-1.5', className)}>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                {label}
                {required && <span className="text-rose-500 ml-1">*</span>}
            </label>
            {children}
            {hint && !error && (
                <p className="text-xs text-gray-500 dark:text-gray-400">
                    {hint}
                </p>
            )}
            {error && (
                <p className="text-xs text-rose-600 dark:text-rose-400">
                    {error}
                </p>
            )}
        </div>
    )
}

// ============================================================================
// Main Component
// ============================================================================

export default function KeywordEditor({
    isOpen,
    onClose,
    onSave,
    productId,
    keyword,
    duplicateFrom,
    sections,
}: KeywordEditorProps) {
    const { t } = useTranslation()
    const isEditMode = !!keyword
    const sourceKeyword = keyword || duplicateFrom

    const form = useForm<KeywordEditorFormData>({
        resolver: zodResolver(keywordEditorSchema),
        defaultValues: DEFAULT_VALUES,
        mode: 'onBlur',
    })

    const [activeTab, setActiveTab] = useState<
        'basic' | 'validation' | 'values'
    >('basic')
    const [newSection, setNewSection] = useState('')
    const [showNewSection, setShowNewSection] = useState(false)
    const [previousDropdownSection, setPreviousDropdownSection] = useState('')

    // Keyword values state (saved separately after keyword upsert)
    const [keywordValues, setKeywordValues] = useState<KeywordValueItem[]>([])

    const upsertKeyword = useUpsertKeyword()
    const upsertValue = useUpsertKeywordValue()
    const deleteValue = useDeleteKeywordValue()

    const { data: existingValues = [] } = useKeywordValues(
        productId,
        keyword?.keyword || '',
        undefined,
        isEditMode && keyword?.datatype === 'List'
    )

    useEffect(() => {
        if (!isOpen) return
        if (sourceKeyword) {
            form.reset({
                keyword: duplicateFrom
                    ? `${sourceKeyword.keyword}_COPY`
                    : sourceKeyword.keyword,
                keywordcaption: sourceKeyword.keywordcaption,
                keywordsection: sourceKeyword.keywordsection || '',
                datatype: sourceKeyword.datatype,
                listvaluedatatype: sourceKeyword.listvaluedatatype || '',
                parentkeyword: sourceKeyword.parentkeyword || '',
                keysequence: sourceKeyword.keysequence ?? 1,
                ismandatory: sourceKeyword.ismandatory,
                regex: sourceKeyword.regex || '',
                minvalue: sourceKeyword.minvalue?.toString() || '',
                maxvalue: sourceKeyword.maxvalue?.toString() || '',
                minlength: sourceKeyword.minlength?.toString() || '',
                maxlength: sourceKeyword.maxlength?.toString() || '',
                defaultvalue: sourceKeyword.defaultvalue || '',
                defaultvisibility: sourceKeyword.defaultvisibility,
                defaultaccess: sourceKeyword.defaultaccess,
            })
        } else {
            form.reset(DEFAULT_VALUES)
        }
        setActiveTab('basic')
        setNewSection('')
        setShowNewSection(false)
    }, [isOpen, sourceKeyword, duplicateFrom, form])

    useEffect(() => {
        if (isEditMode && existingValues.length > 0) {
            setKeywordValues(
                existingValues.map((v) => ({
                    id: v.valueid,
                    keyvalue: v.keyvalue,
                    keytext: v.keytext,
                    isapplicable: v.isapplicable,
                    defaultselected: v.defaultselected,
                    sequence: v.sequence,
                }))
            )
        } else {
            setKeywordValues([])
        }
    }, [isEditMode, existingValues, duplicateFrom])

    const handleOpenNewSection = () => {
        setPreviousDropdownSection(form.getValues('keywordsection'))
        form.setValue('keywordsection', '')
        setShowNewSection(true)
        setNewSection('')
    }
    const handleCloseNewSection = () => {
        form.setValue('keywordsection', previousDropdownSection)
        setShowNewSection(false)
        setNewSection('')
    }
    const handleNewSectionChange = (value: string) => {
        setNewSection(value)
        form.setValue('keywordsection', value)
    }

    const onValid = async (data: KeywordEditorFormData) => {
        try {
            await upsertKeyword.mutateAsync({
                productId,
                data: {
                    keyword: data.keyword.toUpperCase(),
                    keywordcaption: data.keywordcaption,
                    keywordsection: data.keywordsection.trim(),
                    datatype: data.datatype,
                    listvaluedatatype:
                        data.datatype === 'List'
                            ? data.listvaluedatatype
                            : undefined,
                    parentkeyword: data.parentkeyword || undefined,
                    keysequence: data.keysequence,
                    ismandatory: data.ismandatory,
                    regex: data.regex || undefined,
                    minvalue: data.minvalue
                        ? parseFloat(data.minvalue)
                        : undefined,
                    maxvalue: data.maxvalue
                        ? parseFloat(data.maxvalue)
                        : undefined,
                    minlength: data.minlength
                        ? parseInt(data.minlength, 10)
                        : undefined,
                    maxlength: data.maxlength
                        ? parseInt(data.maxlength, 10)
                        : undefined,
                    defaultvalue: data.defaultvalue || undefined,
                    defaultvisibility: data.defaultvisibility,
                    defaultaccess: data.defaultaccess,
                },
            })

            if (data.datatype === 'List' && keywordValues.length > 0) {
                for (const val of keywordValues) {
                    if (val.isDeleted && val.id) {
                        await deleteValue.mutateAsync({
                            productId,
                            keyword: data.keyword.toUpperCase(),
                            keyvalue: val.keyvalue,
                        })
                    } else if (!val.isDeleted) {
                        await upsertValue.mutateAsync({
                            productId,
                            data: {
                                keyword: data.keyword.toUpperCase(),
                                keyvalue: val.keyvalue,
                                keytext: val.keytext,
                                isapplicable: val.isapplicable,
                                defaultselected: val.defaultselected,
                                sequence: val.sequence,
                            },
                        })
                    }
                }
            }
            onSave()
        } catch {
            // Error handling is done by the mutation via toast
        }
    }

    const handleSave = () => {
        form.handleSubmit(onValid)()
    }

    // Keyword value handlers
    const addKeywordValue = () => {
        const maxSeq = keywordValues.reduce(
            (max, v) => Math.max(max, v.sequence),
            0
        )
        setKeywordValues((prev) => [
            ...prev,
            {
                keyvalue: '',
                keytext: '',
                isapplicable: true,
                defaultselected: false,
                sequence: maxSeq + 1,
                isNew: true,
            },
        ])
    }

    const updateKeywordValue = (
        index: number,
        updates: Partial<KeywordValueItem>
    ) => {
        setKeywordValues((prev) =>
            prev.map((v, i) => (i === index ? { ...v, ...updates } : v))
        )
    }

    const removeKeywordValue = (index: number) => {
        setKeywordValues((prev) =>
            prev.map((v, i) => (i === index ? { ...v, isDeleted: true } : v))
        )
    }

    const datatype = form.watch('datatype')

    if (!isOpen) return null

    return (
        <FormProvider {...form}>
            <div className="fixed inset-0 z-50 overflow-y-auto">
                {/* Backdrop */}
                <div
                    className="fixed inset-0 bg-black/50 backdrop-blur-xs"
                    onClick={onClose}
                />

                {/* Modal */}
                <div className="flex min-h-full items-center justify-center p-4">
                    <div className="relative w-full max-w-3xl bg-white dark:bg-slate-800 rounded-2xl shadow-2xl overflow-hidden">
                        {/* Header */}
                        <div className="bg-linear-to-r from-primary-500 to-primary-700 px-6 py-5">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
                                        <Type className="w-6 h-6 text-white" />
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-bold text-white">
                                            {isEditMode
                                                ? t(
                                                      'config.keywords.editKeyword',
                                                      'Edit Keyword'
                                                  )
                                                : duplicateFrom
                                                  ? t(
                                                        'config.keywords.duplicateKeyword',
                                                        'Duplicate Keyword'
                                                    )
                                                  : t(
                                                        'config.keywords.addKeyword',
                                                        'Add Keyword'
                                                    )}
                                        </h2>
                                        <p className="text-white/80 text-sm">
                                            {t(
                                                'config.keywords.configureProperties',
                                                'Configure keyword properties and validation'
                                            )}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={onClose}
                                    className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                                >
                                    <X className="w-5 h-5 text-white" />
                                </button>
                            </div>
                        </div>

                        {/* Tabs */}
                        <div className="border-b border-gray-200 dark:border-slate-700 px-6">
                            <div className="flex gap-1">
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('basic')}
                                    className={clsx(
                                        'px-4 py-3 text-sm font-medium border-b-2 transition-colors -mb-px',
                                        activeTab === 'basic'
                                            ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                                            : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                                    )}
                                >
                                    {t(
                                        'config.keywords.tabs.basic',
                                        'Basic Info'
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('validation')}
                                    className={clsx(
                                        'px-4 py-3 text-sm font-medium border-b-2 transition-colors -mb-px',
                                        activeTab === 'validation'
                                            ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                                            : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                                    )}
                                >
                                    {t(
                                        'config.keywords.tabs.validation',
                                        'Validation'
                                    )}
                                </button>
                                {datatype === 'List' && (
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('values')}
                                        className={clsx(
                                            'px-4 py-3 text-sm font-medium border-b-2 transition-colors -mb-px',
                                            activeTab === 'values'
                                                ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                                                : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                                        )}
                                    >
                                        {t(
                                            'config.keywords.tabs.values',
                                            'List Values'
                                        )}
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Content */}
                        <div className="p-6 max-h-[60vh] overflow-y-auto">
                            {/* Basic Info Tab */}
                            {activeTab === 'basic' && (
                                <div className="space-y-6">
                                    <div className="grid grid-cols-2 gap-4">
                                        <Field
                                            label={t(
                                                'config.keywords.fields.keyword',
                                                'Keyword'
                                            )}
                                            required
                                            error={
                                                form.formState.errors.keyword
                                                    ?.message
                                            }
                                            hint={t(
                                                'config.keywords.hints.keyword',
                                                'Uppercase letters, numbers, underscores only'
                                            )}
                                        >
                                            <RHFTextInput<KeywordEditorFormData>
                                                name="keyword"
                                                transform={(v) =>
                                                    v.toUpperCase()
                                                }
                                                placeholder="e.g., CUSTOMER_NAME"
                                                disabled={isEditMode}
                                                className={clsx(
                                                    isEditMode &&
                                                        'opacity-50 cursor-not-allowed'
                                                )}
                                            />
                                        </Field>
                                        <Field
                                            label={t(
                                                'config.keywords.fields.caption',
                                                'Caption'
                                            )}
                                            required
                                            error={
                                                form.formState.errors
                                                    .keywordcaption?.message
                                            }
                                        >
                                            <RHFTextInput<KeywordEditorFormData>
                                                name="keywordcaption"
                                                placeholder="e.g., Customer Name"
                                            />
                                        </Field>
                                    </div>

                                    <Field
                                        label={t(
                                            'config.keywords.fields.section',
                                            'Section'
                                        )}
                                        required
                                        error={
                                            form.formState.errors.keywordsection
                                                ?.message
                                        }
                                    >
                                        <div className="flex gap-2">
                                            {!showNewSection ? (
                                                <>
                                                    <div className="relative flex-1">
                                                        <RHFSearchableSelect<KeywordEditorFormData>
                                                            name="keywordsection"
                                                            options={[
                                                                {
                                                                    value: '',
                                                                    label: t(
                                                                        'config.keywords.selectSection',
                                                                        'Select section...'
                                                                    ),
                                                                },
                                                                ...sections.map(
                                                                    (s) => ({
                                                                        value: s,
                                                                        label: s,
                                                                    })
                                                                ),
                                                            ]}
                                                            placeholder={t(
                                                                'config.keywords.selectSection',
                                                                'Select section...'
                                                            )}
                                                            className="w-full"
                                                        />
                                                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={
                                                            handleOpenNewSection
                                                        }
                                                        className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-600 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
                                                    >
                                                        <Plus className="w-5 h-5" />
                                                    </button>
                                                </>
                                            ) : (
                                                <>
                                                    <input
                                                        type="text"
                                                        value={newSection}
                                                        onChange={(e) =>
                                                            handleNewSectionChange(
                                                                e.target.value
                                                            )
                                                        }
                                                        placeholder={t(
                                                            'config.keywords.newSectionPlaceholder',
                                                            'Enter new section name...'
                                                        )}
                                                        className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500 transition-all"
                                                        autoFocus
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={
                                                            handleCloseNewSection
                                                        }
                                                        className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-600 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
                                                    >
                                                        <X className="w-5 h-5" />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </Field>

                                    <Field
                                        label={t(
                                            'config.keywords.fields.dataType',
                                            'Data Type'
                                        )}
                                        required
                                    >
                                        <div className="grid grid-cols-3 gap-2">
                                            {DATA_TYPES.map(
                                                ({
                                                    value,
                                                    label,
                                                    icon: Icon,
                                                }) => (
                                                    <button
                                                        key={value}
                                                        type="button"
                                                        onClick={() =>
                                                            form.setValue(
                                                                'datatype',
                                                                value
                                                            )
                                                        }
                                                        className={clsx(
                                                            'flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 transition-all text-sm font-medium',
                                                            datatype === value
                                                                ? 'border-primary-500 bg-primary-50 dark:bg-primary-900-20 text-primary-700 dark:text-primary-300'
                                                                : 'border-gray-200 dark:border-slate-600 text-gray-600 dark:text-gray-400 hover:border-gray-300'
                                                        )}
                                                    >
                                                        <Icon className="w-4 h-4" />
                                                        {label}
                                                    </button>
                                                )
                                            )}
                                        </div>
                                    </Field>

                                    <div className="grid grid-cols-2 gap-4">
                                        <Field
                                            label={t(
                                                'config.keywords.fields.sequence',
                                                'Sequence'
                                            )}
                                            required
                                            error={
                                                form.formState.errors
                                                    .keysequence?.message
                                            }
                                        >
                                            <RHFNumberInput<KeywordEditorFormData>
                                                name="keysequence"
                                                integer
                                                min={1}
                                            />
                                        </Field>
                                        <Field
                                            label={t(
                                                'config.keywords.fields.parentKeyword',
                                                'Parent Keyword'
                                            )}
                                            hint={t(
                                                'config.keywords.hints.parentKeyword',
                                                'For nested/repeater fields'
                                            )}
                                        >
                                            <RHFTextInput<KeywordEditorFormData>
                                                name="parentkeyword"
                                                transform={(v) =>
                                                    v.toUpperCase()
                                                }
                                                placeholder="e.g., RISK_ITEMS"
                                            />
                                        </Field>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <Field
                                            label={t(
                                                'config.keywords.fields.visibility',
                                                'Default Visibility'
                                            )}
                                        >
                                            <div className="flex gap-2">
                                                {VISIBILITY_OPTIONS.map(
                                                    ({
                                                        value,
                                                        label,
                                                        icon: Icon,
                                                    }) => (
                                                        <button
                                                            key={value}
                                                            type="button"
                                                            onClick={() =>
                                                                form.setValue(
                                                                    'defaultvisibility',
                                                                    value
                                                                )
                                                            }
                                                            className={clsx(
                                                                'flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border-2 transition-all text-sm font-medium',
                                                                form.watch(
                                                                    'defaultvisibility'
                                                                ) === value
                                                                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900-20 text-primary-700 dark:text-primary-300'
                                                                    : 'border-gray-200 dark:border-slate-600 text-gray-600 dark:text-gray-400 hover:border-gray-300'
                                                            )}
                                                        >
                                                            <Icon className="w-4 h-4" />
                                                            {label}
                                                        </button>
                                                    )
                                                )}
                                            </div>
                                        </Field>
                                        <Field
                                            label={t(
                                                'config.keywords.fields.access',
                                                'Default Access'
                                            )}
                                        >
                                            <div className="flex gap-2">
                                                {ACCESS_OPTIONS.map(
                                                    ({
                                                        value,
                                                        label,
                                                        icon: Icon,
                                                    }) => (
                                                        <button
                                                            key={value}
                                                            type="button"
                                                            onClick={() =>
                                                                form.setValue(
                                                                    'defaultaccess',
                                                                    value
                                                                )
                                                            }
                                                            className={clsx(
                                                                'flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border-2 transition-all text-sm font-medium',
                                                                form.watch(
                                                                    'defaultaccess'
                                                                ) === value
                                                                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900-20 text-primary-700 dark:text-primary-300'
                                                                    : 'border-gray-200 dark:border-slate-600 text-gray-600 dark:text-gray-400 hover:border-gray-300'
                                                            )}
                                                        >
                                                            <Icon className="w-4 h-4" />
                                                            {label}
                                                        </button>
                                                    )
                                                )}
                                            </div>
                                        </Field>
                                    </div>

                                    <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50 dark:bg-slate-700/50">
                                        <div className="flex items-center gap-3">
                                            <AlertCircle className="w-5 h-5 text-rose-500" />
                                            <div>
                                                <div className="font-medium text-gray-900 dark:text-white">
                                                    {t(
                                                        'config.keywords.fields.mandatory',
                                                        'Mandatory Field'
                                                    )}
                                                </div>
                                                <div className="text-sm text-gray-500 dark:text-gray-400">
                                                    {t(
                                                        'config.keywords.hints.mandatory',
                                                        'Require this field to be filled'
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <RHFToggle<KeywordEditorFormData> name="ismandatory" />
                                    </div>
                                </div>
                            )}

                            {/* Validation Tab */}
                            {activeTab === 'validation' && (
                                <div className="space-y-6">
                                    <Field
                                        label={t(
                                            'config.keywords.fields.defaultValue',
                                            'Default Value'
                                        )}
                                        hint={t(
                                            'config.keywords.hints.defaultValue',
                                            'Initial value or formula (e.g., TODAY(), @FIELD_NAME)'
                                        )}
                                    >
                                        <RHFTextInput<KeywordEditorFormData>
                                            name="defaultvalue"
                                            placeholder={t(
                                                'config.keywords.placeholders.defaultValue',
                                                'Enter default value or formula...'
                                            )}
                                        />
                                    </Field>

                                    <Field
                                        label={t(
                                            'config.keywords.fields.regex',
                                            'Validation Pattern (Regex)'
                                        )}
                                        hint={t(
                                            'config.keywords.hints.regex',
                                            'Regular expression for input validation'
                                        )}
                                    >
                                        <RHFTextInput<KeywordEditorFormData>
                                            name="regex"
                                            placeholder={t(
                                                'config.keywords.placeholders.regex',
                                                'e.g., ^[A-Z]{3}[0-9]{4}$'
                                            )}
                                            className="font-mono text-sm"
                                        />
                                    </Field>

                                    {(datatype === 'Integer' ||
                                        datatype === 'Decimal') && (
                                        <div className="grid grid-cols-2 gap-4">
                                            <Field
                                                label={t(
                                                    'config.keywords.fields.minValue',
                                                    'Minimum Value'
                                                )}
                                            >
                                                <RHFTextInput<KeywordEditorFormData>
                                                    name="minvalue"
                                                    placeholder="0"
                                                />
                                            </Field>
                                            <Field
                                                label={t(
                                                    'config.keywords.fields.maxValue',
                                                    'Maximum Value'
                                                )}
                                            >
                                                <RHFTextInput<KeywordEditorFormData>
                                                    name="maxvalue"
                                                    placeholder="1000000"
                                                />
                                            </Field>
                                        </div>
                                    )}

                                    {datatype === 'String' && (
                                        <div className="grid grid-cols-2 gap-4">
                                            <Field
                                                label={t(
                                                    'config.keywords.fields.minLength',
                                                    'Minimum Length'
                                                )}
                                            >
                                                <RHFTextInput<KeywordEditorFormData>
                                                    name="minlength"
                                                    placeholder="0"
                                                />
                                            </Field>
                                            <Field
                                                label={t(
                                                    'config.keywords.fields.maxLength',
                                                    'Maximum Length'
                                                )}
                                            >
                                                <RHFTextInput<KeywordEditorFormData>
                                                    name="maxlength"
                                                    placeholder="255"
                                                />
                                            </Field>
                                        </div>
                                    )}

                                    {/* Info Box */}
                                    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
                                        <div className="flex items-start gap-3">
                                            <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                                            <div>
                                                <h4 className="font-medium text-blue-900 dark:text-blue-200 mb-1">
                                                    {t(
                                                        'config.keywords.validationInfo.title',
                                                        'Validation Tips'
                                                    )}
                                                </h4>
                                                <ul className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
                                                    <li>
                                                        •{' '}
                                                        {t(
                                                            'config.keywords.validationInfo.tip1',
                                                            'Use regex for complex patterns like phone numbers or IDs'
                                                        )}
                                                    </li>
                                                    <li>
                                                        •{' '}
                                                        {t(
                                                            'config.keywords.validationInfo.tip2',
                                                            'Min/Max values work with Integer and Decimal types'
                                                        )}
                                                    </li>
                                                    <li>
                                                        •{' '}
                                                        {t(
                                                            'config.keywords.validationInfo.tip3',
                                                            'Default values can include formulas like TODAY() or @FIELD references'
                                                        )}
                                                    </li>
                                                </ul>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* List Values Tab */}
                            {activeTab === 'values' && datatype === 'List' && (
                                <div className="space-y-4">
                                    {/* Header */}
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h3 className="font-medium text-gray-900 dark:text-white">
                                                {t(
                                                    'config.keywords.listValues.title',
                                                    'Dropdown Values'
                                                )}
                                            </h3>
                                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                                {t(
                                                    'config.keywords.listValues.subtitle',
                                                    'Define the options for this dropdown field'
                                                )}
                                            </p>
                                        </div>
                                        <button
                                            onClick={addKeywordValue}
                                            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary-100 dark:bg-primary-900-20 text-primary-600 dark:text-primary-400 font-medium text-sm hover:bg-primary-200 dark:hover:bg-primary-900-30 transition-colors"
                                        >
                                            <Plus className="w-4 h-4" />
                                            {t(
                                                'config.keywords.listValues.addValue',
                                                'Add Value'
                                            )}
                                        </button>
                                    </div>

                                    {/* Values List */}
                                    {keywordValues.filter((v) => !v.isDeleted)
                                        .length === 0 ? (
                                        <div className="text-center py-8 border-2 border-dashed border-gray-200 dark:border-slate-600 rounded-xl">
                                            <List className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                                            <p className="text-gray-500 dark:text-gray-400">
                                                {t(
                                                    'config.keywords.listValues.noValues',
                                                    'No values defined yet'
                                                )}
                                            </p>
                                            <button
                                                onClick={addKeywordValue}
                                                className="mt-3 text-sm text-primary-600 dark:text-primary-400 font-medium hover:underline"
                                            >
                                                {t(
                                                    'config.keywords.listValues.addFirst',
                                                    'Add your first value'
                                                )}
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            {keywordValues.map(
                                                (value, index) => {
                                                    if (value.isDeleted)
                                                        return null
                                                    return (
                                                        <div
                                                            key={index}
                                                            className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-slate-700/50 rounded-xl"
                                                        >
                                                            <div className="flex-1 grid grid-cols-3 gap-3">
                                                                <input
                                                                    type="text"
                                                                    value={
                                                                        value.keyvalue
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        updateKeywordValue(
                                                                            index,
                                                                            {
                                                                                keyvalue:
                                                                                    e
                                                                                        .target
                                                                                        .value,
                                                                            }
                                                                        )
                                                                    }
                                                                    placeholder={t(
                                                                        'config.keywords.listValues.valuePlaceholder',
                                                                        'Value'
                                                                    )}
                                                                    className="px-3 py-2 rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-primary-500/50"
                                                                />
                                                                <input
                                                                    type="text"
                                                                    value={
                                                                        value.keytext
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        updateKeywordValue(
                                                                            index,
                                                                            {
                                                                                keytext:
                                                                                    e
                                                                                        .target
                                                                                        .value,
                                                                            }
                                                                        )
                                                                    }
                                                                    placeholder={t(
                                                                        'config.keywords.listValues.textPlaceholder',
                                                                        'Display Text'
                                                                    )}
                                                                    className="px-3 py-2 rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-primary-500/50"
                                                                />
                                                                <input
                                                                    type="number"
                                                                    min="1"
                                                                    value={
                                                                        value.sequence
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        updateKeywordValue(
                                                                            index,
                                                                            {
                                                                                sequence:
                                                                                    parseInt(
                                                                                        e
                                                                                            .target
                                                                                            .value,
                                                                                        10
                                                                                    ) ||
                                                                                    1,
                                                                            }
                                                                        )
                                                                    }
                                                                    placeholder={t(
                                                                        'config.keywords.listValues.sequencePlaceholder',
                                                                        'Seq'
                                                                    )}
                                                                    className="px-3 py-2 rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-primary-500/50"
                                                                />
                                                            </div>
                                                            <div className="flex items-center gap-2">
                                                                <button
                                                                    onClick={() =>
                                                                        updateKeywordValue(
                                                                            index,
                                                                            {
                                                                                defaultselected:
                                                                                    !value.defaultselected,
                                                                            }
                                                                        )
                                                                    }
                                                                    className={clsx(
                                                                        'px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors',
                                                                        value.defaultselected
                                                                            ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'
                                                                            : 'bg-gray-100 dark:bg-slate-600 text-gray-500 dark:text-gray-400 hover:bg-gray-200'
                                                                    )}
                                                                    title={t(
                                                                        'config.keywords.listValues.default',
                                                                        'Default'
                                                                    )}
                                                                >
                                                                    {value.defaultselected
                                                                        ? 'Default'
                                                                        : 'Set Default'}
                                                                </button>
                                                                <button
                                                                    onClick={() =>
                                                                        removeKeywordValue(
                                                                            index
                                                                        )
                                                                    }
                                                                    className="p-1.5 rounded-lg text-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors"
                                                                >
                                                                    <Trash2 className="w-4 h-4" />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    )
                                                }
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="px-6 py-4 bg-gray-50 dark:bg-slate-700/50 border-t border-gray-200 dark:border-slate-700 flex items-center justify-end gap-3">
                            <button
                                onClick={onClose}
                                className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-600 text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-100 dark:hover:bg-slate-600 transition-colors"
                            >
                                {t('common.cancel', 'Cancel')}
                            </button>
                            <button
                                onClick={handleSave}
                                disabled={upsertKeyword.isPending}
                                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-linear-to-r from-primary-500 to-primary-700 text-white font-medium shadow-lg shadow-primary-500/25 hover:shadow-xl hover:shadow-primary-500/30 hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                            >
                                {upsertKeyword.isPending ? (
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                    <Save className="w-5 h-5" />
                                )}
                                {t('common.save', 'Save')}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </FormProvider>
    )
}
