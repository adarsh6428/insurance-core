/**
 * HealthRenewalWizard — 5-step renewal flow for Health Insurance policies
 *
 * Steps: Policy Review → Members → Coverage → Premium & Review → Payment
 */
import { useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
    RefreshCw,
    FileText,
    Users,
    Shield,
    Calculator,
    CreditCard,
    CheckCircle2,
    IndianRupee,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { overridable } from '@/lib/overridable'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { useHealthRenewal } from './hooks/useHealthRenewal'
import { RENEWAL_STEPS } from './constants'
import {
    PolicySummaryStep,
    MembersReviewStep,
    CoverageStep,
    PremiumReviewStep,
    PaymentStep,
} from './steps'

const STEP_ICONS = [FileText, Users, Shield, Calculator, CreditCard]

function formatINR(amount: number): string {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
    }).format(amount)
}

const HealthRenewalContent = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { policyId } = useParams<{ policyId: string }>()

    const {
        currentStep,
        currentStepIndex,
        goToStep,
        goNext,
        goPrev,
        formData,
        updateFormData,
        renewalChanges,
        addMember,
        removeMember,
        toggleCoverage,
        calculatePremium,
        isPremiumCalculating,
        submitRenewal,
        isSubmitting,
    } = useHealthRenewal()

    const isCompleted = formData.isSubmitted

    // Renewal reference number (simulates backend-generated)
    const renewalRef = useMemo(() => {
        const num =
            parseInt(
                formData.sourcePolicy.policyNumber.replace(/\D/g, ''),
                10
            ) || 2047
        return `REN${String(num).padStart(12, '0')}`
    }, [formData.sourcePolicy.policyNumber])

    // Running premium estimate
    const activeCoverPremium = useMemo(() => {
        return formData.covers
            .filter((c) => c.status === 'ACTIVE')
            .reduce((sum, c) => sum + c.premium, 0)
    }, [formData.covers])

    const showStickyBar = currentStepIndex >= 2 && !isCompleted

    return (
        <div className="max-w-5xl mx-auto pb-20">
            {/* Wizard Header */}
            <div className="mb-5">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                            <RefreshCw className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                        </div>
                        <div>
                            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                                {t(
                                    'health.renewal.title',
                                    'Health Insurance Renewal'
                                )}
                            </h1>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {formData.sourcePolicy.planName} ·{' '}
                                {formData.sourcePolicy.policyNumber}
                            </p>
                        </div>
                    </div>
                    <div className="text-right hidden sm:block">
                        <p className="text-[10px] text-slate-400 uppercase tracking-wider font-medium">
                            Renewal Ref
                        </p>
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            {renewalRef}
                        </p>
                    </div>
                </div>
            </div>

            {/* Step Progress */}
            {!isCompleted && (
                <div className="mb-5">
                    <div className="flex items-center gap-1">
                        {RENEWAL_STEPS.map((step, i) => {
                            const StepIcon = STEP_ICONS[i]
                            const isActive = i === currentStepIndex
                            const isDone = i < currentStepIndex
                            return (
                                <div
                                    key={step.key}
                                    className="flex-1 flex items-center"
                                >
                                    <button
                                        type="button"
                                        onClick={() =>
                                            isDone
                                                ? goToStep(step.key)
                                                : undefined
                                        }
                                        disabled={!isDone && !isActive}
                                        className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all w-full ${
                                            isActive
                                                ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 border border-primary-200 dark:border-primary-800 shadow-sm'
                                                : isDone
                                                  ? 'bg-emerald-50 dark:bg-emerald-900/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 cursor-pointer hover:bg-emerald-100'
                                                  : 'bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700'
                                        }`}
                                    >
                                        {isDone ? (
                                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                        ) : (
                                            <StepIcon className="w-4 h-4 shrink-0" />
                                        )}
                                        <span className="hidden sm:inline truncate">
                                            {step.label}
                                        </span>
                                    </button>
                                    {i < RENEWAL_STEPS.length - 1 && (
                                        <div
                                            className={`w-6 h-px mx-1 shrink-0 ${
                                                isDone
                                                    ? 'bg-emerald-300 dark:bg-emerald-700'
                                                    : 'bg-slate-200 dark:bg-slate-700'
                                            }`}
                                        />
                                    )}
                                </div>
                            )
                        })}
                    </div>
                </div>
            )}

            {/* Step Content */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-5 md:p-6">
                {currentStep === 'policy_summary' && (
                    <PolicySummaryStep
                        formData={formData}
                        renewalChanges={renewalChanges}
                        onNext={goNext}
                    />
                )}

                {currentStep === 'members_review' && (
                    <MembersReviewStep
                        members={formData.members}
                        onAddMember={addMember}
                        onRemoveMember={removeMember}
                        onNext={goNext}
                        onPrev={goPrev}
                    />
                )}

                {currentStep === 'coverage' && (
                    <CoverageStep
                        covers={formData.covers}
                        onToggle={toggleCoverage}
                        onNext={goNext}
                        onPrev={goPrev}
                    />
                )}

                {currentStep === 'premium_review' && (
                    <PremiumReviewStep
                        formData={formData}
                        isPremiumCalculating={isPremiumCalculating}
                        onCalculate={calculatePremium}
                        onNext={goNext}
                        onPrev={goPrev}
                    />
                )}

                {currentStep === 'payment' && (
                    <PaymentStep
                        formData={formData}
                        onUpdateFormData={updateFormData}
                        onSubmit={submitRenewal}
                        isSubmitting={isSubmitting}
                        onPrev={goPrev}
                        onBackToPolicy={() =>
                            navigate(
                                `/product/health-ins/policy/${policyId || formData.sourcePolicy.policyId}`
                            )
                        }
                    />
                )}
            </div>

            {/* Sticky Premium Bar */}
            {showStickyBar && (
                <div className="fixed bottom-0 left-0 right-0 z-30 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 shadow-lg shadow-slate-900/10 dark:shadow-black/30">
                    <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                                <IndianRupee className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                            </div>
                            <div>
                                <p className="text-[10px] text-slate-400 uppercase tracking-wider font-medium">
                                    {formData.premiumComparison
                                        ? 'RENEWAL PREMIUM'
                                        : 'ESTIMATED COVER PREMIUM'}
                                </p>
                                <p className="text-base font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                                    {formatINR(
                                        formData.premiumComparison
                                            ?.renewalTotal || activeCoverPremium
                                    )}
                                    <span className="text-xs font-normal text-slate-400 ml-1">
                                        /Annual
                                    </span>
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-slate-500">
                            <span>{formData.members.length} members</span>
                            <span>
                                {
                                    formData.covers.filter(
                                        (c) => c.status === 'ACTIVE'
                                    ).length
                                }{' '}
                                covers
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">
                                {renewalRef}
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export const HealthRenewalWizard = overridable('HealthRenewalWizard', () => (
    <ErrorBoundary>
        <HealthRenewalContent />
    </ErrorBoundary>
))
