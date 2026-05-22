/**
 * AddOnCard
 * Reusable card for a single motor add-on with toggle and inline input expansion.
 */
import { Lock, Shield, Star } from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatCurrencyByCode } from '@/constants/currency'
import { checkFieldVisibility } from '@/services/productConfig/dependencies'
import {
    evaluateDefaultValue,
    toProductKeywordOptions,
} from '@/services/productConfig/fieldUtils'
import type { ProductConfig } from '@/services/productConfig/types'

import type { IMotorAddOn } from '../../types/motor.types'
import { DynamicField } from '../../../NewBusiness/Shared/components/DynamicField'

const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)

export interface IAddOnCardProps {
    addOn: IMotorAddOn
    isSelected: boolean
    onToggle: (code: string) => void
    colorClass: string
    inputValues: Record<string, string>
    onInputChange: (keyword: string, value: string) => void
    productConfig?: ProductConfig | null
    formValues?: Record<string, string>
    /** When true, shows as a locked info card — no toggle button, checkmark icon */
    locked?: boolean
}

export const AddOnCard: React.FC<IAddOnCardProps> = ({
    addOn,
    isSelected,
    onToggle,
    colorClass,
    inputValues,
    onInputChange,
    productConfig,
    formValues,
    locked,
}) => {
    const { t } = useTranslation()
    const isLocked = locked || !!(addOn.isMandatory || addOn.isLockedByPackage)

    const merged = { ...(formValues ?? {}), ...inputValues }
    const visibleInputs = isSelected
        ? addOn.inputs.filter((inp) =>
              productConfig
                  ? checkFieldVisibility(productConfig, inp.keyword, merged)
                  : true
          )
        : []

    return (
        <div
            className={`
                relative p-4 rounded-xl border-2 transition-all
                ${
                    isSelected
                        ? 'border-primary-400 bg-primary-50 dark:bg-primary-900/15 dark:border-primary-500'
                        : 'border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-gray-300 dark:hover:border-slate-600'
                }
            `}
        >
            {addOn.isRecommended && (
                <span className="absolute -top-2 left-3 inline-flex items-center gap-0.5 px-2 py-0.5 bg-amber-500 text-white text-xs font-bold rounded-full">
                    <Star className="w-2.5 h-2.5" />
                    {t('motor.addons.recommended', 'Recommended')}
                </span>
            )}

            <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 flex-1 min-w-0">
                    <Shield
                        className={`w-5 h-5 mt-0.5 shrink-0 ${
                            isSelected
                                ? `text-${colorClass}-500 dark:text-${colorClass}-400`
                                : 'text-gray-400 dark:text-gray-500'
                        }`}
                    />
                    <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 leading-tight">
                                {addOn.addOnName}
                            </p>
                            {addOn.isMandatory && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400">
                                    {t('motor.addons.mandatory', 'Mandatory')}
                                </span>
                            )}
                            {addOn.isLockedByPackage && !addOn.isMandatory && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400">
                                    <Lock className="w-2.5 h-2.5" />
                                    {t('motor.addons.inPlan', 'In Plan')}
                                </span>
                            )}
                        </div>
                        {addOn.description && (
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">
                                {addOn.description}
                            </p>
                        )}
                        {addOn.premiumImpact > 0 && (
                            <p className="text-xs font-semibold mt-1.5 text-gray-700 dark:text-gray-300">
                                {`+${fmt(addOn.premiumImpact)}/yr`}
                            </p>
                        )}
                    </div>
                </div>

                {/* Locked: show checkmark; otherwise: toggle switch */}
                {isLocked ? (
                    <span className="shrink-0 inline-flex items-center justify-center w-5 h-5 rounded-full bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400">
                        ✓
                    </span>
                ) : (
                    <button
                        type="button"
                        role="switch"
                        aria-checked={isSelected}
                        onClick={() => onToggle(addOn.addOnCode)}
                        className={`
                            relative inline-flex h-5 w-9 shrink-0 rounded-full
                            border-2 border-transparent transition-colors duration-200
                            focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-1
                            cursor-pointer
                            ${isSelected ? 'bg-primary-600 dark:bg-primary-500' : 'bg-gray-200 dark:bg-slate-600'}
                        `}
                    >
                        <span
                            className={`
                                pointer-events-none inline-block h-4 w-4 rounded-full bg-white
                                shadow transition-transform duration-200
                                ${isSelected ? 'translate-x-4' : 'translate-x-0'}
                            `}
                        />
                    </button>
                )}
            </div>

            {/* Inline input expansion when selected and add-on has visible inputs */}
            {visibleInputs.length > 0 && (
                <div className="mt-3 pt-3 border-t border-gray-100 dark:border-slate-700 grid grid-cols-1 gap-3">
                    {visibleInputs.map((input) => {
                        const evaluatedDefault = evaluateDefaultValue(
                            input,
                            toProductKeywordOptions(input.options),
                            merged
                        )
                        return (
                            <DynamicField
                                key={input.keyword}
                                field={input}
                                value={
                                    inputValues[input.keyword] ??
                                    evaluatedDefault ??
                                    ''
                                }
                                options={input.options}
                                onChange={(val) =>
                                    onInputChange(input.keyword, val)
                                }
                            />
                        )
                    })}
                </div>
            )}
        </div>
    )
}
