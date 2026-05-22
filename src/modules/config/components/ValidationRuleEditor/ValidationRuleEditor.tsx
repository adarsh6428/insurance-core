/**
 * Validation Rule Editor Component
 * Modal for creating and editing validation rules with dependencies
 */

import { clsx } from 'clsx'
import {
    X,
    Save,
    Shield,
    Code,
    AlertTriangle,
    Plus,
    Trash2,
    Info,
    ChevronDown,
} from 'lucide-react'
import { useState, useCallback, useEffect } from 'react'
import { useForm, FormProvider, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { useTranslation } from '@/context/LanguageContext'
import {
    RHFTextInput,
    RHFTextarea,
    RHFNumberInput,
    RHFCheckbox,
    RHFDropdown,
} from '@/components/ui/form-inputs/rhf'

import { useSaveValidationRuleWithDependencies } from '../../hooks'
import { useFormulaKeywords } from '../../hooks/useFormulas'
import type { IFormulaKeyword } from '../../types'
import {
    SaveValidationRuleData,
    ValidationDependency,
    ValidationRuleEditorProps,
    TabId,
} from '../../types'
import {
    validationRuleSchema,
    type ValidationRuleFormData,
} from '../../schemas/validationRule.schema'

const RULE_TYPES = [
    {
        value: 'SINGLE',
        label: 'Single Value',
        description: 'Validate against a single condition',
    },
    {
        value: 'CUSTOM',
        label: 'Custom Expression',
        description: 'Use custom validation expression',
    },
]

const CONDITION_TYPES = [
    { value: 'Equal To', label: 'Equal To', description: '==' },
    { value: 'Greater Than', label: 'Greater Than', description: '>' },
    { value: 'Less Than', label: 'Less Than', description: '<' },
    {
        value: 'Between Range',
        label: 'Between Range',
        description: 'min <= x <= max',
    },
    { value: 'CUSTOM', label: 'Custom', description: 'Custom expression' },
]

const OPERATORS = [
    { value: 'EQ', label: '=' },
    { value: 'NEQ', label: '!=' },
    { value: 'GT', label: '>' },
    { value: 'LT', label: '<' },
    { value: 'GTE', label: '>=' },
    { value: 'LTE', label: '<=' },
    { value: 'IN', label: 'IN' },
    { value: 'BETWEEN', label: 'BETWEEN' },
]

const LOGIC_OPERATORS = [
    { value: 'AND', label: 'AND' },
    { value: 'OR', label: 'OR' },
]

const mapComparer = (
    comparer: string
): ValidationRuleFormData['conditiontype'] => {
    const map: Record<string, ValidationRuleFormData['conditiontype']> = {
        EQ: 'Equal To',
        GT: 'Greater Than',
        LT: 'Less Than',
        BETWEEN: 'Between Range',
        CUSTOM: 'CUSTOM',
    }
    return map[comparer] ?? 'Equal To'
}

const getDefaultValues = (
    rule: ValidationRuleEditorProps['rule']
): ValidationRuleFormData => ({
    rulename: rule?.validationkeywordcaption ?? '',
    rulecode: rule?.validationcode || '',
    ruletype: rule ? (rule.customrule ? 'CUSTOM' : 'SINGLE') : 'SINGLE',
    keyword: rule?.validationkeyword || '',
    conditiontype: rule ? mapComparer(rule.comparer) : 'Equal To',
    expression: rule?.customrule || '',
    errormessage: rule?.customerrormessage || '',
    errorcode: rule?.customerrorcode || '',
    isactive: true,
    sequence: rule?.ruleseq || 1,
    dependencies: [],
})

export function ValidationRuleEditor({
    productId,
    rule,
    onClose,
}: ValidationRuleEditorProps) {
    const { t } = useTranslation()
    const [activeTab, setActiveTab] = useState<TabId>('basic')
    const [showKeywordPicker, setShowKeywordPicker] = useState(false)
    const [keywordSearch, setKeywordSearch] = useState('')

    const form = useForm<ValidationRuleFormData>({
        resolver: zodResolver(validationRuleSchema),
        defaultValues: getDefaultValues(rule),
        mode: 'onBlur',
    })

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: 'dependencies',
    })

    useEffect(() => {
        form.reset(getDefaultValues(rule))
    }, [rule, form])

    const { data: keywordsData, isLoading: loadingKeywords } =
        useFormulaKeywords(productId as number)
    const saveRule = useSaveValidationRuleWithDependencies()

    const keywords = Array.isArray(keywordsData) ? keywordsData : []

    const filteredKeywords = keywords.filter(
        (k: IFormulaKeyword) =>
            k.keyword.toLowerCase().includes(keywordSearch.toLowerCase()) ||
            k.keywordcaption.toLowerCase().includes(keywordSearch.toLowerCase())
    )

    const selectKeyword = useCallback(
        (keyword: string) => {
            form.setValue('keyword', keyword)
            setShowKeywordPicker(false)
            setKeywordSearch('')
        },
        [form]
    )

    const addDependency = () => {
        append({
            keyword: '',
            operator: 'EQ',
            value: '',
            logicoperator: fields.length > 0 ? 'AND' : undefined,
            sequence: fields.length + 1,
        })
    }

    const onValid = async (data: ValidationRuleFormData) => {
        const rulePayload: SaveValidationRuleData = {
            rulename: data.rulename,
            rulecode: data.rulecode,
            ruletype: data.ruletype,
            keyword: data.keyword,
            conditiontype: data.conditiontype,
            expression: data.expression,
            errormessage: data.errormessage,
            errorcode: data.errorcode,
            isactive: data.isactive,
            sequence: data.sequence,
        }
        const depsPayload: ValidationDependency[] = data.dependencies.map(
            (d) => ({
                ruleid: 0,
                keyword: d.keyword,
                operator: d.operator,
                value: d.value,
                value2: d.value2,
                logicoperator: d.logicoperator,
                sequence: d.sequence,
            })
        )
        try {
            await saveRule.mutateAsync({
                productId,
                rule: rulePayload,
                dependencies: depsPayload,
            })
            onClose()
        } catch {
            // Error handling is done by the mutation via toast
        }
    }

    const tabs: { id: TabId; label: string; icon: React.ElementType }[] = [
        { id: 'basic', label: 'Basic Info', icon: Shield },
        { id: 'expression', label: 'Expression', icon: Code },
        { id: 'dependencies', label: 'Dependencies', icon: AlertTriangle },
    ]

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-slate-700">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-linear-to-br from-amber-500 to-orange-600 flex items-center justify-center">
                            <Shield className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                                {rule
                                    ? 'Edit Validation Rule'
                                    : 'New Validation Rule'}
                            </h2>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                {rule
                                    ? `Editing ${rule.validationcode}`
                                    : 'Create a new validation rule'}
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
                            onClick={() => setActiveTab(tab.id)}
                            className={clsx(
                                'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors',
                                activeTab === tab.id
                                    ? 'border-amber-600 text-amber-600 dark:text-amber-400'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
                            )}
                        >
                            <tab.icon className="w-4 h-4" />
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Content */}
                <FormProvider {...form}>
                    <form
                        onSubmit={form.handleSubmit(onValid)}
                        className="flex flex-col flex-1 overflow-hidden"
                    >
                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            {activeTab === 'basic' && (
                                <>
                                    <div className="grid grid-cols-2 gap-4">
                                        <RHFTextInput<ValidationRuleFormData>
                                            name="rulename"
                                            label="Rule Name"
                                            placeholder="e.g., Validate Age Range"
                                            required
                                        />
                                        <RHFTextInput<ValidationRuleFormData>
                                            name="rulecode"
                                            label="Rule Code"
                                            placeholder="e.g., VALIDATE_AGE"
                                            required
                                            transform={(v) => v.toUpperCase()}
                                            inputClassName="font-mono"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                            Rule Type
                                        </label>
                                        <div className="grid grid-cols-2 gap-3">
                                            {RULE_TYPES.map((type) => (
                                                <button
                                                    key={type.value}
                                                    type="button"
                                                    onClick={() =>
                                                        form.setValue(
                                                            'ruletype',
                                                            type.value as
                                                                | 'CUSTOM'
                                                                | 'SINGLE'
                                                        )
                                                    }
                                                    className={clsx(
                                                        'p-3 rounded-lg border text-left transition-colors',
                                                        form.watch(
                                                            'ruletype'
                                                        ) === type.value
                                                            ? 'border-amber-600 bg-amber-50 dark:bg-amber-900/20'
                                                            : 'border-gray-200 dark:border-slate-700 hover:border-amber-300 dark:hover:border-amber-700'
                                                    )}
                                                >
                                                    <div className="font-medium text-gray-900 dark:text-gray-100">
                                                        {type.label}
                                                    </div>
                                                    <div className="text-xs text-gray-500 dark:text-gray-400">
                                                        {type.description}
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="flex items-center justify-between mb-1">
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                                                Target Keyword{' '}
                                                <span className="text-rose-500">
                                                    *
                                                </span>
                                            </label>
                                            <div className="relative">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setShowKeywordPicker(
                                                            !showKeywordPicker
                                                        )
                                                    }
                                                    className="flex items-center gap-1 px-2 py-1 text-xs text-amber-600 hover:text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded transition-colors"
                                                >
                                                    Browse Keywords
                                                    <ChevronDown className="w-3 h-3" />
                                                </button>

                                                {showKeywordPicker && (
                                                    <div className="absolute right-0 top-full mt-1 w-72 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg shadow-xl z-10">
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
                                                                    .slice(
                                                                        0,
                                                                        20
                                                                    )
                                                                    .map(
                                                                        (
                                                                            k: IFormulaKeyword
                                                                        ) => (
                                                                            <button
                                                                                key={
                                                                                    k.keyword
                                                                                }
                                                                                type="button"
                                                                                onClick={() =>
                                                                                    selectKeyword(
                                                                                        k.keyword
                                                                                    )
                                                                                }
                                                                                className="w-full flex items-center justify-between px-3 py-2 text-sm text-left hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded"
                                                                            >
                                                                                <span className="font-mono text-amber-600 dark:text-amber-400">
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
                                                )}
                                            </div>
                                        </div>
                                        <RHFTextInput<ValidationRuleFormData>
                                            name="keyword"
                                            placeholder="e.g., PROPOSER_AGE"
                                            required
                                            transform={(v) => v.toUpperCase()}
                                            inputClassName="font-mono"
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <RHFCheckbox<ValidationRuleFormData>
                                            name="isactive"
                                            label="Active"
                                        />
                                        <RHFNumberInput<ValidationRuleFormData>
                                            name="sequence"
                                            label="Sequence"
                                            min={1}
                                            integer
                                        />
                                    </div>
                                </>
                            )}

                            {activeTab === 'expression' && (
                                <>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                            Condition Type
                                        </label>
                                        <div className="grid grid-cols-3 gap-2">
                                            {CONDITION_TYPES.map((ct) => (
                                                <button
                                                    key={ct.value}
                                                    type="button"
                                                    onClick={() =>
                                                        form.setValue(
                                                            'conditiontype',
                                                            ct.value as ValidationRuleFormData['conditiontype']
                                                        )
                                                    }
                                                    className={clsx(
                                                        'p-2 rounded-lg border text-center transition-colors',
                                                        form.watch(
                                                            'conditiontype'
                                                        ) === ct.value
                                                            ? 'border-amber-600 bg-amber-50 dark:bg-amber-900/20'
                                                            : 'border-gray-200 dark:border-slate-700 hover:border-amber-300'
                                                    )}
                                                >
                                                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                                        {ct.label}
                                                    </div>
                                                    <div className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                                                        {ct.description}
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {(form.watch('ruletype') === 'CUSTOM' ||
                                        form.watch('conditiontype') ===
                                            'CUSTOM') && (
                                        <div>
                                            <RHFTextarea<ValidationRuleFormData>
                                                name="expression"
                                                label="Validation Expression"
                                                placeholder="e.g., @PROPOSER_AGE >= 18 && @PROPOSER_AGE <= 65"
                                                rows={4}
                                                inputClassName="font-mono text-sm"
                                                required
                                            />
                                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                                Use @KEYWORD to reference field
                                                values. Supported operators: ==,
                                                !=, &gt;, &lt;, &gt;=, &lt;=,
                                                &&, ||
                                            </p>
                                        </div>
                                    )}

                                    <RHFTextarea<ValidationRuleFormData>
                                        name="errormessage"
                                        label="Error Message"
                                        placeholder="e.g., Age must be between 18 and 65 years"
                                        rows={2}
                                        required
                                    />

                                    <RHFTextInput<ValidationRuleFormData>
                                        name="errorcode"
                                        label="Error Code (Optional)"
                                        placeholder="e.g., ERR_AGE_001"
                                        inputClassName="font-mono"
                                    />
                                </>
                            )}

                            {activeTab === 'dependencies' && (
                                <>
                                    <div className="flex gap-3 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                                        <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                                        <div className="text-sm text-blue-700 dark:text-blue-300">
                                            <p className="font-medium mb-1">
                                                Conditional Validation
                                            </p>
                                            <p className="text-blue-600 dark:text-blue-400">
                                                Dependencies define when this
                                                rule should be applied. The rule
                                                will only trigger when all
                                                dependency conditions are met.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        {fields.map((field, index) => (
                                            <div
                                                key={field.id}
                                                className="p-4 bg-gray-50 dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-700"
                                            >
                                                {index > 0 && (
                                                    <div className="mb-3">
                                                        <RHFDropdown<ValidationRuleFormData>
                                                            name={`dependencies.${index}.logicoperator`}
                                                            options={LOGIC_OPERATORS.map(
                                                                (op) => ({
                                                                    value: op.value,
                                                                    label: op.label,
                                                                })
                                                            )}
                                                            size="sm"
                                                        />
                                                    </div>
                                                )}

                                                <div className="grid grid-cols-12 gap-2">
                                                    <div className="col-span-4">
                                                        <RHFTextInput<ValidationRuleFormData>
                                                            name={`dependencies.${index}.keyword`}
                                                            placeholder="KEYWORD"
                                                            size="sm"
                                                            transform={(v) =>
                                                                v.toUpperCase()
                                                            }
                                                            inputClassName="font-mono text-sm"
                                                        />
                                                    </div>
                                                    <div className="col-span-2">
                                                        <RHFDropdown<ValidationRuleFormData>
                                                            name={`dependencies.${index}.operator`}
                                                            options={OPERATORS.map(
                                                                (op) => ({
                                                                    value: op.value,
                                                                    label: op.label,
                                                                })
                                                            )}
                                                            size="sm"
                                                        />
                                                    </div>
                                                    <div className="col-span-4">
                                                        <RHFTextInput<ValidationRuleFormData>
                                                            name={`dependencies.${index}.value`}
                                                            placeholder="Value"
                                                            size="sm"
                                                        />
                                                    </div>
                                                    <div className="col-span-2 flex items-end">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                remove(index)
                                                            }
                                                            className="p-2 text-gray-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded transition-colors"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </div>

                                                {form.watch(
                                                    `dependencies.${index}.operator`
                                                ) === 'BETWEEN' && (
                                                    <div className="mt-2">
                                                        <RHFTextInput<ValidationRuleFormData>
                                                            name={`dependencies.${index}.value2`}
                                                            label="Second Value (for BETWEEN)"
                                                            placeholder="Upper bound"
                                                            size="sm"
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={addDependency}
                                        className="flex items-center gap-2 px-4 py-2 text-amber-600 hover:text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded-lg transition-colors"
                                    >
                                        <Plus className="w-4 h-4" />
                                        Add Dependency
                                    </button>
                                </>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="flex items-center justify-between p-4 border-t border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-900">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={saveRule.isPending}
                                className="flex items-center gap-2 px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                {saveRule.isPending ? (
                                    <>
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        Saving...
                                    </>
                                ) : (
                                    <>
                                        <Save className="w-4 h-4" />
                                        Save Rule
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </FormProvider>
            </div>
        </div>
    )
}
