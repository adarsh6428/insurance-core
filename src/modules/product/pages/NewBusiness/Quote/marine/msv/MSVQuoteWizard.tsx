/**
 * MSV (Marine Specific Voyage) Quote Wizard (Quotation Page)
 * Single voyage marine cargo insurance
 *
 * 5-step quotation flow: CustomerInfo -> VoyageDetails -> ProductInfo -> Commodity -> CoverDetails
 * The last step (CoverDetails) includes inline premium calc + submit via QuotePremiumSection.
 * Proposal-phase steps (ClaimHistory, Proposer, Consignment, Financier, Clauses, Terms, Docs, Review, Payment, PolicyIssued)
 * are in MSVProposalWizard.
 *
 * PHASE 3 MIGRATION: Now uses CRC's QuotationWizard instead of local BaseQuoteWizard.
 * All form state is managed by CRC's wizard — this component only defines steps and rendering.
 */
import React, { useMemo, useCallback, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

import {
    Ship,
    User,
    Navigation,
    Box,
    Package,
    Shield,
    FileCheck,
} from 'lucide-react'

import {
    QuotationWizard,
    type FormValues,
    type RenderStepFn,
    type StepDefinition,
    type ValidationResult,
    type StepButtonConfig,
} from '@nvest-solutions/common-react-components'

import { useTranslation } from '@/context/LanguageContext'
import {
    useProductConfig,
    ProductConfigProvider,
} from '@/context/ProductConfigContext'
import { encryptForUrl } from '@/hooks/useSecureUrl'
import { useQuoteRouteParams } from '@/hooks/useQuoteRouteParams'

import { useWizardSaveAdapter } from '../../../Shared/hooks/useWizardSaveAdapter'
import { useWizardUrlStep } from '../../../Shared/hooks/useWizardUrlStep'
import { IC_FIELD_COMPONENTS } from '../../../Shared/components/crc-field-components'
import {
    IC_WIZARD_SLOTS,
    icValidationError,
    enrichConfigForCRC,
} from '../../../Shared/components/wizard-slots'

// Shared components
import { QuotePremiumSection } from '../../shared/components'

// MSV-specific steps
import {
    CustomerInfoStep,
    VoyageDetailsStep,
    ProductInfoStep,
    CommodityStep,
    CoverDetailsStep,
} from './steps'
import { ReviewStep } from './steps/ReviewStep'

// Types
import type { MsvFormData } from '../types'

// Initial form data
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

// Inner component that uses the config context
const MSVQuoteContent: React.FC = () => {
    const { lob, sublob, productId, productIdNum, productName } =
        useQuoteRouteParams()
    const navigate = useNavigate()
    const { t } = useTranslation()
    const { initialStep, onStepChange } = useWizardUrlStep()
    const { config, loadConfig } = useProductConfig()

    // Load product config on mount (was previously done by BaseQuoteWizard internally)
    useEffect(() => {
        if (!config && productId && lob && sublob) {
            loadConfig(parseInt(productId, 10), lob, sublob, productName)
        }
    }, [config, productId, lob, sublob, productName, loadConfig])

    // MSV quotation steps — 5 data steps + review
    const steps: StepDefinition[] = useMemo(
        () => [
            {
                id: 1,
                key: 'customerinfo',
                name: t('marine.steps.customerInfo', 'Customer Info'),
                icon: User,
                category: 'data' as const,
                sections: ['CUSTOMER_INFO', 'POLICY_PREFERENCES'],
            },
            {
                id: 2,
                key: 'voyagedetails',
                name: t('marine.steps.voyageDetails', 'Voyage Details'),
                icon: Navigation,
                category: 'data' as const,
                sections: [
                    'VOYAGE_DETAILS',
                    'VOYAGE_DATES',
                    'ORIGIN_DETAILS',
                    'DESTINATION_DETAILS',
                ],
            },
            {
                id: 3,
                key: 'productinfo',
                name: t('marine.steps.productInfo', 'Product Info'),
                icon: Box,
                category: 'data' as const,
                sections: [
                    'PRODUCT_INFO',
                    'TRANSIT_DETAILS',
                    'TRANSPORTER_INFO',
                ],
            },
            {
                id: 4,
                key: 'commodity',
                name: t('marine.steps.commodity', 'Commodity'),
                icon: Package,
                category: 'data' as const,
                sections: ['COMMODITY_DETAILS', 'SUM_INSURED'],
            },
            {
                id: 5,
                key: 'coverdetails',
                name: t('marine.steps.coverDetails', 'Cover Details'),
                icon: Shield,
                category: 'data' as const,
                sections: [
                    'COVER_DETAILS',
                    'DEDUCTIBLES',
                    'ADDITIONAL_COVERAGES',
                ],
            },
            {
                id: 6,
                key: 'review',
                name: t('wizard.steps.review', 'Review & Submit'),
                icon: FileCheck,
                category: 'review' as const,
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

    // Custom step validation
    const validateStep = useCallback(
        (step: number, data: FormValues): ValidationResult => {
            switch (step) {
                case 4: {
                    const msvData = data as unknown as MsvFormData
                    if (
                        msvData.sumInsuredType === 'INDIVIDUAL' &&
                        (!msvData.commodities ||
                            msvData.commodities.length === 0)
                    ) {
                        return {
                            valid: false,
                            message: t(
                                'marine.validation.commodityRequired',
                                'At least one commodity is required'
                            ),
                        }
                    }
                    break
                }
            }
            return { valid: true }
        },
        [t]
    )

    // Submit handler — save progress then navigate to proposal page
    const handleSubmit = useCallback(
        async (_formData: FormValues) => {
            const encryptedProductId = await encryptForUrl(productId || '')
            navigate(`/product/proposal/${lob}/${sublob}/${encryptedProductId}`)
        },
        [lob, sublob, productId, navigate]
    )

    // Hide Next button on review step — QuoteSubmissionSection handles it
    const stepButtonConfigs = useMemo<Record<number, StepButtonConfig>>(
        () => ({
            6: { hideNextButton: true },
        }),
        []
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
            const { readOnly } = options
            const msvData = formData as unknown as MsvFormData
            const msvUpdate = updateFormData as unknown as (
                updates: Partial<MsvFormData>
            ) => void

            const stepProps = {
                formData: msvData,
                updateFormData: msvUpdate,
                errorFields,
                readOnly,
            }

            switch (stepId) {
                case 1:
                    return <CustomerInfoStep {...stepProps} />
                case 2:
                    return <VoyageDetailsStep {...stepProps} />
                case 3:
                    return <ProductInfoStep {...stepProps} />
                case 4:
                    return <CommodityStep {...stepProps} />
                case 5:
                    return (
                        <>
                            <CoverDetailsStep {...stepProps} />
                            <QuotePremiumSection
                                formData={
                                    formData as unknown as Record<
                                        string,
                                        unknown
                                    >
                                }
                                updateFormData={
                                    updateFormData as unknown as (
                                        updates: Record<string, unknown>
                                    ) => void
                                }
                                lob={lob || 'MARI'}
                                sublob={sublob || 'MSV'}
                                productId={productIdNum || 0}
                                readOnly={readOnly}
                                viewMode={readOnly}
                            />
                        </>
                    )
                case 6:
                    return (
                        <ReviewStep
                            formData={msvData}
                            updateFormData={msvUpdate}
                            onEditStep={() => {}}
                            lob={lob || 'MARI'}
                            sublob={sublob || 'MSV'}
                            productId={productIdNum}
                            viewMode={readOnly}
                            readOnly={readOnly}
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
            onSubmit={handleSubmit}
            stepButtonConfigs={stepButtonConfigs}
            initialStep={initialStep}
            onStepChange={onStepChange}
            onStepSave={onStepSave}
            showViewAllMode={true}
            icon={<Ship className="w-5 h-5 md:w-6 md:h-6" />}
            slots={IC_WIZARD_SLOTS}
            onValidationError={icValidationError}
            fieldComponents={IC_FIELD_COMPONENTS}
            columns={3}
        />
    )
}

// Main component with provider
export const MSVQuoteWizard: React.FC = () => {
    return (
        <ProductConfigProvider>
            <MSVQuoteContent />
        </ProductConfigProvider>
    )
}

export default MSVQuoteWizard
