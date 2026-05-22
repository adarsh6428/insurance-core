/**
 * Fire Quote Wizard (Quotation Page)
 * Handles FIRE LOB products (CPIP - Commercial Package, SFSP - Standard Fire)
 *
 * Streamlined 3-step quotation flow: PolicyInfo + Locations + Proposer (with inline premium calc + submit)
 * Proposal-phase steps (History, Terms, Docs, Review, Payment, PolicyIssued) are in FireProposalWizard.
 *
 * PHASE 3 MIGRATION: Now uses CRC's QuotationWizard instead of local BaseQuoteWizard.
 * All form state is managed by CRC's wizard — this component only defines steps and rendering.
 */
import React, { useMemo, useCallback, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

import { FileText, MapPin, User, CheckCircle } from 'lucide-react'

import {
    QuotationWizard,
    type FormValues,
    type RenderStepFn,
    type StepButtonConfig,
    type StepDefinition,
    type ValidationResult,
} from '@nvest-solutions/common-react-components'

import { useTranslation } from '@/context/LanguageContext'
import { encryptForUrl } from '@/hooks/useSecureUrl'
import {
    useProductConfig,
    ProductConfigProvider,
} from '@/context/ProductConfigContext'
import { useQuoteRouteParams } from '@/hooks/useQuoteRouteParams'

import { useCollectionHandlers } from '../../Shared/hooks'
import { useWizardSaveAdapter } from '../../Shared/hooks/useWizardSaveAdapter'
import { useWizardUrlStep } from '../../Shared/hooks/useWizardUrlStep'
import { IC_FIELD_COMPONENTS } from '../../Shared/components/crc-field-components'
import {
    IC_WIZARD_SLOTS,
    icValidationError,
    enrichConfigForCRC,
} from '../../Shared/components/wizard-slots'

// Fire-specific steps
import { PolicyInfoStep } from './steps/PolicyInfoStep'
import { LocationsStep } from './steps/LocationsStep'
import { ProposerStep } from './steps/ProposerStep'
import { ReviewStep } from './steps/ReviewStep'

// Shared components
import { QuotePremiumSection } from '../shared/components'

// Types
import type { FireFormData, FireLocation } from '../../Shared/types'

// Initial form data
const initialFormData: FireFormData = {
    // Proposer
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

    // Generic repeater data
    repeaters: {},

    // Fire-specific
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

// Inner component that uses the config context
const FireQuoteContent: React.FC = () => {
    const { lob, sublob, productId, productName } = useQuoteRouteParams()
    const navigate = useNavigate()
    const { t } = useTranslation()
    const { initialStep, onStepChange } = useWizardUrlStep()
    const {
        config,
        loadConfig,
        getMandatoryCoverage,
        getSectionFields,
        getDefaultValues,
        checkFieldVisibility,
    } = useProductConfig()

    // Load product config on mount (was previously done by BaseQuoteWizard internally)
    useEffect(() => {
        if (!config && productId && lob && sublob) {
            loadConfig(parseInt(productId, 10), lob, sublob, productName)
        }
    }, [config, productId, lob, sublob, productName, loadConfig])

    // Fire quotation steps — PolicyInfo + Locations + Proposer + Review
    const steps: StepDefinition[] = useMemo(
        () => [
            {
                id: 1,
                key: 'policyinfo',
                name: t('wizard.steps.policyInfo'),
                icon: FileText,
                category: 'data' as const,
                sections: ['POLICYBASICINFO'],
            },
            {
                id: 2,
                key: 'locations',
                name: t('wizard.steps.locations'),
                icon: MapPin,
                category: 'data' as const,
                sections: [
                    'RISKLOCATIONADDRESS',
                    'RISK_PAGE',
                    'COVERSECTION',
                    'COVERAGESECTION',
                    'SFSP',
                    'BURG',
                    'LOP',
                    'TPL',
                    'WC',
                    'MEA',
                    'DNO',
                    'TRANSIT',
                    'BAGGAGE',
                    'BOILER',
                    'FIDELITY',
                    'GLASS',
                    'PEAR',
                    'SIGNAGE',
                    'TENANT',
                    'FLOATERADDRESS',
                ],
            },
            {
                id: 3,
                key: 'proposer',
                name: t('wizard.steps.proposer'),
                icon: User,
                category: 'data' as const,
                sections: ['PROPOSERSECTION'],
            },
            {
                id: 4,
                key: 'review',
                name: t('wizard.steps.review', 'Review & Submit'),
                icon: CheckCircle,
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

    // Create location item with ProductConfig defaults
    const createLocationItem = useCallback(
        (type: 'mandatory' | 'floater'): FireLocation => {
            const mandatoryCov = getMandatoryCoverage()
            const defaultCoverages: Record<string, boolean> = {}
            if (mandatoryCov) {
                defaultCoverages[mandatoryCov.keyword] = true
            }
            const locationAddressDefaults = getDefaultValues([
                'RISKLOCATIONADDRESS',
            ])
            const initialCoverageData: Record<string, string> = {
                ...locationAddressDefaults,
            }
            if (mandatoryCov?.code) {
                const coverageSectionDefaults = getDefaultValues(
                    [mandatoryCov.code],
                    initialCoverageData
                )
                const coverageSectionFields = getSectionFields(
                    [mandatoryCov.code],
                    { excludeAddons: true }
                )
                coverageSectionFields.forEach((field) => {
                    if (
                        checkFieldVisibility(
                            field.keyword,
                            initialCoverageData
                        ) &&
                        coverageSectionDefaults[field.keyword]
                    ) {
                        initialCoverageData[field.keyword] =
                            coverageSectionDefaults[field.keyword]
                    }
                })
            }
            return {
                id: `${type}_${Date.now()}`,
                type,
                address: '',
                city: '',
                state: '',
                pincode: '',
                coverages: defaultCoverages,
                coverageData: initialCoverageData,
            }
        },
        [
            getMandatoryCoverage,
            getDefaultValues,
            getSectionFields,
            checkFieldVisibility,
        ]
    )

    // Location collection handlers
    const locationConfig = useMemo(
        () => ({
            collectionKey: 'locations' as const,
            createItem: createLocationItem,
            validateRemove: (items: FireLocation[], id: string) => {
                const loc = items.find((l) => l.id === id)
                if (
                    loc?.type === 'mandatory' &&
                    items.filter((l) => l.type === 'mandatory').length <= 1
                ) {
                    return {
                        valid: false,
                        message: t('wizard.mandatoryLocationRequired'),
                    }
                }
                return { valid: true }
            },
        }),
        [createLocationItem, t]
    )

    const {
        createAddHandler: createAddLocation,
        createRemoveHandler: createRemoveLocation,
        createUpdateHandler: createUpdateLocation,
    } = useCollectionHandlers<FireLocation, ['mandatory' | 'floater']>(
        locationConfig
    )

    // Custom step validation for Fire quotation
    const validateStep = useCallback(
        (step: number, data: FormValues): ValidationResult => {
            // Only validate up to step 3 (proposer) — step 4 is review
            if (step > 3) return { valid: true }

            switch (step) {
                case 2: {
                    const fireData = data as unknown as FireFormData
                    const isFloaterOnly = fireData.floaterFlag === 'Y'
                    if (!isFloaterOnly) {
                        const mandatoryLocations =
                            fireData.locations?.filter(
                                (l) => l.type === 'mandatory'
                            ) || []
                        if (mandatoryLocations.length === 0) {
                            return {
                                valid: false,
                                message: t('wizard.mandatoryLocationRequired'),
                            }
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
            4: { hideNextButton: true },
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
            const fireData = formData as unknown as FireFormData
            const fireUpdate = updateFormData as unknown as (
                updates: Partial<FireFormData>
            ) => void

            const addLocation = createAddLocation(fireData, fireUpdate)
            const removeLocation = createRemoveLocation(fireData, fireUpdate)
            const updateLocation = createUpdateLocation(fireData, fireUpdate)

            switch (stepId) {
                case 1:
                    return (
                        <PolicyInfoStep
                            formData={fireData}
                            updateFormData={fireUpdate}
                            errorFields={errorFields}
                            readOnly={readOnly}
                        />
                    )
                case 2:
                    return (
                        <LocationsStep
                            formData={fireData}
                            updateFormData={fireUpdate}
                            addLocation={addLocation}
                            removeLocation={removeLocation}
                            updateLocation={updateLocation}
                            errorFields={errorFields}
                            readOnly={readOnly}
                        />
                    )
                case 3:
                    return (
                        <>
                            <ProposerStep
                                formData={fireData}
                                updateFormData={fireUpdate}
                                errorFields={errorFields}
                                readOnly={readOnly}
                            />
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
                                lob={lob}
                                sublob={sublob}
                                productId={
                                    productId ? parseInt(productId, 10) : 0
                                }
                                readOnly={readOnly}
                                viewMode={readOnly}
                            />
                        </>
                    )
                case 4:
                    return (
                        <ReviewStep
                            formData={fireData}
                            updateFormData={fireUpdate}
                            lob={lob}
                            sublob={sublob}
                            productId={
                                productId ? parseInt(productId, 10) : undefined
                            }
                            viewMode={readOnly}
                            readOnly={readOnly}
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
            createAddLocation,
            createRemoveLocation,
            createUpdateLocation,
        ]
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
            initialStep={initialStep}
            onStepChange={onStepChange}
            onStepSave={onStepSave}
            renderStep={renderStep}
            validateStep={validateStep}
            onSubmit={handleSubmit}
            stepButtonConfigs={stepButtonConfigs}
            showViewAllMode={true}
            icon={<FileText className="w-5 h-5 md:w-6 md:h-6" />}
            slots={IC_WIZARD_SLOTS}
            onValidationError={icValidationError}
            fieldComponents={IC_FIELD_COMPONENTS}
            columns={3}
        />
    )
}

// Main component with provider
export const FireQuoteWizard: React.FC = () => {
    return (
        <ProductConfigProvider>
            <FireQuoteContent />
        </ProductConfigProvider>
    )
}

export default FireQuoteWizard
