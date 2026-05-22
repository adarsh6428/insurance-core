/**
 * Wizard Bottom Bar
 * Sticky premium bar that progressively reveals throughout the wizard.
 * Step 1: segment + coverage type chip + Continue
 * Step 2+: reg no + total premium + expandable breakdown + Continue
 */
import { CheckCircle, ChevronDown, ChevronUp, Loader2 } from 'lucide-react'
import React, { useMemo, useState } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatCurrencyByCode } from '@/constants/currency'

import { MOTOR_WIZARD_STEPS } from '../../constants/motor'
import type {
    IMotorFormData,
    IMotorPremiumBreakdown,
} from '../../types/motor.types'

const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)

interface IWizardBottomBarProps {
    formData: IMotorFormData
    currentStep: string
    premiumBreakdown: IMotorPremiumBreakdown | null
    isCalculating: boolean
    onContinue: () => void
    canContinue: boolean
    continueLabel?: string
}

const WizardBottomBar: React.FC<IWizardBottomBarProps> = ({
    formData,
    currentStep,
    premiumBreakdown,
    isCalculating,
    onContinue,
    canContinue,
    continueLabel,
}) => {
    const { t } = useTranslation()
    const [expanded, setExpanded] = useState(false)

    const { addOnTotal, addOnCount } = useMemo(
        () => ({
            addOnTotal:
                premiumBreakdown?.addOnPremiums.reduce(
                    (s, a) => s + a.amount,
                    0
                ) ?? 0,
            addOnCount: premiumBreakdown?.addOnPremiums.length ?? 0,
        }),
        [premiumBreakdown?.addOnPremiums]
    )

    const isVehicleStep = currentStep === MOTOR_WIZARD_STEPS.VEHICLE

    const label = continueLabel ?? t('common.continue', 'Continue')

    return (
        <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-[0_-4px_16px_rgba(0,0,0,0.08)]">
            {/* Expanded breakdown panel */}
            {expanded && premiumBreakdown && (
                <div className="border-b border-gray-100 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/60">
                    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 text-sm space-y-3">
                        {/* Own Damage block */}
                        {premiumBreakdown.odPremium > 0 && (
                            <div>
                                <div className="flex justify-between py-0.5">
                                    <span className="font-medium text-gray-700 dark:text-gray-300">
                                        Own Damage (OD)
                                    </span>
                                    <span className="font-medium tabular-nums text-gray-900 dark:text-gray-100">
                                        {fmt(premiumBreakdown.odPremium)}
                                    </span>
                                </div>
                                {addOnCount > 0 && (
                                    <p className="text-xs text-gray-400 dark:text-gray-500">
                                        incl. {fmt(addOnTotal)} add-ons (
                                        {addOnCount})
                                    </p>
                                )}
                                {premiumBreakdown.ncbDiscount > 0 && (
                                    <div className="flex items-center gap-1 mt-0.5">
                                        <CheckCircle className="w-3 h-3 text-green-500" />
                                        <span className="text-xs text-green-600 dark:text-green-400">
                                            NCB saved −
                                            {fmt(premiumBreakdown.ncbDiscount)}
                                        </span>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Third Party row */}
                        {premiumBreakdown.tpPremium > 0 && (
                            <div className="flex justify-between py-0.5">
                                <span className="text-gray-600 dark:text-gray-400">
                                    Third Party (TP)
                                </span>
                                <span className="font-medium tabular-nums text-gray-900 dark:text-gray-100">
                                    {fmt(premiumBreakdown.tpPremium)}
                                </span>
                            </div>
                        )}

                        {/* Divider */}
                        <div className="border-t border-gray-200 dark:border-slate-700" />

                        {/* Net + GST */}
                        <div className="space-y-0.5">
                            <div className="flex justify-between py-0.5">
                                <span className="text-gray-500 dark:text-gray-400">
                                    Net Premium (before tax)
                                </span>
                                <span className="tabular-nums text-gray-700 dark:text-gray-300">
                                    {fmt(premiumBreakdown.netPremium)}
                                </span>
                            </div>
                            <div className="flex justify-between py-0.5">
                                <span className="text-gray-500 dark:text-gray-400">
                                    GST (18%)
                                </span>
                                <span className="tabular-nums text-gray-700 dark:text-gray-300">
                                    {fmt(premiumBreakdown.gst)}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Total band */}
                    <div className="border-t-2 border-primary-200 dark:border-primary-700 bg-primary-50 dark:bg-primary-900/20 px-4 sm:px-6 py-2.5">
                        <div className="max-w-5xl mx-auto flex items-center justify-between">
                            <span className="text-sm font-semibold text-primary-700 dark:text-primary-300">
                                Total Payable
                            </span>
                            <span className="text-lg font-bold tabular-nums text-primary-700 dark:text-primary-300">
                                {fmt(premiumBreakdown.totalPremium)} /yr
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {/* Main bar */}
            <div className="px-4 sm:px-6 py-3">
                <div className="max-w-5xl mx-auto flex items-center gap-4">
                    {/* Left: info section */}
                    <div className="flex-1 min-w-0">
                        {isVehicleStep ? (
                            <div className="flex items-center gap-3 flex-wrap">
                                {formData.sublob && (
                                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
                                        {formData.sublob}
                                    </span>
                                )}
                                {formData.coverageType && (
                                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300">
                                        {formData.coverageType}
                                    </span>
                                )}
                                {!formData.sublob && !formData.coverageType && (
                                    <span className="text-sm text-gray-400 dark:text-gray-500">
                                        {t(
                                            'motor.vehicle.selectToContinue',
                                            'Select vehicle type and coverage to continue'
                                        )}
                                    </span>
                                )}
                            </div>
                        ) : (
                            <div className="flex items-center gap-3">
                                {formData.vehicleData.registrationNumber && (
                                    <span className="text-sm font-mono font-semibold text-gray-700 dark:text-gray-300 uppercase">
                                        {
                                            formData.vehicleData
                                                .registrationNumber
                                        }
                                    </span>
                                )}
                                {isCalculating ? (
                                    <div className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>
                                            {t(
                                                'motor.customise.calculating',
                                                'Calculating...'
                                            )}
                                        </span>
                                    </div>
                                ) : premiumBreakdown ? (
                                    <button
                                        type="button"
                                        onClick={() => setExpanded((v) => !v)}
                                        className="flex items-center gap-1 text-sm font-bold text-primary-700 dark:text-primary-300 hover:text-primary-800 dark:hover:text-primary-200"
                                    >
                                        <span>
                                            {fmt(premiumBreakdown.totalPremium)}
                                            /yr
                                        </span>
                                        {expanded ? (
                                            <ChevronDown className="w-4 h-4" />
                                        ) : (
                                            <ChevronUp className="w-4 h-4" />
                                        )}
                                    </button>
                                ) : (
                                    <span className="text-sm text-gray-400 dark:text-gray-500">
                                        {t(
                                            'motor.customise.selectPlan',
                                            'Select a plan to see premium'
                                        )}
                                    </span>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Right: Continue button */}
                    <button
                        type="button"
                        onClick={onContinue}
                        disabled={!canContinue}
                        className="shrink-0 px-6 py-2.5 rounded-xl
                                   bg-primary-600 hover:bg-primary-700
                                   dark:bg-primary-500 dark:hover:bg-primary-600
                                   text-white font-semibold text-sm
                                   transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {label}
                    </button>
                </div>
            </div>
        </div>
    )
}

export { WizardBottomBar }
