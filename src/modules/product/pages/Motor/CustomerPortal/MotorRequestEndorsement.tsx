import { ArrowLeft, CheckCircle } from 'lucide-react'
import React from 'react'
import { useNavigate } from 'react-router-dom'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { useTranslation } from '@/context/LanguageContext'
import { overridable } from '@/lib/overridable'
import { PATHS } from '@/routes/paths'

import { useMotorRequestEndorsement } from './hooks/useMotorRequestEndorsement'

// ============ TYPES ============

interface IEndorsementType {
    code: string
    label: string
    description: string
    fields: { key: string; label: string; placeholder: string }[]
}

// ============ CONSTANTS ============

const ENDORSEMENT_TYPES: IEndorsementType[] = [
    {
        code: 'ADDRESS_CHANGE',
        label: 'Address Change',
        description: 'Update your registered address on the policy',
        fields: [
            {
                key: 'newAddress',
                label: 'New Address',
                placeholder: 'Enter complete new address',
            },
            {
                key: 'pinCode',
                label: 'PIN Code',
                placeholder: '6-digit PIN code',
            },
        ],
    },
    {
        code: 'IDV_REVISION',
        label: 'IDV Revision',
        description: 'Revise the Insured Declared Value of your vehicle',
        fields: [
            {
                key: 'requestedIDV',
                label: 'Requested IDV (₹)',
                placeholder: 'Enter new IDV amount',
            },
            {
                key: 'reason',
                label: 'Reason',
                placeholder: 'Reason for IDV revision',
            },
        ],
    },
    {
        code: 'ADDON_CHANGE',
        label: 'Add-On Change',
        description: 'Add or remove coverage add-ons',
        fields: [
            {
                key: 'addOnName',
                label: 'Add-On Name',
                placeholder: 'e.g., Zero Depreciation, RSA',
            },
            {
                key: 'action',
                label: 'Action',
                placeholder: 'ADD or REMOVE',
            },
        ],
    },
    {
        code: 'NCB_CORRECTION',
        label: 'NCB Correction',
        description: 'Correct the No Claim Bonus percentage',
        fields: [
            {
                key: 'currentNCB',
                label: 'Current NCB %',
                placeholder: 'e.g., 20',
            },
            {
                key: 'requestedNCB',
                label: 'Requested NCB %',
                placeholder: 'e.g., 25',
            },
            {
                key: 'reason',
                label: 'Supporting Reason',
                placeholder: 'Explain the correction needed',
            },
        ],
    },
    {
        code: 'NAME_CHANGE',
        label: 'Name Change',
        description: 'Correct or update policyholder name',
        fields: [
            {
                key: 'currentName',
                label: 'Current Name on Policy',
                placeholder: 'As shown on policy',
            },
            {
                key: 'correctedName',
                label: 'Corrected Name',
                placeholder: 'Correct full name',
            },
        ],
    },
    {
        code: 'NOMINEE_CHANGE',
        label: 'Nominee Change',
        description: 'Update your nominee details',
        fields: [
            {
                key: 'nomineeName',
                label: 'Nominee Name',
                placeholder: 'Full name of nominee',
            },
            {
                key: 'relationship',
                label: 'Relationship',
                placeholder: 'e.g., Spouse, Child, Parent',
            },
            {
                key: 'nomineeDob',
                label: 'Nominee Date of Birth',
                placeholder: 'YYYY-MM-DD',
            },
        ],
    },
]

const DEMO_REF = 'END-REQ-2026-00891'

// ============ COMPONENT ============

export const MotorRequestEndorsement = overridable(
    'MotorRequestEndorsement',
    () => {
        const { t } = useTranslation()
        const navigate = useNavigate()

        const {
            wizardStep,
            selectedType,
            formData,
            isSubmitting,
            handleSelectType,
            handleFormChange,
            handleNext,
            handleBack,
            handleSubmit,
        } = useMotorRequestEndorsement()

        const selectedTypeDef = ENDORSEMENT_TYPES.find(
            (e) => e.code === selectedType
        )

        const STEP_LABELS = [
            t('motor.endorsement.step.selectType', 'Select Type'),
            t('motor.endorsement.step.enterDetails', 'Enter Details'),
            t('motor.endorsement.step.confirmation', 'Confirmation'),
        ]

        return (
            <ErrorBoundary label="Motor Request Endorsement">
                <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
                    {/* Header */}
                    <div className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 sm:px-6 lg:px-8 py-4">
                        <div className="max-w-2xl mx-auto">
                            <button
                                type="button"
                                onClick={() =>
                                    navigate(
                                        PATHS.PRODUCT.MOTOR_CUSTOMER_DASHBOARD
                                    )
                                }
                                className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 mb-2 transition-colors"
                            >
                                <ArrowLeft className="w-4 h-4" />
                                {t(
                                    'motor.customer.myDashboard',
                                    'My Dashboard'
                                )}
                            </button>
                            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                                {t(
                                    'motor.customer.endorse.title',
                                    'Request Endorsement'
                                )}
                            </h1>

                            {/* Step progress */}
                            {wizardStep < 3 && (
                                <div className="flex items-center gap-0 mt-4">
                                    {STEP_LABELS.slice(0, 2).map(
                                        (label, idx) => {
                                            const step = idx + 1
                                            const isActive = wizardStep === step
                                            const isCompleted =
                                                wizardStep > step
                                            return (
                                                <React.Fragment key={label}>
                                                    <div className="flex flex-col items-center">
                                                        <div
                                                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                                                                isCompleted
                                                                    ? 'bg-green-500 text-white'
                                                                    : isActive
                                                                      ? 'bg-blue-600 text-white'
                                                                      : 'bg-slate-200 dark:bg-slate-600 text-slate-500'
                                                            }`}
                                                        >
                                                            {isCompleted
                                                                ? '✓'
                                                                : step}
                                                        </div>
                                                        <p
                                                            className={`text-xs mt-1 ${isActive ? 'text-blue-600 dark:text-blue-400 font-medium' : 'text-slate-400'}`}
                                                        >
                                                            {label}
                                                        </p>
                                                    </div>
                                                    {idx < 1 && (
                                                        <div
                                                            className={`flex-1 h-0.5 mx-2 mb-4 ${isCompleted ? 'bg-green-500' : 'bg-slate-200 dark:bg-slate-600'}`}
                                                        />
                                                    )}
                                                </React.Fragment>
                                            )
                                        }
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Step content */}
                    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                        {/* Step 1: Select type */}
                        {wizardStep === 1 && (
                            <div className="space-y-4">
                                <p className="text-sm text-slate-600 dark:text-slate-400">
                                    {t(
                                        'motor.customer.endorse.selectTypeHint',
                                        'Select the type of change you want to request:'
                                    )}
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {ENDORSEMENT_TYPES.map((type) => (
                                        <button
                                            key={type.code}
                                            type="button"
                                            onClick={() =>
                                                handleSelectType(type.code)
                                            }
                                            className={`text-left p-4 rounded-xl border-2 transition-all ${
                                                selectedType === type.code
                                                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/20'
                                                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-blue-300'
                                            }`}
                                        >
                                            <p
                                                className={`font-semibold text-sm ${selectedType === type.code ? 'text-blue-700 dark:text-blue-400' : 'text-slate-800 dark:text-slate-200'}`}
                                            >
                                                {type.label}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                                {type.description}
                                            </p>
                                        </button>
                                    ))}
                                </div>
                                <div className="flex justify-end pt-2">
                                    <button
                                        type="button"
                                        onClick={handleNext}
                                        disabled={!selectedType}
                                        className="px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-medium text-sm transition-colors"
                                    >
                                        {t('common.next', 'Next')}
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Step 2: Enter details */}
                        {wizardStep === 2 && selectedTypeDef && (
                            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5 space-y-4">
                                <div>
                                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                                        {selectedTypeDef.label}
                                    </h2>
                                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                        {selectedTypeDef.description}
                                    </p>
                                </div>
                                <div className="space-y-3">
                                    {selectedTypeDef.fields.map((field) => (
                                        <div key={field.key}>
                                            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                                                {field.label}
                                            </label>
                                            <input
                                                type="text"
                                                value={
                                                    formData[field.key] ?? ''
                                                }
                                                onChange={(e) =>
                                                    handleFormChange(
                                                        field.key,
                                                        e.target.value
                                                    )
                                                }
                                                placeholder={field.placeholder}
                                                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            />
                                        </div>
                                    ))}
                                </div>
                                <div className="flex items-center justify-between pt-2">
                                    <button
                                        type="button"
                                        onClick={handleBack}
                                        className="px-5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 font-medium text-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                                    >
                                        {t('common.back', 'Back')}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleSubmit}
                                        disabled={isSubmitting}
                                        className="px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-medium text-sm transition-colors flex items-center gap-2"
                                    >
                                        {isSubmitting && (
                                            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        )}
                                        {isSubmitting
                                            ? t(
                                                  'common.submitting',
                                                  'Submitting...'
                                              )
                                            : t(
                                                  'motor.customer.endorse.submit',
                                                  'Submit Request'
                                              )}
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Step 3: Confirmation */}
                        {wizardStep === 3 && (
                            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-8 text-center">
                                <div className="flex justify-center mb-4">
                                    <div className="p-3 rounded-full bg-green-50 dark:bg-green-900/20">
                                        <CheckCircle className="w-10 h-10 text-green-600 dark:text-green-400" />
                                    </div>
                                </div>
                                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">
                                    {t(
                                        'motor.customer.endorse.submitted',
                                        'Request Submitted'
                                    )}{' '}
                                    ✓
                                </h2>
                                <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                                    {t(
                                        'motor.customer.endorse.successMsg',
                                        'Our team will review your endorsement request within 2 business days.'
                                    )}
                                </p>
                                <div className="inline-block bg-slate-50 dark:bg-slate-700 rounded-lg px-4 py-2 mb-6">
                                    <p className="text-xs text-slate-400 dark:text-slate-500">
                                        {t(
                                            'motor.customer.endorse.refNumber',
                                            'Reference Number'
                                        )}
                                    </p>
                                    <p className="text-sm font-bold text-slate-800 dark:text-slate-200 font-mono">
                                        {DEMO_REF}
                                    </p>
                                </div>
                                <div className="flex justify-center">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            navigate(
                                                PATHS.PRODUCT
                                                    .MOTOR_CUSTOMER_DASHBOARD
                                            )
                                        }
                                        className="px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm transition-colors"
                                    >
                                        {t(
                                            'motor.customer.endorse.backToDashboard',
                                            'Back to Dashboard'
                                        )}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </ErrorBoundary>
        )
    }
)
