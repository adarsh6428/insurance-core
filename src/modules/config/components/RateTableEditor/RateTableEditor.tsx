/**
 * Rate Table Editor Modal
 * Modal for creating, editing rate tables and uploading data
 */

import { useState, useEffect, useCallback } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    X,
    Table2,
    Save,
    Calendar,
    Plus,
    Trash2,
    Upload,
    FileSpreadsheet,
    ChevronDown,
    Info,
    AlertCircle,
    CheckCircle,
    Copy,
    AlertTriangle,
    ChevronUp,
} from 'lucide-react'
import { clsx } from 'clsx'
import { Button, IconButton } from '@/components/ui/Button'
import {
    useSaveRateTableBulk,
    useUploadRateTableData,
    useKeywordList,
} from '../../hooks'
import type { RateTableConfig, ProductKeyword } from '../../types'
import type {
    SaveRateTableDependencyData,
    UploadRateTableResponse,
} from '../../types/RateTable/RateTableServices.types'

// ============================================================================
// Types
// ============================================================================

interface RateTableEditorProps {
    isOpen: boolean
    onClose: () => void
    onSave: () => void
    productId: number
    rateTable?: RateTableConfig | null
    uploadMode?: boolean
}

interface FormData {
    ratetablename: string
    fromeffectivedate: string
    toeffectivedate: string
    ismaxmatch: boolean
    istemplate: boolean
}

interface DependencyItem {
    id: string
    keyword: string
    keywordtype: 'Input' | 'Custom' | 'Output'
    datatype: string
    conditiontype: 'EQ' | 'BETWEEN' | 'GT' | 'LT' | 'GTE' | 'LTE'
    ismandatory: boolean
    isnullable: boolean
    sequence: number
    priorityscore: number
}

// ============================================================================
// Constants
// ============================================================================

const CONDITION_TYPES = [
    { value: 'EQ', label: 'Equal To (=)' },
    { value: 'BETWEEN', label: 'Between' },
    { value: 'GT', label: 'Greater Than (>)' },
    { value: 'LT', label: 'Less Than (<)' },
    { value: 'GTE', label: 'Greater or Equal (>=)' },
    { value: 'LTE', label: 'Less or Equal (<=)' },
]

const KEYWORD_TYPES = [
    { value: 'Input', label: 'Input', description: 'Used as lookup criteria' },
    {
        value: 'Output',
        label: 'Output',
        description: 'Returned value from lookup',
    },
    { value: 'Custom', label: 'Custom', description: 'Additional column' },
]

const INITIAL_FORM_DATA: FormData = {
    ratetablename: '',
    fromeffectivedate: '',
    toeffectivedate: '',
    ismaxmatch: false,
    istemplate: false,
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

export default function RateTableEditor({
    isOpen,
    onClose,
    onSave,
    productId,
    rateTable,
    uploadMode = false,
}: RateTableEditorProps) {
    const { t } = useTranslation()
    const isEditMode = !!rateTable

    // Form state
    const [formData, setFormData] = useState<FormData>(INITIAL_FORM_DATA)
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [activeTab, setActiveTab] = useState<
        'config' | 'dependencies' | 'upload'
    >('config')
    const [dependencies, setDependencies] = useState<DependencyItem[]>([])

    // Upload state
    const [uploadFile, setUploadFile] = useState<File | null>(null)
    const [uploadProgress, setUploadProgress] = useState(0)
    const [uploadStatus, setUploadStatus] = useState<
        'idle' | 'uploading' | 'success' | 'error'
    >('idle')

    // Mutations
    const saveRateTable = useSaveRateTableBulk()
    const uploadData = useUploadRateTableData()

    // Fetch keywords for the product (for dependency selection)
    const { data: keywords = [] } = useKeywordList({ productId }, isOpen)

    // Initialize form when modal opens
    useEffect(() => {
        if (!isOpen) return

        if (rateTable) {
            setFormData({
                ratetablename: rateTable.ratetablename ?? '',
                fromeffectivedate:
                    rateTable.fromeffectivedate.split('T')[0] || '',
                toeffectivedate: rateTable.toeffectivedate?.split('T')[0] || '',
                ismaxmatch: rateTable.ismaxmatch || false,
                istemplate: rateTable.istemplate || false,
            })
            // If editing, dependencies would be loaded separately
            setDependencies([])
        } else {
            setFormData(INITIAL_FORM_DATA)
            setDependencies([])
        }

        setErrors({})
        setActiveTab(uploadMode && rateTable ? 'upload' : 'config')
        setUploadFile(null)
        setUploadProgress(0)
        setUploadStatus('idle')
    }, [isOpen, rateTable, uploadMode])

    // Field change handler
    const updateField = <K extends keyof FormData>(
        field: K,
        value: FormData[K]
    ) => {
        setFormData((prev) => ({ ...prev, [field]: value }))
        if (errors[field]) {
            setErrors((prev) => {
                const next = { ...prev }
                delete next[field]
                return next
            })
        }
    }

    // Validation
    const validate = (): boolean => {
        const newErrors: Record<string, string> = {}

        if (!formData.ratetablename.trim()) {
            newErrors.ratetablename = t(
                'config.rateTables.errors.nameRequired',
                'Rate table name is required'
            )
        }

        if (!formData.fromeffectivedate) {
            newErrors.fromeffectivedate = t(
                'config.rateTables.errors.effectiveDateRequired',
                'Effective date is required'
            )
        }

        if (dependencies.length === 0) {
            newErrors.dependencies = t(
                'config.rateTables.errors.dependenciesRequired',
                'At least one dependency is required'
            )
        }

        const hasOutput = dependencies.some((d) => d.keywordtype === 'Output')
        if (!hasOutput) {
            newErrors.dependencies = t(
                'config.rateTables.errors.outputRequired',
                'At least one Output keyword is required'
            )
        }

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    // Save handler
    const handleSave = async () => {
        if (!validate()) return

        try {
            const depData: SaveRateTableDependencyData[] = dependencies.map(
                (d) => ({
                    keyword: d.keyword,
                    comparer: d.conditiontype,
                    datatype: d.datatype,
                    filterorfetch: (d.keywordtype === 'Output'
                        ? 'FETCH'
                        : 'FILTER') as 'FETCH' | 'FILTER',
                    validationratetype: formData.ratetablename,
                    inputorcustom:
                        d.keywordtype === 'Input'
                            ? 'INPUT'
                            : d.keywordtype === 'Custom'
                              ? 'CUSTOM'
                              : 'OUTPUT',
                    ismandatory: d.ismandatory,
                    isnullable: d.isnullable,
                    sequence: d.sequence,
                    priorityscore: d.priorityscore,
                })
            )

            const saveData = {
                ratetablename: formData.ratetablename || '',
                fromeffectivedate: formData.fromeffectivedate || '',
                toeffectivedate: formData.toeffectivedate || undefined,
                ismaxmatch: formData.ismaxmatch || false,
                istemplate: formData.istemplate || false,
                ...(isEditMode && rateTable
                    ? { ratetableid: rateTable.ratetableid }
                    : {}),
            }

            await saveRateTable.mutateAsync({
                productId,
                data: saveData,
                dependencies: depData,
            })

            onSave()
        } catch {
            // Error handling is done by the mutation via toast
        }
    }

    // Upload handler
    const handleUpload = async () => {
        if (!uploadFile || !rateTable) return

        setUploadStatus('uploading')
        setUploadProgress(0)

        try {
            // Convert file to base64
            const reader = new FileReader()
            reader.onload = async (e) => {
                const base64 = (e.target?.result as string).split(',')[1]

                try {
                    await uploadData.mutateAsync({
                        productId,
                        ratetableid: rateTable.ratetableid,
                        fileBase64: base64,
                        fileName: uploadFile.name,
                    })
                    setUploadStatus('success')
                    setUploadProgress(100)
                    setTimeout(() => {
                        onSave()
                    }, 1500)
                } catch {
                    setUploadStatus('error')
                }
            }
            reader.readAsDataURL(uploadFile)
        } catch {
            setUploadStatus('error')
        }
    }

    // Dependency handlers
    const addDependency = () => {
        const maxSeq = dependencies.reduce(
            (max, d) => Math.max(max, d.sequence),
            0
        )
        setDependencies((prev) => [
            ...prev,
            {
                id: crypto.randomUUID(),
                keyword: '',
                keywordtype: 'Input',
                datatype: 'String',
                conditiontype: 'EQ',
                ismandatory: true,
                isnullable: false,
                sequence: maxSeq + 1,
                priorityscore: 1,
            },
        ])
    }

    const updateDependency = (id: string, updates: Partial<DependencyItem>) => {
        setDependencies((prev) =>
            prev.map((d) => (d.id === id ? { ...d, ...updates } : d))
        )
    }

    const removeDependency = (id: string) => {
        setDependencies((prev) => prev.filter((d) => d.id !== id))
    }

    // File drop handler
    const handleFileDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        const file = e.dataTransfer.files[0]
        if (
            file &&
            (file.name.endsWith('.xlsx') ||
                file.name.endsWith('.xls') ||
                file.name.endsWith('.csv'))
        ) {
            setUploadFile(file)
            setUploadStatus('idle')
        }
    }, [])

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto">
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-black/50 backdrop-blur-xs"
                onClick={onClose}
            />

            {/* Modal */}
            <div className="flex min-h-full items-center justify-center p-4">
                <div className="relative w-full max-w-4xl bg-white dark:bg-slate-800 rounded-2xl shadow-2xl overflow-hidden">
                    {/* Header */}
                    <div className="bg-linear-to-r from-primary-500 to-primary-700 px-6 py-5">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
                                    <Table2 className="w-6 h-6 text-white" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-white">
                                        {uploadMode
                                            ? t(
                                                  'config.rateTables.uploadData',
                                                  'Upload Rate Data'
                                              )
                                            : isEditMode
                                              ? t(
                                                    'config.rateTables.editRateTable',
                                                    'Edit Rate Table'
                                                )
                                              : t(
                                                    'config.rateTables.addRateTable',
                                                    'Add Rate Table'
                                                )}
                                    </h2>
                                    <p className="text-white/80 text-sm">
                                        {uploadMode
                                            ? t(
                                                  'config.rateTables.uploadDataDesc',
                                                  'Upload Excel or CSV file with rate data'
                                              )
                                            : t(
                                                  'config.rateTables.configureDesc',
                                                  'Configure rate table structure and dependencies'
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

                    {/* Tabs (only show if not pure upload mode) */}
                    {!uploadMode && (
                        <div className="border-b border-gray-200 dark:border-slate-700 px-6">
                            <div className="flex gap-1">
                                <button
                                    onClick={() => setActiveTab('config')}
                                    className={clsx(
                                        'px-4 py-3 text-sm font-medium border-b-2 transition-colors -mb-px',
                                        activeTab === 'config'
                                            ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                                            : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                                    )}
                                >
                                    {t(
                                        'config.rateTables.tabs.config',
                                        'Configuration'
                                    )}
                                </button>
                                <button
                                    onClick={() => setActiveTab('dependencies')}
                                    className={clsx(
                                        'px-4 py-3 text-sm font-medium border-b-2 transition-colors -mb-px',
                                        activeTab === 'dependencies'
                                            ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                                            : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                                    )}
                                >
                                    {t(
                                        'config.rateTables.tabs.dependencies',
                                        'Dependencies'
                                    )}
                                    {dependencies.length > 0 && (
                                        <span className="ml-2 px-1.5 py-0.5 rounded-full text-xs bg-primary-100 dark:bg-primary-900-20 text-primary-600 dark:text-primary-400">
                                            {dependencies.length}
                                        </span>
                                    )}
                                </button>
                                {isEditMode && (
                                    <button
                                        onClick={() => setActiveTab('upload')}
                                        className={clsx(
                                            'px-4 py-3 text-sm font-medium border-b-2 transition-colors -mb-px',
                                            activeTab === 'upload'
                                                ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                                                : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                                        )}
                                    >
                                        {t(
                                            'config.rateTables.tabs.upload',
                                            'Upload Data'
                                        )}
                                    </button>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Content */}
                    <div className="p-6 max-h-[60vh] overflow-y-auto">
                        {/* Configuration Tab */}
                        {activeTab === 'config' && (
                            <div className="space-y-6">
                                <Field
                                    label={t(
                                        'config.rateTables.fields.name',
                                        'Rate Table Name'
                                    )}
                                    required
                                    error={errors.ratetablename}
                                >
                                    <input
                                        type="text"
                                        value={formData.ratetablename}
                                        onChange={(e) =>
                                            updateField(
                                                'ratetablename',
                                                e.target.value
                                            )
                                        }
                                        placeholder={t(
                                            'config.rateTables.placeholders.name',
                                            'e.g., Fire Premium Rate'
                                        )}
                                        className={clsx(
                                            'w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-gray-400',
                                            'focus:outline-hidden focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500 transition-all',
                                            errors.ratetablename
                                                ? 'border-rose-500'
                                                : 'border-gray-200 dark:border-slate-600'
                                        )}
                                    />
                                </Field>

                                <div className="grid grid-cols-2 gap-4">
                                    <Field
                                        label={t(
                                            'config.rateTables.fields.effectiveDate',
                                            'Effective From'
                                        )}
                                        required
                                        error={errors.fromeffectivedate}
                                    >
                                        <div className="relative">
                                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                            <input
                                                type="date"
                                                value={
                                                    formData.fromeffectivedate
                                                }
                                                onChange={(e) =>
                                                    updateField(
                                                        'fromeffectivedate',
                                                        e.target.value
                                                    )
                                                }
                                                className={clsx(
                                                    'w-full pl-10 pr-4 py-2.5 rounded-xl border bg-white dark:bg-slate-700 text-gray-900 dark:text-white',
                                                    'focus:outline-hidden focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500 transition-all',
                                                    errors.fromeffectivedate
                                                        ? 'border-rose-500'
                                                        : 'border-gray-200 dark:border-slate-600'
                                                )}
                                            />
                                        </div>
                                    </Field>

                                    <Field
                                        label={t(
                                            'config.rateTables.fields.expiryDate',
                                            'Effective Until'
                                        )}
                                    >
                                        <div className="relative">
                                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                            <input
                                                type="date"
                                                value={formData.toeffectivedate}
                                                onChange={(e) =>
                                                    updateField(
                                                        'toeffectivedate',
                                                        e.target.value
                                                    )
                                                }
                                                min={formData.fromeffectivedate}
                                                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500 transition-all"
                                            />
                                        </div>
                                    </Field>
                                </div>

                                {/* Options */}
                                <div className="grid grid-cols-2 gap-4">
                                    <button
                                        onClick={() =>
                                            updateField(
                                                'ismaxmatch',
                                                !formData.ismaxmatch
                                            )
                                        }
                                        className={clsx(
                                            'flex items-center gap-3 p-4 rounded-xl border-2 transition-all text-left',
                                            formData.ismaxmatch
                                                ? 'border-primary-500 bg-primary-50 dark:bg-primary-900-20'
                                                : 'border-gray-200 dark:border-slate-600 hover:border-gray-300'
                                        )}
                                    >
                                        <div
                                            className={clsx(
                                                'w-5 h-5 rounded border-2 flex items-center justify-center transition-colors',
                                                formData.ismaxmatch
                                                    ? 'bg-primary-500 border-primary-500'
                                                    : 'border-gray-300 dark:border-slate-500'
                                            )}
                                        >
                                            {formData.ismaxmatch && (
                                                <svg
                                                    className="w-3 h-3 text-white"
                                                    fill="none"
                                                    viewBox="0 0 24 24"
                                                    stroke="currentColor"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={3}
                                                        d="M5 13l4 4L19 7"
                                                    />
                                                </svg>
                                            )}
                                        </div>
                                        <div>
                                            <div className="font-medium text-gray-900 dark:text-white">
                                                {t(
                                                    'config.rateTables.options.maxMatch',
                                                    'Max Match'
                                                )}
                                            </div>
                                            <div className="text-xs text-gray-500 dark:text-gray-400">
                                                {t(
                                                    'config.rateTables.options.maxMatchDesc',
                                                    'Return closest matching rate'
                                                )}
                                            </div>
                                        </div>
                                    </button>

                                    <button
                                        onClick={() =>
                                            updateField(
                                                'istemplate',
                                                !formData.istemplate
                                            )
                                        }
                                        className={clsx(
                                            'flex items-center gap-3 p-4 rounded-xl border-2 transition-all text-left',
                                            formData.istemplate
                                                ? 'border-primary-500 bg-primary-50 dark:bg-primary-900-20'
                                                : 'border-gray-200 dark:border-slate-600 hover:border-gray-300'
                                        )}
                                    >
                                        <div
                                            className={clsx(
                                                'w-5 h-5 rounded border-2 flex items-center justify-center transition-colors',
                                                formData.istemplate
                                                    ? 'bg-primary-500 border-primary-500'
                                                    : 'border-gray-300 dark:border-slate-500'
                                            )}
                                        >
                                            {formData.istemplate && (
                                                <svg
                                                    className="w-3 h-3 text-white"
                                                    fill="none"
                                                    viewBox="0 0 24 24"
                                                    stroke="currentColor"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={3}
                                                        d="M5 13l4 4L19 7"
                                                    />
                                                </svg>
                                            )}
                                        </div>
                                        <div>
                                            <div className="font-medium text-gray-900 dark:text-white">
                                                {t(
                                                    'config.rateTables.options.template',
                                                    'Save as Template'
                                                )}
                                            </div>
                                            <div className="text-xs text-gray-500 dark:text-gray-400">
                                                {t(
                                                    'config.rateTables.options.templateDesc',
                                                    'Can be reused for other products'
                                                )}
                                            </div>
                                        </div>
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Dependencies Tab */}
                        {activeTab === 'dependencies' && (
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h3 className="font-medium text-gray-900 dark:text-white">
                                            {t(
                                                'config.rateTables.dependencies.title',
                                                'Rate Table Columns'
                                            )}
                                        </h3>
                                        <p className="text-sm text-gray-500 dark:text-gray-400">
                                            {t(
                                                'config.rateTables.dependencies.subtitle',
                                                'Define the columns for this rate table'
                                            )}
                                        </p>
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        icon={Plus}
                                        onClick={addDependency}
                                    >
                                        {t(
                                            'config.rateTables.dependencies.addColumn',
                                            'Add Column'
                                        )}
                                    </Button>
                                </div>

                                {errors.dependencies && (
                                    <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 text-sm">
                                        <AlertCircle className="w-4 h-4" />
                                        {errors.dependencies}
                                    </div>
                                )}

                                {dependencies.length === 0 ? (
                                    <div className="text-center py-8 border-2 border-dashed border-gray-200 dark:border-slate-600 rounded-xl">
                                        <Table2 className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                                        <p className="text-gray-500 dark:text-gray-400">
                                            {t(
                                                'config.rateTables.dependencies.noColumns',
                                                'No columns defined yet'
                                            )}
                                        </p>
                                        <Button
                                            variant="link"
                                            size="sm"
                                            onClick={addDependency}
                                            className="mt-3"
                                        >
                                            {t(
                                                'config.rateTables.dependencies.addFirst',
                                                'Add your first column'
                                            )}
                                        </Button>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {dependencies.map((dep, index) => (
                                            <div
                                                key={dep.id}
                                                className="p-4 bg-gray-50 dark:bg-slate-700/50 rounded-xl space-y-3"
                                            >
                                                <div className="flex items-center justify-between">
                                                    <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                                                        Column {index + 1}
                                                    </span>
                                                    <IconButton
                                                        icon={Trash2}
                                                        variant="ghost"
                                                        size="sm"
                                                        aria-label="Remove column"
                                                        onClick={() =>
                                                            removeDependency(
                                                                dep.id
                                                            )
                                                        }
                                                    />
                                                </div>

                                                <div className="grid grid-cols-3 gap-3">
                                                    {/* Keyword Select */}
                                                    <div className="relative">
                                                        <select
                                                            value={dep.keyword}
                                                            onChange={(e) => {
                                                                const kw =
                                                                    keywords.find(
                                                                        (
                                                                            k: ProductKeyword
                                                                        ) =>
                                                                            k.keyword ===
                                                                            e
                                                                                .target
                                                                                .value
                                                                    )
                                                                updateDependency(
                                                                    dep.id,
                                                                    {
                                                                        keyword:
                                                                            e
                                                                                .target
                                                                                .value,
                                                                        datatype:
                                                                            kw?.datatype ||
                                                                            'String',
                                                                    }
                                                                )
                                                            }}
                                                            className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-gray-900 dark:text-white appearance-none cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-primary-500/50"
                                                        >
                                                            <option value="">
                                                                {t(
                                                                    'config.keywords.selectKeyword',
                                                                    'Select keyword...'
                                                                )}
                                                            </option>
                                                            {keywords.map(
                                                                (
                                                                    kw: ProductKeyword
                                                                ) => (
                                                                    <option
                                                                        key={
                                                                            kw.keyword
                                                                        }
                                                                        value={
                                                                            kw.keyword
                                                                        }
                                                                    >
                                                                        {
                                                                            kw.keywordcaption
                                                                        }{' '}
                                                                        (
                                                                        {
                                                                            kw.keyword
                                                                        }
                                                                        )
                                                                    </option>
                                                                )
                                                            )}
                                                        </select>
                                                        <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                                                    </div>

                                                    {/* Keyword Type */}
                                                    <div className="relative">
                                                        <select
                                                            value={
                                                                dep.keywordtype
                                                            }
                                                            onChange={(e) =>
                                                                updateDependency(
                                                                    dep.id,
                                                                    {
                                                                        keywordtype:
                                                                            e
                                                                                .target
                                                                                .value as
                                                                                | 'Input'
                                                                                | 'Custom'
                                                                                | 'Output',
                                                                    }
                                                                )
                                                            }
                                                            className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-gray-900 dark:text-white appearance-none cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-primary-500/50"
                                                        >
                                                            {KEYWORD_TYPES.map(
                                                                (type) => (
                                                                    <option
                                                                        key={
                                                                            type.value
                                                                        }
                                                                        value={
                                                                            type.value
                                                                        }
                                                                    >
                                                                        {
                                                                            type.label
                                                                        }
                                                                    </option>
                                                                )
                                                            )}
                                                        </select>
                                                        <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                                                    </div>

                                                    {/* Condition Type (only for Input type) */}
                                                    {dep.keywordtype ===
                                                        'Input' && (
                                                        <div className="relative">
                                                            <select
                                                                value={
                                                                    dep.conditiontype
                                                                }
                                                                onChange={(e) =>
                                                                    updateDependency(
                                                                        dep.id,
                                                                        {
                                                                            conditiontype:
                                                                                e
                                                                                    .target
                                                                                    .value as DependencyItem['conditiontype'],
                                                                        }
                                                                    )
                                                                }
                                                                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-gray-900 dark:text-white appearance-none cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-primary-500/50"
                                                            >
                                                                {CONDITION_TYPES.map(
                                                                    (ct) => (
                                                                        <option
                                                                            key={
                                                                                ct.value
                                                                            }
                                                                            value={
                                                                                ct.value
                                                                            }
                                                                        >
                                                                            {
                                                                                ct.label
                                                                            }
                                                                        </option>
                                                                    )
                                                                )}
                                                            </select>
                                                            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Info Box */}
                                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4 mt-4">
                                    <div className="flex items-start gap-3">
                                        <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                                        <div className="text-sm text-blue-700 dark:text-blue-300">
                                            <p className="font-medium mb-1">
                                                {t(
                                                    'config.rateTables.dependencies.tips.title',
                                                    'Column Types:'
                                                )}
                                            </p>
                                            <ul className="space-y-1">
                                                <li>
                                                    <strong>Input:</strong>{' '}
                                                    {t(
                                                        'config.rateTables.dependencies.tips.input',
                                                        'Lookup criteria columns'
                                                    )}
                                                </li>
                                                <li>
                                                    <strong>Output:</strong>{' '}
                                                    {t(
                                                        'config.rateTables.dependencies.tips.output',
                                                        'Values returned from lookup'
                                                    )}
                                                </li>
                                                <li>
                                                    <strong>Custom:</strong>{' '}
                                                    {t(
                                                        'config.rateTables.dependencies.tips.custom',
                                                        'Additional data columns'
                                                    )}
                                                </li>
                                            </ul>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Upload Tab */}
                        {(activeTab === 'upload' || uploadMode) && (
                            <div className="space-y-6">
                                {/* File Drop Zone */}
                                <div
                                    onDragOver={(e) => e.preventDefault()}
                                    onDrop={handleFileDrop}
                                    className={clsx(
                                        'border-2 border-dashed rounded-xl p-8 text-center transition-all',
                                        uploadFile
                                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20'
                                            : 'border-gray-200 dark:border-slate-600 hover:border-primary-400 dark:hover:border-primary-500'
                                    )}
                                >
                                    <input
                                        type="file"
                                        accept=".xlsx,.xls,.csv"
                                        className="hidden"
                                        id="rate-file-upload"
                                        onChange={(e) => {
                                            const file = e.target.files?.[0]
                                            if (file) {
                                                setUploadFile(file)
                                                setUploadStatus('idle')
                                            }
                                        }}
                                    />
                                    {uploadFile ? (
                                        <>
                                            <FileSpreadsheet className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
                                            <p className="font-medium text-gray-900 dark:text-white">
                                                {uploadFile.name}
                                            </p>
                                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                                {(
                                                    uploadFile.size / 1024
                                                ).toFixed(1)}{' '}
                                                KB
                                            </p>
                                            <Button
                                                variant="link"
                                                size="sm"
                                                className="mt-3 text-rose-600 dark:text-rose-400"
                                                onClick={() =>
                                                    setUploadFile(null)
                                                }
                                            >
                                                {t(
                                                    'config.rateTables.upload.remove',
                                                    'Remove file'
                                                )}
                                            </Button>
                                        </>
                                    ) : (
                                        <>
                                            <Upload className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                                            <p className="text-gray-600 dark:text-gray-300 mb-2">
                                                {t(
                                                    'config.rateTables.upload.dropHere',
                                                    'Drag and drop your file here, or'
                                                )}
                                            </p>
                                            <label
                                                htmlFor="rate-file-upload"
                                                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-500 text-white font-medium cursor-pointer hover:bg-primary-600 transition-colors"
                                            >
                                                <Upload className="w-4 h-4" />
                                                {t(
                                                    'config.rateTables.upload.browse',
                                                    'Browse Files'
                                                )}
                                            </label>
                                            <p className="text-xs text-gray-400 dark:text-gray-500 mt-3">
                                                {t(
                                                    'config.rateTables.upload.formats',
                                                    'Supported formats: Excel (.xlsx, .xls) or CSV'
                                                )}
                                            </p>
                                        </>
                                    )}
                                </div>

                                {/* Upload Progress */}
                                {uploadStatus !== 'idle' && (
                                    <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-700/50">
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                                {uploadStatus === 'uploading' &&
                                                    t(
                                                        'config.rateTables.upload.uploading',
                                                        'Uploading...'
                                                    )}
                                                {uploadStatus === 'success' &&
                                                    t(
                                                        'config.rateTables.upload.success',
                                                        'Upload complete!'
                                                    )}
                                                {uploadStatus === 'error' &&
                                                    t(
                                                        'config.rateTables.upload.error',
                                                        'Upload failed'
                                                    )}
                                            </span>
                                            {uploadStatus === 'success' && (
                                                <CheckCircle className="w-5 h-5 text-emerald-500" />
                                            )}
                                            {uploadStatus === 'error' && (
                                                <AlertCircle className="w-5 h-5 text-rose-500" />
                                            )}
                                        </div>
                                        {uploadStatus === 'uploading' && (
                                            <div className="w-full h-2 bg-gray-200 dark:bg-slate-600 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-primary-500 transition-all"
                                                    style={{
                                                        width: `${uploadProgress}%`,
                                                    }}
                                                />
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="px-6 py-4 bg-gray-50 dark:bg-slate-700/50 border-t border-gray-200 dark:border-slate-700 flex items-center justify-end gap-3">
                        <Button variant="outline" onClick={onClose}>
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        {(activeTab === 'upload' || uploadMode) &&
                        uploadFile ? (
                            <button
                                onClick={handleUpload}
                                disabled={
                                    uploadData.isPending ||
                                    uploadStatus === 'uploading'
                                }
                                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-linear-to-r from-primary-500 to-primary-700 text-white font-medium shadow-lg shadow-primary-500/25 hover:shadow-xl hover:shadow-primary-500/30 hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                            >
                                {uploadData.isPending ||
                                uploadStatus === 'uploading' ? (
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                    <Upload className="w-5 h-5" />
                                )}
                                {t(
                                    'config.rateTables.upload.uploadButton',
                                    'Upload Data'
                                )}
                            </button>
                        ) : (
                            <button
                                onClick={handleSave}
                                disabled={saveRateTable.isPending}
                                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-linear-to-r from-primary-500 to-primary-700 text-white font-medium shadow-lg shadow-primary-500/25 hover:shadow-xl hover:shadow-primary-500/30 hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                            >
                                {saveRateTable.isPending ? (
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                    <Save className="w-5 h-5" />
                                )}
                                {t('common.save', 'Save')}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
