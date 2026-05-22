/**
 * Health Proposal Wizard (Proposal Page)
 * Loaded from an approved quote — all quote data pre-fills via syncWithServer.
 *
 * Steps:
 *   1. ProposerDetails  — CKYC + proposer + address + product input
 *   2. InsuredProposal   — per-insured details, health assessment, nominee
 *   3. BankDetails       — bank account repeater with isPrimary
 *   4. PreviousInsurance — existing policy repeater + portability
 *   5. ClaimsCompliance  — claims repeater + FATCA + other insurer
 *   6. MedicalExam       — pre-policy medical examination details
 *   7. Terms             — terms & conditions acceptance
 *   8. Documents         — document uploads
 *   9. Review            — read-only summary + declaration + submit
 *  10. Payment           — payment gateway
 *  11. PolicyIssued      — confirmation
 *
 * PHASE 3 MIGRATION: Now uses CRC's QuotationWizard instead of local BaseQuoteWizard.
 * All form state is managed by CRC's wizard — this component only defines steps and rendering.
 */
import React, { useCallback, useEffect, useMemo } from 'react'
import {
    User,
    Users,
    Building2,
    FileText,
    ClipboardList,
    Stethoscope,
    CheckCircle,
    CreditCard,
    Award,
    Heart,
    FileCheck,
    Upload,
} from 'lucide-react'

import {
    QuotationWizard,
    type FormValues,
    type RenderStepFn,
    type StepDefinition,
    type ValidationResult,
} from '@nvest-solutions/common-react-components'

import { useTranslation } from '@/context/LanguageContext'
import {
    ProductConfigProvider,
    useProductConfig,
} from '@/context/ProductConfigContext'
import { useQuoteRouteParams } from '@/hooks/useQuoteRouteParams'
import { storage } from '@/hooks/useStorage'
import { CALC_STEPS } from '@/constants/api'

import { useWizardSaveAdapter } from '../../Shared/hooks/useWizardSaveAdapter'
import { useWizardUrlStep } from '../../Shared/hooks/useWizardUrlStep'
import { IC_FIELD_COMPONENTS } from '../../Shared/components/crc-field-components'
import {
    IC_WIZARD_SLOTS,
    icValidationError,
    enrichConfigForCRC,
} from '../../Shared/components/wizard-slots'

// Health proposal step components
import { KYC_STATUS_KEYWORD } from './steps/components/CKYCVerificationSection'
import { ProposerDetailsStep } from './steps/ProposerDetailsStep'
import { InsuredProposalStep } from './steps/InsuredProposalStep'
import { BankDetailsStep } from './steps/BankDetailsStep'
import { PreviousInsuranceStep } from './steps/PreviousInsuranceStep'
import { ClaimsComplianceStep } from './steps/ClaimsComplianceStep'
import { MedicalExamStep } from './steps/MedicalExamStep'
// Shared components
import {
    DocumentsStep,
    PaymentStep,
    PolicyIssuedStep,
    TermsStep,
} from '../../Shared/components'
import type {
    StepButtonConfig,
    ReviewStepConfig,
} from '../../Shared/components'
import { ProposalReviewStep } from '../shared/components'

// Types
import type { HealthFormData } from '@/types'

// Step keys
const STEPS = {
    PROPOSER_DETAILS: 'proposer-details',
    INSURED_PROPOSAL: 'insured-proposal',
    BANK_DETAILS: 'bank-details',
    PREVIOUS_INSURANCE: 'previous-insurance',
    CLAIMS_COMPLIANCE: 'claims-compliance',
    MEDICAL_EXAM: 'medical-exam',
    TERMS: 'terms',
    DOCUMENTS: 'documents',
    REVIEW: 'review',
    PAYMENT: 'payment',
    POLICY_ISSUED: 'policyissued',
} as const

// Initial form data (quote data pre-fills via syncWithServer)
const initialFormData: HealthFormData = {
    repeaters: {},
}

const HealthProposalContent: React.FC = () => {
    const { lob, sublob, productId, productName } = useQuoteRouteParams()
    const { t } = useTranslation()
    const { initialStep, onStepChange } = useWizardUrlStep()
    const { config, loadConfig } = useProductConfig()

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

    // Wizard steps
    const steps: StepDefinition[] = useMemo(
        () => [
            {
                id: 1,
                key: STEPS.PROPOSER_DETAILS,
                name: t('proposal.steps.proposerDetails', 'Proposer & CKYC'),
                icon: User,
                category: 'data' as const,
                sections: [
                    'CKYCSECTION',
                    'PROPOSERSECTION',
                    'PROPOSERADDRESSSECTION',
                    'PRODUCTINPUTSECTION',
                ],
            },
            {
                id: 2,
                key: STEPS.INSURED_PROPOSAL,
                name: t('proposal.steps.insuredProposal', 'Insured Details'),
                icon: Users,
                category: 'data' as const,
                sections: [
                    'INSUREDSECTION',
                    'HEALTHQUESTIONNAIRESECTION',
                    'LIFESTYLESECTION',
                    'FEMALEQUESTIONNAIRESECTION',
                    'SURGERYHISTORYSECTION',
                    'FAMILYHISTORYSECTION',
                    'NOMINEEDETAILSSECTION',
                    'APPOINTEESECTION',
                ],
            },
            {
                id: 3,
                key: STEPS.BANK_DETAILS,
                name: t('proposal.steps.bankDetails', 'Bank Details'),
                icon: Building2,
                category: 'data' as const,
                sections: ['BANKDETAILSSECTION'],
            },
            {
                id: 4,
                key: STEPS.PREVIOUS_INSURANCE,
                name: t(
                    'proposal.steps.previousInsurance',
                    'Previous Insurance'
                ),
                icon: FileText,
                category: 'data' as const,
                sections: ['PREVIOUSPOLICYSECTION'],
            },
            {
                id: 5,
                key: STEPS.CLAIMS_COMPLIANCE,
                name: t(
                    'proposal.steps.claimsCompliance',
                    'Claims & Compliance'
                ),
                icon: ClipboardList,
                category: 'data' as const,
                sections: ['CLAIMSCOMPLIANCESECTION', 'FATCASECTION'],
            },
            {
                id: 6,
                key: STEPS.MEDICAL_EXAM,
                name: t('proposal.steps.medicalExam', 'Medical Exam'),
                icon: Stethoscope,
                category: 'data' as const,
                sections: ['MEDICALEXAMSECTION'],
            },
            {
                id: 7,
                key: STEPS.TERMS,
                name: t('wizard.steps.terms', 'Terms & Conditions'),
                icon: FileCheck,
                category: 'data' as const,
                sections: [],
            },
            {
                id: 8,
                key: STEPS.DOCUMENTS,
                name: t('wizard.steps.documents', 'Documents'),
                icon: Upload,
                category: 'data' as const,
                sections: [],
            },
            {
                id: 9,
                key: STEPS.REVIEW,
                name: t('wizard.steps.review', 'Review & Submit'),
                icon: CheckCircle,
                category: 'process' as const,
                sections: [],
            },
            {
                id: 10,
                key: STEPS.PAYMENT,
                name: t('wizard.steps.payment', 'Payment'),
                icon: CreditCard,
                category: 'process' as const,
                sections: [],
            },
            {
                id: 11,
                key: STEPS.POLICY_ISSUED,
                name: t('wizard.steps.policyIssued', 'Policy Issued'),
                icon: Award,
                category: 'completion' as const,
                sections: [],
            },
        ],
        [t]
    )

    const { onStepSave } = useWizardSaveAdapter({
        lob,
        sublob,
        productId: productId || '',
        steps,
    })

    // Step button configs
    const stepButtonConfigs: Record<number, StepButtonConfig> = useMemo(
        () => ({
            9: {
                nextLabel: t('wizard.proceedToPayment'),
                hideNextButton: (formData) =>
                    (
                        formData as HealthFormData & {
                            proposalSubmitted?: boolean
                        }
                    ).proposalSubmitted !== true,
                hidePrevButton: (formData) =>
                    (
                        formData as HealthFormData & {
                            proposalSubmitted?: boolean
                        }
                    ).proposalSubmitted === true,
            },
            10: { hideNextButton: true, hidePrevButton: true },
            11: { hideNextButton: true, hidePrevButton: true },
        }),
        [t]
    )

    // Review step configs — references the data step components
    const reviewStepConfigs = useMemo<ReviewStepConfig[]>(
        () => [
            {
                stepIndex: 1,
                stepKey: STEPS.PROPOSER_DETAILS,
                title: t('proposal.steps.proposerDetails', 'Proposer & CKYC'),
                icon: <User className="w-5 h-5" />,
                iconColor: 'text-primary-600 dark:text-primary-400',
                Component: ProposerDetailsStep,
            },
            {
                stepIndex: 2,
                stepKey: STEPS.INSURED_PROPOSAL,
                title: t('proposal.steps.insuredProposal', 'Insured Details'),
                icon: <Users className="w-5 h-5" />,
                iconColor: 'text-blue-600 dark:text-blue-400',
                Component: InsuredProposalStep,
            },
            {
                stepIndex: 3,
                stepKey: STEPS.BANK_DETAILS,
                title: t('proposal.steps.bankDetails', 'Bank Details'),
                icon: <Building2 className="w-5 h-5" />,
                iconColor: 'text-emerald-600 dark:text-emerald-400',
                Component: BankDetailsStep,
            },
            {
                stepIndex: 4,
                stepKey: STEPS.PREVIOUS_INSURANCE,
                title: t(
                    'proposal.steps.previousInsurance',
                    'Previous Insurance'
                ),
                icon: <FileText className="w-5 h-5" />,
                iconColor: 'text-amber-600 dark:text-amber-400',
                Component: PreviousInsuranceStep,
            },
            {
                stepIndex: 5,
                stepKey: STEPS.CLAIMS_COMPLIANCE,
                title: t(
                    'proposal.steps.claimsCompliance',
                    'Claims & Compliance'
                ),
                icon: <ClipboardList className="w-5 h-5" />,
                iconColor: 'text-orange-600 dark:text-orange-400',
                Component: ClaimsComplianceStep,
            },
            {
                stepIndex: 6,
                stepKey: STEPS.MEDICAL_EXAM,
                title: t('proposal.steps.medicalExam', 'Medical Exam'),
                icon: <Stethoscope className="w-5 h-5" />,
                iconColor: 'text-rose-600 dark:text-rose-400',
                Component: MedicalExamStep,
            },
            {
                stepIndex: 7,
                stepKey: STEPS.TERMS,
                title: t('wizard.steps.terms', 'Terms & Conditions'),
                icon: <FileCheck className="w-5 h-5" />,
                iconColor: 'text-indigo-600 dark:text-indigo-400',
                Component: TermsStep,
                componentProps: {
                    lob,
                    sublob,
                    productId: productId ? parseInt(productId, 10) : undefined,
                },
            },
            {
                stepIndex: 8,
                stepKey: STEPS.DOCUMENTS,
                title: t('wizard.steps.documents', 'Documents'),
                icon: <Upload className="w-5 h-5" />,
                iconColor: 'text-cyan-600 dark:text-cyan-400',
                Component: DocumentsStep,
                componentProps: {
                    productId,
                    lob,
                    sublob,
                    calcstep: 'PROP',
                    journey: 'PROPOSAL' as const,
                },
            },
        ],
        [t]
    )

    // Custom step validation
    const validateStep = useCallback(
        (step: number, data: FormValues): ValidationResult => {
            switch (step) {
                case 1: {
                    // KYC verification is mandatory before proceeding
                    const kycStatus = (
                        data as unknown as Record<string, unknown>
                    )[KYC_STATUS_KEYWORD]
                    if (!kycStatus || kycStatus === 'IDLE') {
                        return {
                            valid: false,
                            message: t(
                                'wizard.kycVerificationRequired',
                                'Please complete KYC verification before proceeding'
                            ),
                            scrollToKeyword: KYC_STATUS_KEYWORD,
                        }
                    }
                    break
                }
                case 10:
                    if (
                        (
                            data as unknown as HealthFormData & {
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
        [t]
    )

    // Render step content — CRC RenderStepFn signature (options bag)
    const renderStep: RenderStepFn = (
        stepId: number,
        formData: FormValues,
        updateFormData: (updates: FormValues) => void,
        errorFields: Set<string>,
        options
    ): React.ReactNode => {
        const { readOnly, setCurrentStep, onSaveProgress } = options
        const genericFormData = formData as unknown as Record<string, unknown>
        const genericUpdate = updateFormData as unknown as (
            updates: Record<string, unknown>
        ) => void
        const healthData = formData as unknown as HealthFormData
        const healthUpdate = updateFormData as unknown as (
            updates: Partial<HealthFormData>
        ) => void

        switch (stepId) {
            case 1:
                return (
                    <ProposerDetailsStep
                        formData={genericFormData}
                        updateFormData={genericUpdate}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                )
            case 2:
                return (
                    <InsuredProposalStep
                        formData={genericFormData}
                        updateFormData={genericUpdate}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                )
            case 3:
                return (
                    <BankDetailsStep
                        formData={genericFormData}
                        updateFormData={genericUpdate}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                )
            case 4:
                return (
                    <PreviousInsuranceStep
                        formData={genericFormData}
                        updateFormData={genericUpdate}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                )
            case 5:
                return (
                    <ClaimsComplianceStep
                        formData={genericFormData}
                        updateFormData={genericUpdate}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                )
            case 6:
                return (
                    <MedicalExamStep
                        formData={genericFormData}
                        updateFormData={genericUpdate}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                )
            case 7:
                return (
                    <TermsStep
                        formData={healthData}
                        updateFormData={healthUpdate}
                        lob={lob}
                        sublob={sublob}
                        productId={
                            productId ? parseInt(productId, 10) : undefined
                        }
                    />
                )
            case 8:
                return (
                    <DocumentsStep
                        formData={healthData}
                        updateFormData={healthUpdate}
                        productId={productId}
                        lob={lob}
                        sublob={sublob}
                        calcstep="PROP"
                        journey="PROPOSAL"
                        onSaveRequired={onSaveProgress}
                    />
                )
            case 9:
                return (
                    <ProposalReviewStep
                        formData={genericFormData}
                        updateFormData={genericUpdate}
                        onEditStep={setCurrentStep}
                        stepConfigs={reviewStepConfigs}
                        lob={lob}
                        sublob={sublob}
                        productId={
                            productId ? parseInt(productId, 10) : undefined
                        }
                        viewMode={readOnly}
                        readOnly={readOnly}
                    />
                )
            case 10:
                return (
                    <PaymentStep
                        formData={healthData}
                        updateFormData={healthUpdate}
                        onProceedToPolicy={() => setCurrentStep(11)}
                    />
                )
            case 11:
                return (
                    <PolicyIssuedStep
                        formData={healthData}
                        updateFormData={healthUpdate}
                    />
                )
            default:
                return null
        }
    }

    // Show loading spinner while product config loads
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
            wizardType="proposal"
            icon={<Heart className="w-5 h-5 md:w-6 md:h-6" />}
            slots={IC_WIZARD_SLOTS}
            onValidationError={icValidationError}
            fieldComponents={IC_FIELD_COMPONENTS}
            columns={3}
        />
    )
}

export const HealthProposalWizard: React.FC = () => {
    return (
        <ProductConfigProvider>
            <HealthProposalContent />
        </ProductConfigProvider>
    )
}
