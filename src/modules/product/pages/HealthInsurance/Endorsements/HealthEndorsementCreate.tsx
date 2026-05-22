/**
 * HealthEndorsementCreate
 * 3-step wizard for creating health endorsements:
 *   Step 1 — Select endorsement type
 *   Step 2 — Enter changes (dynamic form per type)
 *   Step 3 — Review & submit
 */
import { useCallback, useRef, useState } from 'react'
import {
    AlertTriangle,
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    Info,
    Loader2,
    RotateCcw,
    HeartPulse,
} from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import DocumentUpload, {
    type UploadedDocument,
} from '@/components/ui/DocumentUpload'
import { Badge } from '@/components/ui/Badge'
import { overridable } from '@/lib/overridable'
import { useTranslation } from '@/context/LanguageContext'

import { useHealthEndorsementCreate } from './hooks/useHealthEndorsementCreate'
import {
    HEALTH_ENDORSEMENT_TYPE_CONFIG,
    HEALTH_ENDORSEMENT_FIELD_LABELS,
    DEMO_CREATE_POLICY,
} from './constants/healthEndorsementCreate.constants'
import { DEMO_HEALTH_ENDORSEMENTS } from './constants/endorsement.constants'
import { HealthEndorsementTypeSelector } from './components/HealthEndorsementTypeSelector'
import { HealthEndorsementFormStep } from './components/HealthEndorsementFormStep'
import { HealthEndorsementPreviewPanel } from './components/HealthEndorsementPreviewPanel'

// ─── Constants ───────────────────────────────────────────────────────────────

const WIZARD_STEPS = [
    { step: 1, title: 'Select Type' },
    { step: 2, title: 'Enter Changes' },
    { step: 3, title: 'Review & Submit' },
]

const PRIMARY_BTN =
    'inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 text-white font-medium text-sm transition-colors'
const OUTLINE_BTN =
    'inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-600 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors'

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

const formatCurrency = (n: number) =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
    }).format(n)

// ─── Main Component ──────────────────────────────────────────────────────────

export const HealthEndorsementCreate = overridable(
    'HealthEndorsementCreate',
    () => {
        const { t } = useTranslation()
        const navigate = useNavigate()
        const { policyId } = useParams<{ policyId: string }>()

        const {
            wizardStep,
            setWizardStep,
            selectedType,
            setSelectedType,
            handleSubmitEndorsement,
            premiumResult,
            isPremiumCalculating,
            handleCalculatePremium,
            isSubmitting,
            resetWizard,
            submittedRef,
        } = useHealthEndorsementCreate()

        const [step2Valid, setStep2Valid] = useState(false)
        const [supportingDoc, setSupportingDoc] =
            useState<UploadedDocument | null>(null)
        const [declarationChecked, setDeclarationChecked] = useState(false)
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
                  : declarationChecked
        const currentStepInfo = WIZARD_STEPS[wizardStep - 1]

        const handleBack = () => {
            if (wizardStep === 1) {
                if (hasPolicyContext) {
                    navigate(`/product/health-ins/policy-detail/${policyId}`)
                } else {
                    navigate('/product/health-ins/endorsements')
                }
            } else {
                setWizardStep(wizardStep - 1)
            }
        }

        const handleNext = async () => {
            if (
                wizardStep === 2 &&
                selectedType &&
                HEALTH_ENDORSEMENT_TYPE_CONFIG[selectedType]
                    ?.hasPremiumImpact &&
                !premiumResult
            ) {
                const values = step2ValuesRef.current?.() ?? {}
                await handleCalculatePremium(selectedType, values)
            }
            if (wizardStep < WIZARD_STEPS.length) setWizardStep(wizardStep + 1)
        }

        // ── Success screen ────────────────────────────────────────────────
        if (submittedRef) {
            const typeConfig = selectedType
                ? HEALTH_ENDORSEMENT_TYPE_CONFIG[selectedType]
                : null
            const fieldLabels = selectedType
                ? (HEALTH_ENDORSEMENT_FIELD_LABELS[selectedType] ?? {})
                : {}
            const step2Values = step2ValuesRef.current?.() ?? {}

            const formatValue = (_key: string, val: unknown): string => {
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
                <ErrorBoundary label="Health Endorsement Success">
                    <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8 flex flex-col items-center justify-start pt-12">
                        <div className="w-full max-w-lg space-y-4">
                            {/* Check + Heading */}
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

                            {/* Reference Number */}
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

                            {/* Endorsement Summary */}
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
                                        <span className="text-rose-600 dark:text-rose-400">
                                            Additional Premium
                                        </span>
                                        <span className="font-semibold text-rose-600 dark:text-rose-400">
                                            +
                                            {formatCurrency(
                                                premiumResult!.additionalPremium
                                            )}
                                        </span>
                                    </div>
                                )}
                                {hasRefund && (
                                    <div className="flex items-center justify-between px-4 py-2.5 text-sm bg-green-50 dark:bg-green-900/10 border-t border-green-100 dark:border-green-800/40">
                                        <span className="text-green-600 dark:text-green-400">
                                            Refund Premium
                                        </span>
                                        <span className="font-semibold text-green-600 dark:text-green-400">
                                            {formatCurrency(
                                                premiumResult!.refundPremium
                                            )}
                                        </span>
                                    </div>
                                )}
                            </div>

                            {/* Policy Strip */}
                            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden">
                                <div className="flex items-center gap-2 px-4 py-2.5 bg-emerald-50 dark:bg-emerald-900/20 border-b border-emerald-100 dark:border-emerald-800/50">
                                    <HeartPulse className="w-4 h-4 text-emerald-500 dark:text-emerald-400 flex-shrink-0" />
                                    <span className="text-sm font-semibold text-emerald-800 dark:text-emerald-200 tracking-wide">
                                        {DEMO_CREATE_POLICY.policyNumber}
                                    </span>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-slate-100 dark:divide-slate-700/60">
                                    <PolicyInfoCell
                                        label="Policyholder"
                                        value={
                                            DEMO_CREATE_POLICY.policyHolderName
                                        }
                                    />
                                    <PolicyInfoCell
                                        label="Plan"
                                        value={DEMO_CREATE_POLICY.planName}
                                    />
                                    <PolicyInfoCell
                                        label="Sum Insured"
                                        value={formatCurrency(
                                            DEMO_CREATE_POLICY.sumInsured
                                        )}
                                    />
                                    <PolicyInfoCell
                                        label="Members"
                                        value={`${DEMO_CREATE_POLICY.memberCount} Insured`}
                                    />
                                </div>
                            </div>

                            {/* Next Steps Note */}
                            <div className="flex gap-3 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/40 p-4">
                                <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                                <div className="space-y-1.5">
                                    <p className="text-sm text-blue-800 dark:text-blue-300 leading-relaxed">
                                        {typeConfig?.successContent.nextSteps ??
                                            'Your request is under review.'}
                                    </p>
                                    <p className="text-xs text-blue-600/80 dark:text-blue-400/70">
                                        {typeConfig?.hasPremiumImpact
                                            ? 'Estimated processing time: 3–5 business days. Premium adjustment will be reflected upon approval.'
                                            : 'Estimated processing time: 1–2 business days. Changes will be effective upon approval.'}
                                    </p>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex flex-col sm:flex-row gap-3 pt-1">
                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate(
                                            '/product/health-ins/endorsements'
                                        )
                                    }
                                    className={`${OUTLINE_BTN} flex-1 justify-center`}
                                >
                                    <ArrowLeft className="w-4 h-4" />
                                    Back to Workspace
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        resetWizard()
                                        setDeclarationChecked(false)
                                        setSupportingDoc(null)
                                        setStep2Valid(false)
                                    }}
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

        // ── Wizard ────────────────────────────────────────────────────────
        return (
            <ErrorBoundary label="Health Endorsement Create">
                <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
                    {/* Breadcrumbs */}
                    <nav className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 mb-4">
                        <button
                            type="button"
                            onClick={() =>
                                navigate('/product/health-ins/endorsements')
                            }
                            className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                        >
                            Endorsements
                        </button>
                        <span>/</span>
                        <span className="text-slate-600 dark:text-slate-300 font-medium">
                            New
                        </span>
                        <span>/</span>
                        <span className="text-slate-600 dark:text-slate-300 font-medium">
                            {currentStepInfo?.title}
                        </span>
                    </nav>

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
                                    'health.endorsement.create.title',
                                    'Create Health Endorsement'
                                )}
                            </h1>
                        </div>
                        <span className="text-sm text-slate-500 dark:text-slate-400">
                            Step {wizardStep} of {WIZARD_STEPS.length}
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
                            <div className="flex items-center justify-between px-4 py-2.5 bg-emerald-50 dark:bg-emerald-900/20 border-b border-emerald-100 dark:border-emerald-800/50">
                                <div className="flex items-center gap-2">
                                    <HeartPulse className="w-4 h-4 text-emerald-500 dark:text-emerald-400 flex-shrink-0" />
                                    <span className="text-sm font-semibold text-emerald-800 dark:text-emerald-200 tracking-wide">
                                        {DEMO_CREATE_POLICY.policyNumber}
                                    </span>
                                </div>
                                <Badge variant="success" size="xs" dot>
                                    Active
                                </Badge>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-5 divide-x divide-y sm:divide-y-0 divide-slate-100 dark:divide-slate-700/60">
                                <PolicyInfoCell
                                    label="Policyholder"
                                    value={DEMO_CREATE_POLICY.policyHolderName}
                                />
                                <PolicyInfoCell
                                    label="Plan"
                                    value={DEMO_CREATE_POLICY.planName}
                                />
                                <PolicyInfoCell
                                    label="Sum Insured"
                                    value={formatCurrency(
                                        DEMO_CREATE_POLICY.sumInsured
                                    )}
                                />
                                <PolicyInfoCell
                                    label="Members"
                                    value={`${DEMO_CREATE_POLICY.memberCount} (${DEMO_CREATE_POLICY.members.map((m) => m.relationship).join(', ')})`}
                                />
                                <PolicyInfoCell
                                    label="Policy Period"
                                    value={`${new Date(DEMO_CREATE_POLICY.inceptionDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} – ${new Date(DEMO_CREATE_POLICY.expiryDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`}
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
                                    What would you like to change?
                                </p>
                                <HealthEndorsementTypeSelector
                                    selected={selectedType}
                                    onSelect={setSelectedType}
                                />
                                {/* Duplicate endorsement warning */}
                                {selectedType &&
                                    (() => {
                                        const pendingDuplicates =
                                            DEMO_HEALTH_ENDORSEMENTS.filter(
                                                (e) =>
                                                    e.policyNumber ===
                                                        DEMO_CREATE_POLICY.policyNumber &&
                                                    e.endorsementType ===
                                                        selectedType &&
                                                    (e.endorsementStatus ===
                                                        'PENDING' ||
                                                        e.endorsementStatus ===
                                                            'IN_REVIEW')
                                            )
                                        if (pendingDuplicates.length === 0)
                                            return null
                                        return (
                                            <div className="mt-4 flex items-start gap-2.5 p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40">
                                                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                                                <div>
                                                    <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
                                                        Pending endorsement
                                                        exists
                                                    </p>
                                                    <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
                                                        There is already a
                                                        pending{' '}
                                                        <strong>
                                                            {
                                                                HEALTH_ENDORSEMENT_TYPE_CONFIG[
                                                                    selectedType
                                                                ]?.label
                                                            }
                                                        </strong>{' '}
                                                        endorsement (
                                                        {
                                                            pendingDuplicates[0]
                                                                .endorsementNumber
                                                        }
                                                        ) for this policy.
                                                        Submitting another may
                                                        delay processing.
                                                    </p>
                                                </div>
                                            </div>
                                        )
                                    })()}
                            </>
                        )}

                        {/* Step 2 — dynamic form */}
                        {wizardStep === 2 && selectedType && (
                            <HealthEndorsementFormStep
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
                                    Review your endorsement request before
                                    submitting.
                                </p>
                                <HealthEndorsementPreviewPanel
                                    endorsementType={selectedType}
                                    formData={step2ValuesRef.current?.() ?? {}}
                                    additionalPremium={
                                        premiumResult?.additionalPremium ?? 0
                                    }
                                    refundPremium={
                                        premiumResult?.refundPremium ?? 0
                                    }
                                />

                                {/* Effective date & policy context */}
                                <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-4 space-y-2">
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="text-slate-500 dark:text-slate-400">
                                            Effective Date
                                        </span>
                                        <span className="font-medium text-slate-700 dark:text-slate-200">
                                            {new Date().toLocaleDateString(
                                                'en-IN',
                                                {
                                                    day: '2-digit',
                                                    month: 'short',
                                                    year: 'numeric',
                                                }
                                            )}{' '}
                                            (Today)
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="text-slate-500 dark:text-slate-400">
                                            Remaining Policy Period
                                        </span>
                                        <span className="font-medium text-slate-700 dark:text-slate-200">
                                            {Math.max(
                                                0,
                                                Math.ceil(
                                                    (new Date(
                                                        DEMO_CREATE_POLICY.expiryDate
                                                    ).getTime() -
                                                        Date.now()) /
                                                        (1000 * 60 * 60 * 24)
                                                )
                                            )}{' '}
                                            days (until{' '}
                                            {new Date(
                                                DEMO_CREATE_POLICY.expiryDate
                                            ).toLocaleDateString('en-IN', {
                                                day: '2-digit',
                                                month: 'short',
                                                year: 'numeric',
                                            })}
                                            )
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="text-slate-500 dark:text-slate-400">
                                            Insurer
                                        </span>
                                        <span className="font-medium text-slate-700 dark:text-slate-200">
                                            {DEMO_CREATE_POLICY.insurerName}
                                        </span>
                                    </div>
                                </div>

                                {/* Document upload */}
                                <DocumentUpload
                                    label={
                                        selectedType
                                            ? (HEALTH_ENDORSEMENT_TYPE_CONFIG[
                                                  selectedType
                                              ]?.requiredDocument?.name ??
                                              'Supporting Document')
                                            : 'Supporting Document'
                                    }
                                    helperText={
                                        selectedType
                                            ? HEALTH_ENDORSEMENT_TYPE_CONFIG[
                                                  selectedType
                                              ]?.requiredDocument?.hint
                                            : undefined
                                    }
                                    documentType="OTHER"
                                    currentDocument={supportingDoc}
                                    onUpload={setSupportingDoc}
                                    onRemove={() => setSupportingDoc(null)}
                                />

                                {/* Declaration */}
                                <label className="flex items-start gap-3 p-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={declarationChecked}
                                        onChange={(e) =>
                                            setDeclarationChecked(
                                                e.target.checked
                                            )
                                        }
                                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                                    />
                                    <span className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                                        I hereby declare that the information
                                        provided above is true and correct to
                                        the best of my knowledge. I understand
                                        that any false statement may result in
                                        rejection of this endorsement request. I
                                        authorize{' '}
                                        {DEMO_CREATE_POLICY.insurerName} to
                                        process this request and make necessary
                                        changes to my policy.
                                    </span>
                                </label>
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
                                {isPremiumCalculating ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        {t(
                                            'common.calculating',
                                            'Calculating…'
                                        )}
                                    </>
                                ) : (
                                    <>
                                        {t('common.next', 'Next')}
                                        <ArrowRight className="w-4 h-4" />
                                    </>
                                )}
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={() => {
                                    void handleSubmitEndorsement()
                                }}
                                disabled={!declarationChecked || isSubmitting}
                                className={`${PRIMARY_BTN} disabled:opacity-50 disabled:cursor-not-allowed`}
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        Submitting…
                                    </>
                                ) : (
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
