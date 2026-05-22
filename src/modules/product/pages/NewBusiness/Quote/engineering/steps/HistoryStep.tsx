/**
 * HistoryStep - Previous insurance and claims history for Engineering LOB
 *
 * ARCHITECTURE:
 * - Uses shared BaseHistoryStep component
 * - Section name from API: CLAIMS_HISTORY
 * - Custom warning condition for declined proposals
 */
import React, { useCallback } from 'react'
import { useFormContext } from 'react-hook-form'
import { History, AlertCircle, FileText } from 'lucide-react'
import {
    BaseHistoryStep,
    type HistorySectionConfig,
} from '../../../Shared/components'
import type { EngineeringFormData } from '../../../Shared/types'

// Section name from API
const SECTION = 'CLAIMS_HISTORY'

// Engineering-specific section configurations
const ENGINEERING_SECTIONS: HistorySectionConfig[] = [
    {
        titleKey: 'steps.history.previousInsurance',
        titleFallback: 'Previous Insurance',
        icon: <History className="w-5 h-5" />,
        iconColor: 'text-blue-600 dark:text-blue-400',
        keywordPatterns: ['PREV', 'INSUR'],
    },
    {
        titleKey: 'steps.history.claimsHistory',
        titleFallback: 'Claims History',
        icon: <AlertCircle className="w-5 h-5" />,
        iconColor: 'text-orange-600 dark:text-orange-400',
        keywordPatterns: ['CLAIM', 'HISTORY'],
        isClaimsSection: true,
    },
    {
        titleKey: 'steps.history.otherInsuranceApplications',
        titleFallback: 'Other Insurance Applications',
        icon: <FileText className="w-5 h-5" />,
        iconColor: 'text-primary-600 dark:text-primary-400',
        keywordPatterns: [], // Catch-all for remaining fields
    },
]

// Custom warning condition for Engineering - show if claims or proposal declined
const engineeringWarningCondition = (
    formData: EngineeringFormData
): boolean => {
    const values = formData as unknown as Record<string, string>
    return (
        values['HASCLAIMHISTORY'] === 'Y' || values['PROPOSALDECLINED'] === 'Y'
    )
}

interface HistoryStepProps {
    formData?: EngineeringFormData
    updateFormData?: (updates: Partial<EngineeringFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

export const HistoryStep: React.FC<HistoryStepProps> = ({
    formData: formDataProp,
    updateFormData: updateFormDataProp,
    errorFields,
    readOnly = false,
}) => {
    // Dual-mode: resolve from FormProvider context when props not provided
    const formContext = useFormContext<EngineeringFormData>()
    const resolvedFormData: EngineeringFormData =
        formDataProp ?? (formContext.getValues() as EngineeringFormData)
    const resolvedUpdateFormData = useCallback(
        (updates: Partial<EngineeringFormData>) => {
            if (updateFormDataProp) {
                updateFormDataProp(updates)
            } else {
                Object.entries(updates).forEach(([key, value]) => {
                    formContext.setValue(key, value)
                })
            }
        },
        [updateFormDataProp, formContext]
    )

    return (
        <BaseHistoryStep<EngineeringFormData>
            formData={resolvedFormData}
            updateFormData={resolvedUpdateFormData}
            errorFields={errorFields}
            readOnly={readOnly}
            sectionName={SECTION}
            sections={ENGINEERING_SECTIONS}
            warningCondition={engineeringWarningCondition}
        />
    )
}

export default HistoryStep
