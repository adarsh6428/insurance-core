/**
 * OccupationClassSelector - Occupation class picker for GTL demography and member forms
 *
 * Select from CLASS1-CLASS4 with description tooltips and loading percentage display.
 */
import clsx from 'clsx'
import { HelpCircle } from 'lucide-react'
import React, { useMemo } from 'react'

import { useTranslation } from '@/i18n'

import {
    GTL_OCCUPATION_CLASSES,
    GTL_OCCUPATION_CLASS_LABELS,
} from '../../../constants/gtl'
import type { GTLOccupationClass } from '../../../types/gtl.types'

interface IOccupationClassSelectorProps {
    value: string
    onChange: (value: GTLOccupationClass) => void
    loadingPercentages?: Record<string, number>
    readOnly?: boolean
    compact?: boolean
}

const CLASS_OPTIONS: Array<{ value: GTLOccupationClass; key: string }> = [
    { value: 'CLASS0', key: GTL_OCCUPATION_CLASSES.CLASS_0 },
    { value: 'CLASS1', key: GTL_OCCUPATION_CLASSES.CLASS_1 },
    { value: 'CLASS2', key: GTL_OCCUPATION_CLASSES.CLASS_2 },
    { value: 'CLASS3', key: GTL_OCCUPATION_CLASSES.CLASS_3 },
    { value: 'CLASS4', key: GTL_OCCUPATION_CLASSES.CLASS_4 },
    { value: 'CLASS5', key: GTL_OCCUPATION_CLASSES.CLASS_5 },
]

const CLASS_DESCRIPTIONS: Record<string, string> = {
    CLASS0: 'C-suite executives, board members, ultra-low-risk white collar with health screening.',
    CLASS1: 'Office workers, professionals, IT, banking, admin roles with minimal physical hazard.',
    CLASS2: 'Supervisory staff, sales field workers, light manufacturing, moderate physical activity.',
    CLASS3: 'Machine operators, drivers, construction, heavy manufacturing, elevated risk.',
    CLASS4: 'Mining, offshore, explosives handling, extreme sports, very high hazard.',
    CLASS5: 'Microinsurance, social sector workers, government scheme beneficiaries.',
}

export const OccupationClassSelector: React.FC<
    IOccupationClassSelectorProps
> = ({ value, onChange, loadingPercentages, readOnly, compact }) => {
    const { t } = useTranslation()

    const options = useMemo(() => {
        return CLASS_OPTIONS.map((opt) => ({
            ...opt,
            label: GTL_OCCUPATION_CLASS_LABELS[opt.value] || opt.value,
            description: CLASS_DESCRIPTIONS[opt.value],
            loading: loadingPercentages?.[opt.value],
        }))
    }, [loadingPercentages])

    if (compact) {
        return (
            <select
                value={value}
                onChange={(e) => onChange(e.target.value as GTLOccupationClass)}
                disabled={readOnly}
                className="text-xs border border-gray-300 dark:border-slate-600 rounded-md px-2 py-1 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 disabled:opacity-50"
            >
                <option value="">
                    {t('gtl.wizard.plans.selectClass', 'Select Class')}
                </option>
                {options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                        {opt.label}
                        {opt.loading !== undefined ? ` (${opt.loading}%)` : ''}
                    </option>
                ))}
            </select>
        )
    }

    return (
        <div className="space-y-2">
            <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                {t('gtl.wizard.plans.occupationClass', 'Occupation Class')}
            </label>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
                {options.map((opt) => (
                    <button
                        key={opt.value}
                        type="button"
                        onClick={() => !readOnly && onChange(opt.value)}
                        disabled={readOnly}
                        className={clsx(
                            'relative flex flex-col items-start p-3 rounded-lg border-2 text-left transition-all',
                            value === opt.value
                                ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                                : 'border-gray-200 dark:border-slate-700 hover:border-gray-300 dark:hover:border-slate-600',
                            readOnly && 'cursor-not-allowed opacity-60'
                        )}
                    >
                        <div className="flex items-center gap-2 w-full">
                            <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                {opt.label}
                            </span>
                            <div className="relative group ml-auto">
                                <HelpCircle className="w-3.5 h-3.5 text-gray-400" />
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 w-48 p-2 rounded-lg bg-gray-900 text-white text-[10px] hidden group-hover:block z-10 shadow-lg">
                                    {opt.description}
                                </div>
                            </div>
                        </div>
                        {opt.loading !== undefined && (
                            <div className="mt-1.5 w-full">
                                <div className="flex items-center justify-between text-[10px] mb-0.5">
                                    <span className="text-gray-500 dark:text-gray-400">
                                        {t(
                                            'gtl.wizard.plans.loading',
                                            'Loading'
                                        )}
                                    </span>
                                    <span className="font-medium text-gray-700 dark:text-gray-300">
                                        {opt.loading}%
                                    </span>
                                </div>
                                <div className="h-1 rounded-full bg-gray-200 dark:bg-slate-700 overflow-hidden">
                                    <div
                                        className="h-full rounded-full bg-primary-500 transition-all"
                                        style={{
                                            width: `${Math.min(opt.loading, 100)}%`,
                                        }}
                                    />
                                </div>
                            </div>
                        )}
                    </button>
                ))}
            </div>
        </div>
    )
}
