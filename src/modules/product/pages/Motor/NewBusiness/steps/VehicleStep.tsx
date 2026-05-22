/**
 * Vehicle Step (Step 1)
 * RC hero search + Segment picker + Coverage type picker + Renewal toggle with Previous Policy section
 */
import { RefreshCw } from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'

import { CoverageTypePicker } from '../components/CoverageTypePicker'
import { VehicleSearchCard } from '../components/VehicleSearchCard'
import { MOTOR_NCB_RATES } from '../../constants/motor'
import type {
    IMotorFormData,
    IMotorCoverageOption,
    IMotorRenewalData,
    MotorCoverageType,
} from '../../types/motor.types'

interface IVehicleStepProps {
    formData: IMotorFormData
    onProductChange: (productId: number, lob: string, sublob: string) => void
    onCoverageTypeChange: (coverageType: MotorCoverageType) => void
    onVehicleDataChange: (data: Partial<IMotorFormData['vehicleData']>) => void
    onRenewalDataChange: (data: Partial<IMotorRenewalData>) => void
    onNext: () => void
    canGoNext: boolean
    coverageOptions: IMotorCoverageOption[]
    isProductLoading: boolean
}

const INPUT_CLS =
    'w-full px-3 py-2.5 rounded-lg border border-gray-300 dark:border-slate-600 ' +
    'bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 ' +
    'text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent'

const VehicleStep: React.FC<IVehicleStepProps> = ({
    formData,
    onProductChange,
    onCoverageTypeChange,
    onVehicleDataChange,
    onRenewalDataChange,
    onNext,
    canGoNext,
    coverageOptions,
    isProductLoading,
}) => {
    const { t } = useTranslation()

    const isRenewal = formData.vehicleData.isRenewal ?? false
    const renewalData = formData.renewalData

    const handleNcbRateSelect = (rate: number) => {
        onRenewalDataChange({ previousPolicyNCB: rate })
        if (rate > 0) {
            onRenewalDataChange({ hasClaimedLastYear: false })
        }
    }

    const handleClaimToggle = (claimed: boolean) => {
        onRenewalDataChange({
            hasClaimedLastYear: claimed,
            previousPolicyNCB: claimed
                ? 0
                : (renewalData?.previousPolicyNCB ?? 0),
        })
    }

    return (
        <div className="space-y-6 pb-6">
            {/* Section 1: Renewal Toggle */}
            <div
                className={`rounded-xl border p-4 transition-colors ${
                    isRenewal
                        ? 'bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800'
                        : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700'
                }`}
            >
                <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div
                            className={`p-2 rounded-lg ${isRenewal ? 'bg-amber-100 dark:bg-amber-900/30' : 'bg-gray-100 dark:bg-slate-700'}`}
                        >
                            <RefreshCw
                                className={`w-4 h-4 ${isRenewal ? 'text-amber-600 dark:text-amber-400' : 'text-gray-500 dark:text-gray-400'}`}
                            />
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                                {t(
                                    'motor.vehicle.isRenewalQuestion',
                                    'Is this a renewal policy?'
                                )}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                {isRenewal
                                    ? t(
                                          'motor.vehicle.renewalActive',
                                          'Fill in previous policy details below'
                                      )
                                    : t(
                                          'motor.vehicle.renewalHint',
                                          'Toggle on if renewing an existing policy'
                                      )}
                            </p>
                        </div>
                    </div>

                    {/* Toggle switch */}
                    <button
                        type="button"
                        role="switch"
                        aria-checked={isRenewal}
                        onClick={() =>
                            onVehicleDataChange({ isRenewal: !isRenewal })
                        }
                        className={`
                            relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full
                            border-2 border-transparent transition-colors duration-200
                            focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-1
                            ${isRenewal ? 'bg-amber-500' : 'bg-gray-200 dark:bg-slate-600'}
                        `}
                    >
                        <span
                            className={`
                                pointer-events-none inline-block h-5 w-5 rounded-full bg-white
                                shadow transition-transform duration-200
                                ${isRenewal ? 'translate-x-5' : 'translate-x-0'}
                            `}
                        />
                    </button>
                </div>

                {/* Previous Policy Details — animated expand */}
                {isRenewal && (
                    <div className="mt-4 pt-4 border-t border-amber-200 dark:border-amber-800 space-y-4">
                        <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                            {t(
                                'motor.vehicle.previousPolicyDetails',
                                'Previous Policy Details'
                            )}
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {/* Previous Policy Number */}
                            <div>
                                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                    {t(
                                        'motor.vehicle.previousPolicyNumber',
                                        'Previous Policy Number'
                                    )}
                                </label>
                                <input
                                    type="text"
                                    value={
                                        renewalData?.previousPolicyNumber ?? ''
                                    }
                                    onChange={(e) =>
                                        onRenewalDataChange({
                                            previousPolicyNumber:
                                                e.target.value,
                                        })
                                    }
                                    placeholder="e.g. INS/MOTO/2023/001234"
                                    className={INPUT_CLS}
                                />
                            </div>

                            {/* Previous Insurer */}
                            <div>
                                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                    {t(
                                        'motor.vehicle.previousInsurer',
                                        'Previous Insurer'
                                    )}{' '}
                                    *
                                </label>
                                <input
                                    type="text"
                                    value={
                                        renewalData?.previousInsurerName ?? ''
                                    }
                                    onChange={(e) =>
                                        onRenewalDataChange({
                                            previousInsurerName: e.target.value,
                                        })
                                    }
                                    placeholder="e.g. ICICI Lombard"
                                    className={INPUT_CLS}
                                />
                            </div>

                            {/* Policy Expiry */}
                            <div>
                                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                    {t(
                                        'motor.vehicle.policyExpiry',
                                        'Policy Expiry Date'
                                    )}
                                </label>
                                <input
                                    type="date"
                                    value={
                                        renewalData?.previousPolicyExpiry ?? ''
                                    }
                                    onChange={(e) =>
                                        onRenewalDataChange({
                                            previousPolicyExpiry:
                                                e.target.value,
                                        })
                                    }
                                    max={new Date().toISOString().slice(0, 10)}
                                    className={INPUT_CLS}
                                />
                            </div>

                            {/* Previous Year IDV */}
                            <div>
                                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                    {t(
                                        'motor.vehicle.previousYearIDV',
                                        'Previous Year IDV (₹)'
                                    )}{' '}
                                    *
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    value={renewalData?.previousYearIDV ?? ''}
                                    onChange={(e) =>
                                        onRenewalDataChange({
                                            previousYearIDV: Number(
                                                e.target.value
                                            ),
                                        })
                                    }
                                    placeholder="e.g. 450000"
                                    className={INPUT_CLS}
                                />
                            </div>
                        </div>

                        {/* NCB Rate */}
                        <div>
                            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
                                {t(
                                    'motor.vehicle.previousNCB',
                                    'No Claim Bonus (%)'
                                )}
                            </label>
                            <div className="flex flex-wrap gap-2">
                                {MOTOR_NCB_RATES.map((rate) => (
                                    <button
                                        key={rate}
                                        type="button"
                                        onClick={() =>
                                            handleNcbRateSelect(rate)
                                        }
                                        className={`
                                            px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors
                                            ${
                                                (renewalData?.previousPolicyNCB ??
                                                    0) === rate
                                                    ? 'bg-amber-500 border-amber-500 text-white'
                                                    : 'border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-300 hover:border-amber-400'
                                            }
                                        `}
                                    >
                                        {rate}%
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Claim in last year */}
                        <label className="flex items-center gap-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={
                                    renewalData?.hasClaimedLastYear ?? false
                                }
                                onChange={(e) =>
                                    handleClaimToggle(e.target.checked)
                                }
                                className="w-4 h-4 rounded border-gray-300 text-amber-500 focus:ring-amber-500"
                            />
                            <span className="text-sm text-gray-700 dark:text-gray-300">
                                {t(
                                    'motor.vehicle.claimedLastYear',
                                    'I made a claim in the last policy year'
                                )}
                            </span>
                        </label>
                    </div>
                )}
            </div>

            {/* Section 2: RC Hero Search */}
            <VehicleSearchCard
                vehicleData={formData.vehicleData}
                lob={formData.lob ?? ''}
                sublob={formData.sublob ?? ''}
                onVehicleFound={onVehicleDataChange}
            />

            {/* Section 3: Registration Date */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    {t('motor.vehicle.registrationDate', 'Registration Date')}
                </label>
                <input
                    type="date"
                    value={formData.vehicleData.registrationDate ?? ''}
                    onChange={(e) =>
                        onVehicleDataChange({
                            registrationDate: e.target.value,
                        })
                    }
                    className={INPUT_CLS}
                />
            </div>

            {/* Section 5: Coverage Type Picker */}
            {formData.productId && (
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-4">
                    <CoverageTypePicker
                        selected={formData.coverageType}
                        onChange={onCoverageTypeChange}
                        options={coverageOptions}
                        isLoading={
                            isProductLoading && coverageOptions.length === 0
                        }
                    />
                </div>
            )}

            <div className="flex justify-end">
                <button
                    type="button"
                    onClick={onNext}
                    disabled={!canGoNext}
                    className="px-8 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 text-white font-semibold text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {t('motor.vehicle.next', 'Customise Plan')}
                </button>
            </div>
        </div>
    )
}

export { VehicleStep }
