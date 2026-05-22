import { clsx } from 'clsx'
import React from 'react'

import { Input } from '@/components/ui/form-inputs/Input'
import { Select } from '@/components/ui/form-inputs/Select'
import { useTranslation } from '@/context/LanguageContext'

import type { IKeyValueRowProps } from '../../types/SubSource/subSourceComponent.types'
import { ExcelUploadInput } from './ExcelUploadInput'

/** Rotating accent colors for visual variety */
const ACCENT_COLORS = [
    {
        border: 'border-l-blue-500 dark:border-l-blue-400',
        bg: 'bg-blue-50/50 dark:bg-blue-950/20',
        badge: 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800/40',
    },
    {
        border: 'border-l-violet-500 dark:border-l-violet-400',
        bg: 'bg-violet-50/50 dark:bg-violet-950/20',
        badge: 'bg-violet-50 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400 border-violet-200 dark:border-violet-800/40',
    },
    {
        border: 'border-l-amber-500 dark:border-l-amber-400',
        bg: 'bg-amber-50/50 dark:bg-amber-950/20',
        badge: 'bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800/40',
    },
    {
        border: 'border-l-emerald-500 dark:border-l-emerald-400',
        bg: 'bg-emerald-50/50 dark:bg-emerald-950/20',
        badge: 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40',
    },
    {
        border: 'border-l-rose-500 dark:border-l-rose-400',
        bg: 'bg-rose-50/50 dark:bg-rose-950/20',
        badge: 'bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/40',
    },
]

export const KeyValueRow: React.FC<IKeyValueRowProps & { index?: number }> = ({
    keyword,
    comparor,
    label,
    options,
    value,
    onChange,
    index = 0,
}) => {
    const { t } = useTranslation()
    const displayLabel =
        label ||
        keyword.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

    const isCont = comparor?.toUpperCase() === 'CONT'
    const accent = ACCENT_COLORS[index % ACCENT_COLORS.length]

    return (
        <div
            className={clsx(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 border-l-[3px] transition-shadow hover:shadow-sm',
                accent.border,
                accent.bg
            )}
        >
            {/* Label + comparor */}
            <div className="flex items-center gap-2 w-52 shrink-0">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                    {displayLabel}
                </span>
                <span
                    className={clsx(
                        'text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border shrink-0',
                        accent.badge
                    )}
                >
                    {comparor || 'EQ'}
                </span>
            </div>

            {/* Value input */}
            <div className="flex-1 min-w-0">
                {isCont ? (
                    <ExcelUploadInput
                        displayLabel={displayLabel}
                        value={value}
                        onChange={onChange}
                    />
                ) : options && options?.length > 0 ? (
                    <Select
                        value={value}
                        onChange={(val) => onChange(String(val ?? ''))}
                        options={options}
                        placeholder={`${t('common.select', 'Select')} ${displayLabel}...`}
                        size="sm"
                        searchable
                    />
                ) : (
                    <Input
                        placeholder={`${t('common.enter', 'Enter')} ${displayLabel}...`}
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        size="sm"
                    />
                )}
            </div>
        </div>
    )
}
