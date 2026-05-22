/**
 * Formula Editor Component
 * Modal for creating and editing formulas with syntax highlighting
 */

import {
    X,
    Save,
    Code,
    Braces,
    Hash,
    Type,
    ToggleLeft,
    Calendar,
    Calculator,
    ChevronDown,
    AlertCircle,
    Info,
    RotateCcw,
    ArrowRight,
    ArrowLeft,
    Zap,
    Plus,
    type LucideIcon,
} from 'lucide-react'
import { useState, useRef, useCallback, useEffect } from 'react'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { useTranslation } from '@/context/LanguageContext'
import {
    RHFTextInput,
    RHFTextarea,
    RHFNumberInput,
    RHFDateInput,
} from '@/components/ui/form-inputs/rhf'

import {
    useSaveAndValidateFormula,
    useFormulaKeywords,
} from '../../hooks/useFormulas'
import { normaliseDisplayMode } from '../../hooks/useAddFormulaForm'
import { Formula } from '../../types'
import type {
    IFormulaKeyword,
    IFormulaEditorProps,
    FormulaEditorTabId,
} from '../../types'
import {
    formulaEditorSchema,
    type FormulaEditorFormData,
} from '../../schemas/formulaEditor.schema'

export type { IFormulaEditorProps, FormulaEditorTabId } from '../../types'

const DATA_TYPES = [
    { value: 'String', icon: Type, label: 'String' },
    { value: 'Integer', icon: Hash, label: 'Integer' },
    { value: 'Decimal', icon: Calculator, label: 'Decimal' },
    { value: 'Boolean', icon: ToggleLeft, label: 'Boolean' },
]

const DISPLAY_MODES = [
    { value: 'Sum', label: 'Sum' },
    { value: 'Year-End', label: 'Year-End' },
    { value: 'Single', label: 'Single' },
]

const OPERATORS = [
    '+',
    '-',
    '*',
    '/',
    '%',
    '(',
    ')',
    '==',
    '!=',
    '>',
    '<',
    '>=',
    '<=',
    '&&',
    '||',
    '!',
]
const FUNCTIONS = [
    'IIF',
    'SUM',
    'SUMOFKEY',
    'MIN',
    'MAX',
    'AVG',
    'ROUND',
    'FLOOR',
    'CEIL',
    'ABS',
    'LOOKUP',
    'COALESCE',
]

const FUNCTION_TEMPLATES: Record<string, string> = {
    IIF: 'IIF(condition, trueVal, falseVal)',
    SUM: 'SUM(column)',
    SUMOFKEY: 'SUMOFKEY(column)',
    MIN: 'MIN(a, b)',
    MAX: 'MAX(a, b)',
    AVG: 'AVG(a, b)',
    ROUND: 'ROUND(number, decimals)',
    FLOOR: 'FLOOR(number)',
    CEIL: 'CEIL(number)',
    ABS: 'ABS(number)',
    LOOKUP: 'LOOKUP(value, source)',
    COALESCE: 'COALESCE(a, b)',
}

const getDefaultValues = (formula: Formula | null): FormulaEditorFormData => ({
    formulakeyword: formula?.formulakeyword || '',
    formulasetup: formula?.formulasetup || '',
    datatype: formula?.datatype || 'Decimal',
    isoutput: formula?.isoutput ?? false,
    sumoryearned: normaliseDisplayMode(formula?.sumoryearned),
    outputloop: formula?.outputloop ?? false,
    dependentarray: formula?.dependentarray || '',
    direction: formula?.direction || 'Straight',
    zeroise: formula?.zeroise ?? false,
    groupname: formula?.groupname || 'Default',
    execsequence: formula?.execsequence || 1,
    fromeffectivedate: formula?.fromeffectivedate || '',
    toeffectivedate: formula?.toeffectivedate || '',
    policystatus: formula?.policystatus || '',
    countrycode: formula?.countrycode || '',
    statecode: formula?.statecode || '',
    formulatype: formula?.formulatype ?? false,
    description: formula?.description || '',
})

export function FormulaEditor({
    productId,
    formula,
    onClose,
}: IFormulaEditorProps) {
    const { t } = useTranslation()
    const textareaRef = useRef<HTMLTextAreaElement>(null)
    const [activeTab, setActiveTab] = useState<FormulaEditorTabId>('formula')
    const [showKeywordPicker, setShowKeywordPicker] = useState(false)
    const [keywordSearch, setKeywordSearch] = useState('')
    const [validationResult, setValidationResult] = useState<{
        isvalid: boolean
        errors?: string[]
    } | null>(null)

    const form = useForm<FormulaEditorFormData>({
        resolver: zodResolver(formulaEditorSchema),
        defaultValues: getDefaultValues(formula),
        mode: 'onBlur',
    })

    useEffect(() => {
        form.reset(getDefaultValues(formula))
    }, [formula, form])

    // Queries & Mutations
    const { data: keywords = [], isLoading: loadingKeywords } =
        useFormulaKeywords(productId)
    const saveFormula = useSaveAndValidateFormula()

    // Filter keywords for picker
    const filteredKeywords = keywords.filter(
        (k: IFormulaKeyword) =>
            k.keyword.toLowerCase().includes(keywordSearch.toLowerCase()) ||
            k.keywordcaption.toLowerCase().includes(keywordSearch.toLowerCase())
    )

    const insertKeyword = useCallback(
        (keyword: string) => {
            const textarea = textareaRef.current
            if (!textarea) return

            const start = textarea.selectionStart
            const end = textarea.selectionEnd
            const text = form.getValues('formulasetup')
            const before = text.substring(0, start)
            const after = text.substring(end)
            const newFormula = `${before}@${keyword}${after}`

            form.setValue('formulasetup', newFormula)
            setShowKeywordPicker(false)
            setKeywordSearch('')

            setTimeout(() => {
                textarea.focus()
                const newPosition = start + keyword.length + 1
                textarea.setSelectionRange(newPosition, newPosition)
            }, 0)
        },
        [form]
    )

    const insertOperator = (op: string) => {
        const textarea = textareaRef.current
        if (!textarea) return

        const start = textarea.selectionStart
        const end = textarea.selectionEnd
        const text = form.getValues('formulasetup')
        const before = text.substring(0, start)
        const after = text.substring(end)

        const insertion =
            FUNCTION_TEMPLATES[op] ?? (FUNCTIONS.includes(op) ? `${op}()` : op)

        const newFormula = `${before}${insertion}${after}`
        form.setValue('formulasetup', newFormula)

        setTimeout(() => {
            textarea.focus()
            let newPosition = start + insertion.length
            if (FUNCTIONS.includes(op)) {
                // Place cursor after opening parenthesis
                newPosition = start + op.length + 1
            }
            textarea.setSelectionRange(newPosition, newPosition)
        }, 0)
    }

    const onValid = async (data: FormulaEditorFormData) => {
        try {
            const result = await saveFormula.mutateAsync({
                productId,
                data,
            })
            setValidationResult({
                isvalid: result.isvalid,
                errors: result.errors,
            })
            if (result.isvalid) {
                onClose()
            }
        } catch {
            // Error handling is done by the mutation via toast
        }
    }

    const handleSave = () => {
        form.handleSubmit(onValid)()
    }

    // Highlight syntax in formula preview
    const highlightFormula = (text: string) => {
        if (!text) return ''

        // Escape HTML
        let highlighted = text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')

        // Highlight keywords (@KEYWORD)
        highlighted = highlighted.replace(
            /@([A-Z][A-Z0-9_]*)/g,
            '<span class="text-primary-600 dark:text-primary-400 font-medium">@$1</span>'
        )

        // Highlight functions
        FUNCTIONS.forEach((fn) => {
            const regex = new RegExp(`\\b(${fn})\\s*\\(`, 'g')
            highlighted = highlighted.replace(
                regex,
                '<span class="text-blue-600 dark:text-blue-400 font-medium">$1</span>('
            )
        })

        // Highlight numbers
        highlighted = highlighted.replace(
            /\b(\d+\.?\d*)\b/g,
            '<span class="text-amber-600 dark:text-amber-400">$1</span>'
        )

        // Highlight strings
        highlighted = highlighted.replace(
            /'([^']*)'/g,
            '<span class="text-emerald-600 dark:text-emerald-400">\'$1\'</span>'
        )

        // Highlight operators
        highlighted = highlighted.replace(
            /(\+|-|\*|\/|%|==|!=|>=|<=|>|<|&&|\|\||!)/g,
            '<span class="text-rose-500 dark:text-rose-400">$1</span>'
        )

        return highlighted
    }

    const formulasetup = form.watch('formulasetup')
    const outputloop = form.watch('outputloop')

    const tabs: {
        id: FormulaEditorTabId
        label: string
        icon: LucideIcon
    }[] = [
        { id: 'formula', label: 'Formula', icon: Code },
        { id: 'settings', label: 'Settings', icon: Braces },
        { id: 'conditions', label: 'Conditions', icon: Zap },
    ]

    return (
        <FormProvider {...form}>
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
                    {/* Header */}
                    <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-slate-700">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center">
                                <Calculator className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                                    {formula ? 'Edit Formula' : 'New Formula'}
                                </h2>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    {formula
                                        ? `Editing ${formula.formulakeyword}`
                                        : 'Create a new calculation formula'}
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Tabs */}
                    <div className="flex border-b border-gray-200 dark:border-slate-700 px-4">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors ${
                                    activeTab === tab.id
                                        ? 'border-primary-600 text-primary-600 dark:text-primary-400'
                                        : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
                                }`}
                            >
                                <tab.icon className="w-4 h-4" />
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Content */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                        {activeTab === 'formula' ? (
                            <>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                            Keyword{' '}
                                            <span className="text-rose-500">
                                                *
                                            </span>
                                        </label>
                                        <RHFTextInput<FormulaEditorFormData>
                                            name="formulakeyword"
                                            transform={(v) => v.toUpperCase()}
                                            placeholder="e.g., PREMIUM_AMOUNT"
                                            className={`w-full font-mono ${form.formState.errors.formulakeyword ? 'input-error' : ''}`}
                                        />
                                        {form.formState.errors
                                            .formulakeyword ? (
                                            <p className="text-xs text-rose-500 mt-1">
                                                {
                                                    form.formState.errors
                                                        .formulakeyword.message
                                                }
                                            </p>
                                        ) : null}
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                            Group{' '}
                                            <span className="text-rose-500">
                                                *
                                            </span>
                                        </label>
                                        <RHFTextInput<FormulaEditorFormData>
                                            name="groupname"
                                            placeholder="e.g., Premium Calculation"
                                            className={`w-full ${form.formState.errors.groupname ? 'input-error' : ''}`}
                                        />
                                        {form.formState.errors.groupname ? (
                                            <p className="text-xs text-rose-500 mt-1">
                                                {
                                                    form.formState.errors
                                                        .groupname.message
                                                }
                                            </p>
                                        ) : null}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        Data Type
                                    </label>
                                    <div className="flex flex-wrap gap-2">
                                        {DATA_TYPES.map((dt) => (
                                            <button
                                                key={dt.value}
                                                type="button"
                                                onClick={() =>
                                                    form.setValue(
                                                        'datatype',
                                                        dt.value as FormulaEditorFormData['datatype']
                                                    )
                                                }
                                                className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors ${
                                                    form.watch('datatype') ===
                                                    dt.value
                                                        ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300'
                                                        : 'border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-400 hover:border-primary-300 dark:hover:border-primary-700'
                                                }`}
                                            >
                                                <dt.icon className="w-4 h-4" />
                                                {dt.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                                            Formula{' '}
                                            <span className="text-rose-500">
                                                *
                                            </span>
                                        </label>
                                        <div className="relative">
                                            <button
                                                onClick={() =>
                                                    setShowKeywordPicker(
                                                        !showKeywordPicker
                                                    )
                                                }
                                                className="flex items-center gap-1 px-2 py-1 text-xs text-primary-600 hover:text-primary-700 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded transition-colors"
                                            >
                                                <Plus className="w-3 h-3" />
                                                Insert Keyword
                                                <ChevronDown className="w-3 h-3" />
                                            </button>

                                            {showKeywordPicker ? (
                                                <div className="absolute right-0 top-full mt-1 w-80 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg shadow-xl z-10">
                                                    <div className="p-2 border-b border-gray-200 dark:border-slate-700">
                                                        <input
                                                            type="text"
                                                            value={
                                                                keywordSearch
                                                            }
                                                            onChange={(e) =>
                                                                setKeywordSearch(
                                                                    e.target
                                                                        .value
                                                                )
                                                            }
                                                            placeholder="Search keywords..."
                                                            className="input-sm w-full"
                                                            autoFocus
                                                        />
                                                    </div>
                                                    <div className="max-h-48 overflow-y-auto p-1">
                                                        {loadingKeywords ? (
                                                            <div className="p-4 text-center text-sm text-gray-500">
                                                                {t(
                                                                    'common.loading',
                                                                    'Loading...'
                                                                )}
                                                            </div>
                                                        ) : filteredKeywords.length ===
                                                          0 ? (
                                                            <div className="p-4 text-center text-sm text-gray-500">
                                                                {t(
                                                                    'config.keywords.noKeywordsFound',
                                                                    'No keywords found'
                                                                )}
                                                            </div>
                                                        ) : (
                                                            filteredKeywords
                                                                .slice(0, 20)
                                                                .map(
                                                                    (
                                                                        k: IFormulaKeyword
                                                                    ) => (
                                                                        <button
                                                                            key={
                                                                                k.keyword
                                                                            }
                                                                            onClick={() =>
                                                                                insertKeyword(
                                                                                    k.keyword
                                                                                )
                                                                            }
                                                                            className="w-full flex items-center justify-between px-3 py-2 text-sm text-left hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded"
                                                                        >
                                                                            <span className="font-mono text-primary-600 dark:text-primary-400">
                                                                                @
                                                                                {
                                                                                    k.keyword
                                                                                }
                                                                            </span>
                                                                            <span className="text-xs text-gray-500 truncate ml-2">
                                                                                {
                                                                                    k.keywordcaption
                                                                                }
                                                                            </span>
                                                                        </button>
                                                                    )
                                                                )
                                                        )}
                                                    </div>
                                                </div>
                                            ) : null}
                                        </div>
                                    </div>

                                    {/* Quick Insert Buttons */}
                                    <div className="flex flex-wrap gap-1 mb-2">
                                        {OPERATORS.map((op) => (
                                            <button
                                                key={op}
                                                onClick={() =>
                                                    insertOperator(op)
                                                }
                                                className="px-2 py-1 text-xs font-mono bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-600 rounded transition-colors"
                                            >
                                                {op}
                                            </button>
                                        ))}
                                        <span className="border-l border-gray-300 dark:border-slate-600 mx-1" />
                                        {FUNCTIONS.map((fn) => (
                                            <button
                                                key={fn}
                                                onClick={() =>
                                                    insertOperator(fn)
                                                }
                                                className="px-2 py-1 text-xs font-mono bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-900/50 rounded transition-colors"
                                            >
                                                {fn}
                                            </button>
                                        ))}
                                    </div>

                                    <div className="relative">
                                        <textarea
                                            ref={textareaRef}
                                            value={form.watch('formulasetup')}
                                            onChange={(e) =>
                                                form.setValue(
                                                    'formulasetup',
                                                    e.target.value
                                                )
                                            }
                                            onBlur={() =>
                                                form.trigger('formulasetup')
                                            }
                                            placeholder="e.g., @BASE_PREMIUM * (1 + @TAX_RATE / 100)"
                                            rows={6}
                                            className={`textarea-base w-full font-mono text-sm ${form.formState.errors.formulasetup ? 'input-error' : ''}`}
                                            spellCheck={false}
                                        />
                                    </div>
                                    {form.formState.errors.formulasetup ? (
                                        <p className="text-xs text-rose-500 mt-1">
                                            {
                                                form.formState.errors
                                                    .formulasetup.message
                                            }
                                        </p>
                                    ) : null}

                                    {formulasetup ? (
                                        <div className="mt-2 p-3 bg-gray-50 dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-700">
                                            <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                                                Preview:
                                            </div>
                                            <div
                                                className="font-mono text-sm leading-relaxed"
                                                dangerouslySetInnerHTML={{
                                                    __html: highlightFormula(
                                                        formulasetup
                                                    ),
                                                }}
                                            />
                                        </div>
                                    ) : null}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Description
                                    </label>
                                    <RHFTextarea<FormulaEditorFormData>
                                        name="description"
                                        placeholder="Brief description of what this formula calculates..."
                                        rows={2}
                                    />
                                </div>
                            </>
                        ) : null}

                        {activeTab === 'settings' ? (
                            <>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                            Display Mode
                                        </label>
                                        <div className="space-y-2">
                                            {DISPLAY_MODES.map((mode) => (
                                                <label
                                                    key={mode.value}
                                                    className="flex items-center gap-2 cursor-pointer"
                                                >
                                                    <input
                                                        type="radio"
                                                        name="displaymode"
                                                        value={mode.value}
                                                        checked={
                                                            form.watch(
                                                                'sumoryearned'
                                                            ) === mode.value
                                                        }
                                                        onChange={(e) =>
                                                            form.setValue(
                                                                'sumoryearned',
                                                                e.target
                                                                    .value as FormulaEditorFormData['sumoryearned']
                                                            )
                                                        }
                                                        className="text-primary-600 focus:ring-primary-500"
                                                    />
                                                    <span className="text-sm text-gray-700 dark:text-gray-300">
                                                        {mode.label}
                                                    </span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={form.watch('isoutput')}
                                                onChange={(e) =>
                                                    form.setValue(
                                                        'isoutput',
                                                        e.target.checked
                                                    )
                                                }
                                                className="rounded text-primary-600 focus:ring-primary-500"
                                            />
                                            <span className="text-sm text-gray-700 dark:text-gray-300">
                                                Is Output Field
                                            </span>
                                        </label>
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={form.watch(
                                                    'formulatype'
                                                )}
                                                onChange={(e) =>
                                                    form.setValue(
                                                        'formulatype',
                                                        e.target.checked
                                                    )
                                                }
                                                className="rounded text-primary-600 focus:ring-primary-500"
                                            />
                                            <span className="text-sm text-gray-700 dark:text-gray-300">
                                                Standard Formula (Reusable)
                                            </span>
                                        </label>
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={form.watch('zeroise')}
                                                onChange={(e) =>
                                                    form.setValue(
                                                        'zeroise',
                                                        e.target.checked
                                                    )
                                                }
                                                className="rounded text-primary-600 focus:ring-primary-500"
                                            />
                                            <span className="text-sm text-gray-700 dark:text-gray-300">
                                                Zeroise (Set to 0 if negative)
                                            </span>
                                        </label>
                                    </div>
                                </div>

                                <div className="p-4 bg-gray-50 dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-700">
                                    <label className="flex items-center gap-2 cursor-pointer mb-3">
                                        <input
                                            type="checkbox"
                                            checked={form.watch('outputloop')}
                                            onChange={(e) =>
                                                form.setValue(
                                                    'outputloop',
                                                    e.target.checked
                                                )
                                            }
                                            className="rounded text-primary-600 focus:ring-primary-500"
                                        />
                                        <RotateCcw className="w-4 h-4 text-amber-500" />
                                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                            Loop Formula
                                        </span>
                                    </label>

                                    {outputloop ? (
                                        <div className="space-y-3 pl-6">
                                            <div>
                                                <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
                                                    Dependent Array (Keyword)
                                                </label>
                                                <RHFTextInput<FormulaEditorFormData>
                                                    name="dependentarray"
                                                    placeholder="e.g., PREMIUM_YEARS"
                                                    className={`input-sm w-full font-mono ${form.formState.errors.dependentarray ? 'input-error' : ''}`}
                                                />
                                                {form.formState.errors
                                                    .dependentarray ? (
                                                    <p className="text-xs text-rose-500 mt-1">
                                                        {
                                                            form.formState
                                                                .errors
                                                                .dependentarray
                                                                .message
                                                        }
                                                    </p>
                                                ) : null}
                                            </div>

                                            <div>
                                                <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
                                                    Direction
                                                </label>
                                                <div className="flex gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            form.setValue(
                                                                'direction',
                                                                'Straight'
                                                            )
                                                        }
                                                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors ${
                                                            form.watch(
                                                                'direction'
                                                            ) === 'Straight'
                                                                ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300'
                                                                : 'border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-400'
                                                        }`}
                                                    >
                                                        <ArrowRight className="w-4 h-4" />
                                                        Straight
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            form.setValue(
                                                                'direction',
                                                                'Reverse'
                                                            )
                                                        }
                                                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors ${
                                                            form.watch(
                                                                'direction'
                                                            ) === 'Reverse'
                                                                ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300'
                                                                : 'border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-400'
                                                        }`}
                                                    >
                                                        <ArrowLeft className="w-4 h-4" />
                                                        Reverse
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ) : null}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Execution Sequence
                                    </label>
                                    <RHFNumberInput<FormulaEditorFormData>
                                        name="execsequence"
                                        integer
                                        min={1}
                                        className="w-32"
                                    />
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                        Order in which formula is evaluated
                                        within its group
                                    </p>
                                </div>
                            </>
                        ) : null}

                        {activeTab === 'conditions' ? (
                            <>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                            <Calendar className="w-4 h-4 inline mr-1" />
                                            From Effective Date
                                        </label>
                                        <RHFDateInput<FormulaEditorFormData>
                                            name="fromeffectivedate"
                                            storeAsString
                                            className="w-full"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                            <Calendar className="w-4 h-4 inline mr-1" />
                                            To Effective Date
                                        </label>
                                        <RHFDateInput<FormulaEditorFormData>
                                            name="toeffectivedate"
                                            storeAsString
                                            className="w-full"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-3 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                            Policy Status
                                        </label>
                                        <RHFTextInput<FormulaEditorFormData>
                                            name="policystatus"
                                            placeholder="e.g., ACTIVE"
                                            className="w-full"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                            Country
                                        </label>
                                        <RHFTextInput<FormulaEditorFormData>
                                            name="countrycode"
                                            placeholder="e.g., IN"
                                            className="w-full"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                            State
                                        </label>
                                        <RHFTextInput<FormulaEditorFormData>
                                            name="statecode"
                                            placeholder="e.g., MH"
                                            className="w-full"
                                        />
                                    </div>
                                </div>

                                {/* Info Box */}
                                <div className="flex gap-3 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                                    <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                                    <div className="text-sm text-blue-700 dark:text-blue-300">
                                        <p className="font-medium mb-1">
                                            Conditional Formulas
                                        </p>
                                        <p className="text-blue-600 dark:text-blue-400">
                                            When conditions are specified, this
                                            formula will only be evaluated when
                                            all conditions are met. Leave fields
                                            empty to apply the formula
                                            unconditionally.
                                        </p>
                                    </div>
                                </div>
                            </>
                        ) : null}

                        {/* Validation Errors */}
                        {validationResult &&
                        !validationResult.isvalid &&
                        validationResult.errors ? (
                            <div className="p-4 bg-rose-50 dark:bg-rose-900/20 rounded-lg border border-rose-200 dark:border-rose-800">
                                <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 font-medium mb-2">
                                    <AlertCircle className="w-5 h-5" />
                                    Validation Errors
                                </div>
                                <ul className="list-disc list-inside text-sm text-rose-600 dark:text-rose-400 space-y-1">
                                    {validationResult.errors.map((err, idx) => (
                                        <li key={idx}>{err}</li>
                                    ))}
                                </ul>
                            </div>
                        ) : null}
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-between p-4 border-t border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-900">
                        <button
                            onClick={onClose}
                            className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                        >
                            Cancel
                        </button>

                        <div className="flex gap-2">
                            <button
                                onClick={handleSave}
                                disabled={saveFormula.isPending}
                                className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                {saveFormula.isPending ? (
                                    <>
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        Validating...
                                    </>
                                ) : (
                                    <>
                                        <Save className="w-4 h-4" />
                                        Save & Validate
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </FormProvider>
    )
}

export default FormulaEditor
