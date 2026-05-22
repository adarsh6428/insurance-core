/**
 * Previous Policy Step — Renewal Wizard Step 2
 * Captures previous policy details: number, insurer, expiry, NCB %, claim history, previous IDV.
 */
import React, { useEffect } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { useTranslation } from '@/context/LanguageContext'
import {
    RHFTextInput,
    RHFDateInput,
    RHFNumberInput,
    RHFCheckbox,
    RHFDropdown,
} from '@/components/ui/form-inputs/rhf'

import { MOTOR_NCB_RATES, MOTOR_COVERAGE_TYPES } from '../../constants/motor'
import type { IMotorRenewalData } from '../../types/motor.types'
import {
    previousPolicySchema,
    type PreviousPolicyFormData,
} from '../schemas/previousPolicy.schema'

const PREVIOUS_POLICY_TYPE_OPTIONS = [
    { value: MOTOR_COVERAGE_TYPES.PACKAGE, label: 'Comprehensive (Package)' },
    { value: MOTOR_COVERAGE_TYPES.BUNDLED, label: 'Bundled' },
    { value: MOTOR_COVERAGE_TYPES.LIABILITY, label: 'Third Party Only' },
    { value: MOTOR_COVERAGE_TYPES.STANDALONE_OD, label: 'Standalone OD' },
]

interface IPreviousPolicyStepProps {
    renewalData: IMotorRenewalData
    onRenewalDataChange: (data: Partial<IMotorRenewalData>) => void
    onNext: () => void
    onPrev: () => void
}

const DEFAULT_VALUES: PreviousPolicyFormData = {
    previousPolicyNumber: '',
    previousInsurerName: '',
    previousPolicyExpiry: '',
    previousPolicyStartDate: '',
    previousYearIDV: 0,
    previousPolicyNCB: 0,
    hasClaimedLastYear: false,
    previousPolicyType: '',
}

const PreviousPolicyStep: React.FC<IPreviousPolicyStepProps> = ({
    renewalData,
    onRenewalDataChange,
    onNext,
    onPrev,
}) => {
    const { t } = useTranslation()

    const form = useForm<PreviousPolicyFormData>({
        resolver: zodResolver(previousPolicySchema),
        defaultValues: DEFAULT_VALUES,
    })

    const hasClaimedLastYear = form.watch('hasClaimedLastYear')
    const selectedNCB = form.watch('previousPolicyNCB')

    // Sync from parent renewalData when pre-filled (on mount / when data arrives)
    useEffect(() => {
        form.reset({
            previousPolicyNumber: renewalData.previousPolicyNumber ?? '',
            previousInsurerName: renewalData.previousInsurerName ?? '',
            previousPolicyExpiry: renewalData.previousPolicyExpiry ?? '',
            previousPolicyStartDate: renewalData.previousPolicyStartDate ?? '',
            previousYearIDV: renewalData.previousYearIDV ?? 0,
            previousPolicyNCB: renewalData.previousPolicyNCB ?? 0,
            hasClaimedLastYear: renewalData.hasClaimedLastYear ?? false,
            previousPolicyType: renewalData.previousPolicyType ?? '',
        })
        // Only sync on mount / when the key identity fields change
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        renewalData.previousPolicyNumber,
        renewalData.previousInsurerName,
        renewalData.previousPolicyExpiry,
    ])

    // Reset NCB to 0 when claimed
    useEffect(() => {
        if (hasClaimedLastYear) {
            form.setValue('previousPolicyNCB', 0)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [hasClaimedLastYear])

    const handleNcbSelect = (rate: number) => {
        if (hasClaimedLastYear) return
        form.setValue('previousPolicyNCB', rate, { shouldValidate: true })
    }

    const onValid = (data: PreviousPolicyFormData) => {
        onRenewalDataChange({
            previousPolicyNumber: data.previousPolicyNumber,
            previousInsurerName: data.previousInsurerName,
            previousPolicyExpiry: data.previousPolicyExpiry,
            previousPolicyStartDate: data.previousPolicyStartDate,
            previousYearIDV: data.previousYearIDV,
            previousPolicyNCB: data.previousPolicyNCB,
            hasClaimedLastYear: data.hasClaimedLastYear,
            previousPolicyType: data.previousPolicyType,
        })
        onNext()
    }

    return (
        <div className="max-w-2xl mx-auto space-y-6 pb-8">
            <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                    {t(
                        'motor.renewal.previousPolicyTitle',
                        'Previous Policy Details'
                    )}
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    {t(
                        'motor.renewal.previousPolicySubtitle',
                        'We need your previous policy details to calculate NCB and accurate premium.'
                    )}
                </p>
            </div>

            <FormProvider {...form}>
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-5 space-y-4">
                    <RHFTextInput
                        name="previousPolicyNumber"
                        label={t(
                            'motor.vehicle.previousPolicyNumber',
                            'Previous Policy Number'
                        )}
                    />

                    <RHFTextInput
                        name="previousInsurerName"
                        label={t(
                            'motor.vehicle.previousInsurer',
                            'Previous Insurer'
                        )}
                        required
                    />

                    <RHFDateInput
                        name="previousPolicyExpiry"
                        label={t(
                            'motor.vehicle.policyExpiry',
                            'Policy Expiry Date'
                        )}
                        storeAsString
                        required
                    />

                    <RHFDateInput
                        name="previousPolicyStartDate"
                        label={t(
                            'motor.vehicle.previousPolicyStartDate',
                            'Previous Policy Start Date'
                        )}
                        storeAsString
                        required
                    />

                    <RHFDropdown
                        name="previousPolicyType"
                        label={t(
                            'motor.vehicle.previousPolicyType',
                            'Previous Policy Type'
                        )}
                        options={PREVIOUS_POLICY_TYPE_OPTIONS}
                        required
                    />

                    <RHFNumberInput
                        name="previousYearIDV"
                        label={t(
                            'motor.vehicle.previousYearIDV',
                            'Previous Year IDV (₹)'
                        )}
                        required
                        min={0}
                    />

                    {/* NCB Rate — custom button group */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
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
                                    disabled={hasClaimedLastYear}
                                    onClick={() => handleNcbSelect(rate)}
                                    className={`
                                        px-4 py-2 rounded-lg text-sm font-medium border transition-colors disabled:opacity-40
                                        ${
                                            selectedNCB === rate
                                                ? 'bg-primary-600 border-primary-600 text-white'
                                                : 'border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-300 hover:border-primary-400'
                                        }
                                    `}
                                >
                                    {rate}%
                                </button>
                            ))}
                        </div>
                    </div>

                    <RHFCheckbox
                        name="hasClaimedLastYear"
                        label={t(
                            'motor.vehicle.claimedLastYear',
                            'I made a claim in the last policy year'
                        )}
                    />

                    {hasClaimedLastYear && (
                        <p className="text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/10 rounded-lg px-3 py-2">
                            {t(
                                'motor.renewal.claimNote',
                                'NCB has been reset to 0% due to claim in previous year.'
                            )}
                        </p>
                    )}
                </div>
            </FormProvider>

            {/* Navigation */}
            <div className="flex items-center justify-between">
                <button
                    type="button"
                    onClick={onPrev}
                    className="px-6 py-2.5 rounded-xl border border-gray-300 dark:border-slate-600
                               text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700
                               font-medium text-sm transition-colors"
                >
                    {t('common.back', 'Back')}
                </button>
                <button
                    type="button"
                    onClick={form.handleSubmit(onValid)}
                    disabled={!form.formState.isValid}
                    className="px-8 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700
                               dark:bg-primary-500 dark:hover:bg-primary-600
                               text-white font-semibold text-sm transition-colors disabled:opacity-50"
                >
                    {t(
                        'motor.renewal.continueCustomise',
                        'Continue to Customise'
                    )}
                </button>
            </div>
        </div>
    )
}

export { PreviousPolicyStep }
