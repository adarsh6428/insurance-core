/**
 * GHI Quote Wizard
 * Handles GHI LOB products (GMC - Group Medical Cover)
 *
 * 7-step wizard for employer-employee group health insurance quotation.
 * Uses CRC's QuotationWizard for common infrastructure.
 * NOTE: All form state is managed by QuotationWizard - this component only defines steps and rendering.
 *
 * CONDITIONAL STEPS:
 * - History step is only visible for ROLLOVER and RENEWAL business types.
 *   Steps are dynamically renumbered so QuotationWizard navigation (step+1) works seamlessly.
 */
import React, { useCallback, useMemo, useEffect, useRef, useState } from 'react'
import { Users } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import {
    useProductConfig,
    ProductConfigProvider,
} from '@/context/ProductConfigContext'
import { useQuoteRouteParams } from '@/hooks/useQuoteRouteParams'

import {
    QuotationWizard,
    type FormValues,
    type RenderStepFn,
    type StepDefinition,
    type ValidationResult,
    type StepButtonConfig,
} from '@nvest-solutions/common-react-components'

import { useWizardSaveAdapter } from '@/modules/product/pages/NewBusiness/Shared/hooks/useWizardSaveAdapter'
import { useWizardUrlStep } from '@/modules/product/pages/NewBusiness/Shared/hooks/useWizardUrlStep'
import { IC_FIELD_COMPONENTS } from '@/modules/product/pages/NewBusiness/Shared/components/crc-field-components'
import {
    IC_WIZARD_SLOTS,
    icValidationError,
    enrichConfigForCRC,
} from '@/modules/product/pages/NewBusiness/Shared/components/wizard-slots'

// GHI step components
import {
    ProposerStep,
    HistoryStep,
    PlansManagerStep,
    ReviewStep,
} from './steps'

// GHI save flow
import { useGHISaveFlow } from './hooks/useGHISaveFlow'
import { storage } from '@/hooks/useStorage'

// Shared components
import {
    PaymentStep,
    PolicyIssuedStep,
} from '@modules/product/pages/NewBusiness/Shared/components'

// GHI config
import { getGHIWizardSteps } from './config/ghiConfig'
import {
    GHI_WIZARD_STEPS,
    GHI_BUSINESS_TYPES,
    GHI_HISTORY_BUSINESS_TYPES,
    GHI_PLAN_STATUS,
} from '../constants/ghi'
import { useGHIStore } from '../store/ghiStore'

// Types
import type { IGHIFormData } from '../types/ghi.types'

// Initial form data for GHI wizard
const initialFormData: IGHIFormData = {
    // GHI-specific arrays
    demography: [],
    coverageSections: {},

    // Generic repeater data
    repeaters: {},
}

/**
 * Helper to find step ID by key from the steps array
 */
const findStepId = (
    steps: { id: number; key?: string }[],
    key: string
): number | undefined => steps.find((s) => s.key === key)?.id

// Inner component that uses the config context
const GHIQuoteContent: React.FC = () => {
    const { lob, sublob, productId, productName } = useQuoteRouteParams()
    const { t } = useTranslation()
    const { initialStep, onStepChange } = useWizardUrlStep()
    const { config, loadConfig } = useProductConfig()
    // stepsRef is passed to useGHISaveFlow so it can compute the resume step
    // without callback churn (steps change on every businessType toggle)
    const stepsRef = useRef<StepDefinition[]>([])

    // Load product config on mount (was previously done by BaseQuoteWizard internally)
    useEffect(() => {
        if (!config && productId && lob && sublob) {
            loadConfig(parseInt(productId, 10), lob, sublob, productName)
        }
    }, [config, productId, lob, sublob, productName, loadConfig])

    // Track TYPEOFBUSINESS to conditionally show/hide History step.
    // Initialize from selectedConfig storage so that when resuming a ROLLOVER group,
    // the History step is included in the steps array BEFORE forceStepKey is consumed.
    // IMPORTANT: Only read from storage when there's a quotationgroupid (existing group).
    // Without this guard, a stale typeOfBusiness from a previously-opened group could
    // pollute a new application (updateObject merges, doesn't clear old keys).
    const [businessType, setBusinessType] = useState<string>(() => {
        const cfg = storage.getData<Record<string, string>>('selectedConfig')
        if (cfg?.quotationgroupid && cfg?.typeOfBusiness) {
            return cfg.typeOfBusiness
        }
        return GHI_BUSINESS_TYPES.NEW_BUSINESS
    })

    // Ref to track TYPEOFBUSINESS from QuotationWizard's formData (set during renderStep)
    // Used by useEffect to sync server-loaded data to state
    const formDataBizTypeRef = useRef<string | undefined>(undefined)

    // Sync businessType from server-loaded formData.
    // After QuotationWizard loads saved data, renderStep fires with updated formData.
    // The ref is updated during render, and this effect syncs it to state.
    useEffect(() => {
        const fromFormData = formDataBizTypeRef.current
        if (fromFormData && fromFormData !== businessType) {
            setBusinessType(fromFormData)
        }
    })

    const { handleStepSave } = useGHISaveFlow(stepsRef)

    // Reset GHI store for new applications (no quotationgroupid = fresh start)
    // Needed because Products page entry (handleCreateQuote) only clears sessionStorage,
    // not the in-memory Zustand store. GHI dashboard flows already call reset() before
    // navigation, so this only fires for the Products page entry point.
    useEffect(() => {
        const selectedConfig =
            storage.getData<Record<string, string>>('selectedConfig')
        if (!selectedConfig?.quotationgroupid) {
            useGHIStore.getState().reset()
        }
    }, [])

    // Keep selectedConfig.productid in sync with the URL productId param.
    // This handles direct URL access / bookmarks where navigation flows didn't
    // set productid in sessionStorage before landing on the wizard.
    useEffect(() => {
        if (productId) {
            storage.updateObject('selectedConfig', {
                productid: parseInt(productId, 10),
            })
        }
    }, [productId])

    // All wizard steps from config (static, with original IDs)
    const allSteps = getGHIWizardSteps((key: string, defaultValue: string) =>
        t(key, defaultValue)
    )

    // Filtered & renumbered steps based on businessType
    // History step is only included for ROLLOVER and RENEWAL
    const steps = useMemo(() => {
        const showHistory = (GHI_HISTORY_BUSINESS_TYPES as Set<string>).has(
            businessType
        )
        const filtered = showHistory
            ? allSteps
            : allSteps.filter((s) => s.key !== GHI_WIZARD_STEPS.HISTORY)
        // Renumber sequentially so QuotationWizard navigation (step+1) works
        return filtered.map((step, index) => ({ ...step, id: index + 1 }))
    }, [allSteps, businessType])

    // Keep stepsRef in sync so useGHISaveFlow can compute resume step
    stepsRef.current = steps

    const { onStepSave } = useWizardSaveAdapter({
        lob,
        sublob,
        productId: productId || '',
        steps,
    })

    // Dynamic step button configurations (keyed by actual step IDs)
    const stepButtonConfigs = useMemo((): Record<number, StepButtonConfig> => {
        const configs: Record<number, StepButtonConfig> = {}

        // Plans step: hide wizard footer when editing a plan (internal tab nav takes over)
        const plansId = findStepId(steps, GHI_WIZARD_STEPS.PLANS_MANAGER)
        if (plansId) {
            configs[plansId] = {
                hideNextButton: () => useGHIStore.getState().isEditingPlan,
                hidePrevButton: () => useGHIStore.getState().isEditingPlan,
            }
        }

        const reviewId = findStepId(steps, GHI_WIZARD_STEPS.REVIEW)
        if (reviewId) {
            configs[reviewId] = {
                nextLabel: t(
                    'ghi.review.proceedToPayment',
                    'Proceed to Payment'
                ),
                hideNextButton: (formData) =>
                    (formData as unknown as IGHIFormData).proposalSubmitted !==
                    true,
                hidePrevButton: (formData) =>
                    (formData as unknown as IGHIFormData).quoteSubmitted ===
                    true,
            }
        }

        const paymentId = findStepId(steps, GHI_WIZARD_STEPS.PAYMENT)
        if (paymentId) {
            configs[paymentId] = { hideNextButton: true, hidePrevButton: true }
        }

        const policyIssuedId = findStepId(steps, GHI_WIZARD_STEPS.POLICY_ISSUED)
        if (policyIssuedId) {
            configs[policyIssuedId] = {
                hideNextButton: true,
                hidePrevButton: true,
            }
        }

        return configs
    }, [steps, t])

    // Custom step validation for GHI — uses step key for stable matching
    const validateStep = useCallback(
        (step: number, data: FormValues): ValidationResult => {
            const stepDef = steps.find((s) => s.id === step)
            if (!stepDef) return { valid: true }

            switch (stepDef.key) {
                case GHI_WIZARD_STEPS.PLANS_MANAGER: {
                    const ghiData = data as unknown as IGHIFormData
                    // Demography check (moved from removed Policy Setup step)
                    if (
                        !ghiData.demography ||
                        ghiData.demography.length === 0
                    ) {
                        return {
                            valid: false,
                            message: t(
                                'ghi.validation.demographyRequired',
                                'Please enter demography details'
                            ),
                        }
                    }
                    const totalMembers = ghiData.demography.reduce(
                        (sum, row) => sum + row.countOfMembers,
                        0
                    )
                    if (totalMembers === 0) {
                        return {
                            valid: false,
                            message: t(
                                'ghi.validation.membersRequired',
                                'Total member count must be greater than 0'
                            ),
                        }
                    }
                    // Plan config check
                    const plans = useGHIStore.getState().planVariants
                    const hasConfiguredPlan = plans.some(
                        (p) => p.enabledCoversCount > 0
                    )
                    if (!hasConfiguredPlan) {
                        return {
                            valid: false,
                            message: t(
                                'ghi.validation.plansRequired',
                                'Please configure at least one plan'
                            ),
                        }
                    }
                    break
                }
                case GHI_WIZARD_STEPS.REVIEW: {
                    // Guard: cannot advance to Payment unless a plan is finalized
                    const ghiPlans = useGHIStore.getState().planVariants
                    const hasFinalizedPlan = ghiPlans.some(
                        (p) =>
                            p.status === GHI_PLAN_STATUS.FINALIZED ||
                            p.isFinalized
                    )
                    if (!hasFinalizedPlan) {
                        return {
                            valid: false,
                            message: t(
                                'ghi.validation.finalizePlanFirst',
                                'Please finalize a plan before proceeding to payment'
                            ),
                        }
                    }
                    break
                }
                case GHI_WIZARD_STEPS.PAYMENT: {
                    const ghiData = data as unknown as IGHIFormData
                    if (ghiData.payment?.paymentStatus !== 'success') {
                        return {
                            valid: false,
                            message: t(
                                'wizard.paymentRequired',
                                'Payment is required'
                            ),
                        }
                    }
                    break
                }
            }
            return { valid: true }
        },
        [steps, t]
    )

    // Render step content — CRC RenderStepFn signature (options bag)
    const renderStep: RenderStepFn = useCallback(
        (
            stepId: number,
            formData: FormValues,
            updateFormData: (updates: FormValues) => void,
            errorFields: Set<string>,
            options
        ): React.ReactNode => {
            const { readOnly, goToStep, activeSubStep, onSubStepChange } =
                options
            const ghiData = formData as unknown as IGHIFormData
            const ghiUpdate = updateFormData as unknown as (
                updates: Partial<IGHIFormData>,
                options?: { source?: 'user' | 'sync' | 'formula' }
            ) => void

            // Track TYPEOFBUSINESS from formData for server sync detection
            const currentBizType = (
                formData as unknown as Record<string, unknown>
            ).TYPEOFBUSINESS as string | undefined
            formDataBizTypeRef.current = currentBizType

            // Wrap updateFormData to intercept TYPEOFBUSINESS changes from user interaction
            const wrappedUpdateFormData = (
                updates: Partial<IGHIFormData>,
                opts?: { source?: 'user' | 'sync' | 'formula' }
            ) => {
                const newBizType = (updates as Record<string, unknown>)
                    .TYPEOFBUSINESS as string | undefined
                if (newBizType !== undefined) {
                    setBusinessType(newBizType)
                }
                ghiUpdate(updates, opts)
            }

            const stepDef = steps.find((s) => s.id === stepId)
            if (!stepDef) return null

            switch (stepDef.key) {
                case GHI_WIZARD_STEPS.PROPOSER:
                    return (
                        <ProposerStep
                            formData={ghiData}
                            updateFormData={wrappedUpdateFormData}
                            errorFields={errorFields}
                            readOnly={readOnly}
                            activeSubStep={activeSubStep}
                            onSubStepChange={onSubStepChange}
                        />
                    )
                case GHI_WIZARD_STEPS.HISTORY:
                    return (
                        <HistoryStep
                            formData={ghiData}
                            updateFormData={wrappedUpdateFormData}
                            errorFields={errorFields}
                            readOnly={readOnly}
                            groupId={
                                (formData as unknown as Record<string, string>)
                                    .quotationgroupid
                            }
                        />
                    )
                case GHI_WIZARD_STEPS.PLANS_MANAGER: {
                    const paymentId = findStepId(
                        steps,
                        GHI_WIZARD_STEPS.PAYMENT
                    )
                    const reviewId = findStepId(steps, GHI_WIZARD_STEPS.REVIEW)
                    return (
                        <PlansManagerStep
                            formData={ghiData}
                            updateFormData={wrappedUpdateFormData}
                            errorFields={errorFields}
                            readOnly={readOnly}
                            activeSubStep={activeSubStep}
                            onSubStepChange={onSubStepChange}
                            onNavigateToReview={
                                reviewId ? () => goToStep(reviewId) : undefined
                            }
                            onNavigateToPayment={
                                paymentId
                                    ? () => {
                                          // Map finalized plan premium to formData for Payment step
                                          const finalizedPlan = useGHIStore
                                              .getState()
                                              .planVariants.find(
                                                  (p) =>
                                                      p.status ===
                                                          GHI_PLAN_STATUS.FINALIZED ||
                                                      p.isFinalized
                                              )
                                          if (finalizedPlan?.premiumData) {
                                              wrappedUpdateFormData({
                                                  premiumAmount:
                                                      finalizedPlan.premiumData
                                                          .finalPremium,
                                                  premiumData: {
                                                      totalPayablePremium:
                                                          finalizedPlan
                                                              .premiumData
                                                              .finalPremium,
                                                      grossPremium:
                                                          finalizedPlan
                                                              .premiumData
                                                              .netPremium,
                                                      totalPremium:
                                                          finalizedPlan
                                                              .premiumData
                                                              .finalPremium,
                                                  },
                                                  proposerName:
                                                      (
                                                          ghiData as unknown as Record<
                                                              string,
                                                              string
                                                          >
                                                      ).CLIENTNAME ||
                                                      (
                                                          ghiData as unknown as Record<
                                                              string,
                                                              string
                                                          >
                                                      ).PROPOSERNAME ||
                                                      '',
                                              } as unknown as Partial<IGHIFormData>)
                                          }
                                          goToStep(paymentId)
                                      }
                                    : undefined
                            }
                        />
                    )
                }
                case GHI_WIZARD_STEPS.REVIEW: {
                    const paymentId = findStepId(
                        steps,
                        GHI_WIZARD_STEPS.PAYMENT
                    )
                    return (
                        <ReviewStep
                            formData={ghiData}
                            updateFormData={wrappedUpdateFormData}
                            onEditStep={goToStep}
                            wizardSteps={steps}
                            viewMode={readOnly}
                            readOnly={readOnly}
                            onNavigateToPayment={
                                paymentId
                                    ? () => {
                                          // Map finalized plan data to payment step expected shape
                                          const finalizedPlan = useGHIStore
                                              .getState()
                                              .planVariants.find(
                                                  (p) =>
                                                      p.status ===
                                                          GHI_PLAN_STATUS.FINALIZED ||
                                                      p.isFinalized
                                              )
                                          if (finalizedPlan?.premiumData) {
                                              const paymentData = {
                                                  premiumAmount:
                                                      finalizedPlan.premiumData
                                                          .finalPremium,
                                                  premiumData: {
                                                      totalPayablePremium:
                                                          finalizedPlan
                                                              .premiumData
                                                              .finalPremium,
                                                      grossPremium:
                                                          finalizedPlan
                                                              .premiumData
                                                              .netPremium,
                                                      totalPremium:
                                                          finalizedPlan
                                                              .premiumData
                                                              .finalPremium,
                                                  },
                                                  proposerName:
                                                      (
                                                          ghiData as unknown as Record<
                                                              string,
                                                              string
                                                          >
                                                      ).CLIENTNAME ||
                                                      (
                                                          ghiData as unknown as Record<
                                                              string,
                                                              string
                                                          >
                                                      ).PROPOSERNAME ||
                                                      '',
                                              } as unknown as Partial<IGHIFormData>
                                              wrappedUpdateFormData(paymentData)
                                          }
                                          goToStep(paymentId)
                                      }
                                    : undefined
                            }
                        />
                    )
                }
                case GHI_WIZARD_STEPS.PAYMENT: {
                    const policyIssuedId = findStepId(
                        steps,
                        GHI_WIZARD_STEPS.POLICY_ISSUED
                    )
                    return (
                        <PaymentStep
                            formData={ghiData}
                            updateFormData={wrappedUpdateFormData}
                            onProceedToPolicy={() =>
                                policyIssuedId && goToStep(policyIssuedId)
                            }
                        />
                    )
                }
                case GHI_WIZARD_STEPS.POLICY_ISSUED:
                    return (
                        <PolicyIssuedStep
                            formData={ghiData}
                            updateFormData={wrappedUpdateFormData}
                        />
                    )
                default:
                    return null
            }
        },
        [steps]
    )

    // Loading state while product config loads
    if (!config) {
        return (
            <div className="flex items-center justify-center min-h-100">
                <div className="text-center space-y-3">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent mx-auto" />
                    <h2 className="text-lg font-medium text-foreground">
                        Loading Product Configuration...
                    </h2>
                </div>
            </div>
        )
    }

    return (
        <QuotationWizard
            config={enrichConfigForCRC(config)}
            wizardConfig={{
                lob,
                sublob,
                productId: productId || '',
                productName,
                companycode: '',
            }}
            steps={steps}
            initialFormData={initialFormData as unknown as FormValues}
            renderStep={renderStep}
            validateStep={validateStep}
            initialStep={initialStep}
            onStepChange={onStepChange}
            onStepSave={onStepSave}
            showViewAllMode={true}
            stepButtonConfigs={stepButtonConfigs}
            icon={<Users className="w-5 h-5 md:w-6 md:h-6" />}
            slots={IC_WIZARD_SLOTS}
            onValidationError={icValidationError}
            fieldComponents={IC_FIELD_COMPONENTS}
            columns={3}
        />
    )
}

// Main component with provider
export const GHIQuoteWizard: React.FC = () => {
    return (
        <ProductConfigProvider>
            <GHIQuoteContent />
        </ProductConfigProvider>
    )
}

export default GHIQuoteWizard
