/**
 * StatusToggle - Premium Segmented Control for Active/Inactive status
 * Shared across all Accounting Setup modals
 */

import React from 'react'
import { clsx } from 'clsx'
import { CheckCircle2, XCircle } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'

interface StatusOption {
    value: string
    label: string
    labelKey: string
    icon: React.ElementType
}

const DEFAULT_OPTIONS: StatusOption[] = [
    {
        value: 'ACTV',
        label: 'Active',
        labelKey: 'common.active',
        icon: CheckCircle2,
    },
    {
        value: 'INAC',
        label: 'Inactive',
        labelKey: 'common.inactive',
        icon: XCircle,
    },
]

interface StatusToggleProps {
    value: string
    onChange: (value: string) => void
    options?: StatusOption[]
    label?: string
    required?: boolean
}

export const StatusToggle: React.FC<StatusToggleProps> = ({
    value,
    onChange,
    options = DEFAULT_OPTIONS,
    label,
    required,
}) => {
    const { t } = useTranslation()
    const activeIndex = options.findIndex((o) => o.value === value)
    const isFirstSelected = activeIndex <= 0

    return (
        <div>
            {label && (
                <label className="flex items-center gap-1.5 text-xs font-semibold font-body text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wide">
                    <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                    {label}
                    {required && <span className="text-rose-500">*</span>}
                </label>
            )}
            <div className="relative flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200/60 dark:border-slate-700/60 overflow-hidden">
                {/* Animated Background Slider */}
                <div
                    className={clsx(
                        'absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-lg transition-all duration-300 ease-out',
                        isFirstSelected
                            ? 'left-1 bg-emerald-100 dark:bg-emerald-900/40 shadow-sm'
                            : 'left-[calc(50%+2px)] bg-slate-200 dark:bg-slate-700 shadow-sm'
                    )}
                />
                {/* Toggle Buttons */}
                {options.map((opt) => {
                    const Icon = opt.icon
                    const isSelected = value === opt.value
                    return (
                        <button
                            key={opt.value}
                            type="button"
                            onClick={() => onChange(opt.value)}
                            className={clsx(
                                'relative z-10 flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg transition-all duration-200',
                                isSelected
                                    ? opt.value === 'ACTV' ||
                                      opt.value === 'active'
                                        ? 'text-emerald-700 dark:text-emerald-300 font-semibold'
                                        : 'text-slate-700 dark:text-slate-200 font-semibold'
                                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                            )}
                        >
                            <Icon
                                className={clsx(
                                    'w-4 h-4 transition-transform duration-200',
                                    isSelected && 'scale-110'
                                )}
                            />
                            <span className="text-xs font-body font-medium tracking-wide">
                                {t(opt.labelKey, opt.label)}
                            </span>
                        </button>
                    )
                })}
            </div>
        </div>
    )
}
