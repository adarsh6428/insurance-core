/**
 * GTL Quote Wizard
 * Main wizard component for Group Term Life quotation creation
 * Wraps in ProductConfigProvider for DynamicSectionRenderer support.
 * Uses useGTLWizardFlow for orchestration: form state, navigation, plan mgmt.
 */
import { ChevronLeft, ChevronRight, Check } from 'lucide-react'
import React, { Suspense, lazy, useMemo, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'

import { Button } from '@/components/ui/Button'
import { SectionLoader } from '@/components/ui'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { overridable } from '@/lib/overridable'
import { ProductConfigProvider } from '@/context/ProductConfigContext'
import { useTranslation } from '@/i18n'

import {
    GTL_PRODUCT,
    GTL_BUSINESS_TYPES,
    GTL_HISTORY_BUSINESS_TYPES,
    GTL_WIZARD_STEPS,
} from '../constants/gtl'
import { useGTLStore } from '../store/gtlStore'

import { getGTLWizardSteps } from './config/gtlConfig'
import { useGTLWizardFlow } from './hooks/useGTLWizardFlow'

// Lazy-load steps for code splitting
const ProposerStep = lazy(() =>
    import('./steps/ProposerStep').then((m) => ({ default: m.ProposerStep }))
)
const HistoryStep = lazy(() =>
    import('./steps/HistoryStep').then((m) => ({ default: m.HistoryStep }))
)
const CoverageConfigStep = lazy(() =>
    import('./steps/CoverageConfigStep').then((m) => ({
        default: m.CoverageConfigStep,
    }))
)
const ReviewStep = lazy(() =>
    import('./steps/ReviewStep').then((m) => ({ default: m.ReviewStep }))
)
const ResultsStep = lazy(() =>
    import('./steps/ResultsStep').then((m) => ({ default: m.ResultsStep }))
)

// =============================================================================
// Inner content (needs ProductConfigProvider above it)
// =============================================================================

const GTLQuoteContent: React.FC = () => {
    const { t } = useTranslation()
    const [searchParams] = useSearchParams()
    const { activeQuotation } = useGTLStore()

    const {
        formData,
        updateFormData,
        goNext,
        goBack,
        goToStep,
        currentStepKey,
        hasNext,
        hasBack,
        handleAddPlan,
        handleCalculatePlan,
        handleClonePlan,
        handleDeletePlan,
        handleSubmitPlan,
        isCalculating,
        handleSubmitQuotation,
        nextLabel,
        stpResults,
        submittedRefNo,
        proposerSubStep,
        setProposerSubStep,
        planDetailTab,
        setPlanDetailTab,
    } = useGTLWizardFlow()

    const wizardSteps = useMemo(() => getGTLWizardSteps(t as never), [t])

    // Determine business type from URL or stored data
    const businessType =
        searchParams.get('businessType') || GTL_BUSINESS_TYPES.NEW_BUSINESS
    const showHistory = GTL_HISTORY_BUSINESS_TYPES.has(businessType as never)

    // Filter steps — only show navigable core steps + History if applicable
    // Results step only appears after submission
    const hasSubmitted = stpResults.length > 0
    const activeSteps = useMemo(() => {
        let steps = wizardSteps.filter(
            (s) =>
                s.key !== GTL_WIZARD_STEPS.PAYMENT &&
                s.key !== GTL_WIZARD_STEPS.POLICY_ISSUED
        )
        if (!showHistory) {
            steps = steps.filter((s) => s.key !== GTL_WIZARD_STEPS.HISTORY)
        }
        if (!hasSubmitted) {
            steps = steps.filter((s) => s.key !== GTL_WIZARD_STEPS.RESULTS)
        }
        return steps
    }, [wizardSteps, showHistory, hasSubmitted])

    const currentStepIndex = activeSteps.findIndex(
        (s) => s.key === currentStepKey
    )
    const isReviewStep = currentStepKey === GTL_WIZARD_STEPS.REVIEW
    const isResultsStep = currentStepKey === GTL_WIZARD_STEPS.RESULTS

    const renderStep = useCallback(() => {
        switch (currentStepKey) {
            case GTL_WIZARD_STEPS.PROPOSER:
                return (
                    <Suspense fallback={<SectionLoader />}>
                        <ProposerStep
                            formData={formData}
                            updateFormData={updateFormData}
                            activeSubStep={proposerSubStep}
                            onSubStepChange={setProposerSubStep}
                        />
                    </Suspense>
                )
            case GTL_WIZARD_STEPS.HISTORY:
                return (
                    <Suspense fallback={<SectionLoader />}>
                        <HistoryStep />
                    </Suspense>
                )
            case GTL_WIZARD_STEPS.PLANS_MANAGER:
                return (
                    <Suspense fallback={<SectionLoader />}>
                        <CoverageConfigStep
                            formData={formData}
                            updateFormData={updateFormData}
                            onCalculatePlan={handleCalculatePlan}
                            onClonePlan={handleClonePlan}
                            onDeletePlan={handleDeletePlan}
                            onSubmitPlan={handleSubmitPlan}
                            onAddPlan={handleAddPlan}
                            isCalculating={isCalculating}
                            planDetailTab={planDetailTab}
                            onPlanDetailTabChange={setPlanDetailTab}
                        />
                    </Suspense>
                )
            case GTL_WIZARD_STEPS.REVIEW:
                return (
                    <Suspense fallback={<SectionLoader />}>
                        <ReviewStep onSubmit={handleSubmitQuotation} />
                    </Suspense>
                )
            case GTL_WIZARD_STEPS.RESULTS:
                return (
                    <Suspense fallback={<SectionLoader />}>
                        <ResultsStep
                            stpResults={stpResults}
                            submittedRefNo={submittedRefNo}
                        />
                    </Suspense>
                )
            default:
                return (
                    <div className="flex items-center justify-center min-h-[400px] text-muted-foreground">
                        {t(
                            'gtl.wizard.stepComingSoon',
                            'This step is coming soon'
                        )}
                    </div>
                )
        }
    }, [
        currentStepKey,
        formData,
        updateFormData,
        handleCalculatePlan,
        handleClonePlan,
        handleDeletePlan,
        handleSubmitPlan,
        handleAddPlan,
        isCalculating,
        handleSubmitQuotation,
        stpResults,
        submittedRefNo,
        proposerSubStep,
        setProposerSubStep,
        planDetailTab,
        setPlanDetailTab,
        t,
    ])

    return (
        <div className="flex flex-col h-full">
            {/* Step indicator */}
            <div className="border-b bg-card px-6 py-4">
                <div className="flex items-center gap-1 overflow-x-auto">
                    {activeSteps.map((step, index) => {
                        const isActive = step.key === currentStepKey
                        const isCompleted = index < currentStepIndex
                        const isClickable = index <= currentStepIndex + 1
                        return (
                            <div key={step.key} className="flex items-center">
                                {index > 0 && (
                                    <div
                                        className={`w-8 h-px mx-1 ${isCompleted ? 'bg-primary' : 'bg-border'}`}
                                    />
                                )}
                                <button
                                    type="button"
                                    onClick={() =>
                                        isClickable && goToStep(step.key)
                                    }
                                    disabled={!isClickable}
                                    className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm whitespace-nowrap transition-colors ${
                                        isActive
                                            ? 'bg-primary text-primary-foreground font-medium'
                                            : isCompleted
                                              ? 'bg-primary/10 text-primary cursor-pointer hover:bg-primary/20'
                                              : 'bg-muted text-muted-foreground'
                                    } ${!isClickable ? 'opacity-50 cursor-not-allowed' : ''}`}
                                >
                                    <span
                                        className={`w-5 h-5 flex items-center justify-center rounded-full text-xs ${
                                            isCompleted
                                                ? 'bg-primary text-primary-foreground'
                                                : 'bg-background/20'
                                        }`}
                                    >
                                        {isCompleted ? (
                                            <Check className="w-3 h-3" />
                                        ) : (
                                            index + 1
                                        )}
                                    </span>
                                    {step.label}
                                </button>
                            </div>
                        )
                    })}
                </div>
                {activeQuotation && (
                    <p className="text-xs text-muted-foreground mt-2">
                        Group: {activeQuotation.quotationgroupid} | Product: GTL
                        ({GTL_PRODUCT.PRODUCT_ID})
                    </p>
                )}
            </div>

            {/* Step content */}
            <div className="flex-1 overflow-auto">{renderStep()}</div>

            {/* Navigation footer — hidden on results step (it has its own actions) */}
            {!isResultsStep && (
                <div className="border-t bg-card px-6 py-3 flex items-center justify-between">
                    <div>
                        {hasBack && (
                            <Button
                                variant="outline"
                                size="sm"
                                icon={<ChevronLeft />}
                                onClick={goBack}
                            >
                                {t('gtl.wizard.nav.back', 'Back')}
                            </Button>
                        )}
                    </div>
                    <div className="flex items-center gap-3">
                        {hasNext && !isReviewStep && (
                            <Button
                                variant="primary"
                                size="sm"
                                icon={<ChevronRight />}
                                iconPosition="right"
                                onClick={goNext}
                            >
                                {nextLabel}
                            </Button>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}

// =============================================================================
// Exported component — wraps in ProductConfigProvider
// =============================================================================

export const GTLQuoteWizard = overridable('GTLQuoteWizard', () => {
    return (
        <ErrorBoundary label="GTL Quote Wizard">
            <ProductConfigProvider>
                <GTLQuoteContent />
            </ProductConfigProvider>
        </ErrorBoundary>
    )
})
