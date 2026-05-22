/**
 * GHI Proposal Wizard (Proposal Page)
 * Loaded from an approved quote — all quote data pre-fills via syncWithServer.
 *
 * Steps: Proposal → Review (with proposal submission) → Payment → PolicyIssued
 * The Review step shows full data read-only + Declaration + Submit Proposal.
 * Quote-phase steps (Proposer, History, Plans) were completed on the quotation page.
 *
 * CONDITIONAL STEPS:
 * - History step visibility depends on TYPEOFBUSINESS (same as quotation page).
 */
import React, { useCallback, useMemo, useState, useEffect, useRef } from 'react'
import { Users, ClipboardList } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import {
    useProductConfig,
    ProductConfigProvider,
} from '@/context/ProductConfigContext'
import { useQuoteRouteParams } from '@/hooks/useQuoteRouteParams'
import { storage } from '@/hooks/useStorage'
import { CALC_STEPS } from '@/constants/api'

import {
    QuotationWizard,
    type FormValues,
    type RenderStepFn,
    type StepDefinition,
    type ValidationResult,
    type StepButtonConfig,
} from '@nvest-solutions/common-react-components'

import { useWizardSaveAdapter } from '../../Shared/hooks/useWizardSaveAdapter'
import { useWizardUrlStep } from '../../Shared/hooks/useWizardUrlStep'
import { IC_FIELD_COMPONENTS } from '@/modules/product/pages/NewBusiness/Shared/components/crc-field-components'
import {
    IC_WIZARD_SLOTS,
    icValidationError,
    enrichConfigForCRC,
} from '../../Shared/components/wizard-slots'

// GHI step components
import { ReviewStep } from '@modules/product/pages/GHI/NewBusiness/steps/ReviewStep'

// Shared components
import { PaymentStep, PolicyIssuedStep } from '../../Shared/components'
import { ProposalSectionsStep } from '../shared/components'

// GHI config
import { getGHIWizardSteps } from '@modules/product/pages/GHI/NewBusiness/config/ghiConfig'
import {
    GHI_WIZARD_STEPS,
    GHI_BUSINESS_TYPES,
    GHI_HISTORY_BUSINESS_TYPES,
} from '@modules/product/pages/GHI/constants/ghi'
import { useGHIStore } from '@modules/product/pages/GHI/store/ghiStore'
import { useGHISaveFlow } from '@modules/product/pages/GHI/NewBusiness/hooks/useGHISaveFlow'

// Types
import type { IGHIFormData } from '@modules/product/pages/GHI/types/ghi.types'

// Initial form data for GHI wizard
const initialFormData: IGHIFormData = {
    demography: [],
    coverageSections: {},
    repeaters: {},
}

/**
 * Helper to find step ID by key from the steps array
 */
const findStepId = (
    steps: { id: number; key?: string }[],
    key: string
): number | undefined => steps.find((s) => s.key === key)?.id

const GHIProposalContent: React.FC = () => {
    const { lob, sublob, productId, productName } = useQuoteRouteParams()
    const { t } = useTranslation()
    const { initialStep, onStepChange } = useWizardUrlStep()
    const { config, loadConfig } = useProductConfig()
    const stepsRef = useRef<StepDefinition[]>([])
    const { handleStepSave } = useGHISaveFlow(stepsRef)

    // Load product config on mount — must use calcStep='PROP' for proposal config
    useEffect(() => {
        if (!config && productId && lob && sublob) {
            const selectedConfig = storage.getData<{ quotationid?: string }>(
                'selectedConfig'
            )
            const proposalInputParams = selectedConfig?.quotationid
                ? { quotationid: selectedConfig.quotationid }
                : undefined
            loadConfig(
                parseInt(productId, 10),
                lob,
                sublob,
                productName,
                undefined,
                CALC_STEPS.PROPOSAL,
                proposalInputParams
            )
        }
    }, [config, productId, lob, sublob, productName, loadConfig])

    // Reset GHI store for new applications
    useEffect(() => {
        const selectedConfig =
            storage.getData<Record<string, string>>('selectedConfig')
        if (!selectedConfig?.quotationgroupid) {
            useGHIStore.getState().reset()
        }
    }, [])

    // Track TYPEOFBUSINESS to conditionally show/hide History step
    const [businessType, setBusinessType] = useState<string>(
        GHI_BUSINESS_TYPES.NEW_BUSINESS
    )
    const formDataBizTypeRef = useRef<string | undefined>(undefined)

    // Sync businessType from server-loaded formData
    useEffect(() => {
        const fromFormData = formDataBizTypeRef.current
        if (fromFormData && fromFormData !== businessType) {
            setBusinessType(fromFormData)
        }
    })

    // Full wizard steps (includes Review, Payment, PolicyIssued)
    // Prepend proposal step before all other steps
    const proposalStep: StepDefinition = {
        id: 0, // Will be renumbered below
        key: 'proposal',
        name: t('proposal.steps.proposal', 'Proposal'),
        icon: ClipboardList,
        category: 'data',
        sections: [
            'HEALTHINPUTSECTION',
            'TRUSTEESECTION',
            'BENEFICIARYSECTION',
            'DOCUMENTSECTION',
            'COMMUNICATIONPREFERENCESECTION',
            'APPOINTEESECTION',
            'INSUREDSECTION',
            'PAYORSECTION',
            'ASSIGNEESECTION',
            'PROPOSERSECTION',
            'PAYOUTSECTION',
            'NOMINEEDETAILSSECTION',
        ],
    }
    const allSteps = [
        proposalStep,
        ...getGHIWizardSteps((key: string, defaultValue: string) =>
            t(key, defaultValue)
        ),
    ]

    // Proposal steps: keep all steps but renumber based on History visibility
    const steps = useMemo(() => {
        const showHistory = (GHI_HISTORY_BUSINESS_TYPES as Set<string>).has(
            businessType
        )
        const filtered = showHistory
            ? allSteps
            : allSteps.filter((s) => s.key !== GHI_WIZARD_STEPS.HISTORY)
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

    // Step button configurations
    const stepButtonConfigs = useMemo((): Record<number, StepButtonConfig> => {
        const configs: Record<number, StepButtonConfig> = {}

        // Review step: show proceed to payment only after proposal submission
        const reviewId = findStepId(steps, GHI_WIZARD_STEPS.REVIEW)
        if (reviewId) {
            configs[reviewId] = {
                nextLabel: t('wizard.proceedToPayment'),
                hideNextButton: (formData) =>
                    (
                        formData as unknown as IGHIFormData & {
                            proposalSubmitted?: boolean
                        }
                    ).proposalSubmitted !== true,
                hidePrevButton: (formData) =>
                    (
                        formData as unknown as IGHIFormData & {
                            quoteSubmitted?: boolean
                        }
                    ).quoteSubmitted === true,
            }
        }

        // Payment & PolicyIssued: hide navigation buttons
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

    // Custom step validation
    const validateStep = useCallback(
        (step: number, data: FormValues): ValidationResult => {
            const stepDef = steps.find((s) => s.id === step)
            if (!stepDef) return { valid: true }

            switch (stepDef.key) {
                case GHI_WIZARD_STEPS.PAYMENT:
                    if (
                        (
                            data as unknown as IGHIFormData & {
                                payment?: { paymentStatus?: string }
                            }
                        ).payment?.paymentStatus !== 'success'
                    ) {
                        return {
                            valid: false,
                            message: t('wizard.paymentRequired'),
                        }
                    }
                    break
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
            const { readOnly, goToStep } = options
            const ghiData = formData as unknown as IGHIFormData
            const ghiUpdate = updateFormData as unknown as (
                updates: Partial<IGHIFormData>
            ) => void

            const currentBizType = (
                formData as unknown as Record<string, unknown>
            ).TYPEOFBUSINESS as string | undefined
            formDataBizTypeRef.current = currentBizType

            const stepDef = steps.find((s) => s.id === stepId)
            if (!stepDef) return null

            switch (stepDef.key) {
                case 'proposal':
                    return (
                        <ProposalSectionsStep
                            formData={
                                formData as unknown as Record<string, unknown>
                            }
                            updateFormData={
                                updateFormData as unknown as (
                                    updates: Record<string, unknown>
                                ) => void
                            }
                            errorFields={errorFields}
                            readOnly={false}
                        />
                    )
                case GHI_WIZARD_STEPS.REVIEW:
                    return (
                        <ReviewStep
                            formData={ghiData}
                            updateFormData={ghiUpdate}
                            onEditStep={goToStep}
                            wizardSteps={steps}
                            readOnly={readOnly}
                            showProposalSection={true}
                        />
                    )
                case GHI_WIZARD_STEPS.PAYMENT: {
                    const policyIssuedId = findStepId(
                        steps,
                        GHI_WIZARD_STEPS.POLICY_ISSUED
                    )
                    return (
                        <PaymentStep
                            formData={ghiData}
                            updateFormData={ghiUpdate}
                            onProceedToPolicy={() => {
                                if (policyIssuedId) goToStep(policyIssuedId)
                            }}
                        />
                    )
                }
                case GHI_WIZARD_STEPS.POLICY_ISSUED:
                    return (
                        <PolicyIssuedStep
                            formData={ghiData}
                            updateFormData={ghiUpdate}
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
            wizardType="proposal"
        />
    )
}

export const GHIProposalWizard: React.FC = () => {
    return (
        <ProductConfigProvider>
            <GHIProposalContent />
        </ProductConfigProvider>
    )
}
