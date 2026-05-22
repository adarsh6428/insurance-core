/**
 * LimitTypeSelector
 * Chip selector for choosing which limit types to configure.
 * Supports single-select (radio) by default; multi-select (checkbox) when isMultiSelect is true.
 */
import React from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import clsx from 'clsx'

interface LimitTypeSelectorProps {
    availableTypes: Array<{ value: string; label: string }>
    selectedTypes: string[]
    onChange: (types: string[]) => void
    /** When true, multiple limit types can be selected simultaneously */
    isMultiSelect?: boolean
    readOnly?: boolean
}

export const LimitTypeSelector: React.FC<LimitTypeSelectorProps> = ({
    availableTypes,
    selectedTypes,
    onChange,
    isMultiSelect = false,
    readOnly = false,
}) => {
    const { t } = useTranslation()

    const handleToggle = (typeValue: string) => {
        if (readOnly) return

        if (isMultiSelect) {
            // Multi-select: toggle on/off, at least one must remain
            if (selectedTypes.includes(typeValue)) {
                if (selectedTypes.length <= 1) return
                onChange(selectedTypes.filter((v) => v !== typeValue))
            } else {
                onChange([...selectedTypes, typeValue])
            }
        } else {
            // Single-select: replace selection (radio behavior)
            if (!selectedTypes.includes(typeValue)) {
                onChange([typeValue])
            }
        }
    }

    return (
        <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-medium text-gray-600 dark:text-gray-300 whitespace-nowrap bg-gray-100 dark:bg-slate-700 px-2 py-0.5 rounded">
                {t('ghi.limits.limitType', 'Limit Type')}
            </span>
            <div className="flex flex-wrap gap-1.5">
                {availableTypes.map((type) => {
                    const isSelected = selectedTypes.includes(type.value)
                    return (
                        <button
                            key={type.value}
                            type="button"
                            disabled={readOnly}
                            onClick={() => handleToggle(type.value)}
                            className={clsx(
                                'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium',
                                'border transition-all duration-150',
                                'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-500',
                                isSelected
                                    ? 'bg-primary-50 dark:bg-slate-600 border-primary-300 dark:border-primary-500 text-primary-700 dark:text-primary-300'
                                    : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-600 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-slate-500',
                                readOnly && 'opacity-60 cursor-not-allowed'
                            )}
                        >
                            <span
                                className={clsx(
                                    'w-3 h-3 flex items-center justify-center shrink-0 border-2',
                                    isMultiSelect ? 'rounded' : 'rounded-full',
                                    isSelected
                                        ? 'border-primary-500 bg-primary-500 dark:bg-primary-400 dark:border-primary-400'
                                        : 'border-gray-300 dark:border-slate-500'
                                )}
                            >
                                {isSelected &&
                                    (isMultiSelect ? (
                                        <span className="w-2 h-2 text-white leading-none text-[8px] font-bold">
                                            ✓
                                        </span>
                                    ) : (
                                        <span className="w-1.5 h-1.5 rounded-full bg-white" />
                                    ))}
                            </span>
                            {type.label}
                        </button>
                    )
                })}
            </div>
        </div>
    )
}
