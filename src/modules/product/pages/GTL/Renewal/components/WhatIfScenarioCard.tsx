/**
 * WhatIfScenarioCard - Single GTL what-if scenario card
 *
 * Shows adjustable sliders: lives %, SA multiplier %, rate per mille,
 * occupation mix shift. Displays resulting premium and delta vs current.
 */
import { Calculator, X, Loader2 } from 'lucide-react'
import React from 'react'

import { Button, IconButton } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'

import type { IGTLWhatIfScenario } from '../hooks/useWhatIfModeling'

// ============================================================================
// Types
// ============================================================================

interface IWhatIfScenarioCardProps {
    scenario: IGTLWhatIfScenario
    basePremium: number
    onUpdate: (updates: Partial<IGTLWhatIfScenario>) => void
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
                    <IconButton
                        icon={<X />}
                        variant="ghost"
                        size="sm"
                        onClick={onRemove}
                        className="text-gray-400! hover:text-red-500!"
                        title={t('common.remove', 'Remove')}
                    />
                )}
            </div>

            {/* Parameters */}
            <div className="space-y-3 mb-4">
                <ParameterInput
                    label={t('gtl.renewal.livesChange', 'Lives Change %')}
                    value={scenario.livesChangePercent}
                    onChange={(v) => onUpdate({ livesChangePercent: v })}
                    min={-50}
                    max={100}
                    step={5}
                    suffix="%"
                    disabled={scenario.isBase}
                />
                <ParameterInput
                    label={t('gtl.renewal.saMultiplier', 'SA Change %')}
                    value={scenario.saMultiplierPercent}
                    onChange={(v) => onUpdate({ saMultiplierPercent: v })}
                    min={-50}
                    max={100}
                    step={5}
                    suffix="%"
                    disabled={scenario.isBase}
                />
                <ParameterInput
                    label={t('gtl.renewal.ratePerMille', 'Rate per Mille')}
                    value={scenario.ratePerMille}
                    onChange={(v) => onUpdate({ ratePerMille: v })}
                    min={0.1}
                    max={10}
                    step={0.1}
                    disabled={scenario.isBase}
                />
                <ParameterInput
                    label={t(
                        'gtl.renewal.occupationShift',
                        'Occupation Mix Shift'
                    )}
                    value={scenario.occupationMixShift}
                    onChange={(v) => onUpdate({ occupationMixShift: v })}
                    min={-20}
                    max={20}
                    step={1}
                    suffix="%"
                    disabled={scenario.isBase}
                />
            </div>

            {/* Calculate button */}
            {!scenario.isBase && (
                <Button
                    variant="ghost"
                    size="sm"
                    icon={<Calculator />}
                    onClick={onCalculate}
                    loading={scenario.isCalculating}
                    loadingText={t('gtl.renewal.calculating', 'Calculating...')}
                    className="w-full! text-indigo-700! dark:text-indigo-300! bg-indigo-50! dark:bg-indigo-900/30! hover:bg-indigo-100! dark:hover:bg-indigo-900/50!"
                >
                    {t('gtl.renewal.calculate', 'Calculate')}
                </Button>
            )}

            {/* Premium result */}
            {scenario.calculatedPremium !== null && (
                <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-700">
                    <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                            {t('gtl.renewal.premiumResult', 'Premium')}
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
                                {t('gtl.renewal.vsBase', 'vs base')}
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
                {step < 1
                    ? value.toFixed(1)
                    : new Intl.NumberFormat(undefined).format(value)}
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
