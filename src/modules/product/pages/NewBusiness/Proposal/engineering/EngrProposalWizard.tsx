/**
 * Engineering Proposal Wizard (Proposal Page)
 * Loaded from an approved quote — all quote data pre-fills via syncWithServer.
 *
 * Steps: Proposal -> History -> Proposer -> Terms -> Documents -> ProposalReview -> Payment -> PolicyIssued
 * Reuses step components from the Quote/engineering directory.
 *
 * PHASE 3 MIGRATION: Now uses CRC's QuotationWizard instead of local BaseQuoteWizard.
 * All form state is managed by CRC's wizard — this component only defines steps and rendering.
 */
import React, { useMemo, useCallback, useEffect } from 'react'
import {
    Building2,
    ClipboardList,
    History,
    User,
    FileCheck,
    Upload,
    CheckCircle,
    CreditCard,
    Award,
} from 'lucide-react'

import {
    QuotationWizard,
    type FormValues,
    type RenderStepFn,
    type StepDefinition,
    type StepButtonConfig,
    type ValidationResult,
} from '@nvest-solutions/common-react-components'

import { useTranslation } from '@/context/LanguageContext'
import {
    useProductConfig,
    ProductConfigProvider,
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

// Reuse Engineering step components from Quote
import { HistoryStep } from '../../Quote/engineering/steps/HistoryStep'
import { ProposerStep } from '../../Quote/engineering/steps/ProposerStep'
import { ReviewStep } from '../../Quote/engineering/steps/ReviewStep'

// Shared components
import {
    DocumentsStep,
    PaymentStep,
    PolicyIssuedStep,
    TermsStep,
} from '../../Shared/components'
import type { DocumentConfig } from '../../Shared/components'
import { ProposalSectionsStep } from '../shared/components'

// Types
import type { EngineeringFormData } from '../../Shared/types'

// Engineering-specific document requirements
const ENGR_DOCUMENTS: DocumentConfig[] = [
    {
        key: 'idProof',
        label: 'ID Proof (Front & Back)',
        helperText:
            'Aadhar Card, PAN Card, Passport, Driving License, or Voter ID',
        required: true,
        multiple: 2,
    },
    {
        key: 'addressProof',
        label: 'Address Proof',
        helperText:
            'Utility bill, bank statement, rental agreement, or Aadhar (not older than 3 months)',
        required: true,
        multiple: 2,
    },
    {
        key: 'projectContract',
        label: 'Project Contract',
        helperText: 'Copy of the project/construction contract',
        required: false,
        multiple: 5,
    },
    {
        key: 'sitePhotos',
        label: 'Site Photos',
        helperText: 'Photos of the project site',
        required: false,
        multiple: 10,
    },
    {
        key: 'previousPolicy',
        label: 'Previous Policy',
        helperText: 'Previous insurance policy document if renewing',
        required: false,
        multiple: false,
    },
]

// Initial form data (quote data pre-fills via syncWithServer)
const initialFormData: EngineeringFormData = {
    repeaters: {},
    sumInsuredItems: [],
    claims: [],
    coverages: {},
    coverageData: {},
    payment: undefined,
    premiumAmount: undefined,
}

const EngrProposalContent: React.FC = () => {
    const { lob, sublob, productId, productIdNum, productName } =
        useQuoteRouteParams()
    const { t } = useTranslation()
    const { initialStep, onStepChange } = useWizardUrlStep()
    const { config, loadConfig } = useProductConfig()

    // Load product config on mount (was previously done by BaseQuoteWizard internally)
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

    // Proposal steps
    const steps: StepDefinition[] = useMemo(
        () => [
            {
                id: 1,
                key: 'proposal',
                name: t('proposal.steps.proposal', 'Proposal'),
                icon: ClipboardList,
                category: 'data' as const,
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
            },
            {
                id: 2,
                key: 'history',
                name: t('wizard.steps.history'),
                icon: History,
                category: 'data' as const,
                sections: ['PREVIOUSPOLICYSECTION'],
            },
            {
                id: 3,
                key: 'proposer',
                name: t('wizard.steps.proposer'),
                icon: User,
                category: 'data' as const,
                sections: ['PROPOSERSECTION', 'COMMUNICATIONSECTION'],
            },
            {
                id: 4,
                key: 'terms',
                name: t('wizard.steps.termsConditions'),
                icon: FileCheck,
                category: 'data' as const,
                sections: [],
            },
            {
                id: 5,
                key: 'documents',
                name: t('wizard.steps.documents'),
                icon: Upload,
                category: 'data' as const,
                sections: [],
            },
            // Process steps
            {
                id: 6,
                key: 'review',
                name: t('wizard.steps.review'),
                icon: CheckCircle,
                category: 'process' as const,
                sections: [],
            },
            {
                id: 7,
                key: 'payment',
                name: t('wizard.steps.payment'),
                icon: CreditCard,
                category: 'process' as const,
                sections: [],
            },
            // Completion
            {
                id: 8,
                key: 'policyissued',
                name: t('wizard.steps.policyIssued'),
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

    const stepButtonConfigs: Record<number, StepButtonConfig> = useMemo(
        () => ({
            6: {
                nextLabel: t('wizard.proceedToPayment'),
                hideNextButton: (formData: Record<string, string>) =>
                    (
                        formData as unknown as EngineeringFormData & {
                            proposalSubmitted?: boolean
                        }
                    ).proposalSubmitted !== true,
                hidePrevButton: (formData: Record<string, string>) =>
                    (
                        formData as unknown as EngineeringFormData & {
                            quoteSubmitted?: boolean
                        }
                    ).quoteSubmitted === true,
            },
            7: { hideNextButton: true, hidePrevButton: true },
            8: { hideNextButton: true, hidePrevButton: true },
        }),
        [t]
    )

    const validateStep = useCallback(
        (step: number, data: FormValues): ValidationResult => {
            const engrData = data as unknown as EngineeringFormData
            if (step === 7 && engrData.payment?.paymentStatus !== 'success') {
                return { valid: false, message: t('wizard.paymentRequired') }
            }
            return { valid: true }
        },
        [t]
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
            const { readOnly, setCurrentStep, onSaveProgress } = options
            const engrData = formData as unknown as EngineeringFormData
            const engrUpdate = updateFormData as unknown as (
                updates: Partial<EngineeringFormData>
            ) => void

            switch (stepId) {
                case 1:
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
                            readOnly={readOnly}
                        />
                    )
                case 2:
                    return (
                        <HistoryStep
                            formData={engrData}
                            updateFormData={engrUpdate}
                            errorFields={errorFields}
                        />
                    )
                case 3:
                    return (
                        <ProposerStep
                            formData={engrData}
                            updateFormData={engrUpdate}
                            errorFields={errorFields}
                        />
                    )
                case 4:
                    return (
                        <TermsStep
                            formData={engrData}
                            updateFormData={engrUpdate}
                            lob={lob}
                            sublob={sublob}
                            productId={productIdNum}
                        />
                    )
                case 5:
                    return (
                        <DocumentsStep
                            formData={engrData}
                            updateFormData={engrUpdate}
                            documentConfig={ENGR_DOCUMENTS}
                            productId={productId}
                            lob={lob}
                            sublob={sublob}
                            journey="QUOTATION"
                            onSaveRequired={onSaveProgress}
                        />
                    )
                case 6:
                    return (
                        <ReviewStep
                            formData={engrData}
                            updateFormData={engrUpdate}
                            onEditStep={setCurrentStep}
                            lob={lob}
                            sublob={sublob}
                            productId={productIdNum}
                            viewMode={readOnly}
                            readOnly={readOnly}
                        />
                    )
                case 7:
                    return (
                        <PaymentStep
                            formData={engrData}
                            updateFormData={engrUpdate}
                            onProceedToPolicy={() => setCurrentStep?.(8)}
                        />
                    )
                case 8:
                    return (
                        <PolicyIssuedStep
                            formData={engrData}
                            updateFormData={engrUpdate}
                        />
                    )
                default:
                    return null
            }
        },
        [lob, sublob, productId, productIdNum]
    )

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
            icon={<Building2 className="w-5 h-5 md:w-6 md:h-6" />}
            slots={IC_WIZARD_SLOTS}
            onValidationError={icValidationError}
            fieldComponents={IC_FIELD_COMPONENTS}
            columns={3}
        />
    )
}

export const EngrProposalWizard: React.FC = () => {
    return (
        <ProductConfigProvider>
            <EngrProposalContent />
        </ProductConfigProvider>
    )
}
