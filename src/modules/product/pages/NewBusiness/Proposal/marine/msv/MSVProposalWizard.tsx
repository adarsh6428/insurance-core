/**
 * MSV (Marine Specific Voyage) Proposal Wizard (Proposal Page)
 * Loaded from an approved quote — all quote data pre-fills via syncWithServer.
 *
 * Steps: Proposal → ClaimHistory → Proposer → Consignment → Financier → Clauses → Terms → Documents → Review → Payment → PolicyIssued
 * Reuses step components from the Quote/marine/msv directory.
 *
 * PHASE 3 MIGRATION: Now uses CRC's QuotationWizard instead of local BaseQuoteWizard.
 * All form state is managed by CRC's wizard — this component only defines steps and rendering.
 */
import React, { useMemo, useCallback, useEffect } from 'react'

import {
    Ship,
    ClipboardList,
    History,
    User,
    Truck,
    Building,
    ScrollText,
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

import { useWizardSaveAdapter } from '../../../Shared/hooks/useWizardSaveAdapter'
import { useWizardUrlStep } from '../../../Shared/hooks/useWizardUrlStep'
import { IC_FIELD_COMPONENTS } from '../../../Shared/components/crc-field-components'
import {
    IC_WIZARD_SLOTS,
    icValidationError,
    enrichConfigForCRC,
} from '../../../Shared/components/wizard-slots'

// Reuse MSV step components from Quote
import {
    ClaimHistoryStep,
    ProposerStep,
    ConsignmentStep,
    FinancierStep,
    ClausesStep,
    ReviewStep,
} from '../../../Quote/marine/msv/steps'

// Shared components
import {
    DocumentsStep,
    PaymentStep,
    PolicyIssuedStep,
    TermsStep,
} from '../../../Shared/components'
import type {
    DocumentConfig,
    StepButtonConfig,
} from '../../../Shared/components'
import { ProposalSectionsStep } from '../../shared/components'

// Types
import type { MsvFormData } from '../../../Quote/marine/types'

// Marine-specific document requirements
const MARINE_DOCUMENTS: DocumentConfig[] = [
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
        key: 'invoiceBL',
        label: 'Invoice / Bill of Lading',
        helperText: 'Commercial invoice or Bill of Lading for the shipment',
        required: false,
        multiple: 5,
    },
    {
        key: 'packingList',
        label: 'Packing List',
        helperText: 'Detailed packing list of the consignment',
        required: false,
        multiple: 5,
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
const initialFormData: MsvFormData = {
    customerType: 'INDIVIDUAL',
    isVoyageStarted: 'N',
    hasCoInsurance: 'N',
    voyageDetails: {
        voyageType: '',
        originCountry: '',
        originPort: '',
        originCity: '',
        originWarehouse: '',
        destinationCountry: '',
        destinationPort: '',
        destinationCity: '',
        destinationWarehouse: '',
        modeOfTransit: '',
        modeOfCarriage: '',
    },
    policyStartDate: '',
    policyEndDate: '',
    policyStartTime: '',
    productSection: '',
    modeOfTransit: '',
    incoTerms: '',
    basisOfValuation: '',
    incidentalPercent: '',
    isContainerized: 'N',
    ageOfVessel: '',
    transporterExperience: '',
    associationWithTransporter: '',
    hasClaimsHistory: 'N',
    claimYears: [],
    lossRatio: '',
    claimExperienceAdjustment: '',
    sumInsuredType: 'INDIVIDUAL',
    commodities: [],
    commoditySumInsured: '',
    incidentalSumInsured: '',
    basicCover: '',
    additionalCoverages: {},
    coverageData: {},
    consignment: {
        consignorName: '',
        consignorAddress: '',
        consigneeName: '',
        consigneeAddress: '',
    },
    financier: {},
    eInsurance: {
        hasEInsurance: 'N',
        wantsToCreate: 'N',
    },
    selectedClauses: [],
    selectedWarranties: [],
    selectedExclusions: [],
    specialConditions: [],
    totalSumInsured: '',
    policyDeductiblePercent: '',
    policyDeductible: '',
    commercialConsideration: '',
    commercialConsiderationPercent: '',
    specialLcCondition: '',
    desiredPremium: '',
    repeaters: {},
}

const MSVProposalContent: React.FC = () => {
    const { lob, sublob, productId, productIdNum, productName } =
        useQuoteRouteParams()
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
                key: 'claimhistory',
                name: t('marine.steps.claimHistory', 'Claim History'),
                icon: History,
                category: 'data' as const,
                sections: ['CLAIM_HISTORY'],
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
                key: 'consignment',
                name: t('marine.steps.consignment', 'Consignment'),
                icon: Truck,
                category: 'data' as const,
                sections: ['CONSIGNMENT_DETAILS'],
            },
            {
                id: 5,
                key: 'financier',
                name: t('marine.steps.financier', 'Financier'),
                icon: Building,
                category: 'data' as const,
                sections: ['FINANCIER_DETAILS'],
            },
            {
                id: 6,
                key: 'clauses',
                name: t('marine.steps.clauses', 'Clauses'),
                icon: ScrollText,
                category: 'data' as const,
                sections: ['CLAUSES', 'WARRANTIES', 'EXCLUSIONS'],
            },
            {
                id: 7,
                key: 'terms',
                name: t('wizard.steps.termsConditions'),
                icon: FileCheck,
                category: 'data' as const,
                sections: [],
            },
            {
                id: 8,
                key: 'documents',
                name: t('wizard.steps.documents'),
                icon: Upload,
                category: 'data' as const,
                sections: [],
            },
            // Process steps
            {
                id: 9,
                key: 'review',
                name: t('wizard.steps.review'),
                icon: CheckCircle,
                category: 'process' as const,
                sections: [],
            },
            {
                id: 10,
                key: 'payment',
                name: t('wizard.steps.payment'),
                icon: CreditCard,
                category: 'process' as const,
                sections: [],
            },
            // Completion
            {
                id: 11,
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

    const stepButtonConfigs: Record<number, StepButtonConfig> = {
        9: {
            nextLabel: t('wizard.proceedToPayment'),
            hideNextButton: (formData) =>
                (formData as MsvFormData & { proposalSubmitted?: boolean })
                    .proposalSubmitted !== true,
            hidePrevButton: (formData) =>
                (formData as MsvFormData & { quoteSubmitted?: boolean })
                    .quoteSubmitted === true,
        },
        10: { hideNextButton: true, hidePrevButton: true },
        11: { hideNextButton: true, hidePrevButton: true },
    }

    const validateStep = useCallback(
        (step: number, data: FormValues): ValidationResult => {
            const msvData = data as unknown as MsvFormData
            if (step === 10 && msvData.payment?.paymentStatus !== 'success') {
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
            const msvData = formData as unknown as MsvFormData
            const msvUpdate = updateFormData as unknown as (
                updates: Partial<MsvFormData>
            ) => void

            const stepProps = {
                formData: msvData,
                updateFormData: msvUpdate,
                errorFields,
                readOnly: false,
            }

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
                    return <ClaimHistoryStep {...stepProps} />
                case 3:
                    return <ProposerStep {...stepProps} />
                case 4:
                    return <ConsignmentStep {...stepProps} />
                case 5:
                    return <FinancierStep {...stepProps} />
                case 6:
                    return <ClausesStep {...stepProps} />
                case 7:
                    return (
                        <TermsStep
                            formData={msvData}
                            updateFormData={msvUpdate}
                            lob={lob || 'MARI'}
                            sublob={sublob || 'MSV'}
                            productId={productIdNum}
                        />
                    )
                case 8:
                    return (
                        <DocumentsStep
                            formData={msvData}
                            updateFormData={msvUpdate}
                            documentConfig={MARINE_DOCUMENTS}
                            productId={productId}
                            lob={lob || 'MARI'}
                            sublob={sublob || 'MSV'}
                            journey="QUOTATION"
                            onSaveRequired={onSaveProgress}
                        />
                    )
                case 9:
                    return (
                        <ReviewStep
                            formData={msvData}
                            updateFormData={msvUpdate}
                            onEditStep={setCurrentStep}
                            lob={lob || 'MARI'}
                            sublob={sublob || 'MSV'}
                            productId={productIdNum}
                            viewMode={readOnly}
                            readOnly={readOnly}
                        />
                    )
                case 10:
                    return (
                        <PaymentStep
                            formData={msvData}
                            updateFormData={msvUpdate}
                            onProceedToPolicy={() => setCurrentStep(11)}
                        />
                    )
                case 11:
                    return (
                        <PolicyIssuedStep
                            formData={msvData}
                            updateFormData={msvUpdate}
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
                lob: lob || 'MARI',
                sublob: sublob || 'MSV',
                productId: productId || '',
                productName: productName || 'Marine Specific Voyage',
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
            icon={<Ship className="w-5 h-5 md:w-6 md:h-6" />}
            slots={IC_WIZARD_SLOTS}
            onValidationError={icValidationError}
            fieldComponents={IC_FIELD_COMPONENTS}
            columns={3}
        />
    )
}

export const MSVProposalWizard: React.FC = () => {
    return (
        <ProductConfigProvider>
            <MSVProposalContent />
        </ProductConfigProvider>
    )
}
