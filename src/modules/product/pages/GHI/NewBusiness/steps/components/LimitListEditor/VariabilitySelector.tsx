/**
 * VariabilitySelector
 * Multiselect chip selector for choosing which variation dimensions are active.
 * Uses inline layout with label on same line as chips for compact display.
 * Standard toggle behavior - no mutual exclusivity needed.
 * When all are deselected, grid shows no dimension columns (just value columns).
 */
import React from 'react'
import { Check } from 'lucide-react'
import clsx from 'clsx'

interface VariabilitySelectorProps {
    options: Array<{ value: string; label: string }>
    selectedValues: string[]
    onChange: (values: string[]) => void
    label?: string
    readOnly?: boolean
}

export const VariabilitySelector: React.FC<VariabilitySelectorProps> = ({
    options,
    selectedValues,
    onChange,
    label = 'Variability',
    readOnly = false,
}) => {
    const handleToggle = (value: string) => {
        if (readOnly) return

        const isSelected = selectedValues.includes(value)
        if (isSelected) {
            onChange(selectedValues.filter((v) => v !== value))
        } else {
            onChange([...selectedValues, value])
        }
    }

    return (
        <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-medium text-gray-600 dark:text-gray-300 whitespace-nowrap bg-gray-100 dark:bg-slate-700 px-2 py-0.5 rounded">
                {label}
            </span>
            <div className="flex flex-wrap gap-1.5">
                {options.map((option) => {
                    const isSelected = selectedValues.includes(option.value)
                    return (
                        <button
                            key={option.value}
                            type="button"
                            disabled={readOnly}
                            onClick={() => handleToggle(option.value)}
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
                                    'w-3 h-3 rounded flex items-center justify-center shrink-0 border',
                                    isSelected
                                        ? 'bg-primary-500 dark:bg-primary-600 border-primary-500 dark:border-primary-600'
                                        : 'border-gray-300 dark:border-slate-500'
                                )}
                            >
                                {isSelected && (
                                    <Check className="w-2 h-2 text-white" />
                                )}
                            </span>
                            {option.label}
                        </button>
                    )
                })}
            </div>
        </div>
    )
}
