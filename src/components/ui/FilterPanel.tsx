import React, { useState } from 'react'
import { ChevronDown, ChevronUp, X, Filter } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Button } from './Button'
import { Input, Select } from './form-inputs'

export interface FilterOption {
    value: string
    label: string
}

export interface FilterField {
    id: string
    label: string
    type: 'text' | 'number' | 'select' | 'date' | 'dateRange'
    placeholder?: string
    options?: FilterOption[]
    // For dateRange type
    fromLabel?: string
    toLabel?: string
    // For grouping filters (optional) - filters with same group name are grouped together
    group?: string
}

export interface FilterPanelProps {
    fields: FilterField[]
    values: Record<string, string>
    onChange: (id: string, value: string) => void
    onClear: () => void
    onApply?: () => void
    className?: string
}

export const FilterPanel: React.FC<FilterPanelProps> = ({
    fields,
    values,
    onChange,
    onClear,
    onApply,
    className = '',
}) => {
    const { t } = useTranslation()
    const [isExpanded, setIsExpanded] = useState(false)

    const hasActiveFilters = Object.values(values).some((v) => v)
    const activeFilterCount = Object.values(values).filter((v) => v).length

    const renderField = (field: FilterField) => {
        switch (field.type) {
            case 'select':
                return (
                    <Select
                        options={[
                            {
                                value: '',
                                label:
                                    field.placeholder || t('common.all', 'All'),
                            },
                            ...(field.options || []),
                        ]}
                        value={values[field.id] || ''}
                        onChange={(value) =>
                            onChange(field.id, String(value ?? ''))
                        }
                    />
                )

            case 'date':
                return (
                    <Input
                        type="date"
                        value={values[field.id] || ''}
                        onChange={(e) => onChange(field.id, e.target.value)}
                        placeholder={field.placeholder}
                    />
                )

            case 'dateRange':
                return (
                    <div className="flex gap-2 items-center">
                        <Input
                            type="date"
                            value={values[`${field.id}From`] || ''}
                            onChange={(e) =>
                                onChange(`${field.id}From`, e.target.value)
                            }
                            placeholder={field.fromLabel || t('common.from')}
                            className="flex-1"
                        />
                        <span className="text-slate-400 dark:text-slate-500">
                            –
                        </span>
                        <Input
                            type="date"
                            value={values[`${field.id}To`] || ''}
                            onChange={(e) =>
                                onChange(`${field.id}To`, e.target.value)
                            }
                            placeholder={field.toLabel || t('common.to')}
                            className="flex-1"
                        />
                    </div>
                )

            case 'text':
            default:
                return (
                    <Input
                        type="text"
                        value={values[field.id] || ''}
                        onChange={(e) => onChange(field.id, e.target.value)}
                        placeholder={field.placeholder}
                    />
                )
        }
    }

    return (
        <div className={className}>
            {/* Toggle Button */}
            <div className="flex items-center gap-2">
                <button
                    type="button"
                    onClick={() => setIsExpanded(!isExpanded)}
                    className={`group inline-flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-all duration-300 shadow-xs hover:shadow-md hover:scale-[1.02] ${
                        hasActiveFilters
                            ? 'text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-slate-700'
                            : 'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                >
                    <Filter className="w-4 h-4" />
                    {t('common.moreFilters')}
                    {activeFilterCount > 0 && (
                        <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-primary-100 text-primary-700 dark:bg-slate-600 dark:text-primary-300 shadow-xs transition-all duration-200">
                            {activeFilterCount}
                        </span>
                    )}
                    {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                    ) : (
                        <ChevronDown className="w-4 h-4" />
                    )}
                </button>

                {hasActiveFilters && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onClear}
                        icon={<X className="w-3 h-3" />}
                        className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                    >
                        {t('common.clearFilters')}
                    </Button>
                )}
            </div>

            {/* Expandable Filter Panel */}
            {isExpanded && (
                <div className="mt-4 p-5 rounded-xl bg-linear-to-br from-slate-50 to-slate-100/50 dark:from-slate-700 dark:to-slate-800 border border-slate-200/80 dark:border-slate-700/60 shadow-xs animate-fade-in">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {fields.map((field) => (
                            <div key={field.id} className="space-y-1.5">
                                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {field.label}
                                </label>
                                {renderField(field)}
                            </div>
                        ))}
                    </div>

                    {onApply && (
                        <div className="flex justify-end mt-4 pt-4 border-t border-slate-200/80 dark:border-slate-700/60">
                            <Button onClick={onApply} size="sm">
                                {t('common.apply')}
                            </Button>
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}

export default FilterPanel
