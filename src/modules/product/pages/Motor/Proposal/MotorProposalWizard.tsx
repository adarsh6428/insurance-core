/**
 * Motor Proposal Wizard
 * Separate page for completing a motor insurance proposal after quote finalization.
 * Loaded from /product/motor/proposal?quotationId=...&proposalId=...&productId=...&lob=...&sublob=...
 *
 * Steps: Proposer & Nominee → Vehicle & Financial → Documents → Review → Payment → Policy Issued
 * Proposal fields are rendered dynamically via DynamicSectionRenderer (calcstep='PROP').
 */
import React, { useCallback, useEffect, useRef } from 'react'
import { Car, Upload, User, Truck } from 'lucide-react'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { overridable } from '@/lib/overridable'
import { useTranslation } from '@/context/LanguageContext'
import {
    ProductConfigProvider,
    useProductConfig,
} from '@/context/ProductConfigContext'
import { CALC_STEPS } from '@/constants/api'

import { WizardHeader } from '../../NewBusiness/Shared/components/WizardHeader'
import { StepProgressBar } from '../../NewBusiness/Shared/components/StepProgressBar'
import type { StepDefinition } from '../../NewBusiness/Shared/components/StepProgressBar'

import {
    useMotorProposalWizard,
    MOTOR_PROPOSAL_STEPS,
    type MotorProposalStep,
} from './hooks/useMotorProposalWizard'
import { MotorProposalDataStep } from './steps/MotorProposalDataStep'
import type { MotorProposalSectionName } from './steps/MotorProposalDataStep'
import { MotorProposerNomineeStep } from './steps/MotorProposerNomineeStep'
import { DocumentsStep } from './steps/DocumentsStep'
import { ProposalReviewStep } from './steps/ProposalReviewStep'
import { ProposalPaymentStep } from './steps/ProposalPaymentStep'
import { ProposalPolicyIssuedStep } from './steps/ProposalPolicyIssuedStep'

// ─── Step definitions ─────────────────────────────────────────────────────────

const PROPOSAL_STEP_DEFINITIONS: StepDefinition[] = [
    {
        id: 1,
        key: MOTOR_PROPOSAL_STEPS.PROPOSER_NOMINEE,
        name: 'Proposer & Nominee',
        description: 'Proposer, nominee and appointee details',
        icon: User,
        category: 'data',
    },
    {
        id: 2,
        key: MOTOR_PROPOSAL_STEPS.VEHICLE_FINANCIAL,
        name: 'Vehicle & Financial',
        description: 'Vehicle, hypothecation and EIA details',
        icon: Truck,
        category: 'data',
    },
    {
        id: 3,
        key: MOTOR_PROPOSAL_STEPS.DOCUMENTS,
        name: 'Documents',
        description: 'Upload required documents',
        icon: Upload,
        category: 'data',
    },
    {
        id: 4,
        key: MOTOR_PROPOSAL_STEPS.REVIEW,
        name: 'Review',
        description: 'Review & submit proposal',
        category: 'process',
    },
    {
        id: 5,
        key: MOTOR_PROPOSAL_STEPS.PAYMENT,
        name: 'Payment',
        description: 'Premium payment',
        category: 'process',
    },
    {
        id: 6,
        key: MOTOR_PROPOSAL_STEPS.POLICY_ISSUED,
        name: 'Policy',
        description: 'Policy issued',
        category: 'completion',
    },
]

const PROPOSAL_DATA_STEPS = PROPOSAL_STEP_DEFINITIONS.filter(
    (s) => s.category === 'data'
)

// ─── Data step config (hoisted to avoid inline array churn in useMemo deps) ───

const VEHICLE_FINANCIAL_SECTIONS: MotorProposalSectionName[] = [
    'VEHICLEDETAILSSECTION',
    'HYPOTHECATIONSECTION',
    'EIADETAILSSECTION',
]

type DataStepConfig = {
    step: MotorProposalStep
    sections: MotorProposalSectionName[]
    title: string
    subtitle: string
    isFirst?: boolean
}

const DATA_STEPS_CONFIG: DataStepConfig[] = [
    {
        step: MOTOR_PROPOSAL_STEPS.VEHICLE_FINANCIAL,
        sections: VEHICLE_FINANCIAL_SECTIONS,
        title: 'Vehicle & Financial',
        subtitle: 'Enter vehicle, hypothecation and EIA account details',
    },
]

// ─── Inner content (needs ProductConfigProvider in tree) ──────────────────────

const MotorProposalContent: React.FC = () => {
    const { t } = useTranslation()
    const { loadConfig, loading, getDefaultValues } = useProductConfig()

    const {
        currentStep,
        stepIndex,
        quotationId,
        proposalId,
        productId,
        lob,
        sublob,
        formData,
        updateProposalFormData,
        updateFormData,
        markDocumentUploaded,
        goToStep,
        goNext,
        goPrev,
    } = useMotorProposalWizard()

    // Load proposal config on mount when product params are available
    useEffect(() => {
        if (productId && lob && sublob) {
            loadConfig(
                parseInt(productId, 10),
                lob,
                sublob,
                undefined,
                undefined,
                CALC_STEPS.PROPOSAL,
                { quotationid: quotationId }
            )
        }
    }, [productId, lob, sublob, quotationId, loadConfig])

    // Seed form with DB default values once config finishes loading
    const defaultsAppliedRef = useRef(false)
    useEffect(() => {
        if (loading || defaultsAppliedRef.current) return
        const defaults = getDefaultValues()
        if (Object.keys(defaults).length === 0) return
        defaultsAppliedRef.current = true
        updateProposalFormData(defaults)
    }, [loading, getDefaultValues, updateProposalFormData])

    const handleStepClick = useCallback(
        (stepId: number) => {
            const step = PROPOSAL_STEP_DEFINITIONS.find((s) => s.id === stepId)
            if (step) goToStep(step.key as MotorProposalStep)
        },
        [goToStep]
    )

    return (
        <div className="max-w-[1400px] mx-auto">
            <WizardHeader
                title={t(
                    'motor.proposal.wizardTitle',
                    'Motor Insurance Proposal'
                )}
                subtitle={t(
                    'motor.proposal.wizardSubtitle',
                    'Complete the proposal to issue your policy'
                )}
                icon={<Car className="w-full h-full" />}
                hideDraftButton={true}
            />
            <StepProgressBar
                steps={PROPOSAL_DATA_STEPS}
                currentStep={stepIndex + 1}
                onStepClick={handleStepClick}
                variant="icons"
            />

            <div className="bg-gray-50 dark:bg-slate-900 min-h-screen px-4 sm:px-6 py-8">
                <div>
                    {/* Step 1: Proposer & Nominee — uses rich KYC verification UI */}
                    {currentStep === MOTOR_PROPOSAL_STEPS.PROPOSER_NOMINEE && (
                        <MotorProposerNomineeStep
                            values={formData.proposalFormData}
                            onChange={updateProposalFormData}
                            onNext={goNext}
                            onPrev={() => window.history.back()}
                        />
                    )}

                    {/* Step 2: Dynamic sections via DynamicSectionRenderer */}
                    {DATA_STEPS_CONFIG.map(
                        ({ step, sections, title, subtitle }) =>
                            currentStep === step ? (
                                <MotorProposalDataStep
                                    key={step}
                                    values={formData.proposalFormData}
                                    onChange={updateProposalFormData}
                                    onNext={goNext}
                                    onPrev={goPrev}
                                    sectionFilter={sections}
                                    stepTitle={title}
                                    stepSubtitle={subtitle}
                                />
                            ) : null
                    )}

                    {currentStep === MOTOR_PROPOSAL_STEPS.DOCUMENTS && (
                        <DocumentsStep
                            uploadedDocs={formData.documentsUploaded}
                            onDocumentUploaded={markDocumentUploaded}
                            onNext={goNext}
                            onPrev={goPrev}
                        />
                    )}

                    {currentStep === MOTOR_PROPOSAL_STEPS.REVIEW && (
                        <ProposalReviewStep
                            proposalId={proposalId}
                            quotationId={quotationId}
                            proposalFormData={formData.proposalFormData}
                            documentsUploaded={formData.documentsUploaded}
                            onEditProposal={() =>
                                goToStep(MOTOR_PROPOSAL_STEPS.PROPOSER_NOMINEE)
                            }
                            onEditVehicle={() =>
                                goToStep(MOTOR_PROPOSAL_STEPS.VEHICLE_FINANCIAL)
                            }
                            onEditDocuments={() =>
                                goToStep(MOTOR_PROPOSAL_STEPS.DOCUMENTS)
                            }
                            onNext={goNext}
                            onPrev={goPrev}
                        />
                    )}

                    {currentStep === MOTOR_PROPOSAL_STEPS.PAYMENT && (
                        <ProposalPaymentStep
                            formData={formData}
                            updateFormData={updateFormData}
                            onProceedToPolicy={() =>
                                goToStep(MOTOR_PROPOSAL_STEPS.POLICY_ISSUED)
                            }
                        />
                    )}

                    {currentStep === MOTOR_PROPOSAL_STEPS.POLICY_ISSUED && (
                        <ProposalPolicyIssuedStep
                            policyNumber={formData.policyNumber}
                            policyId={formData.policyId}
                        />
                    )}
                </div>
            </div>
        </div>
    )
}

// ─── Exported component (wrapped with ProductConfigProvider) ──────────────────

export const MotorProposalWizard = overridable('MotorProposalWizard', () => (
    <ErrorBoundary label="Motor Proposal Wizard">
        <ProductConfigProvider>
            <MotorProposalContent />
        </ProductConfigProvider>
    </ErrorBoundary>
))
