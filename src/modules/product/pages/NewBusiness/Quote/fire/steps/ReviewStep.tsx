/**
 * ReviewStep - Fire LOB Review Step
 * Uses shared BaseReviewStep with Fire-specific step configuration
 * Includes Coverage Summary section
 */
import React, { useMemo } from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import {
    FileText,
    MapPin,
    History,
    User,
    Shield,
    FileCheck,
} from 'lucide-react'
import {
    BaseReviewStep,
    TermsStep,
    type ReviewStepConfig,
} from '../../../Shared/components'
import type { FireFormData } from '../../../Shared/types'
import { useProductConfig } from '@/context/ProductConfigContext'

// Import all step components
import { PolicyInfoStep } from './PolicyInfoStep'
import { LocationsStep } from './LocationsStep'
import { HistoryStep } from './HistoryStep'
import { ProposerStep } from './ProposerStep'

interface ReviewStepProps {
    formData?: FireFormData
    updateFormData?: (updates: Partial<FireFormData>) => void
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
    lob,
    sublob,
    productId,
    viewMode = false,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const { getKeywordOptions } = useProductConfig()

    // Dual-mode: resolve formData from props or FormProvider context
    const formContext = useFormContext<FireFormData>()
    const formData: FireFormData = formDataProp ?? formContext.getValues()

    // Dummy functions for location management in read-only mode
    const noopFn = () => {}
    const defaultUpdateFormData = updateFormData || noopFn
    const defaultOnEditStep = onEditStep || noopFn

    const values = formData as unknown as Record<string, string>

    // Build step configs for Fire LOB
    const stepConfigs = useMemo<ReviewStepConfig[]>(
        () => [
            {
                stepIndex: 1,
                stepKey: 'policyinfo',
                title: t('wizard.steps.policyInfo', 'Policy Information'),
                icon: <FileText className="w-5 h-5" />,
                iconColor: 'text-primary-600 dark:text-primary-400',
                Component: PolicyInfoStep,
            },
            {
                stepIndex: 2,
                stepKey: 'locations',
                title: t('wizard.steps.locations', 'Locations & Coverages'),
                icon: <MapPin className="w-5 h-5" />,
                iconColor: 'text-blue-600 dark:text-blue-400',
                Component: LocationsStep,
                componentProps: {
                    addLocation: noopFn,
                    removeLocation: noopFn,
                    updateLocation: noopFn,
                },
            },
            {
                stepIndex: 3,
                stepKey: 'history',
                title: t(
                    'wizard.steps.claimsHistory',
                    'Previous Policy & Claims'
                ),
                icon: <History className="w-5 h-5" />,
                iconColor: 'text-green-600 dark:text-green-400',
                Component: HistoryStep,
            },
            {
                stepIndex: 4,
                stepKey: 'proposer',
                title: t('wizard.steps.proposer', 'Proposer Details'),
                icon: <User className="w-5 h-5" />,
                iconColor: 'text-primary-600 dark:text-primary-400',
                Component: ProposerStep,
            },
            // In view mode, exclude 'terms' - it's shown in dedicated ApplicationDetail tab
            ...(!viewMode
                ? [
                      {
                          stepIndex: 5,
                          stepKey: 'terms',
                          title: t(
                              'wizard.steps.termsConditions',
                              'Terms & Conditions'
                          ),
                          icon: <FileCheck className="w-5 h-5" />,
                          iconColor: 'text-purple-600 dark:text-purple-400',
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

    // Calculate summary values
    const totalLocations = formData.locations?.length || 0
    const mandatoryLocations =
        formData.locations?.filter((l) => l.type === 'mandatory').length || 0
    const floaterLocations =
        formData.locations?.filter((l) => l.type === 'floater').length || 0

    // Get policy term display value
    const policyTermValue =
        values['PR_PT'] ||
        values['POLICYTENURE'] ||
        values['POLICY_TENURE'] ||
        ''
    const policyTermOptions = getKeywordOptions('PR_PT')
    const policyTermOption = policyTermOptions.find(
        (opt) => opt.keywordvalue === policyTermValue
    )
    const policyTenureDisplay =
        policyTermOption?.keyworddisplay || policyTermValue

    // Coverage Summary render function
    const renderCoverageSummary = () => (
        <div className="bg-linear-to-r from-primary-50 to-orange-50 dark:from-slate-800 dark:to-slate-700 border border-primary-200 dark:border-slate-600 rounded-xl p-4 sm:p-6">
            <div className="flex items-center gap-3 mb-4">
                <Shield className="w-6 h-6 text-primary-600 dark:text-primary-400" />
                <h3 className="text-lg font-semibold text-primary-800 dark:text-primary-300">
                    {t('steps.review.coverageSummary', 'Coverage Summary')}
                </h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
                <div>
                    <span className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                        {t('steps.review.policyTerm', 'Policy Term')}
                    </span>
                    <p className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">
                        {policyTenureDisplay || '-'}
                    </p>
                </div>
                <div>
                    <span className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                        {t('steps.review.totalLocations', 'Total Locations')}
                    </span>
                    <p className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">
                        {totalLocations}
                    </p>
                </div>
                <div>
                    <span className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                        {t(
                            'steps.review.mandatoryLocations',
                            'Mandatory Locations'
                        )}
                    </span>
                    <p className="text-lg sm:text-xl font-bold text-primary-700 dark:text-primary-300">
                        {mandatoryLocations}
                    </p>
                </div>
                <div>
                    <span className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                        {t(
                            'steps.review.floaterLocations',
                            'Floater Locations'
                        )}
                    </span>
                    <p className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">
                        {floaterLocations}
                    </p>
                </div>
            </div>
        </div>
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
            renderSummary={renderCoverageSummary}
        />
    )
}

export default ReviewStep
