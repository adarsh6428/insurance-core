/**
 * Motor Customer Quote
 * Simplified 4-step customer wizard (Vehicle → Choose Plan → Your Details → Pay & Get Policy)
 * Mobile-first layout — no agent WizardHeader gradient
 */
import { Car } from 'lucide-react'
import React, { useCallback, useMemo } from 'react'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { overridable } from '@/lib/overridable'
import { useTranslation } from '@/context/LanguageContext'

import { motorCustomerWizardSteps } from '../NewBusiness/config/motorConfig'
import { useMotorWizardFlow } from '../NewBusiness/hooks/useMotorWizardFlow'
import { useMotorPremium } from '../NewBusiness/hooks/useMotorPremium'
import { useMotorProductData } from '../hooks/queries/useMotorQueries'
import { VehicleStep } from '../NewBusiness/steps/VehicleStep'
import { CustomiseStep } from '../NewBusiness/steps/CustomiseStep'
import { PaymentStep } from '../NewBusiness/steps/PaymentStep'
import { PolicyIssuedStep } from '../NewBusiness/steps/PolicyIssuedStep'
import { MOTOR_CUSTOMER_STEPS } from '../constants/motor'
import type {
    IMotorCoverageOption,
    IMotorFormData,
    MotorCoverageType,
    MotorSegment,
} from '../types/motor.types'

// ─── Customer Details Step (inline — 4-field simplified proposer form) ─────────

interface ICustomerDetailsStepProps {
    formData: IMotorFormData
    onProposerChange: (data: Partial<IMotorFormData['proposerData']>) => void
    onNext: () => void
    onPrev: () => void
}

const CUSTOMER_DETAIL_FIELDS: {
    field: keyof IMotorFormData['proposerData']
    label: string
    type: string
    placeholder: string
}[] = [
    {
        field: 'proposerName',
        label: 'Full Name',
        type: 'text',
        placeholder: 'Enter your full name',
    },
    {
        field: 'mobile',
        label: 'Mobile Number',
        type: 'tel',
        placeholder: '10-digit mobile number',
    },
    {
        field: 'email',
        label: 'Email Address',
        type: 'email',
        placeholder: 'your@email.com',
    },
    { field: 'dob', label: 'Date of Birth', type: 'date', placeholder: '' },
]

const CustomerDetailsStep: React.FC<ICustomerDetailsStepProps> = ({
    formData,
    onProposerChange,
    onNext,
    onPrev,
}) => {
    const { t } = useTranslation()

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                    {t('motor.customer.yourDetails', 'Your Details')}
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                    {t(
                        'motor.customer.yourDetailsSub',
                        'Just a few details to issue your policy'
                    )}
                </p>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {CUSTOMER_DETAIL_FIELDS.map(
                        ({ field, label, type, placeholder }) => (
                            <div key={field}>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    {label}
                                    <span className="text-red-500 ml-1">*</span>
                                </label>
                                <input
                                    type={type}
                                    value={
                                        (formData.proposerData[
                                            field
                                        ] as string) ?? ''
                                    }
                                    onChange={(e) =>
                                        onProposerChange({
                                            [field]: e.target.value,
                                        })
                                    }
                                    placeholder={placeholder}
                                    className="w-full px-3 py-2.5 rounded-lg
                                           border border-gray-300 dark:border-slate-600
                                           bg-white dark:bg-slate-800
                                           text-gray-900 dark:text-gray-100 text-sm
                                           focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                />
                            </div>
                        )
                    )}
                </div>
            </div>

            <div className="flex items-center justify-between">
                <button
                    type="button"
                    onClick={onPrev}
                    className="px-6 py-2.5 rounded-xl
                               border border-gray-300 dark:border-slate-600
                               text-gray-700 dark:text-gray-300
                               hover:bg-gray-50 dark:hover:bg-slate-700
                               font-medium text-sm transition-colors"
                >
                    {t('common.back', 'Back')}
                </button>
                <button
                    type="button"
                    onClick={onNext}
                    className="px-8 py-2.5 rounded-xl
                               bg-primary-600 hover:bg-primary-700
                               dark:bg-primary-500 dark:hover:bg-primary-600
                               text-white font-semibold text-sm transition-colors"
                >
                    {t('motor.customer.continuePayment', 'Continue to Payment')}
                </button>
            </div>
        </div>
    )
}

// ─── Customer Step Order ───────────────────────────────────────────────────────

const CUSTOMER_STEP_ORDER = [
    MOTOR_CUSTOMER_STEPS.VEHICLE,
    MOTOR_CUSTOMER_STEPS.CUSTOMISE,
    MOTOR_CUSTOMER_STEPS.YOUR_DETAILS,
    MOTOR_CUSTOMER_STEPS.PAY_AND_GET,
] as const

// ─── MotorCustomerQuote ────────────────────────────────────────────────────────

export const MotorCustomerQuote = overridable('MotorCustomerQuote', () => {
    const { t } = useTranslation()

    const {
        currentStep,
        formData,
        updateProduct,
        updateVehicleData,
        updateCoverageType,
        updateIDVConfig,
        updateNCBConfig,
        toggleAddOn,
        setSelectedAddOns,
        updateSelectedPackage,
        updateProposerData,
        setPremiumBreakdown,
        goToStep,
        canGoNext,
        stepIndex,
    } = useMotorWizardFlow()

    const { data: productConfig, isLoading: isProductLoading } =
        useMotorProductData(
            formData.productId ?? 0,
            formData.lob ?? '',
            formData.sublob ?? ''
        )

    const coverageOptions = useMemo<IMotorCoverageOption[]>(() => {
        if (!productConfig) return []
        const values = productConfig.keywordValues['POLICYTYPE'] ?? []
        const seen = new Set<string>()
        return values
            .filter((v) => {
                if (seen.has(v.keywordvalue)) return false
                seen.add(v.keywordvalue)
                return true
            })
            .map((v) => ({
                coverageType: v.keywordvalue as MotorCoverageType,
                displayName: v.keyworddisplay || v.keywordvalue,
                description: '',
                highlights: [],
                isPopular: v.defaultselected,
                applicableSegments: [formData.sublob ?? ''] as MotorSegment[],
            }))
    }, [productConfig, formData.sublob])

    const { isCalculating } = useMotorPremium((breakdown) => {
        setPremiumBreakdown(breakdown)
    })

    const totalSteps = CUSTOMER_STEP_ORDER.length

    const goNextCustomer = useCallback(() => {
        const idx = CUSTOMER_STEP_ORDER.indexOf(
            currentStep as (typeof CUSTOMER_STEP_ORDER)[number]
        )
        if (idx >= 0 && idx < CUSTOMER_STEP_ORDER.length - 1) {
            goToStep(CUSTOMER_STEP_ORDER[idx + 1])
        }
    }, [currentStep, goToStep])

    const goPrevCustomer = useCallback(() => {
        const idx = CUSTOMER_STEP_ORDER.indexOf(
            currentStep as (typeof CUSTOMER_STEP_ORDER)[number]
        )
        if (idx > 0) {
            goToStep(CUSTOMER_STEP_ORDER[idx - 1])
        }
    }, [currentStep, goToStep])

    const currentStepConfig =
        motorCustomerWizardSteps[stepIndex >= 0 ? stepIndex : 0]

    return (
        <ErrorBoundary label="Motor Customer Quote">
            <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
                {/* Compact header */}
                <div className="bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 px-4 py-3 flex items-center gap-3">
                    <Car className="w-5 h-5 text-primary-600 dark:text-primary-400 shrink-0" />
                    <span className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                        {t(
                            'motor.customer.quoteTitle',
                            'Motor Insurance Quote'
                        )}
                    </span>
                    <div className="ml-auto text-xs text-gray-400 dark:text-gray-500">
                        {t('motor.customer.step', 'Step')}{' '}
                        {Math.max(stepIndex + 1, 1)}{' '}
                        {t('motor.customer.of', 'of')} {totalSteps}
                    </div>
                </div>

                {/* Progress dots */}
                <div className="bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 px-4 py-3">
                    <div className="max-w-2xl mx-auto">
                        <div className="flex items-center gap-2 justify-center">
                            {motorCustomerWizardSteps.map((step, i) => (
                                <React.Fragment key={step.key}>
                                    <div
                                        className={`flex flex-col items-center gap-1 ${
                                            i <=
                                            (stepIndex >= 0 ? stepIndex : 0)
                                                ? ''
                                                : 'opacity-40'
                                        }`}
                                    >
                                        <div
                                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors
                                                ${
                                                    i <
                                                    (stepIndex >= 0
                                                        ? stepIndex
                                                        : 0)
                                                        ? 'bg-primary-500 text-white'
                                                        : i ===
                                                            (stepIndex >= 0
                                                                ? stepIndex
                                                                : 0)
                                                          ? 'bg-primary-600 text-white ring-4 ring-primary-100 dark:ring-primary-900/30'
                                                          : 'bg-gray-200 dark:bg-slate-700 text-gray-500 dark:text-gray-400'
                                                }`}
                                        >
                                            {i + 1}
                                        </div>
                                        <span className="hidden sm:block text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                                            {step.label}
                                        </span>
                                    </div>
                                    {i <
                                        motorCustomerWizardSteps.length - 1 && (
                                        <div
                                            className={`flex-1 h-0.5 transition-colors ${
                                                i <
                                                (stepIndex >= 0 ? stepIndex : 0)
                                                    ? 'bg-primary-500'
                                                    : 'bg-gray-200 dark:bg-slate-700'
                                            }`}
                                        />
                                    )}
                                </React.Fragment>
                            ))}
                        </div>
                        {currentStepConfig && (
                            <p className="text-center text-xs text-gray-400 dark:text-gray-500 mt-2">
                                {currentStepConfig.description}
                            </p>
                        )}
                    </div>
                </div>

                {/* Step Content */}
                <div className="max-w-2xl mx-auto px-4 py-6">
                    {currentStep === MOTOR_CUSTOMER_STEPS.VEHICLE && (
                        <VehicleStep
                            formData={formData}
                            onProductChange={updateProduct}
                            onCoverageTypeChange={updateCoverageType}
                            onVehicleDataChange={updateVehicleData}
                            onNext={goNextCustomer}
                            canGoNext={canGoNext}
                            coverageOptions={coverageOptions}
                            isProductLoading={isProductLoading}
                        />
                    )}

                    {currentStep === MOTOR_CUSTOMER_STEPS.CUSTOMISE && (
                        <CustomiseStep
                            formData={formData}
                            addOns={[]}
                            onIDVChange={(idv) =>
                                updateIDVConfig({ selectedIDV: idv })
                            }
                            onNCBChange={updateNCBConfig}
                            onAddOnToggle={toggleAddOn}
                            onPackageSelect={updateSelectedPackage}
                            onSetAddOns={setSelectedAddOns}
                            isCalculating={isCalculating}
                            onNext={goNextCustomer}
                            onPrev={goPrevCustomer}
                        />
                    )}

                    {currentStep === MOTOR_CUSTOMER_STEPS.YOUR_DETAILS && (
                        <CustomerDetailsStep
                            formData={formData}
                            onProposerChange={updateProposerData}
                            onNext={goNextCustomer}
                            onPrev={goPrevCustomer}
                        />
                    )}

                    {currentStep === MOTOR_CUSTOMER_STEPS.PAY_AND_GET && (
                        <PaymentStep
                            totalPremium={
                                formData.premiumBreakdown?.totalPremium
                            }
                            onNext={goNextCustomer}
                            onPrev={goPrevCustomer}
                        />
                    )}
                </div>
            </div>
        </ErrorBoundary>
    )
})
