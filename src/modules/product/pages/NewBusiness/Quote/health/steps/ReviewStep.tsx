/**
 * ReviewStep - Health LOB Review Step
 * Uses shared BaseReviewStep with Health-specific step configuration
 * Shows Coverage Type, Policy & Insured, Coverage & Add-ons sections
 */
import React, { useMemo } from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import { Shield, Users, ShieldPlus, FileCheck } from 'lucide-react'
import {
    BaseReviewStep,
    TermsStep,
    type ReviewStepConfig,
} from '../../../Shared/components'
import type { HealthFormData } from '@/types'
import { useQuoteRouteParams } from '@/hooks/useQuoteRouteParams'

// Import all step components
import { CoverageTypeStep } from './CoverageTypeStep'
import { InsuredDetailsStep } from './InsuredDetailsStep'
import { CoverageAddonsStep } from './CoverageAddonsStep'

interface ReviewStepProps {
    formData?: HealthFormData
    updateFormData?: (updates: Partial<HealthFormData>) => void
    onEditStep?: (stepIndex: number) => void
    readOnly?: boolean
    /** LOB code for API call */
    lob?: string
    /** Sub-LOB code for API call */
    sublob?: string
    /** Product ID for API call */
    productId?: number
    /** Whether we're in view mode (from ApplicationDetail) - uses modal editing */
    viewMode?: boolean
}

export const ReviewStep: React.FC<ReviewStepProps> = ({
    formData: formDataProp,
    updateFormData,
    onEditStep,
    lob: lobProp,
    sublob: sublobProp,
    productId: productIdProp,
    viewMode = false,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const {
        lob: routeLob,
        sublob: routeSublob,
        productId: routeProductId,
    } = useQuoteRouteParams()

    // Resolve from route params if not provided via props
    const lob = lobProp || routeLob
    const sublob = sublobProp || routeSublob
    const productId =
        productIdProp ??
        (routeProductId ? parseInt(routeProductId, 10) : undefined)

    // Resolve formData from props or FormProvider context
    const formContext = useFormContext<HealthFormData>()
    const formData: HealthFormData = formDataProp ?? formContext.getValues()

    const noopFn = () => {}
    const defaultUpdateFormData = updateFormData || noopFn
    const defaultOnEditStep = onEditStep || noopFn

    // Build step configs for Health LOB
    const stepConfigs = useMemo<ReviewStepConfig[]>(
        () => [
            {
                stepIndex: 1,
                stepKey: 'coveragetype',
                title: t('quote.health.steps.coverageType', 'Coverage Type'),
                icon: <Shield className="w-5 h-5" />,
                iconColor: 'text-primary-600 dark:text-primary-400',
                Component: CoverageTypeStep,
            },
            {
                stepIndex: 2,
                stepKey: 'insureddetails',
                title: t(
                    'quote.health.steps.insuredDetails',
                    'Policy & Insured'
                ),
                icon: <Users className="w-5 h-5" />,
                iconColor: 'text-blue-600 dark:text-blue-400',
                Component: InsuredDetailsStep,
            },
            {
                stepIndex: 3,
                stepKey: 'coverageaddons',
                title: t(
                    'quote.health.steps.coverageAddons',
                    'Coverage & Add-ons'
                ),
                icon: <ShieldPlus className="w-5 h-5" />,
                iconColor: 'text-emerald-600 dark:text-emerald-400',
                Component: CoverageAddonsStep,
            },
            // In view mode, exclude 'terms' - it's shown in dedicated ApplicationDetail tab
            ...(!viewMode
                ? [
                      {
                          stepIndex: 4,
                          stepKey: 'terms',
                          title: t(
                              'wizard.steps.termsConditions',
                              'Terms & Conditions'
                          ),
                          icon: <FileCheck className="w-5 h-5" />,
                          iconColor: 'text-amber-600 dark:text-amber-400',
                          Component: TermsStep,
                          componentProps: {
                              lob,
                              sublob,
                              productId,
                              readOnly: true,
                          },
                      },
                  ]
                : []),
        ],
        [t, lob, sublob, productId, viewMode]
    )

    return (
        <BaseReviewStep
            formData={formData as Record<string, unknown>}
            updateFormData={
                defaultUpdateFormData as (
                    updates: Record<string, unknown>
                ) => void
            }
            onEditStep={defaultOnEditStep}
            editMode="modal"
            lob={lob}
            sublob={sublob}
            productId={productId}
            stepConfigs={stepConfigs}
            viewMode={viewMode}
            readOnly={readOnly}
            autoScrollToCalculate={false}
            showQuoteSubmission={true}
            showProposalSection={false}
            showPremiumSidebar={true}
        />
    )
}

export default ReviewStep
