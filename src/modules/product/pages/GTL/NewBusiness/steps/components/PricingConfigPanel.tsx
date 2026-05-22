/**
 * PricingConfigPanel - Actuarial pricing parameters panel
 *
 * Shows all 14 pricing config fields. Agent role: read-only.
 * UW role: editable. Collapsible panel above premium result.
 */
import clsx from 'clsx'
import { ChevronDown, Settings2, RotateCcw } from 'lucide-react'
import React, { useState, useCallback } from 'react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/i18n'
import { formatAmount } from '@/utils/formatters'

import type { IGTLPricingConfig } from '../../../types/gtl.types'

interface IPricingConfigPanelProps {
    config: IGTLPricingConfig
    onChange: (updates: Partial<IGTLPricingConfig>) => void
    onReset?: () => void
    isEditable: boolean
    isDirty?: boolean
}

interface IFieldDef {
    key: keyof IGTLPricingConfig
    label: string
    type: 'number' | 'select' | 'percent' | 'currency'
    options?: Array<{ value: string; label: string }>
    step?: number
    min?: number
    max?: number
}

const BENEFIT_OPTIONS = [
    { value: 'I', label: 'Option I (Standard)' },
    { value: 'II', label: 'Option II (Enhanced)' },
]

const FREQUENCY_OPTIONS = [
    { value: 'ANNUAL', label: 'Annual' },
    { value: 'SEMI_ANNUAL', label: 'Semi-Annual' },
    { value: 'QUARTERLY', label: 'Quarterly' },
    { value: 'MONTHLY', label: 'Monthly' },
]

const FIELD_DEFS: IFieldDef[] = [
    {
        key: 'benefitOption',
        label: 'Benefit Option',
        type: 'select',
        options: BENEFIT_OPTIONS,
    },
    {
        key: 'emr',
        label: 'EMR (Experience Mod.)',
        type: 'number',
        step: 0.01,
        min: 0.5,
        max: 3.0,
    },
    {
        key: 'retentionLimit',
        label: 'Retention Limit',
        type: 'currency',
        min: 0,
    },
    {
        key: 'commissionPercent',
        label: 'Commission %',
        type: 'percent',
        step: 0.5,
        min: 0,
        max: 30,
    },
    {
        key: 'profitMarginBase',
        label: 'Profit Margin Base %',
        type: 'percent',
        step: 0.5,
        min: 0,
        max: 30,
    },
    {
        key: 'profitMarginRider',
        label: 'Profit Margin Rider %',
        type: 'percent',
        step: 0.5,
        min: 0,
        max: 30,
    },
    {
        key: 'premiumFrequency',
        label: 'Premium Frequency',
        type: 'select',
        options: FREQUENCY_OPTIONS,
    },
    {
        key: 'fixedCostPerPolicy',
        label: 'Fixed Cost / Policy',
        type: 'currency',
        min: 0,
    },
    {
        key: 'perMemberExpense',
        label: 'Per-Member Expense',
        type: 'currency',
        min: 0,
    },
    {
        key: 'stampDutyRate',
        label: 'Stamp Duty Rate',
        type: 'number',
        step: 0.0001,
        min: 0,
        max: 0.01,
    },
    {
        key: 'uwCostPerFCLMember',
        label: 'UW Cost / FCL Member',
        type: 'currency',
        min: 0,
    },
    {
        key: 'nra',
        label: 'NRA (Max Age)',
        type: 'number',
        step: 1,
        min: 55,
        max: 75,
    },
    {
        key: 'gstRate',
        label: 'GST Rate',
        type: 'percent',
        step: 1,
        min: 0,
        max: 28,
    },
    {
        key: 'riLoading',
        label: 'RI Loading Factor',
        type: 'number',
        step: 0.01,
        min: 0.8,
        max: 1.5,
    },
]

export const PricingConfigPanel: React.FC<IPricingConfigPanelProps> = ({
    config,
    onChange,
    onReset,
    isEditable,
    isDirty,
}) => {
    const { t } = useTranslation()
    const [isExpanded, setIsExpanded] = useState(false)

    const handleFieldChange = useCallback(
        (key: keyof IGTLPricingConfig, rawValue: string) => {
            const field = FIELD_DEFS.find((f) => f.key === key)
            if (!field) return

            if (field.type === 'select') {
                onChange({ [key]: rawValue } as Partial<IGTLPricingConfig>)
                return
            }

            let numValue = parseFloat(rawValue)
            if (isNaN(numValue)) numValue = 0

            // For percent fields, store as actual number (e.g. 5 for 5%, not 0.05)
            // except gstRate which is stored as decimal
            if (key === 'gstRate') {
                numValue = numValue / 100
            }

            onChange({ [key]: numValue } as Partial<IGTLPricingConfig>)
        },
        [onChange]
    )

    const getDisplayValue = (field: IFieldDef): string => {
        const raw = config[field.key]
        if (field.type === 'select') return String(raw)
        if (field.key === 'gstRate')
            return String(Math.round(Number(raw) * 10000) / 100)
        return String(raw)
    }

    const getReadOnlyDisplay = (field: IFieldDef): string => {
        const raw = config[field.key]
        if (field.type === 'select') {
            const opt = field.options?.find((o) => o.value === String(raw))
            return opt?.label || String(raw)
        }
        if (field.type === 'currency') return formatAmount(Number(raw))
        if (field.type === 'percent') {
            if (field.key === 'gstRate')
                return `${Math.round(Number(raw) * 100)}%`
            return `${raw}%`
        }
        return String(raw)
    }

    return (
        <div className="rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden">
            {/* Header */}
            <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                className="flex items-center justify-between w-full px-4 py-3 hover:bg-gray-50 dark:hover:bg-slate-750 transition-colors"
            >
                <div className="flex items-center gap-2">
                    <Settings2 className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                    <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                        {t(
                            'gtl.wizard.plans.pricingConfig',
                            'Pricing Configuration'
                        )}
                    </span>
                    {!isEditable && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-gray-400">
                            {t('gtl.wizard.plans.readOnly', 'Read Only')}
                        </span>
                    )}
                    {isDirty && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400">
                            {t('gtl.wizard.plans.modified', 'Modified')}
                        </span>
                    )}
                </div>
                <ChevronDown
                    className={clsx(
                        'w-4 h-4 text-gray-400 transition-transform',
                        isExpanded && 'rotate-180'
                    )}
                />
            </button>

            {/* Content */}
            {isExpanded && (
                <div className="px-4 pb-4 border-t border-gray-100 dark:border-slate-700">
                    {/* Reset button (UW only) */}
                    {isEditable && onReset && (
                        <div className="flex justify-end pt-3 pb-2">
                            <Button
                                variant="link"
                                size="sm"
                                onClick={onReset}
                                className="text-[11px]! text-gray-500! dark:text-gray-400! hover:text-primary-600! dark:hover:text-primary-400!"
                            >
                                <RotateCcw className="w-3 h-3" />
                                {t(
                                    'gtl.wizard.plans.resetDefaults',
                                    'Reset to Defaults'
                                )}
                            </Button>
                        </div>
                    )}

                    {/* Fields grid */}
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 pt-2">
                        {FIELD_DEFS.map((field) => (
                            <div key={field.key}>
                                <label className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-wider font-medium block mb-1">
                                    {field.label}
                                </label>
                                {isEditable ? (
                                    field.type === 'select' ? (
                                        <select
                                            value={String(config[field.key])}
                                            onChange={(e) =>
                                                handleFieldChange(
                                                    field.key,
                                                    e.target.value
                                                )
                                            }
                                            className="w-full text-xs border border-gray-300 dark:border-slate-600 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
                                        >
                                            {field.options?.map((opt) => (
                                                <option
                                                    key={opt.value}
                                                    value={opt.value}
                                                >
                                                    {opt.label}
                                                </option>
                                            ))}
                                        </select>
                                    ) : (
                                        <input
                                            type="number"
                                            value={getDisplayValue(field)}
                                            onChange={(e) =>
                                                handleFieldChange(
                                                    field.key,
                                                    e.target.value
                                                )
                                            }
                                            step={field.step}
                                            min={field.min}
                                            max={field.max}
                                            className="w-full text-xs border border-gray-300 dark:border-slate-600 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
                                        />
                                    )
                                ) : (
                                    <p className="text-xs font-medium text-gray-900 dark:text-gray-100 py-1.5">
                                        {getReadOnlyDisplay(field)}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
