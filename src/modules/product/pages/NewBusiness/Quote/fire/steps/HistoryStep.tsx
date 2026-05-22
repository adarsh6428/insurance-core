/**
 * HistoryStep - Previous insurance and claims history for Fire LOB
 *
 * ARCHITECTURE:
 * - Uses shared BaseHistoryStep component
 * - Section name from API: PREVIOUSPOLICYSECTION
 * - Shows "No Claim Discount" banner when no claims
 */
import React, { useCallback } from 'react'
import { useFormContext } from 'react-hook-form'
import { History, AlertCircle, FileText } from 'lucide-react'
import {
    BaseHistoryStep,
    type HistorySectionConfig,
} from '../../../Shared/components'
import type { FireFormData } from '../../../Shared/types'

// Section name from API
const SECTION = 'PREVIOUSPOLICYSECTION'

// Fire-specific section configurations
const FIRE_SECTIONS: HistorySectionConfig[] = [
    {
        titleKey: 'steps.history.previousInsurance',
        titleFallback: 'Insurance History',
        icon: <History className="w-5 h-5" />,
        iconColor: 'text-blue-600 dark:text-blue-400',
        keywordPatterns: ['PREV', 'INSURER'],
    },
    {
        titleKey: 'steps.history.claimsHistory',
        titleFallback: 'Claims History',
        icon: <AlertCircle className="w-5 h-5" />,
        iconColor: 'text-orange-600 dark:text-orange-400',
        keywordPatterns: ['CLAIM'],
        isClaimsSection: true,
    },
    {
        titleKey: 'steps.history.otherInsuranceDetails',
        titleFallback: 'Other Insurance Details',
        icon: <FileText className="w-5 h-5" />,
        iconColor: 'text-primary-600 dark:text-primary-400',
        keywordPatterns: [], // Catch-all for remaining fields
    },
]

interface HistoryStepProps {
    formData?: FireFormData
    updateFormData?: (updates: Partial<FireFormData>) => void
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
    const formContext = useFormContext<FireFormData>()
    const resolvedFormData: FireFormData =
        formDataProp ?? (formContext.getValues() as FireFormData)
    const resolvedUpdateFormData = useCallback(
        (updates: Partial<FireFormData>) => {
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
        <BaseHistoryStep<FireFormData>
            formData={resolvedFormData}
            updateFormData={resolvedUpdateFormData}
            errorFields={errorFields}
            readOnly={readOnly}
            sectionName={SECTION}
            sections={FIRE_SECTIONS}
            showNoClaimDiscount={true}
        />
    )
}

export default HistoryStep
