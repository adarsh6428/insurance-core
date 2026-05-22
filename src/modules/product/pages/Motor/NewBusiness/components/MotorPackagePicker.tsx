/**
 * Motor Package Picker
 * 3 pre-configured coverage packages with real API prices (Basic / Recommended / Premium)
 * For TP-only coverage: renders a single Third Party card
 */
import { Check, Star } from 'lucide-react'
import React, { useEffect, useState } from 'react'

import { formatCurrencyByCode } from '@/constants/currency'

import { MOTOR_PACKAGE_PRESETS } from '../config/motorConfig'
import { motorQuotationService } from '../../services/motorQuotationService'
import { MOTOR_COVERAGE_TYPES } from '../../constants/motor'
import type {
    IMotorFormData,
    IMotorPackagePricing,
    MotorPackageId,
} from '../../types/motor.types'

const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)

interface IMotorPackagePickerProps {
    formData: IMotorFormData
    selectedPackage: MotorPackageId | null
    onPackageSelect: (
        packageId: MotorPackageId,
        idvValue: number,
        ncbRate: number,
        addOnCodes: string[]
    ) => void
    onProceedImmediate?: () => void
}

const PACKAGE_ORDER: MotorPackageId[] = ['BASIC', 'RECOMMENDED', 'PREMIUM']

const PriceSkeleton: React.FC = () => (
    <div className="animate-pulse">
        <div className="h-8 w-28 bg-gray-200 dark:bg-slate-700 rounded mx-auto mb-1" />
        <div className="h-4 w-16 bg-gray-200 dark:bg-slate-700 rounded mx-auto" />
    </div>
)

const MotorPackagePicker: React.FC<IMotorPackagePickerProps> = ({
    formData,
    selectedPackage,
    onPackageSelect,
    onProceedImmediate,
}) => {
    const [pricings, setPricings] = useState<
        Partial<Record<MotorPackageId, IMotorPackagePricing>>
    >({})

    const isTP = formData.coverageType === MOTOR_COVERAGE_TYPES.LIABILITY
    const recommendedIDV = formData.idvConfig.recommendedIDV
    const quotationId = formData.quotationId

    useEffect(() => {
        if (!quotationId || !recommendedIDV) return

        const calcPackage = async (packageId: MotorPackageId) => {
            const preset = MOTOR_PACKAGE_PRESETS[packageId]
            const idvValue = Math.round(recommendedIDV * preset.idvMultiplier)

            setPricings((prev) => ({
                ...prev,
                [packageId]: {
                    packageId,
                    totalPremium: null,
                    isLoading: true,
                    error: null,
                },
            }))

            try {
                const result = await motorQuotationService.validateAndCalculate(
                    {
                        quotationid: quotationId,
                        formData: {
                            ...formData,
                            idvConfig: {
                                ...formData.idvConfig,
                                selectedIDV: idvValue,
                            },
                            ncbConfig: {
                                ncbRate: preset.ncbRate,
                                hasClaimedLastYear: false,
                            },
                            selectedAddOns: preset.addOnCodes,
                        },
                    }
                )
                setPricings((prev) => ({
                    ...prev,
                    [packageId]: {
                        packageId,
                        totalPremium: result.totalPremium,
                        isLoading: false,
                        error: null,
                    },
                }))
            } catch {
                setPricings((prev) => ({
                    ...prev,
                    [packageId]: {
                        packageId,
                        totalPremium: null,
                        isLoading: false,
                        error: 'Unavailable',
                    },
                }))
            }
        }

        PACKAGE_ORDER.forEach((id) => {
            void calcPackage(id)
        })
        // Run on mount and when quotationId / recommendedIDV change
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [quotationId, recommendedIDV])

    const handleSelect = (packageId: MotorPackageId) => {
        const preset = MOTOR_PACKAGE_PRESETS[packageId]
        const idvValue = recommendedIDV
            ? Math.round(recommendedIDV * preset.idvMultiplier)
            : formData.idvConfig.selectedIDV
        onPackageSelect(packageId, idvValue, preset.ncbRate, preset.addOnCodes)
    }

    // ─── TP-only: single card ──────────────────────────────────────────────────
    if (isTP) {
        return (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-5">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">
                    Your Coverage
                </h3>
                <div
                    className="border-2 border-primary-500 bg-primary-50 dark:bg-primary-900/10
                               rounded-xl p-5 text-center space-y-4 max-w-xs mx-auto"
                >
                    <div>
                        <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
                            Third Party Only
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                            Mandatory statutory cover
                        </p>
                    </div>
                    <div className="space-y-1.5 text-sm text-left">
                        {[
                            'Third Party Liability',
                            'Personal Accident Cover',
                            'Govt. mandated minimum',
                        ].map((h) => (
                            <div key={h} className="flex items-center gap-2">
                                <Check className="w-4 h-4 text-green-500 shrink-0" />
                                <span className="text-gray-700 dark:text-gray-300">
                                    {h}
                                </span>
                            </div>
                        ))}
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            handleSelect('BASIC')
                            onProceedImmediate?.()
                        }}
                        className="w-full py-2.5 rounded-lg bg-primary-600 hover:bg-primary-700
                                   dark:bg-primary-500 dark:hover:bg-primary-600
                                   text-white font-semibold text-sm transition-colors"
                    >
                        Continue →
                    </button>
                </div>
            </div>
        )
    }

    // ─── Comprehensive/SAOD: 3 package cards ──────────────────────────────────
    return (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-5">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">
                Choose a Plan
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {PACKAGE_ORDER.map((packageId) => {
                    const preset = MOTOR_PACKAGE_PRESETS[packageId]
                    const pricing = pricings[packageId]
                    const isSelected = selectedPackage === packageId

                    return (
                        <div
                            key={packageId}
                            className={`relative rounded-xl border-2 p-4 transition-all cursor-pointer
                                ${
                                    isSelected
                                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/10'
                                        : preset.highlighted
                                          ? 'border-primary-300 dark:border-primary-700 hover:border-primary-400'
                                          : 'border-gray-200 dark:border-slate-700 hover:border-primary-300 dark:hover:border-primary-700'
                                }`}
                            onClick={() => handleSelect(packageId)}
                        >
                            {/* Selected checkmark */}
                            {isSelected && (
                                <div className="absolute top-3 right-3">
                                    <div className="w-5 h-5 rounded-full bg-primary-500 flex items-center justify-center">
                                        <Check className="w-3 h-3 text-white" />
                                    </div>
                                </div>
                            )}

                            {/* Badge */}
                            {preset.badge && (
                                <div className="flex items-center gap-1 mb-2">
                                    <span
                                        className="inline-flex items-center gap-1 text-xs font-semibold
                                                   bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400
                                                   px-2 py-0.5 rounded-full"
                                    >
                                        <Star className="w-3 h-3" />
                                        {preset.badge}
                                    </span>
                                </div>
                            )}

                            {/* Title */}
                            <p className="font-bold text-gray-900 dark:text-gray-100 text-sm">
                                {preset.label}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 mb-3">
                                {preset.tagline}
                            </p>

                            {/* Price */}
                            <div className="text-center py-2 mb-3">
                                {!quotationId ? (
                                    <p className="text-xl font-bold text-gray-400 dark:text-gray-500">
                                        —
                                    </p>
                                ) : pricing?.isLoading ? (
                                    <PriceSkeleton />
                                ) : pricing?.totalPremium != null ? (
                                    <>
                                        <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                            {fmt(pricing.totalPremium)}
                                        </p>
                                        <p className="text-xs text-gray-400 dark:text-gray-500">
                                            /yr
                                        </p>
                                    </>
                                ) : (
                                    <p className="text-sm text-gray-400 dark:text-gray-500">
                                        {pricing?.error ?? '—'}
                                    </p>
                                )}
                            </div>

                            {/* Highlights */}
                            <div className="space-y-1.5 mb-4">
                                {preset.highlights.map((h) => (
                                    <div
                                        key={h}
                                        className="flex items-start gap-2"
                                    >
                                        <Check className="w-3.5 h-3.5 text-green-500 shrink-0 mt-0.5" />
                                        <span className="text-xs text-gray-600 dark:text-gray-400">
                                            {h}
                                        </span>
                                    </div>
                                ))}
                            </div>

                            {/* Action button */}
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation()
                                    handleSelect(packageId)
                                }}
                                className={`w-full py-2 rounded-lg text-sm font-semibold transition-colors
                                    ${
                                        isSelected
                                            ? 'bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 text-white'
                                            : 'border border-primary-400 dark:border-primary-600 text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/10'
                                    }`}
                            >
                                {isSelected ? '✓ Selected' : 'Select This Plan'}
                            </button>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

export { MotorPackagePicker }
