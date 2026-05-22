/**
 * ReviewStep - Engineering LOB Review Step
 * Uses shared BaseReviewStep with Engineering-specific step configuration
 */
import React, { useMemo } from 'react'
import { useFormContext } from 'react-hook-form'
import {
    BaseReviewStep,
    DocumentsStep,
    TermsStep,
    type ReviewStepConfig,
    type StepDefinition,
    type DocumentConfig,
} from '../../../Shared/components'
import type { EngineeringFormData } from '../../../Shared/types'

// Import all step components
import { ProjectInfoStep } from './ProjectInfoStep'
import { PeriodStep } from './PeriodStep'
import { PartiesStep } from './PartiesStep'
import { SiteDetailsStep } from './SiteDetailsStep'
import { RiskAssessmentStep } from './RiskAssessmentStep'
import { CoveragesStep } from './CoveragesStep'
import { HistoryStep } from './HistoryStep'
import { ProposerStep } from './ProposerStep'

// Component registry - maps normalized step keys to components
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const STEP_COMPONENTS: Record<string, React.FC<any>> = {
    proposer: ProposerStep,
    projectinfo: ProjectInfoStep,
    perioddates: PeriodStep,
    parties: PartiesStep,
    sitedetails: SiteDetailsStep,
    riskassessment: RiskAssessmentStep,
    coverages: CoveragesStep,
    history: HistoryStep,
    terms: TermsStep,
    documents: DocumentsStep,
}

// Icon colors for each step (cycling through)
const ICON_COLORS = [
    'text-indigo-600 dark:text-indigo-400',
    'text-primary-600 dark:text-primary-400',
    'text-blue-600 dark:text-blue-400',
    'text-green-600 dark:text-green-400',
    'text-red-600 dark:text-red-400',
    'text-orange-600 dark:text-orange-400',
    'text-purple-600 dark:text-purple-400',
    'text-teal-600 dark:text-teal-400',
    'text-pink-600 dark:text-pink-400',
]

interface ReviewStepProps {
    formData?: EngineeringFormData
    updateFormData?: (updates: Partial<EngineeringFormData>) => void
    onEditStep?: (stepIndex: number) => void
    /** LOB code for API call */
    lob?: string
    /** Sub-LOB code for API call */
    sublob?: string
    /** Product ID for API call */
    productId?: number
    /** Step definitions from wizard - used to render steps in correct order */
    steps?: StepDefinition[]
    /** Document configuration for Documents step */
    documentConfig?: DocumentConfig[]
    /** Whether we're in view mode (from ApplicationDetail) - uses modal editing */
    viewMode?: boolean
    /** Whether the view is read-only (no editing allowed) - for Pool view */
    readOnly?: boolean
}

export const ReviewStep: React.FC<ReviewStepProps> = ({
    formData: formDataProp,
    updateFormData: updateFormDataProp,
    onEditStep,
    lob,
    sublob,
    productId,
    steps = [],
    documentConfig,
    viewMode = false,
    readOnly = false,
}) => {
    // Resolve formData from props or FormProvider context
    const formContext = useFormContext<EngineeringFormData>()
    const formData: EngineeringFormData =
        formDataProp ?? formContext.getValues()
    const updateFormData = updateFormDataProp ?? (() => {})
    const resolvedOnEditStep = onEditStep ?? (() => {})

    // Build step configs from wizard steps
    const stepConfigs = useMemo<ReviewStepConfig[]>(() => {
        // Filter to only data steps (shown in review)
        // In view mode, exclude 'terms' - it's shown in dedicated ApplicationDetail tab
        const dataSteps = steps.filter((s) => {
            if (s.category && s.category !== 'data') return false
            if (viewMode && s.key === 'terms') return false
            return true
        })

        return dataSteps
            .map((step, index) => {
                // Get step key for component lookup
                const stepKey =
                    step.key ||
                    step.name.toLowerCase().replace(/[^a-z0-9]/g, '')
                const Component = STEP_COMPONENTS[stepKey]

                if (!Component) return null

                const StepIcon = step.icon
                const iconColor = ICON_COLORS[index % ICON_COLORS.length]

                // Build component-specific props
                let componentProps: Record<string, unknown> = {}
                if (stepKey === 'documents') {
                    componentProps = {
                        documentConfig,
                        productId: productId?.toString(),
                        lob,
                        sublob,
                        journey: 'QUOTATION',
                    }
                } else if (stepKey === 'terms') {
                    componentProps = { lob, sublob, productId, readOnly: true }
                }

                return {
                    stepIndex: step.id,
                    stepKey,
                    title: step.name,
                    icon: StepIcon ? (
                        <StepIcon className="w-5 h-5" />
                    ) : undefined,
                    iconColor,
                    Component,
                    componentProps,
                } as ReviewStepConfig
            })
            .filter(Boolean) as ReviewStepConfig[]
    }, [steps, documentConfig, lob, sublob, productId, viewMode])

    return (
        <BaseReviewStep
            formData={formData as Record<string, unknown>}
            updateFormData={
                updateFormData as (updates: Record<string, unknown>) => void
            }
            onEditStep={resolvedOnEditStep}
            editMode="modal"
            lob={lob}
            sublob={sublob}
            productId={productId}
            stepConfigs={stepConfigs}
            viewMode={viewMode}
            readOnly={readOnly}
            autoScrollToCalculate={true}
        />
    )
}

export default ReviewStep
