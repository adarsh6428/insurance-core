/**
 * WhatIfScenarioCard - Card for a single what-if scenario
 *
 * Shows adjustable parameters (co-pay, room rent, deductible, SI),
 * a "Calculate" button, and the calculated premium with delta from base.
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Calculator, X, Loader2 } from 'lucide-react'
import { formatAmount } from '@/utils/formatters'
import type { IWhatIfScenario } from '../hooks/useWhatIfModeling'

// ============================================================================
// Types
// ============================================================================

interface IWhatIfScenarioCardProps {
    scenario: IWhatIfScenario
    basePremium: number
    onUpdate: (updates: Partial<IWhatIfScenario>) => void
    onCalculate: () => void
    onRemove?: () => void
}

// ============================================================================
// Component
// ============================================================================

export const WhatIfScenarioCard: React.FC<IWhatIfScenarioCardProps> = ({
    scenario,
    basePremium,
    onUpdate,
    onCalculate,
    onRemove,
}) => {
    const { t } = useTranslation()

    const premiumDelta =
        scenario.calculatedPremium !== null && basePremium > 0
            ? ((scenario.calculatedPremium - basePremium) / basePremium) * 100
            : null

    return (
        <div className="bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 p-4">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
                {scenario.isBase ? (
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                        {scenario.label}
                    </h4>
                ) : (
                    <input
                        type="text"
                        value={scenario.label}
                        onChange={(e) => onUpdate({ label: e.target.value })}
                        className="text-sm font-semibold text-gray-900 dark:text-white bg-transparent border-b border-dashed border-gray-300 dark:border-slate-600 focus:border-indigo-500 focus:outline-none px-0 pb-0.5 w-40"
                    />
                )}
                {!scenario.isBase && onRemove && (
                    <button
                        type="button"
                        onClick={onRemove}
                        className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                        title={t('common.remove', 'Remove')}
                    >
                        <X className="h-4 w-4" />
                    </button>
                )}
            </div>

            {/* Parameters */}
            <div className="space-y-3 mb-4">
                <ParameterInput
                    label={t('ghi.renewal.coPay', 'Co-pay %')}
                    value={scenario.coPayPercent}
                    onChange={(v) => onUpdate({ coPayPercent: v })}
                    min={0}
                    max={50}
                    step={5}
                    suffix="%"
                    disabled={scenario.isBase}
                />
                <ParameterInput
                    label={t('ghi.renewal.roomRent', 'Room Rent Limit')}
                    value={scenario.roomRentLimit}
                    onChange={(v) => onUpdate({ roomRentLimit: v })}
                    min={0}
                    max={25000}
                    step={1000}
                    prefix="INR"
                    disabled={scenario.isBase}
                />
                <ParameterInput
                    label={t('ghi.renewal.deductible', 'Deductible')}
                    value={scenario.deductible}
                    onChange={(v) => onUpdate({ deductible: v })}
                    min={0}
                    max={100000}
                    step={5000}
                    prefix="INR"
                    disabled={scenario.isBase}
                />
                <ParameterInput
                    label={t('ghi.renewal.sumInsured', 'Sum Insured')}
                    value={scenario.sumInsured}
                    onChange={(v) => onUpdate({ sumInsured: v })}
                    min={100000}
                    max={5000000}
                    step={50000}
                    prefix="INR"
                    disabled={scenario.isBase}
                />
            </div>

            {/* Calculate button */}
            {!scenario.isBase && (
                <button
                    type="button"
                    onClick={onCalculate}
                    disabled={scenario.isCalculating}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-900/30 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 rounded-lg transition-colors disabled:opacity-50"
                >
                    {scenario.isCalculating ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                        <Calculator className="h-4 w-4" />
                    )}
                    {scenario.isCalculating
                        ? t('ghi.renewal.calculating', 'Calculating...')
                        : t('ghi.renewal.calculate', 'Calculate')}
                </button>
            )}

            {/* Premium result */}
            {scenario.calculatedPremium !== null && (
                <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-700">
                    <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                            {t('ghi.renewal.premiumResult', 'Premium')}
                        </span>
                        <span className="text-base font-bold text-gray-900 dark:text-white">
                            {formatAmount(scenario.calculatedPremium)}
                        </span>
                    </div>
                    {premiumDelta !== null && !scenario.isBase && (
                        <div className="flex justify-end mt-1">
                            <span
                                className={`text-xs font-medium ${
                                    premiumDelta > 0
                                        ? 'text-red-600 dark:text-red-400'
                                        : premiumDelta < 0
                                          ? 'text-emerald-600 dark:text-emerald-400'
                                          : 'text-gray-500'
                                }`}
                            >
                                {premiumDelta > 0 ? '+' : ''}
                                {premiumDelta.toFixed(1)}%{' '}
                                {t('ghi.renewal.vsBase', 'vs base')}
                            </span>
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}

// ============================================================================
// Sub-components
// ============================================================================

interface IParameterInputProps {
    label: string
    value: number
    onChange: (value: number) => void
    min: number
    max: number
    step: number
    prefix?: string
    suffix?: string
    disabled?: boolean
}

const ParameterInput: React.FC<IParameterInputProps> = ({
    label,
    value,
    onChange,
    min,
    max,
    step,
    prefix,
    suffix,
    disabled = false,
}) => (
    <div>
        <div className="flex items-center justify-between mb-1">
            <label className="text-xs text-gray-600 dark:text-gray-400">
                {label}
            </label>
            <span className="text-xs font-medium text-gray-900 dark:text-white">
                {prefix && (
                    <span className="text-gray-400 mr-0.5">{prefix}</span>
                )}
                {new Intl.NumberFormat(undefined).format(value)}
                {suffix && (
                    <span className="text-gray-400 ml-0.5">{suffix}</span>
                )}
            </span>
        </div>
        <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => onChange(Number(e.target.value))}
            disabled={disabled}
            className="w-full h-1.5 bg-gray-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed"
        />
    </div>
)
