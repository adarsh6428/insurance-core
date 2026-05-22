/**
 * Engineering Quote Wizard (Quotation Page)
 * Handles CAR (Contractor's All Risk) and EAR (Erection All Risk) products
 *
 * 6-step quotation flow: ProjectInfo → Period → Parties → SiteDetails → RiskAssessment → Coverages
 * The last step (Coverages) includes inline premium calc + submit via QuotePremiumSection.
 * Proposal-phase steps (History, Proposer, Terms, Docs, Review, Payment, PolicyIssued) are in EngrProposalWizard.
 *
 * PHASE 3 MIGRATION: Now uses CRC's QuotationWizard instead of local BaseQuoteWizard.
 * All form state is managed by CRC's wizard — this component only defines steps and rendering.
 */
import React, { useMemo, useCallback, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

import {
    Building2,
    FileText,
    Calendar,
    Users,
    MapPin,
    AlertTriangle,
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
import { useQuoteRouteParams } from '@/hooks/useQuoteRouteParams'
import { encryptForUrl } from '@/hooks/useSecureUrl'

import { useWizardSaveAdapter } from '../../Shared/hooks/useWizardSaveAdapter'
import { useWizardUrlStep } from '../../Shared/hooks/useWizardUrlStep'
import { IC_FIELD_COMPONENTS } from '../../Shared/components/crc-field-components'
import {
    IC_WIZARD_SLOTS,
    icValidationError,
    enrichConfigForCRC,
} from '../../Shared/components/wizard-slots'

// Shared components
import { QuotePremiumSection } from '../shared/components'

// Types
import type { EngineeringFormData } from '../../Shared/types'

// Import steps
import { ProjectInfoStep } from './steps/ProjectInfoStep'
import { PeriodStep } from './steps/PeriodStep'
import { PartiesStep } from './steps/PartiesStep'
import { SiteDetailsStep } from './steps/SiteDetailsStep'
import { RiskAssessmentStep } from './steps/RiskAssessmentStep'
import { CoveragesStep } from './steps/CoveragesStep'
import { ReviewStep } from './steps/ReviewStep'

// Initial form data
const initialFormData: EngineeringFormData = {
    repeaters: {},
    sumInsuredItems: [],
    claims: [],
    coverages: {},
    coverageData: {},
    payment: undefined,
    premiumAmount: undefined,
}

// Inner component that uses translation
const EngrQuoteContent: React.FC = () => {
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

    // Engineering quotation steps — 6 data steps + review
    const steps: StepDefinition[] = useMemo(
        () => [
            {
                id: 1,
                key: 'projectinfo',
                name: t('wizard.steps.projectInfo'),
                icon: FileText,
                category: 'data' as const,
                sections: ['PROJECT_DETAILS'],
            },
            {
                id: 2,
                key: 'perioddates',
                name: t('wizard.steps.periodDates'),
                icon: Calendar,
                category: 'data' as const,
                sections: [
                    'POLICY_PERIOD',
                    'PROJECT_DATES',
                    'MAINTENANCE_PERIOD',
                ],
            },
            {
                id: 3,
                key: 'parties',
                name: t('wizard.steps.parties'),
                icon: Users,
                category: 'data' as const,
                sections: [
                    'PRINCIPAL_DETAILS',
                    'CONTRACTOR_DETAILS',
                    'SUBCONTRACTOR_DETAILS',
                ],
            },
            {
                id: 4,
                key: 'sitedetails',
                name: t('wizard.steps.siteDetails'),
                icon: MapPin,
                category: 'data' as const,
                sections: ['SITE_ADDRESS', 'SITE_PROXIMITY', 'SITE_STORAGE'],
            },
            {
                id: 5,
                key: 'riskassessment',
                name: t('wizard.steps.riskAssessment'),
                icon: AlertTriangle,
                category: 'data' as const,
                sections: [
                    'NATURAL_PERILS',
                    'GEOLOGICAL_CONDITION',
                    'SPECIAL_WORKS',
                    'SPECIAL_WORKS_DETAILS',
                ],
            },
            {
                id: 6,
                key: 'coverages',
                name: t('wizard.steps.coverages'),
                icon: Shield,
                category: 'data' as const,
                sections: ['COVERSECTION', 'COVERAGE_VALUES'],
            },
            {
                id: 7,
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

    // Custom step validation — skip validation for review step (step 7)
    const validateStep = useCallback(
        (step: number, _data: FormValues): ValidationResult => {
            if (step > 6) return { valid: true }
            return { valid: true }
        },
        []
    )

    // Submit handler — save progress then navigate to proposal page
    const handleSubmit = useCallback(
        async (_formData: FormValues) => {
            const encryptedProductId = await encryptForUrl(productId || '')
            navigate(`/product/proposal/${lob}/${sublob}/${encryptedProductId}`)
        },
        [lob, sublob, productId, navigate]
    )

    // Hide Next on review step — QuoteSubmissionSection handles its own submit
    const stepButtonConfigs = useMemo<Record<number, StepButtonConfig>>(
        () => ({
            7: { hideNextButton: true },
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
            const engrData = formData as unknown as EngineeringFormData
            const engrUpdate = updateFormData as unknown as (
                updates: Partial<EngineeringFormData>
            ) => void

            switch (stepId) {
                case 1:
                    return (
                        <ProjectInfoStep
                            formData={engrData}
                            updateFormData={engrUpdate}
                            errorFields={errorFields}
                            readOnly={readOnly}
                        />
                    )
                case 2:
                    return (
                        <PeriodStep
                            formData={engrData}
                            updateFormData={engrUpdate}
                            errorFields={errorFields}
                            readOnly={readOnly}
                        />
                    )
                case 3:
                    return (
                        <PartiesStep
                            formData={engrData}
                            updateFormData={engrUpdate}
                            errorFields={errorFields}
                            readOnly={readOnly}
                        />
                    )
                case 4:
                    return (
                        <SiteDetailsStep
                            formData={engrData}
                            updateFormData={engrUpdate}
                            errorFields={errorFields}
                            readOnly={readOnly}
                        />
                    )
                case 5:
                    return (
                        <RiskAssessmentStep
                            formData={engrData}
                            updateFormData={engrUpdate}
                            errorFields={errorFields}
                            readOnly={readOnly}
                        />
                    )
                case 6:
                    return (
                        <>
                            <CoveragesStep
                                formData={engrData}
                                updateFormData={engrUpdate}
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
                                productId={productIdNum || 0}
                                readOnly={readOnly}
                                viewMode={readOnly}
                            />
                        </>
                    )
                case 7:
                    return (
                        <ReviewStep
                            formData={engrData}
                            updateFormData={engrUpdate}
                            lob={lob}
                            sublob={sublob}
                            productId={productIdNum}
                            viewMode={readOnly}
                            readOnly={readOnly}
                        />
                    )
                default:
                    return null
            }
        },
        [lob, sublob, productIdNum]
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
            onSubmit={handleSubmit}
            stepButtonConfigs={stepButtonConfigs}
            showViewAllMode={true}
            icon={<Building2 className="w-5 h-5 md:w-6 md:h-6" />}
            slots={IC_WIZARD_SLOTS}
            onValidationError={icValidationError}
            fieldComponents={IC_FIELD_COMPONENTS}
            columns={3}
        />
    )
}

// Main component with provider
export const EngrQuoteWizard: React.FC = () => {
    return (
        <ProductConfigProvider>
            <EngrQuoteContent />
        </ProductConfigProvider>
    )
}

export default EngrQuoteWizard
