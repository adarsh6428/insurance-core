/**
 * TermsStep - Terms & Conditions step for quote wizard
 *
 * Uses controlled pattern - stores terms data in formData for wizard to save.
 * No internal save logic - BaseQuoteWizard handles saving via saveTermsFromFormData.
 *
 * Note: Create button in modal is hidden for quote steps (canCreate=false)
 * Only UW/HOUW/ADMIN can create new terms from ApplicationDetail
 */
import React, { useCallback } from 'react'
import { useFormContext } from 'react-hook-form'

import { TermsAndConditions } from '@/modules/product/components/TermsAndConditions'
import type { TermsData } from '@/types/TermsAndConditions.types'

export interface TermsStepProps {
    /** Form data — optional when inside FormProvider (reads from useFormContext) */
    formData?: Record<string, unknown>
    /** Update handler — optional when inside FormProvider (writes via form.setValue) */
    updateFormData?: (updates: Record<string, unknown>) => void
    readOnly?: boolean
    /** LOB filter for terms */
    lob?: string
    /** SubLOB filter for terms */
    sublob?: string
    /** Product ID filter for terms */
    productId?: number
}

export const TermsStep: React.FC<TermsStepProps> = ({
    formData: propsFormData,
    updateFormData: propsUpdateFormData,
    readOnly = false,
    lob,
    sublob,
    productId,
}) => {
    // Resolve from FormProvider context when props not provided
    const formContext = useFormContext()
    const formData =
        propsFormData ??
        (formContext?.getValues() as Record<string, unknown>) ??
        {}
    const updateFormData =
        propsUpdateFormData ??
        ((updates: Record<string, unknown>) => {
            if (formContext) {
                Object.entries(updates).forEach(([key, value]) => {
                    formContext.setValue(key, value)
                })
            }
        })

    // Get current terms data from formData
    const termsData = formData.termsData as TermsData | undefined

    // Handle terms data changes - store in formData
    const handleTermsChange = useCallback(
        (data: TermsData) => {
            updateFormData({ termsData: data })
        },
        [updateFormData]
    )

    return (
        <div className="animate-fade-in">
            <TermsAndConditions
                lob={lob}
                sublob={sublob}
                productId={productId}
                readOnly={readOnly}
                canCreate={false}
                showSaveButton={false}
                value={termsData}
                onChange={handleTermsChange}
            />
        </div>
    )
}

TermsStep.displayName = 'TermsStep'
