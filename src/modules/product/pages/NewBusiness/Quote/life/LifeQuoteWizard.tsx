/**
 * Life Quote Wizard (Quotation Page)
 * Handles LIFE LOB products (ILAP, PAR, ULIP, TERM, ANNUITY, LIFE_OTHR, NONPAR)
 *
 * Streamlined 2-step quotation flow: Proposer + Coverage (with inline premium calc + submit)
 * Proposal-phase steps (Beneficiary, History, Terms, Docs, Review, Payment, PolicyIssued)
 * are in LifeProposalWizard.
 *
 * PHASE 3 MIGRATION: Now uses CRC's QuotationWizard instead of local BaseQuoteWizard.
 * All form state is managed by CRC's wizard — this component only defines steps and rendering.
 */
import React, { useMemo, useCallback, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Heart, User, Shield } from 'lucide-react'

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
import { encryptForUrl } from '@/hooks/useSecureUrl'
import { storage } from '@/hooks/useStorage'
import {
    FUND_ALLOC_PREFIX,
    FUND_ALLOC_SUFFIX,
} from '../../Shared/utils/fundTransform'

import { useWizardSaveAdapter } from '../../Shared/hooks/useWizardSaveAdapter'
import { useWizardLoadAdapter } from '../../Shared/hooks/useWizardLoadAdapter'
import { useWizardUrlStep } from '../../Shared/hooks/useWizardUrlStep'
import { IC_FIELD_COMPONENTS } from '../../Shared/components/crc-field-components'
import {
    IC_WIZARD_SLOTS,
    icValidationError,
    enrichConfigForCRC,
} from '../../Shared/components/wizard-slots'

// Life-specific steps
import { ProposerInfoStep } from './steps/ProposerInfoStep'
import { CoverageStep } from './steps/CoverageStep'
import { ReviewStep } from './steps/ReviewStep'

// Life LOB config — sub-LOB overrides for coverage step tabs/sections
import {
    getCoverageOverride,
    hasFundAllocation,
    SUB_STEP_FUND,
} from '../../Shared/config/lifeConfig'

// Shared components
import { QuotePremiumSection } from '../shared/components'

// Types
import type { LifeFormData } from '../../Shared/types'

// Create initial form data with fresh IDs
const createInitialFormData = (): LifeFormData => ({
    // Generic repeater data
    repeaters: {},

    // Life-specific - start with one default beneficiary
    beneficiaries: [
        {
            id: `beneficiary_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            name: 'Priya Sharma',
            relationship: 'SPOUSE',
            dateOfBirth: '1992-05-15',
            nomineeShare: '100',
            contactNumber: '9876543210',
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

// Inner component that uses the config context
const LifeQuoteContent: React.FC = () => {
    const { lob, sublob, productId, productName } = useQuoteRouteParams()
    const { config, loadConfig } = useProductConfig()
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { initialStep, onStepChange } = useWizardUrlStep()

    // Create fresh initial form data on mount (with unique beneficiary ID)
    const localDefaults = useMemo(() => createInitialFormData(), [])

    // Load product config on mount (was previously done by BaseQuoteWizard internally)
    useEffect(() => {
        if (!config && productId && lob && sublob) {
            loadConfig(parseInt(productId, 10), lob, sublob, productName)
        }
    }, [config, productId, lob, sublob, productName, loadConfig])

    // Load saved quotation data from server (for resuming drafts)
    const { serverData, loading: serverLoading } = useWizardLoadAdapter({
        mode: 'quote',
        productConfig: config,
    })

    // Merge local defaults with server data (server data wins)
    const initialData = useMemo(
        () => ({ ...localDefaults, ...serverData }),
        [localDefaults, serverData]
    )

    // Get sub-LOB specific coverage step override (tabs, sections)
    const coverageOverride = useMemo(
        () => getCoverageOverride(sublob),
        [sublob]
    )

    // Life quotation steps — Proposer + Coverage + Review
    const steps: StepDefinition[] = useMemo(
        () => [
            {
                id: 1,
                key: 'proposer',
                name: t('wizard.steps.proposer'),
                icon: User,
                category: 'data' as const,
                sections: ['PROPOSERSECTION', 'LIFEASSURED'],
            },
            {
                id: 2,
                key: 'coverage',
                name: t('wizard.steps.coverage'),
                icon: Shield,
                category: 'data' as const,
                sections: coverageOverride?.sections || [
                    'COVERAGESECTION',
                    'ADDITIONALSECTION',
                    'INVESTMENTSECTION',
                    'FUNDSTRATEGY',
                    'PREMIUMSECTION',
                    'RIDERS',
                ],
                subSteps: coverageOverride?.subSteps,
                subStepSections: coverageOverride?.subStepSections,
            },
            {
                id: 3,
                key: 'review',
                name: t('wizard.steps.review', 'Review & Submit'),
                icon: 'FileCheck',
                category: 'review' as const,
                sections: [],
            },
        ],
        [t, coverageOverride]
    )

    const { onStepSave } = useWizardSaveAdapter({
        lob,
        sublob,
        productId: productId || '',
        steps,
    })

    // Custom step validation for Life quotation
    const validateStep = useCallback(
        (
            step: number,
            data: FormValues,
            subStepName?: string
        ): ValidationResult => {
            switch (step) {
                case 2:
                    // Fund allocation validation for linked products (ULIP, ILAP)
                    if (
                        hasFundAllocation(sublob) &&
                        (subStepName === undefined ||
                            subStepName === SUB_STEP_FUND)
                    ) {
                        const fundAllocKeys = Object.keys(data).filter(
                            (key) =>
                                key.startsWith(FUND_ALLOC_PREFIX) &&
                                key.endsWith(FUND_ALLOC_SUFFIX)
                        )
                        if (fundAllocKeys.length > 0) {
                            const totalAllocation = fundAllocKeys.reduce(
                                (sum, key) => {
                                    const value =
                                        Number(
                                            data[key as keyof typeof data]
                                        ) || 0
                                    return sum + value
                                },
                                0
                            )
                            if (totalAllocation !== 100) {
                                return {
                                    valid: false,
                                    message: t(
                                        'wizard.fundAllocationMust100',
                                        'Total fund allocation must equal 100% (currently {{current}}%)',
                                        { current: totalAllocation }
                                    ),
                                }
                            }
                        }
                    }
                    break
            }
            return { valid: true }
        },
        [sublob, t]
    )

    // Submit handler — save progress, store quotation ID, then navigate to proposal page
    const handleSubmit = useCallback(
        async (formData: FormValues) => {
            // Save current step data before navigating
            try {
                const result = await onStepSave({
                    stepId: 2, // Coverage step
                    formData: formData as unknown as Record<string, string>,
                    isAutoSave: false,
                })
                // Store quotation ID so the Proposal wizard can load it
                if (result?.id) {
                    storage.updateObject('selectedConfig', {
                        quotationid: result.id,
                    })
                }
            } catch {
                // Log but don't block navigation
            }
            const encryptedProductId = await encryptForUrl(productId || '')
            navigate(`/product/proposal/${lob}/${sublob}/${encryptedProductId}`)
        },
        [lob, sublob, productId, navigate, onStepSave]
    )

    // Hide Next/Submit on the review step — QuoteSubmissionSection handles submission there
    const stepButtonConfigs = useMemo<Record<number, StepButtonConfig>>(
        () => ({
            3: { hideNextButton: true },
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
            const {
                readOnly,
                viewAllMode,
                activeSubStep,
                onSubStepChange,
                goToStep,
            } = options
            const lifeData = formData as unknown as LifeFormData
            const lifeUpdate = updateFormData as unknown as (
                updates: Partial<LifeFormData>
            ) => void

            switch (stepId) {
                case 1:
                    return (
                        <ProposerInfoStep
                            formData={lifeData}
                            updateFormData={lifeUpdate}
                            errorFields={errorFields}
                            readOnly={readOnly}
                        />
                    )
                case 2:
                    return (
                        <div className="flex flex-col lg:flex-row gap-5">
                            {/* Left column — Coverage form */}
                            <div className="flex-1 min-w-0">
                                <CoverageStep
                                    formData={lifeData}
                                    updateFormData={lifeUpdate}
                                    errorFields={errorFields}
                                    readOnly={readOnly}
                                    sublob={sublob}
                                    activeSubStep={activeSubStep}
                                    onSubStepChange={onSubStepChange}
                                />
                            </div>
                            {/* Right column — Sticky Premium sidebar */}
                            <div className="lg:w-96 lg:shrink-0">
                                <div className="lg:sticky lg:top-20 space-y-4 max-h-[calc(100vh-6rem)] overflow-y-auto">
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
                                            productId
                                                ? parseInt(productId, 10)
                                                : 0
                                        }
                                        readOnly={readOnly}
                                        viewMode={readOnly}
                                    />
                                </div>
                            </div>
                        </div>
                    )
                case 3:
                    return (
                        <ReviewStep
                            formData={lifeData}
                            updateFormData={lifeUpdate}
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
        [lob, sublob, productId]
    )

    if (!config || serverLoading) {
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
            initialFormData={initialData as unknown as FormValues}
            renderStep={renderStep}
            validateStep={validateStep}
            onSubmit={handleSubmit}
            stepButtonConfigs={stepButtonConfigs}
            initialStep={initialStep}
            onStepChange={onStepChange}
            onStepSave={onStepSave}
            showViewAllMode={true}
            icon={<Heart className="w-5 h-5 md:w-6 md:h-6" />}
            slots={IC_WIZARD_SLOTS}
            onValidationError={icValidationError}
            fieldComponents={IC_FIELD_COMPONENTS}
            columns={3}
        />
    )
}

// Main component with provider
export const LifeQuoteWizard: React.FC = () => {
    return (
        <ProductConfigProvider>
            <LifeQuoteContent />
        </ProductConfigProvider>
    )
}

export default LifeQuoteWizard
