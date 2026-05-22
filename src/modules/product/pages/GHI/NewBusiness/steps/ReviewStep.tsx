/**
 * ReviewStep - GHI LOB Review Step
 * Uses shared BaseReviewStep with GHI-specific step configuration.
 *
 * Key difference from other LOBs: GHI uses validateAndCalculate (server-side
 * data) for premium calculation instead of the standard calculateQuote pipeline.
 * This is handled via the customCalculate prop + ghiPremiumAdapter.
 */
import React, { useMemo, useCallback, useState } from 'react'
import { useFormContext } from 'react-hook-form'
import {
    Star,
    Layers,
    CheckCircle2,
    XCircle,
    Lock,
    ArrowRight,
} from 'lucide-react'
import clsx from 'clsx'
import {
    BaseReviewStep,
    type ReviewStepConfig,
    type StepDefinition,
} from '@modules/product/pages/NewBusiness/Shared/components'
import type { IGHIFormData } from '../../types/ghi.types'
import { useProductConfig } from '@/context/ProductConfigContext'
import { useTranslation } from '@/context/LanguageContext'
import {
    GHI_WIZARD_STEPS,
    GHI_HISTORY_BUSINESS_TYPES,
    GHI_PLAN_STATUS,
} from '../../constants/ghi'
import { useGHIStore } from '../../store/ghiStore'
import { formatCurrency } from '@/constants/currency'

// GHI step components for review rendering
import { ProposerStep } from './ProposerStep'
import { HistoryStep } from './HistoryStep'
import { PlansReviewContent } from './PlansReviewContent'

// GHI-specific
import { GHISummaryBanner } from '../components/GHISummaryBanner'
import { PlanComparisonDrawer } from '../components/PlanComparisonDrawer'
import { calculateGHIPremium } from '../utils/ghiPremiumAdapter'

// Component registry - maps GHI wizard step keys to components
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const STEP_COMPONENTS: Record<string, React.FC<any>> = {
    [GHI_WIZARD_STEPS.PROPOSER]: ProposerStep,
    [GHI_WIZARD_STEPS.HISTORY]: HistoryStep,
    [GHI_WIZARD_STEPS.PLANS_MANAGER]: PlansReviewContent,
}

// Icon colors for each step (cycling through)
const ICON_COLORS = [
    'text-primary-600 dark:text-primary-400',
    'text-blue-600 dark:text-blue-400',
    'text-green-600 dark:text-green-400',
    'text-orange-600 dark:text-orange-400',
    'text-purple-600 dark:text-purple-400',
]

interface ReviewStepProps {
    formData: IGHIFormData
    updateFormData: (updates: Partial<IGHIFormData>) => void
    onEditStep: (stepIndex: number, subStep?: number) => void
    wizardSteps: StepDefinition[]
    viewMode?: boolean
    readOnly?: boolean
    onNavigateToPayment?: () => void
    showProposalSection?: boolean
}

export const ReviewStep: React.FC<ReviewStepProps> = ({
    formData,
    updateFormData,
    onEditStep,
    wizardSteps,
    viewMode = false,
    readOnly = false,
    onNavigateToPayment,
}) => {
    const formContext = useFormContext()
    const resolvedFormData = formData ??
        (formContext?.getValues() as unknown as IGHIFormData) ?? {
            demography: [],
            coverageSections: {},
            repeaters: {},
        }
    const resolvedUpdateFormData = useCallback(
        (updates: Partial<IGHIFormData>) => {
            if (updateFormData) {
                updateFormData(updates)
            } else if (formContext) {
                Object.entries(updates).forEach(([key, value]) => {
                    formContext.setValue(key, value)
                })
            }
        },
        [updateFormData, formContext]
    )
    const { t } = useTranslation()
    const { config, getCoverageSections } = useProductConfig()
    const { planVariants, setComparisonOpen, activePlanId, updatePlanVariant } =
        useGHIStore()
    const [selectedPlanForProposal, setSelectedPlanForProposal] =
        useState<string>(() => {
            if (
                activePlanId &&
                planVariants.some((p) => p.quotationid === activePlanId)
            ) {
                return activePlanId
            }
            return (
                planVariants.find((p) => p.isPrimary)?.quotationid ||
                planVariants[0]?.quotationid ||
                ''
            )
        })

    const plansStepId = useMemo(() => {
        return wizardSteps.find((s) => s.key === GHI_WIZARD_STEPS.PLANS_MANAGER)
            ?.id
    }, [wizardSteps])

    const hasPremiumData = !!(formData as unknown as Record<string, unknown>)
        .premiumData

    const [activeSubSteps, setActiveSubSteps] = useState<
        Record<string, number>
    >({})

    const handleSubStepChange = useCallback(
        (stepKey: string, subStep: number) => {
            setActiveSubSteps((prev) => ({ ...prev, [stepKey]: subStep }))
        },
        []
    )

    // Build step configs from wizard step definitions
    // Steps with subSteps are expanded into per-sub-step review sections for deep-linking
    const stepConfigs = useMemo<ReviewStepConfig[]>(() => {
        const businessType = (formData as unknown as Record<string, string>)
            .TYPEOFBUSINESS
        const configs: ReviewStepConfig[] = []
        let colorIndex = 0

        // Filter to data steps with components in registry
        // History step only included for ROLLOVER/RENEWAL
        const dataSteps = wizardSteps.filter((s) => {
            if (s.category && s.category !== 'data') return false
            if (
                s.key === GHI_WIZARD_STEPS.HISTORY &&
                !(GHI_HISTORY_BUSINESS_TYPES as ReadonlySet<string>).has(
                    businessType
                )
            )
                return false
            if (!s.key || !STEP_COMPONENTS[s.key]) return false
            return true
        })

        for (const step of dataSteps) {
            const stepKey = step.key!
            const StepIcon = step.icon

            if (step.subSteps && step.subSteps.length > 0) {
                // One card per parent step — substeps render as tabs inside the component
                const iconColor = ICON_COLORS[colorIndex % ICON_COLORS.length]
                colorIndex++
                const currentSub = activeSubSteps[stepKey] ?? 0

                configs.push({
                    stepIndex: step.id,
                    stepKey,
                    title: step.name,
                    icon: StepIcon ? (
                        <StepIcon className="w-5 h-5" />
                    ) : undefined,
                    iconColor,
                    Component: STEP_COMPONENTS[stepKey],
                    componentProps: {
                        activeSubStep: currentSub,
                        onSubStepChange: (sub: number) =>
                            handleSubStepChange(stepKey, sub),
                    },
                    subStep: currentSub,
                })
            } else {
                // Single section for steps without subSteps
                const iconColor = ICON_COLORS[colorIndex % ICON_COLORS.length]
                colorIndex++

                configs.push({
                    stepIndex: step.id,
                    stepKey,
                    title: step.name,
                    icon: StepIcon ? (
                        <StepIcon className="w-5 h-5" />
                    ) : undefined,
                    iconColor,
                    Component: STEP_COMPONENTS[stepKey],
                })
            }
        }

        return configs
    }, [wizardSteps, formData, activeSubSteps, handleSubStepChange])

    // Coverage counts for summary banner
    const formValues = formData as unknown as Record<string, string>
    const allCoverageSections = getCoverageSections()

    const { enabledCoverages, totalCoverages } = useMemo(() => {
        let enabled = 0
        for (const section of allCoverageSections) {
            if (formValues[`${section.code}_FLAG`] === 'Y') {
                enabled++
            }
        }
        return {
            enabledCoverages: enabled,
            totalCoverages: allCoverageSections.length,
        }
    }, [allCoverageSections, formValues])

    // Build coverage map for premium breakdown
    // GHI may not have productcoveragemap populated — fall back to coverageSections
    const coverageMap = useMemo(() => {
        if (config?.coverageMap && config.coverageMap.length > 0) {
            return config.coverageMap
        }
        if (!config?.coverageSections) return []
        return Object.values(config.coverageSections)
            .sort((a, b) => a.order - b.order)
            .map((s) => ({ coveragecode: s.code, coveragename: s.name }))
    }, [config])

    // Custom premium calculation via GHI adapter — unwrap to ParsedPremiumData for BaseReviewStep
    const customCalculate = useCallback(async () => {
        const result = await calculateGHIPremium(
            formData,
            coverageMap,
            selectedPlanForProposal
        )

        // Sync full calculation result to GHI store so Plans page has everything
        if (selectedPlanForProposal) {
            updatePlanVariant(selectedPlanForProposal, {
                premiumData: {
                    basePremium: result.premiumData.basePremium,
                    netPremium: result.premiumData.netPremium,
                    gstAmount: result.premiumData.totalTax,
                    finalPremium: result.premiumData.finalPremium,
                    coveragePremiums: result.premiumData.addonPremiums.map(
                        (a) => ({
                            coverageCode: a.code,
                            coverageName: a.name,
                            premium: a.premium,
                        })
                    ),
                },
                stpResult: result.stpResult,
                stpFailedRules: result.stpFailedRules,
                isDirty: false,
                status: 'CALCULATED',
                lastCalculatedAt: new Date().toISOString(),
                calculationError: null,
            })
        }

        return result.premiumData
    }, [formData, coverageMap, selectedPlanForProposal, updatePlanVariant])

    // Render summary banner
    const renderSummary = useCallback(
        () => (
            <GHISummaryBanner
                formData={formData}
                totalCoverages={totalCoverages}
                enabledCoverages={enabledCoverages}
            />
        ),
        [formData, totalCoverages, enabledCoverages]
    )

    return (
        <>
            {/* Plan summary section (multi-plan only) */}
            {planVariants.length > 1 && (
                <div className="mb-6">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">
                        {t('ghi.review.planOptions', 'Plan Options')} (
                        {planVariants.length})
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                        {planVariants.map((plan) => (
                            <button
                                key={plan.quotationid}
                                type="button"
                                onClick={() =>
                                    setSelectedPlanForProposal(plan.quotationid)
                                }
                                className={clsx(
                                    'relative p-4 rounded-xl border text-left transition-all',
                                    plan.quotationid === selectedPlanForProposal
                                        ? 'border-primary-400 dark:border-primary-500 ring-2 ring-primary-200 dark:ring-primary-800 bg-primary-50/50 dark:bg-primary-900/10'
                                        : 'border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-gray-300 dark:hover:border-slate-600'
                                )}
                            >
                                {/* Radio indicator */}
                                <div className="flex items-center gap-2 mb-2">
                                    <div
                                        className={clsx(
                                            'w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0',
                                            plan.quotationid ===
                                                selectedPlanForProposal
                                                ? 'border-primary-500'
                                                : 'border-gray-300 dark:border-slate-600'
                                        )}
                                    >
                                        {plan.quotationid ===
                                            selectedPlanForProposal && (
                                            <div className="w-2 h-2 rounded-full bg-primary-500" />
                                        )}
                                    </div>
                                    <span className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                                        {plan.planName}
                                    </span>
                                    {plan.isPrimary && (
                                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 flex-shrink-0" />
                                    )}
                                </div>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                                    {t(
                                        'ghi.review.coversEnabled',
                                        '{{count}} covers enabled',
                                        { count: plan.enabledCoversCount }
                                    )}
                                </p>
                                {plan.premiumData ? (
                                    <>
                                        <p className="text-base font-bold text-gray-900 dark:text-gray-100">
                                            {formatCurrency(
                                                plan.premiumData.finalPremium
                                            )}
                                        </p>
                                        {plan.stpResult && (
                                            <span
                                                className={clsx(
                                                    'inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold',
                                                    plan.stpResult === 'PASS'
                                                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                                        : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                                )}
                                            >
                                                {plan.stpResult === 'PASS' ? (
                                                    <CheckCircle2 className="w-3 h-3" />
                                                ) : (
                                                    <XCircle className="w-3 h-3" />
                                                )}
                                                STP {plan.stpResult}
                                            </span>
                                        )}
                                    </>
                                ) : (
                                    <p className="text-sm text-gray-400 italic">
                                        {t(
                                            'ghi.review.notCalculated',
                                            'Not calculated'
                                        )}
                                    </p>
                                )}
                            </button>
                        ))}
                    </div>
                    {planVariants.length >= 2 && (
                        <button
                            type="button"
                            onClick={() => setComparisonOpen(true)}
                            className="text-sm font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300"
                        >
                            {t('ghi.review.compareAll', 'Compare All Plans')}
                        </button>
                    )}
                </div>
            )}

            {/* Navigate to Plans — visible after premium calculation */}
            {hasPremiumData &&
                plansStepId != null &&
                !viewMode &&
                !readOnly && (
                    <div className="mb-6 flex items-center justify-between bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl px-5 py-4">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 bg-primary-100 dark:bg-primary-900/30 rounded-lg flex items-center justify-center flex-shrink-0">
                                <Layers className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                    {t(
                                        'ghi.review.modifyPlansTitle',
                                        'Modify Plan Configuration'
                                    )}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                    {t(
                                        'ghi.review.modifyPlansDesc',
                                        'Adjust coverages, add new plans, or update plan settings'
                                    )}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => onEditStep(plansStepId!)}
                            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-primary-200 dark:border-primary-800 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 hover:bg-primary-100 dark:hover:bg-primary-900/30 transition-colors"
                        >
                            <Layers className="w-4 h-4" />
                            {t('ghi.review.goToPlans', 'Go to Plans')}
                        </button>
                    </div>
                )}

            {/* Continue to Payment — visible when a plan is finalized */}
            {(() => {
                const finalizedPlan = planVariants.find(
                    (p) =>
                        p.status === GHI_PLAN_STATUS.FINALIZED || p.isFinalized
                )
                if (
                    !finalizedPlan ||
                    !onNavigateToPayment ||
                    viewMode ||
                    readOnly
                )
                    return null
                return (
                    <div className="mb-6 flex items-center justify-between bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded-xl px-5 py-4">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg flex items-center justify-center flex-shrink-0">
                                <Lock className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                    {t(
                                        'ghi.review.planFinalized',
                                        'Plan Finalized'
                                    )}{' '}
                                    — {finalizedPlan.planName}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                    {finalizedPlan.premiumData
                                        ? `${t('ghi.review.premium', 'Premium')}: ${formatCurrency(finalizedPlan.premiumData.finalPremium)}`
                                        : t(
                                              'ghi.review.proposalReady',
                                              'Proposal created. Ready for payment.'
                                          )}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={onNavigateToPayment}
                            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white transition-colors"
                        >
                            {t(
                                'ghi.review.continueToPayment',
                                'Continue to Payment'
                            )}
                            <ArrowRight className="w-4 h-4" />
                        </button>
                    </div>
                )
            })()}

            <BaseReviewStep
                formData={resolvedFormData as Record<string, unknown>}
                updateFormData={
                    resolvedUpdateFormData as (
                        updates: Record<string, unknown>
                    ) => void
                }
                onEditStep={onEditStep}
                editMode="navigate"
                lob="GHI"
                sublob="GMC"
                stepConfigs={stepConfigs}
                viewMode={viewMode}
                readOnly={readOnly}
                renderSummary={renderSummary}
                customCalculate={customCalculate}
            />

            {/* Plan comparison drawer */}
            {planVariants.length > 1 && <PlanComparisonDrawer />}
        </>
    )
}

export default ReviewStep
