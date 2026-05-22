/**
 * Life Proposal Wizard (Proposal Page)
 * Loaded from an approved quote — all quote data pre-fills via syncWithServer.
 *
 * Steps: Proposal -> Beneficiary -> History -> Terms -> Documents -> ProposalReview -> Payment -> PolicyIssued
 * Reuses step components from the Quote/life directory.
 *
 * PHASE 3 MIGRATION: Now uses CRC's QuotationWizard instead of local BaseQuoteWizard.
 * All form state is managed by CRC's wizard — this component only defines steps and rendering.
 */
import {
    Award,
    CheckCircle,
    ClipboardList,
    CreditCard,
    FileCheck,
    Heart,
    History,
    Upload,
    Users,
} from 'lucide-react'
import React, { useCallback, useEffect, useMemo } from 'react'

import {
    QuotationWizard,
    type FormValues,
    type RenderStepFn,
    type StepButtonConfig,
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
import { useCollectionHandlers } from '../../Shared/hooks'
import { PROPOSAL_SECTIONS } from '../shared/components/ProposalSectionsStep'

import { IC_FIELD_COMPONENTS } from '../../Shared/components/crc-field-components'
import {
    enrichConfigForCRC,
    IC_WIZARD_SLOTS,
    icValidationError,
} from '../../Shared/components/wizard-slots'
import { useWizardLoadAdapter } from '../../Shared/hooks/useWizardLoadAdapter'
import { useMandatoryValidation } from '../../Shared/hooks/useMandatoryValidation'
import { useWizardSaveAdapter } from '../../Shared/hooks/useWizardSaveAdapter'
import { useWizardUrlStep } from '../../Shared/hooks/useWizardUrlStep'

// Reuse Life step components from Quote
import { BeneficiaryStep } from '../../Quote/life/steps/BeneficiaryStep'
import { HistoryStep } from '../../Quote/life/steps/HistoryStep'
import { ReviewStep } from '../../Quote/life/steps/ReviewStep'

// Shared components
import type { DocumentConfig } from '../../Shared/components'
import {
    DocumentsStep,
    PaymentStep,
    PolicyIssuedStep,
    TermsStep,
} from '../../Shared/components'
import { ProposalSectionsStep } from '../shared/components'

// Types
import type { Beneficiary, LifeFormData } from '../../Shared/types'
import { calculateAge } from '../../Shared/utils/validation'

// Life-specific document requirements
const LIFE_DOCUMENTS: DocumentConfig[] = [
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
        key: 'ageProof',
        label: 'Age Proof',
        helperText:
            'Birth certificate, passport, school leaving certificate, or PAN card',
        required: true,
        multiple: false,
    },
    {
        key: 'incomeProof',
        label: 'Income Proof',
        helperText: 'Salary slips, ITR, or bank statements for last 3 months',
        required: false,
        multiple: 5,
    },
    {
        key: 'medicalReport',
        label: 'Medical Report',
        helperText:
            'Medical examination report if required based on sum assured',
        required: false,
        multiple: 5,
    },
    {
        key: 'photograph',
        label: 'Passport Size Photograph',
        helperText: 'Recent passport size color photograph',
        required: true,
        multiple: false,
    },
]

// Initial form data (quote data will be pre-filled via syncWithServer)
const createInitialFormData = (): LifeFormData => ({
    repeaters: {},
    beneficiaries: [
        {
            id: `beneficiary_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            name: '',
            relationship: '',
            dateOfBirth: '',
            nomineeShare: '100',
            contactNumber: '',
            isMinor: false,
            appointeeName: '',
            appointeeRelationship: '',
            appointeeDateOfBirth: '',
            appointeeContactNumber: '',
        },
    ],
    claims: [],
    coverages: {},
    coverageData: {},
})

const LifeProposalContent: React.FC = () => {
    const { lob, sublob, productId, productName } = useQuoteRouteParams()
    const { config, loadConfig } = useProductConfig()
    const localDefaults = useMemo(() => createInitialFormData(), [])
    const { t } = useTranslation()
    const { initialStep, onStepChange } = useWizardUrlStep()

    // Load product config on mount (was previously done by BaseQuoteWizard internally)
    // Must use calcStep='PROP' for proposal config + pass quotationid so backend serves
    // the correct keyword group mapping (same as old BaseQuoteWizard did internally)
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

    // Load saved proposal/quotation data from server
    const { serverData, loading: serverLoading } = useWizardLoadAdapter({
        mode: 'proposal',
        productConfig: config,
    })

    // Merge local defaults with server data (server data wins)
    const initialData = useMemo(
        () => ({ ...localDefaults, ...serverData }) as LifeFormData,
        [localDefaults, serverData]
    )

    // Proposal steps — starts after quote approval
    const steps: StepDefinition[] = useMemo(
        () => [
            {
                id: 1,
                key: 'proposal',
                name: t('proposal.steps.proposal', 'Proposal'),
                icon: ClipboardList,
                category: 'data' as const,
                // Sections intentionally empty — ProposalSectionsStep uses its own
                // PROPOSAL_SECTIONS list + getAllSections() to render fields.
                // CRC's built-in validation uses step.sections for getSectionFields(),
                // but proposal section names don't match API keywordsection values
                // (no uisection metadata). Setting [] skips CRC's built-in validation
                // and lets useMandatoryValidation handle it via validateStep.
                sections: [],
            },
            {
                id: 2,
                key: 'beneficiary',
                name: t('wizard.steps.beneficiary'),
                icon: Users,
                category: 'data' as const,
                sections: [],
            },
            {
                id: 3,
                key: 'history',
                name: t('wizard.steps.history'),
                icon: History,
                category: 'data' as const,
                sections: [],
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
            // Completion step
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

    // Step button configurations
    const stepButtonConfigs: Record<number, StepButtonConfig> = useMemo(
        () => ({
            6: {
                nextLabel: t('wizard.proceedToPayment'),
                hideNextButton: (formData) =>
                    (
                        formData as unknown as LifeFormData & {
                            proposalSubmitted?: boolean
                        }
                    ).proposalSubmitted !== true,
                hidePrevButton: (formData) =>
                    (
                        formData as unknown as LifeFormData & {
                            quoteSubmitted?: boolean
                        }
                    ).quoteSubmitted === true,
            },
            7: { hideNextButton: true, hidePrevButton: true },
            8: { hideNextButton: true, hidePrevButton: true },
        }),
        [t]
    )

    // Beneficiary collection handlers
    const beneficiaryConfig = useMemo(
        () => ({
            collectionKey: 'beneficiaries' as const,
            createItem: (): Beneficiary => ({
                id: `beneficiary_${Date.now()}`,
                name: '',
                relationship: '',
                dateOfBirth: '',
                nomineeShare: '',
                contactNumber: '',
                isMinor: false,
                appointeeName: '',
                appointeeRelationship: '',
                appointeeDateOfBirth: '',
                appointeeContactNumber: '',
            }),
            minItems: 1,
            minItemsMessage: t(
                'wizard.atLeastOneBeneficiaryRequired',
                'At least one beneficiary is required'
            ),
        }),
        [t]
    )

    const {
        createAddHandler: createAddBeneficiary,
        createRemoveHandler: createRemoveBeneficiary,
        createUpdateHandler: createUpdateBeneficiary,
    } = useCollectionHandlers<Beneficiary>(beneficiaryConfig)

    // LOB-specific validation (beneficiary checks, payment status)
    const lobValidateStep = useCallback(
        (step: number, data: FormValues): ValidationResult => {
            const lifeData = data as unknown as LifeFormData
            switch (step) {
                case 2: {
                    if (lifeData.beneficiaries.length === 0) {
                        return {
                            valid: false,
                            message: t(
                                'wizard.atLeastOneBeneficiaryRequired',
                                'At least one beneficiary is required'
                            ),
                        }
                    }
                    const totalShare = lifeData.beneficiaries.reduce(
                        (sum, b) => sum + (parseFloat(b.nomineeShare) || 0),
                        0
                    )
                    if (
                        lifeData.beneficiaries.length > 0 &&
                        Math.abs(totalShare - 100) > 0.01
                    ) {
                        return {
                            valid: false,
                            message: t(
                                'wizard.nomineeShareMust100',
                                'Total nominee share must equal 100%'
                            ),
                        }
                    }
                    for (const beneficiary of lifeData.beneficiaries) {
                        if (beneficiary.isMinor) {
                            if (
                                !beneficiary.appointeeName ||
                                !beneficiary.appointeeRelationship ||
                                !beneficiary.appointeeDateOfBirth
                            ) {
                                return {
                                    valid: false,
                                    message: t(
                                        'wizard.appointeeRequiredForMinor',
                                        'Appointee details are required for minor nominees'
                                    ),
                                }
                            }
                            if (
                                calculateAge(beneficiary.appointeeDateOfBirth) <
                                18
                            ) {
                                return {
                                    valid: false,
                                    message: t(
                                        'wizard.appointeeMustBe18',
                                        'Appointee must be 18 years or older'
                                    ),
                                }
                            }
                        }
                    }
                    break
                }
                case 7:
                    if (
                        (
                            lifeData as LifeFormData & {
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

    // Wrap LOB validation with mandatory field validation from ProductConfig.
    // CRC's built-in validation fails here because step section names
    // (e.g., PROPOSERSECTION) don't match API keywordsection values.
    // Map step 1 (Proposal) to its sections so only those fields are validated.
    // Steps 2-8 have custom LOB validation or no mandatory field checks.
    const stepSectionsMap = useMemo(() => ({ 1: [...PROPOSAL_SECTIONS] }), [])
    const validateStep = useMandatoryValidation(
        stepSectionsMap,
        lobValidateStep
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
            const lifeData = formData as unknown as LifeFormData
            const lifeUpdate = updateFormData as unknown as (
                updates: Partial<LifeFormData>
            ) => void

            const addBeneficiary = createAddBeneficiary(lifeData, lifeUpdate)
            const removeBeneficiary = createRemoveBeneficiary(
                lifeData,
                lifeUpdate
            )
            const updateBeneficiary = createUpdateBeneficiary(
                lifeData,
                lifeUpdate
            )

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
                        <BeneficiaryStep
                            formData={lifeData}
                            updateFormData={lifeUpdate}
                            addBeneficiary={addBeneficiary}
                            removeBeneficiary={removeBeneficiary}
                            updateBeneficiary={updateBeneficiary}
                            errorFields={errorFields}
                            readOnly={readOnly}
                        />
                    )
                case 3:
                    return (
                        <HistoryStep
                            formData={lifeData}
                            updateFormData={lifeUpdate}
                            errorFields={errorFields}
                            readOnly={readOnly}
                        />
                    )
                case 4:
                    return (
                        <TermsStep
                            formData={lifeData}
                            updateFormData={lifeUpdate}
                            lob={lob}
                            sublob={sublob}
                            productId={
                                productId ? parseInt(productId, 10) : undefined
                            }
                        />
                    )
                case 5:
                    return (
                        <DocumentsStep
                            formData={lifeData}
                            updateFormData={lifeUpdate}
                            documentConfig={LIFE_DOCUMENTS}
                            productId={productId}
                            lob={lob}
                            sublob={sublob}
                            journey="QUOTATION"
                            onSaveRequired={undefined}
                        />
                    )
                case 6:
                    return (
                        <ReviewStep
                            formData={lifeData}
                            updateFormData={lifeUpdate}
                            onEditStep={goToStep}
                            lob={lob}
                            sublob={sublob}
                            productId={
                                productId ? parseInt(productId, 10) : undefined
                            }
                            viewMode={readOnly}
                            readOnly={readOnly}
                            wizardType="proposal"
                        />
                    )
                case 7:
                    return (
                        <PaymentStep
                            formData={lifeData}
                            updateFormData={lifeUpdate}
                            onProceedToPolicy={() => goToStep?.(8)}
                        />
                    )
                case 8:
                    return (
                        <PolicyIssuedStep
                            formData={lifeData}
                            updateFormData={lifeUpdate}
                        />
                    )
                default:
                    return null
            }
        },
        [
            lob,
            sublob,
            productId,
            createAddBeneficiary,
            createRemoveBeneficiary,
            createUpdateBeneficiary,
        ]
    )

    if (!config || serverLoading) {
        return (
            <div className="flex items-center justify-center min-h-100">
                <div className="text-center space-y-3">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent mx-auto" />
                    <h2 className="text-lg font-medium text-foreground">
                        {!config
                            ? 'Loading Product Configuration...'
                            : 'Loading Proposal Data...'}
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
                productName: productName || '',
                companycode: '',
            }}
            steps={steps}
            initialFormData={initialData as unknown as FormValues}
            renderStep={renderStep}
            validateStep={validateStep}
            initialStep={initialStep}
            onStepChange={onStepChange}
            onStepSave={onStepSave}
            showViewAllMode={true}
            stepButtonConfigs={stepButtonConfigs}
            icon={<Heart className="w-5 h-5 md:w-6 md:h-6" />}
            slots={IC_WIZARD_SLOTS}
            onValidationError={icValidationError}
            fieldComponents={IC_FIELD_COMPONENTS}
            columns={3}
        />
    )
}

export const LifeProposalWizard: React.FC = () => {
    return (
        <ProductConfigProvider>
            <LifeProposalContent />
        </ProductConfigProvider>
    )
}
