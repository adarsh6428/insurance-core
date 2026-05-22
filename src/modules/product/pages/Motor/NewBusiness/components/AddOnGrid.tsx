/**
 * Add-On Grid
 * Responsive grid of motor add-on cards with toggle switches and price impact
 */
import { Shield, Star } from 'lucide-react'
import React, { useMemo, useState } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatCurrencyByCode } from '@/constants/currency'
import { AccordionItem } from '@/components/ui/Accordion'

import type { IMotorAddOn } from '../../types/motor.types'

const DEFAULT_SHOWN = 6

const formatPremiumImpact = (amount: number) => {
    if (amount === 0) return 'Included'
    return `+${formatCurrencyByCode(amount, 'INR', true, 0)}/yr`
}

interface IAddOnGridProps {
    addOns: IMotorAddOn[]
    selectedAddOns: string[]
    onToggle: (addOnCode: string) => void
}

const AddOnGrid: React.FC<IAddOnGridProps> = ({
    addOns,
    selectedAddOns,
    onToggle,
}) => {
    const { t } = useTranslation()
    const [showAll, setShowAll] = useState(false)

    const primaryAddOns = useMemo(
        () => addOns.slice(0, DEFAULT_SHOWN),
        [addOns]
    )
    const extraAddOns = useMemo(() => addOns.slice(DEFAULT_SHOWN), [addOns])

    if (addOns.length === 0) {
        return (
            <div className="text-sm text-gray-400 dark:text-gray-500 italic">
                {t(
                    'motor.addons.empty',
                    'No add-ons available for selected coverage'
                )}
            </div>
        )
    }

    return (
        <div className="space-y-4">
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {t('motor.addons.title', 'Add-On Covers')}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {primaryAddOns.map((addOn) => {
                    const isSelected = selectedAddOns.includes(addOn.addOnCode)

                    return (
                        <div
                            key={addOn.addOnCode}
                            className={`
                                relative p-4 rounded-xl border-2 transition-all
                                ${
                                    isSelected
                                        ? 'border-primary-400 bg-primary-50 dark:bg-primary-900/15 dark:border-primary-500'
                                        : 'border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800'
                                }
                            `}
                        >
                            {/* Recommended badge */}
                            {addOn.isRecommended && (
                                <span
                                    className="absolute -top-2 left-3 inline-flex items-center gap-0.5
                                                 px-2 py-0.5 bg-amber-500 text-white text-xs font-bold rounded-full"
                                >
                                    <Star className="w-2.5 h-2.5" />
                                    {t(
                                        'motor.addons.recommended',
                                        'Recommended'
                                    )}
                                </span>
                            )}

                            <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-2.5 flex-1 min-w-0">
                                    {/* Icon */}
                                    <Shield
                                        className={`w-5 h-5 mt-0.5 shrink-0 ${
                                            isSelected
                                                ? 'text-primary-500 dark:text-primary-400'
                                                : 'text-gray-400 dark:text-gray-500'
                                        }`}
                                    />

                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 leading-tight">
                                            {addOn.addOnName}
                                        </p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">
                                            {addOn.description}
                                        </p>
                                        <p
                                            className={`text-xs font-semibold mt-1.5 ${
                                                addOn.premiumImpact === 0
                                                    ? 'text-green-600 dark:text-green-400'
                                                    : 'text-gray-700 dark:text-gray-300'
                                            }`}
                                        >
                                            {formatPremiumImpact(
                                                addOn.premiumImpact
                                            )}
                                        </p>
                                    </div>
                                </div>

                                {/* Toggle switch */}
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={isSelected}
                                    onClick={() => onToggle(addOn.addOnCode)}
                                    className={`
                                        relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full
                                        border-2 border-transparent transition-colors duration-200
                                        focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-1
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
                            </div>
                        </div>
                    )
                })}
            </div>

            {/* Extra add-ons accordion */}
            {extraAddOns.length > 0 && (
                <AccordionItem
                    id="extra-addons"
                    isOpen={showAll}
                    onToggle={() => setShowAll((v) => !v)}
                    header={
                        <span className="text-sm text-primary-600 dark:text-primary-400 font-medium">
                            {showAll
                                ? t(
                                      'motor.addons.showLess',
                                      'Show fewer add-ons'
                                  )
                                : t(
                                      'motor.addons.showAll',
                                      `Show all ${addOns.length} add-ons`
                                  )}
                        </span>
                    }
                >
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-3">
                        {extraAddOns.map((addOn) => {
                            const isSelected = selectedAddOns.includes(
                                addOn.addOnCode
                            )
                            return (
                                <div
                                    key={addOn.addOnCode}
                                    className={`
                                        relative p-4 rounded-xl border-2 transition-all
                                        ${
                                            isSelected
                                                ? 'border-primary-400 bg-primary-50 dark:bg-primary-900/15 dark:border-primary-500'
                                                : 'border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800'
                                        }
                                    `}
                                >
                                    {addOn.isRecommended && (
                                        <span
                                            className="absolute -top-2 left-3 inline-flex items-center gap-0.5
                                                         px-2 py-0.5 bg-amber-500 text-white text-xs font-bold rounded-full"
                                        >
                                            <Star className="w-2.5 h-2.5" />
                                            {t(
                                                'motor.addons.recommended',
                                                'Recommended'
                                            )}
                                        </span>
                                    )}
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex items-start gap-2.5 flex-1 min-w-0">
                                            <Shield
                                                className={`w-5 h-5 mt-0.5 shrink-0 ${isSelected ? 'text-primary-500 dark:text-primary-400' : 'text-gray-400 dark:text-gray-500'}`}
                                            />
                                            <div className="min-w-0">
                                                <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 leading-tight">
                                                    {addOn.addOnName}
                                                </p>
                                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">
                                                    {addOn.description}
                                                </p>
                                                <p
                                                    className={`text-xs font-semibold mt-1.5 ${addOn.premiumImpact === 0 ? 'text-green-600 dark:text-green-400' : 'text-gray-700 dark:text-gray-300'}`}
                                                >
                                                    {formatPremiumImpact(
                                                        addOn.premiumImpact
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            role="switch"
                                            aria-checked={isSelected}
                                            onClick={() =>
                                                onToggle(addOn.addOnCode)
                                            }
                                            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 ${isSelected ? 'bg-primary-600 dark:bg-primary-500' : 'bg-gray-200 dark:bg-slate-600'}`}
                                        >
                                            <span
                                                className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow transition-transform duration-200 ${isSelected ? 'translate-x-4' : 'translate-x-0'}`}
                                            />
                                        </button>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </AccordionItem>
            )}
        </div>
    )
}

export { AddOnGrid }
