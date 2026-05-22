/**
 * Fire Proposal Wizard (Proposal Page)
 * Loaded from an approved quote — all quote data pre-fills via syncWithServer.
 *
 * Steps: Proposal -> History -> Terms -> Documents -> ProposalReview -> Payment -> PolicyIssued
 * Reuses step components from the Quote/fire directory.
 *
 * PHASE 3 MIGRATION: Now uses CRC's QuotationWizard instead of local BaseQuoteWizard.
 * All form state is managed by CRC's wizard — this component only defines steps and rendering.
 */
import React, { useEffect } from 'react'
import {
    FileText,
    ClipboardList,
    History,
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

// Reuse Fire step components from Quote
import { HistoryStep } from '../../Quote/fire/steps/HistoryStep'
import { ReviewStep } from '../../Quote/fire/steps/ReviewStep'

// Shared components
import {
    DocumentsStep,
    PaymentStep,
    PolicyIssuedStep,
    TermsStep,
} from '../../Shared/components'
import { useWizardSaveAdapter } from '../../Shared/hooks/useWizardSaveAdapter'
import { useWizardUrlStep } from '../../Shared/hooks/useWizardUrlStep'
import { IC_FIELD_COMPONENTS } from '../../Shared/components/crc-field-components'
import {
    IC_WIZARD_SLOTS,
    icValidationError,
    enrichConfigForCRC,
} from '../../Shared/components/wizard-slots'
import type { DocumentConfig, StepButtonConfig } from '../../Shared/components'
import { ProposalSectionsStep } from '../shared/components'

// Types
import type { FireFormData } from '../../Shared/types'

// Fire-specific document requirements
const FIRE_DOCUMENTS: DocumentConfig[] = [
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
        key: 'propertyPhotos',
        label: 'Property Photos',
        helperText: 'Photos of the insured property (exterior and interior)',
        required: false,
        multiple: 10,
    },
    {
        key: 'valuationReport',
        label: 'Valuation Report',
        helperText: 'Property valuation report if available',
        required: false,
        multiple: false,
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
const initialFormData: FireFormData = {
    proposerType: 'COMPANY',
    proposerName: '',
    organizationName: '',
    designation: '',
    proposerEmail: '',
    proposerPhone: '',
    proposerPan: '',
    proposerAddress: '',
    proposerCity: '',
    proposerState: '',
    proposerPincode: '',
    proposerGstin: '',
    sourceOfFunds: '',
    sameAsRegistered: '',
    communicationAddress: '',
    communicationCity: '',
    communicationState: '',
    communicationPincode: '',
    repeaters: {},
    policyType: '',
    floaterFlag: 'N',
    policyStartDate: '',
    policyEndDate: '',
    policyTenure: '12',
    businessType: '',
    occupancy: '',
    construction: '',
    locations: [],
    previousInsurer: '',
    previousPolicyNo: '',
    previousExpiryDate: '',
    claimHistory: 'N',
    claims: [],
}

const FireProposalContent: React.FC = () => {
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

    // Proposal steps
    const steps: StepDefinition[] = [
        {
            id: 1,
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
        },
        {
            id: 2,
            key: 'history',
            name: t('wizard.steps.history'),
            icon: History,
            category: 'data',
            sections: ['PREVIOUSPOLICYSECTION'],
        },
        {
            id: 3,
            key: 'terms',
            name: t('wizard.steps.termsConditions'),
            icon: FileCheck,
            category: 'data',
            sections: [],
        },
        {
            id: 4,
            key: 'documents',
            name: t('wizard.steps.documents'),
            icon: Upload,
            category: 'data',
            sections: [],
        },
        // Process steps
        {
            id: 5,
            key: 'review',
            name: t('wizard.steps.review'),
            icon: CheckCircle,
            category: 'process',
            sections: [],
        },
        {
            id: 6,
            key: 'payment',
            name: t('wizard.steps.payment'),
            icon: CreditCard,
            category: 'process',
            sections: [],
        },
        // Completion
        {
            id: 7,
            key: 'policyissued',
            name: t('wizard.steps.policyIssued'),
            icon: Award,
            category: 'completion',
            sections: [],
        },
    ]

    const { onStepSave } = useWizardSaveAdapter({
        lob,
        sublob,
        productId: productId || '',
        steps,
    })

    const stepButtonConfigs: Record<number, StepButtonConfig> = {
        5: {
            nextLabel: t('wizard.proceedToPayment'),
            hideNextButton: (formData) =>
                (formData as any).proposalSubmitted !== true,
            hidePrevButton: (formData) =>
                (formData as any).quoteSubmitted === true,
        },
        6: { hideNextButton: true, hidePrevButton: true },
        7: { hideNextButton: true, hidePrevButton: true },
    }

    const validateStep = (step: number, data: FormValues): ValidationResult => {
        // No validation past the last data step (step 7 is completion)
        if (step > 7) return { valid: true }

        const fireData = data as unknown as FireFormData
        if (step === 6 && fireData.payment?.paymentStatus !== 'success') {
            return { valid: false, message: t('wizard.paymentRequired') }
        }
        return { valid: true }
    }

    const renderStep: RenderStepFn = (
        stepId: number,
        formData: FormValues,
        updateFormData: (updates: FormValues) => void,
        errorFields: Set<string>,
        options
    ): React.ReactNode => {
        const { readOnly, setCurrentStep, onSaveProgress } = options
        const fireData = formData as unknown as FireFormData
        const fireUpdate = updateFormData as unknown as (
            updates: Partial<FireFormData>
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
                        readOnly={false}
                    />
                )
            case 2:
                return (
                    <HistoryStep
                        formData={fireData}
                        updateFormData={fireUpdate}
                    />
                )
            case 3:
                return (
                    <TermsStep
                        formData={fireData}
                        updateFormData={fireUpdate}
                        lob={lob}
                        sublob={sublob}
                        productId={
                            productId ? parseInt(productId, 10) : undefined
                        }
                    />
                )
            case 4:
                return (
                    <DocumentsStep
                        formData={fireData}
                        updateFormData={fireUpdate}
                        documentConfig={FIRE_DOCUMENTS}
                        productId={productId}
                        lob={lob}
                        sublob={sublob}
                        journey="QUOTATION"
                        onSaveRequired={onSaveProgress}
                    />
                )
            case 5:
                return (
                    <ReviewStep
                        formData={fireData}
                        updateFormData={fireUpdate}
                        onEditStep={setCurrentStep}
                        lob={lob}
                        sublob={sublob}
                        productId={
                            productId ? parseInt(productId, 10) : undefined
                        }
                        viewMode={readOnly}
                        readOnly={readOnly}
                    />
                )
            case 6:
                return (
                    <PaymentStep
                        formData={fireData}
                        updateFormData={fireUpdate}
                        onProceedToPolicy={() => setCurrentStep?.(7)}
                    />
                )
            case 7:
                return (
                    <PolicyIssuedStep
                        formData={fireData}
                        updateFormData={fireUpdate}
                    />
                )
            default:
                return null
        }
    }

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
            icon={<FileText className="w-5 h-5 md:w-6 md:h-6" />}
            slots={IC_WIZARD_SLOTS}
            onValidationError={icValidationError}
            fieldComponents={IC_FIELD_COMPONENTS}
            columns={3}
        />
    )
}

export const FireProposalWizard: React.FC = () => {
    return (
        <ProductConfigProvider>
            <FireProposalContent />
        </ProductConfigProvider>
    )
}
