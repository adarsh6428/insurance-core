// step2ValuesRef uses useRef (not useState) — storing a function in useState
// triggers React's lazy initializer and calls it immediately.
import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
    ArrowLeft,
    ArrowRight,
    FileText,
    CheckCircle2,
    Info,
    RotateCcw,
    TrendingUp,
    TrendingDown,
} from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import DocumentUpload, {
    type UploadedDocument,
} from '@/components/ui/DocumentUpload'
import { Badge } from '@/components/ui/Badge'
import { overridable } from '@/lib/overridable'
import { useTranslation } from '@/context/LanguageContext'
import { useNavigationBreadcrumb } from '@/context/NavigationBreadcrumbContext'
import { PATHS } from '@/routes/paths'

import {
    EndorsementTypeSelector,
    EndorsementPreviewPanel,
    EndorsementFormStep,
} from './components'
import { useMotorEndorsement } from './hooks/useMotorEndorsement'
import type { MotorEndorsementType } from './hooks/useMotorEndorsement'
import {
    ENDORSEMENT_TYPE_CONFIG,
    ENDORSEMENT_FIELD_LABELS,
    DEMO_ENDORSEMENT_POLICY,
} from './constants/endorsement.constants'

const COVER_TYPE_LABELS: Record<string, string> = {
    PACKAGE: 'Comprehensive',
    OD_ONLY: 'Own Damage Only',
    TP_ONLY: 'Third Party Only',
}

const PolicyInfoCell = ({ label, value }: { label: string; value: string }) => (
    <div className="px-4 py-2.5">
        <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
            {label}
        </p>
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
            {value}
        </p>
    </div>
)

const WIZARD_STEPS = [
    { step: 1, title: 'Select Type' },
    { step: 2, title: 'Enter Changes' },
    { step: 3, title: 'Review & Submit' },
]

const PRIMARY_BTN =
    'inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 text-white font-medium text-sm transition-colors'
const OUTLINE_BTN =
    'inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-600 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors'

// ─── Main Component ────────────────────────────────────────────────────────────

export const MotorEndorsementCreate = overridable(
    'MotorEndorsementCreate',
    () => {
        const { t } = useTranslation()
        const navigate = useNavigate()
        const { policyId } = useParams<{ policyId: string }>()
        const { overrideCurrentTitle } = useNavigationBreadcrumb()

        useEffect(() => {
            overrideCurrentTitle('New Endorsement')
        }, [overrideCurrentTitle])

        const {
            wizardStep,
            setWizardStep,
            selectedType,
            setSelectedType,
            handleSubmitEndorsement,
            premiumResult,
            isPremiumCalculating,
            handleCalculatePremium,
            submittedRef,
        } = useMotorEndorsement()

        const [step2Valid, setStep2Valid] = useState(false)
        const [supportingDoc, setSupportingDoc] =
            useState<UploadedDocument | null>(null)
        const step2ValuesRef = useRef<(() => Record<string, unknown>) | null>(
            null
        )
        const handleFormChange = useCallback(
            (isValid: boolean, getValues: () => Record<string, unknown>) => {
                setStep2Valid(isValid)
                step2ValuesRef.current = getValues
            },
            []
        )
        const hasPolicyContext = !!policyId && policyId !== 'new'
        const progressPct = ((wizardStep - 1) / (WIZARD_STEPS.length - 1)) * 100
        const canNext =
            wizardStep === 1
                ? !!selectedType
                : wizardStep === 2
                  ? step2Valid
                  : true
        const currentStepInfo = WIZARD_STEPS[wizardStep - 1]
        const handleBack = () => {
            if (wizardStep === 1)
                navigate(PATHS.PRODUCT.MOTOR_ENDORSEMENT_WORKSPACE)
            else setWizardStep(wizardStep - 1)
        }
        const handleNext = async () => {
            if (
                wizardStep === 2 &&
                selectedType &&
                ENDORSEMENT_TYPE_CONFIG[selectedType]?.hasPremiumImpact &&
                !premiumResult
            ) {
                const values = step2ValuesRef.current?.() ?? {}
                await handleCalculatePremium(selectedType, values)
            }
            if (wizardStep < WIZARD_STEPS.length) setWizardStep(wizardStep + 1)
        }

        // ── Success screen (replaces wizard after submit) ────────────────────
        if (submittedRef) {
            const typeConfig = selectedType
                ? ENDORSEMENT_TYPE_CONFIG[selectedType]
                : null
            const fieldLabels = selectedType
                ? (ENDORSEMENT_FIELD_LABELS[selectedType] ?? {})
                : {}
            const step2Values = step2ValuesRef.current?.() ?? {}

            const formatValue = (key: string, val: unknown): string => {
                if (Array.isArray(val)) return val.join(', ')
                if (typeof val === 'boolean') return val ? 'Yes' : 'No'
                if (typeof val === 'number') return val.toLocaleString('en-IN')
                return String(val ?? '')
            }

            const changedFields = Object.entries(step2Values)
                .filter(
                    ([k, v]) =>
                        fieldLabels[k] &&
                        v !== undefined &&
                        v !== '' &&
                        v !== null
                )
                .slice(0, 4)
                .map(([k, v]) => ({
                    label: fieldLabels[k],
                    value: formatValue(k, v),
                }))

            const hasAdditionalPremium =
                (premiumResult?.additionalPremium ?? 0) > 0
            const hasRefund = (premiumResult?.refundPremium ?? 0) > 0

            return (
                <ErrorBoundary label="Motor Endorsement Success">
                    <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8 flex flex-col items-center justify-start pt-12">
                        <div className="w-full max-w-lg space-y-4">
                            {/* ── Check + Heading ───────────────────────────────── */}
                            <div className="text-center space-y-3 pb-2">
                                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 ring-4 ring-green-50 dark:ring-green-900/10">
                                    <CheckCircle2 className="w-9 h-9 text-green-600 dark:text-green-400" />
                                </div>
                                <div>
                                    <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">
                                        {typeConfig?.successContent.heading ??
                                            'Endorsement Submitted'}
                                    </h1>
                                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                                        {typeConfig?.successContent.tagline ??
                                            'Your endorsement request has been received.'}
                                    </p>
                                </div>
                            </div>

                            {/* ── Reference Number ─────────────────────────────── */}
                            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-5 py-4 flex items-center justify-between">
                                <div>
                                    <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
                                        Reference Number
                                    </p>
                                    <p className="text-base font-mono font-semibold text-slate-800 dark:text-slate-100 tracking-wide">
                                        {submittedRef}
                                    </p>
                                </div>
                                <span className="text-[10px] font-medium uppercase tracking-wider bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 px-2.5 py-1 rounded-full">
                                    Under Review
                                </span>
                            </div>

                            {/* ── Endorsement Summary ───────────────────────────── */}
                            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden">
                                <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700/60 flex items-center gap-2">
                                    {typeConfig && (
                                        <typeConfig.Icon className="w-4 h-4 text-primary-500 flex-shrink-0" />
                                    )}
                                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                        {typeConfig?.label ?? 'Endorsement'}
                                    </p>
                                </div>
                                {changedFields.length > 0 && (
                                    <div className="divide-y divide-slate-100 dark:divide-slate-700/60">
                                        {changedFields.map(
                                            ({ label, value }) => (
                                                <div
                                                    key={label}
                                                    className="flex items-center justify-between px-4 py-2.5 text-sm"
                                                >
                                                    <span className="text-slate-500 dark:text-slate-400">
                                                        {label}
                                                    </span>
                                                    <span className="font-medium text-slate-700 dark:text-slate-200">
                                                        {value}
                                                    </span>
                                                </div>
                                            )
                                        )}
                                    </div>
                                )}
                                {hasAdditionalPremium && (
                                    <div className="flex items-center justify-between px-4 py-2.5 text-sm bg-rose-50 dark:bg-rose-900/10 border-t border-rose-100 dark:border-rose-800/40">
                                        <span className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                                            <TrendingUp className="w-3.5 h-3.5" />
                                            Additional Premium
                                        </span>
                                        <span className="font-semibold text-rose-600 dark:text-rose-400">
                                            +₹
                                            {premiumResult!.additionalPremium.toLocaleString(
                                                'en-IN'
                                            )}
                                        </span>
                                    </div>
                                )}
                                {hasRefund && (
                                    <div className="flex items-center justify-between px-4 py-2.5 text-sm bg-green-50 dark:bg-green-900/10 border-t border-green-100 dark:border-green-800/40">
                                        <span className="flex items-center gap-1.5 text-green-600 dark:text-green-400">
                                            <TrendingDown className="w-3.5 h-3.5" />
                                            Refund Premium
                                        </span>
                                        <span className="font-semibold text-green-600 dark:text-green-400">
                                            ₹
                                            {premiumResult!.refundPremium.toLocaleString(
                                                'en-IN'
                                            )}
                                        </span>
                                    </div>
                                )}
                            </div>

                            {/* ── Policy Strip ──────────────────────────────────── */}
                            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden">
                                <div className="flex items-center gap-2 px-4 py-2.5 bg-blue-50 dark:bg-blue-900/20 border-b border-blue-100 dark:border-blue-800/50">
                                    <FileText className="w-4 h-4 text-blue-500 dark:text-blue-400 flex-shrink-0" />
                                    <span className="text-sm font-semibold text-blue-800 dark:text-blue-200 tracking-wide">
                                        {DEMO_ENDORSEMENT_POLICY.policyNumber}
                                    </span>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-slate-100 dark:divide-slate-700/60">
                                    <PolicyInfoCell
                                        label="Policyholder"
                                        value={
                                            DEMO_ENDORSEMENT_POLICY.policyholderName
                                        }
                                    />
                                    <PolicyInfoCell
                                        label="Registration"
                                        value={
                                            DEMO_ENDORSEMENT_POLICY.registrationNumber
                                        }
                                    />
                                    <PolicyInfoCell
                                        label="Cover Type"
                                        value={
                                            COVER_TYPE_LABELS[
                                                DEMO_ENDORSEMENT_POLICY
                                                    .coverType
                                            ] ??
                                            DEMO_ENDORSEMENT_POLICY.coverType
                                        }
                                    />
                                    <PolicyInfoCell
                                        label="IDV"
                                        value={`₹${DEMO_ENDORSEMENT_POLICY.idv.toLocaleString('en-IN')}`}
                                    />
                                </div>
                            </div>

                            {/* ── Next Steps Note ───────────────────────────────── */}
                            <div className="flex gap-3 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/40 p-4">
                                <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                                <p className="text-sm text-blue-800 dark:text-blue-300 leading-relaxed">
                                    {typeConfig?.successContent.nextSteps ??
                                        'Your request is under review. You will be notified once it is processed.'}
                                </p>
                            </div>

                            {/* ── Action Buttons ────────────────────────────────── */}
                            <div className="flex flex-col sm:flex-row gap-3 pt-1">
                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate(
                                            PATHS.PRODUCT
                                                .MOTOR_ENDORSEMENT_WORKSPACE
                                        )
                                    }
                                    className={`${OUTLINE_BTN} flex-1 justify-center`}
                                >
                                    <ArrowLeft className="w-4 h-4" />
                                    Back to Workspace
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate(
                                            PATHS.PRODUCT
                                                .MOTOR_ENDORSEMENT_WORKSPACE
                                        )
                                    }
                                    className={`${OUTLINE_BTN} flex-1 justify-center`}
                                >
                                    View Endorsement
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate(
                                            PATHS.PRODUCT.MOTOR_ENDORSEMENT_CREATE.replace(
                                                ':policyId',
                                                policyId ?? 'new'
                                            )
                                        )
                                    }
                                    className={`${PRIMARY_BTN} flex-1 justify-center`}
                                >
                                    <RotateCcw className="w-4 h-4" />
                                    Create Another
                                </button>
                            </div>
                        </div>
                    </div>
                </ErrorBoundary>
            )
        }

        return (
            <ErrorBoundary label="Motor Endorsement Create">
                <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={handleBack}
                                className="inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                            >
                                <ArrowLeft className="w-4 h-4" />
                                {t('common.back', 'Back')}
                            </button>
                            <span className="text-slate-300 dark:text-slate-600">
                                |
                            </span>
                            <h1 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                                {t(
                                    'motor.endorsement.create.title',
                                    'Create Endorsement'
                                )}
                            </h1>
                        </div>
                        <span className="text-sm text-slate-500 dark:text-slate-400">
                            {t('motor.endorsement.step', 'Step')} {wizardStep}{' '}
                            {t('motor.endorsement.of', 'of')}{' '}
                            {WIZARD_STEPS.length}
                        </span>
                    </div>

                    {/* Progress bar */}
                    <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mb-6 overflow-hidden">
                        <div
                            className="h-full bg-primary-500 rounded-full transition-all duration-300"
                            style={{ width: `${progressPct}%` }}
                        />
                    </div>

                    {/* Policy context card */}
                    {hasPolicyContext && (
                        <div className="mb-5 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                            {/* Row 1: policy number + status */}
                            <div className="flex items-center justify-between px-4 py-2.5 bg-blue-50 dark:bg-blue-900/20 border-b border-blue-100 dark:border-blue-800/50">
                                <div className="flex items-center gap-2">
                                    <FileText className="w-4 h-4 text-blue-500 dark:text-blue-400 flex-shrink-0" />
                                    <span className="text-sm font-semibold text-blue-800 dark:text-blue-200 tracking-wide">
                                        {DEMO_ENDORSEMENT_POLICY.policyNumber}
                                    </span>
                                </div>
                                <Badge variant="success" size="xs" dot>
                                    Active
                                </Badge>
                            </div>
                            {/* Row 2: 4 info items */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-slate-100 dark:divide-slate-700/60">
                                <PolicyInfoCell
                                    label="Policyholder"
                                    value={
                                        DEMO_ENDORSEMENT_POLICY.policyholderName
                                    }
                                />
                                <PolicyInfoCell
                                    label="Registration"
                                    value={
                                        DEMO_ENDORSEMENT_POLICY.registrationNumber
                                    }
                                />
                                <PolicyInfoCell
                                    label="Cover Type"
                                    value={
                                        COVER_TYPE_LABELS[
                                            DEMO_ENDORSEMENT_POLICY.coverType
                                        ] ?? DEMO_ENDORSEMENT_POLICY.coverType
                                    }
                                />
                                <PolicyInfoCell
                                    label="IDV"
                                    value={`₹${DEMO_ENDORSEMENT_POLICY.idv.toLocaleString('en-IN')}`}
                                />
                            </div>
                        </div>
                    )}

                    {/* Step content card */}
                    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6 mb-6">
                        <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-1">
                            {currentStepInfo?.title}
                        </h2>

                        {/* Step 1 — type selector */}
                        {wizardStep === 1 && (
                            <>
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
                                    {t(
                                        'motor.endorsement.create.step1Hint',
                                        'What would you like to change?'
                                    )}
                                </p>
                                <EndorsementTypeSelector
                                    selected={selectedType}
                                    onSelect={
                                        setSelectedType as (
                                            t: MotorEndorsementType
                                        ) => void
                                    }
                                />
                            </>
                        )}

                        {/* Step 2 — key={selectedType} forces remount → fresh useForm on type change */}
                        {wizardStep === 2 && selectedType && (
                            <EndorsementFormStep
                                key={selectedType}
                                type={selectedType}
                                premiumResult={premiumResult}
                                isPremiumCalculating={isPremiumCalculating}
                                onCalculatePremium={(values) =>
                                    handleCalculatePremium(selectedType, values)
                                }
                                onFormChange={handleFormChange}
                            />
                        )}

                        {/* Step 3 — review & submit */}
                        {wizardStep === 3 && (
                            <div className="space-y-5">
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">
                                    {t(
                                        'motor.endorsement.create.step3Hint',
                                        'Review your request'
                                    )}
                                </p>
                                <EndorsementPreviewPanel
                                    endorsementType={selectedType}
                                    formData={step2ValuesRef.current?.() ?? {}}
                                    additionalPremium={
                                        premiumResult?.additionalPremium ?? 0
                                    }
                                    refundPremium={
                                        premiumResult?.refundPremium ?? 0
                                    }
                                />

                                {/* Document upload */}
                                <DocumentUpload
                                    label={
                                        selectedType
                                            ? (ENDORSEMENT_TYPE_CONFIG[
                                                  selectedType
                                              ]?.requiredDocument?.name ??
                                              'Supporting Document')
                                            : 'Supporting Document'
                                    }
                                    helperText={
                                        selectedType
                                            ? ENDORSEMENT_TYPE_CONFIG[
                                                  selectedType
                                              ]?.requiredDocument?.hint
                                            : undefined
                                    }
                                    documentType="OTHER"
                                    currentDocument={supportingDoc}
                                    onUpload={setSupportingDoc}
                                    onRemove={() => setSupportingDoc(null)}
                                />
                            </div>
                        )}
                    </div>

                    {/* Footer navigation */}
                    <div className="flex justify-between gap-3">
                        <button
                            type="button"
                            onClick={handleBack}
                            className={OUTLINE_BTN}
                        >
                            <ArrowLeft className="w-4 h-4" />
                            {t('common.back', 'Back')}
                        </button>
                        {wizardStep < WIZARD_STEPS.length ? (
                            <button
                                type="button"
                                onClick={() => {
                                    void handleNext()
                                }}
                                disabled={!canNext || isPremiumCalculating}
                                className={`${PRIMARY_BTN} disabled:opacity-50 disabled:cursor-not-allowed`}
                            >
                                {t('common.next', 'Next')}
                                <ArrowRight className="w-4 h-4" />
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={handleSubmitEndorsement}
                                className={PRIMARY_BTN}
                            >
                                {t(
                                    'motor.endorsement.submitRequest',
                                    'Submit Request'
                                )}
                            </button>
                        )}
                    </div>
                </div>
            </ErrorBoundary>
        )
    }
)
