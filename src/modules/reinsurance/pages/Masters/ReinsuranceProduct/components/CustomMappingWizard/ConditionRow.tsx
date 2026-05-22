/**
 * ConditionRow Component
 * Single row with LOGIC | FIELD | OPERATOR | VALUE | Delete
 */
import { Trash2 } from 'lucide-react'

import { Select } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'

import type {
    ICessionCondition,
    IConditionField,
    LogicOperator,
    ConditionOperator,
} from '../../types'

interface ConditionRowProps {
    condition: ICessionCondition
    isFirst: boolean
    conditionFields: IConditionField[]
    onUpdate: (updates: Partial<ICessionCondition>) => void
    onDelete: () => void
    hasError?: boolean
}

const LOGIC_OPTIONS = [
    { value: 'WHERE', label: 'WHERE' },
    { value: 'AND', label: 'AND' },
]

const OPERATOR_OPTIONS = [
    { value: 'equals', label: '=' },
    { value: 'notEquals', label: '!=' },
    { value: 'in', label: 'IN' },
    { value: 'notIn', label: 'NOT IN' },
    { value: 'greaterThan', label: '>' },
    { value: 'lessThan', label: '<' },
    { value: 'between', label: 'BETWEEN' },
    { value: 'contains', label: 'CONTAINS' },
]

export function ConditionRow({
    condition,
    isFirst,
    conditionFields,
    onUpdate,
    onDelete,
    hasError,
}: ConditionRowProps) {
    const { t } = useTranslation()

    // Get selected field info
    const selectedField = conditionFields.find(
        (f) => f.fieldcode === condition.field
    )

    // Build field options
    const fieldOptions = conditionFields.map((f) => ({
        value: f.fieldcode,
        label: f.fieldname,
    }))

    // Get value options if field has predefined values
    const valueOptions = selectedField?.values || []

    // Determine if value should be multi-select
    const isMultiValue =
        condition.operator === 'in' ||
        condition.operator === 'notIn' ||
        selectedField?.isMultiSelect

    return (
        <div
            className={`grid grid-cols-12 gap-2 p-3 rounded-lg ${
                hasError
                    ? 'bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800'
                    : 'bg-gray-50 dark:bg-slate-900'
            }`}
        >
            {/* Logic Operator */}
            <div className="col-span-2">
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                    {t('reinsurance.reinsuranceProduct.logic', 'Logic')}
                </label>
                {isFirst ? (
                    <div className="h-9 flex items-center px-3 bg-gray-100 dark:bg-slate-800 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-400">
                        WHERE
                    </div>
                ) : (
                    <Select
                        value={condition.logic}
                        onChange={(value) =>
                            onUpdate({ logic: value as LogicOperator })
                        }
                        options={LOGIC_OPTIONS.filter(
                            (o) => o.value !== 'WHERE'
                        )}
                        className="w-full"
                        size="sm"
                    />
                )}
            </div>

            {/* Field */}
            <div className="col-span-3">
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                    {t('reinsurance.reinsuranceProduct.field', 'Field')}
                </label>
                <Select
                    value={condition.field}
                    onChange={(value) => {
                        onUpdate({
                            field: value as string,
                            value: '',
                            fieldLabel: conditionFields.find(
                                (f) => f.fieldcode === value
                            )?.fieldname,
                        })
                    }}
                    options={fieldOptions}
                    placeholder={t('common.select', 'Select...')}
                    searchable
                    className="w-full"
                    size="sm"
                />
            </div>

            {/* Operator */}
            <div className="col-span-2">
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                    {t('reinsurance.reinsuranceProduct.operator', 'Operator')}
                </label>
                <Select
                    value={condition.operator}
                    onChange={(value) =>
                        onUpdate({ operator: value as ConditionOperator })
                    }
                    options={OPERATOR_OPTIONS}
                    className="w-full"
                    size="sm"
                />
            </div>

            {/* Value */}
            <div
                className={`${condition.operator === 'between' ? 'col-span-2' : 'col-span-4'}`}
            >
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                    {t('reinsurance.reinsuranceProduct.value', 'Value')}
                </label>
                {valueOptions.length > 0 ? (
                    <Select
                        value={
                            isMultiValue
                                ? Array.isArray(condition.value)
                                    ? condition.value
                                    : []
                                : typeof condition.value === 'string'
                                  ? condition.value
                                  : ''
                        }
                        onChange={(value) =>
                            onUpdate({ value: value as string | string[] })
                        }
                        options={valueOptions}
                        placeholder={t('common.select', 'Select...')}
                        searchable
                        multiSelect={isMultiValue}
                        className="w-full"
                        size="sm"
                    />
                ) : (
                    <input
                        type={
                            selectedField?.datatype === 'number'
                                ? 'number'
                                : 'text'
                        }
                        value={
                            typeof condition.value === 'string'
                                ? condition.value
                                : ''
                        }
                        onChange={(e) => onUpdate({ value: e.target.value })}
                        placeholder={t('common.enterValue', 'Enter value...')}
                        className="w-full h-9 px-3 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                    />
                )}
            </div>

            {/* Second Value for BETWEEN */}
            {condition.operator === 'between' && (
                <div className="col-span-2">
                    <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                        {t('reinsurance.reinsuranceProduct.toValue', 'To')}
                    </label>
                    <input
                        type={
                            selectedField?.datatype === 'number'
                                ? 'number'
                                : 'text'
                        }
                        value={condition.value2 || ''}
                        onChange={(e) => onUpdate({ value2: e.target.value })}
                        placeholder={t('common.enterValue', 'Enter value...')}
                        className="w-full h-9 px-3 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                    />
                </div>
            )}

            {/* Delete Button */}
            <div className="col-span-1 flex items-end justify-end">
                <button
                    onClick={onDelete}
                    className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg transition-colors"
                    title={t('common.delete', 'Delete')}
                >
                    <Trash2 className="w-4 h-4" />
                </button>
            </div>
        </div>
    )
}

export default ConditionRow
