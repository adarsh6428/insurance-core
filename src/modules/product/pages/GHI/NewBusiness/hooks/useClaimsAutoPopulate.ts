/**
 * useClaimsAutoPopulate Hook
 *
 * Computes actuarial metrics from uploaded claims data and auto-populates
 * the PREVIOUSPOLICYSECTION / CLAIMSHISTORY form fields in HistoryStep.
 *
 * Used in the Sales Journey (HistoryStep) for ROLLOVER/RENEWAL quotations.
 * Reads premium/lives from formData, computes 33 metrics via
 * ghiClaimsAnalyticsService, and writes results back to form fields.
 */
import { useState, useCallback } from 'react'

import {
    computeClaimsAnalytics,
    mapActuarialToFormFields,
} from '../../services/ghiClaimsAnalyticsService'
import type {
    ITransformedClaimsRecord,
    IClaimsAnalyticsResult,
} from '../../services/ghiClaimsAnalyticsService'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'
import type { IGHIFormData } from '../../types/ghi.types'

// ============================================================================
// Types
// ============================================================================

interface IClaimsUploadSummary {
    totalClaims: number
    fileName?: string
}

interface IUseClaimsAutoPopulateReturn {
    handleClaimsUploaded: (
        claims: ITransformedClaimsRecord[],
        summary: IClaimsUploadSummary
    ) => void
    autoPopulatedFields: Set<string>
    isProcessing: boolean
    analyticsResult: IClaimsAnalyticsResult | null
}

// ============================================================================
// Hook
// ============================================================================

export function useClaimsAutoPopulate(
    formData: IGHIFormData,
    updateFormData: (updates: Partial<IGHIFormData>) => void
): IUseClaimsAutoPopulateReturn {
    const [autoPopulatedFields, setAutoPopulatedFields] = useState<Set<string>>(
        new Set()
    )
    const [isProcessing, setIsProcessing] = useState(false)
    const [analyticsResult, setAnalyticsResult] =
        useState<IClaimsAnalyticsResult | null>(null)

    const handleClaimsUploaded = useCallback(
        (claims: ITransformedClaimsRecord[], summary: IClaimsUploadSummary) => {
            setIsProcessing(true)
            try {
                // Read premium + lives from formData (may be null if not yet filled)
                const formValues = formData as unknown as Record<string, string>
                const premium =
                    parseFloat(
                        String(formValues['PREMIUMATINCEPTION'] ?? '')
                    ) || undefined
                const lives =
                    parseInt(String(formValues['LIVESATINCEPTION'] ?? '')) ||
                    undefined
                const lagField = parseFloat(String(formValues['LAG'] ?? ''))
                const ibnrFactor =
                    !isNaN(lagField) && lagField > 0 ? lagField / 100 : 0.1
                const lagFactor = 0.05

                const analytics = computeClaimsAnalytics({
                    claims,
                    totalPremium: premium,
                    totalLives: lives,
                    ibnrFactor,
                    lagFactor,
                })

                setAnalyticsResult(analytics)

                const formFields = mapActuarialToFormFields(analytics.actuarial)
                updateFormData(formFields as Partial<IGHIFormData>)
                setAutoPopulatedFields(new Set(Object.keys(formFields)))

                toast.success(
                    `Auto-populated ${Object.keys(formFields).length} claims fields from ${summary.totalClaims} records.`
                )
            } catch (err) {
                logger.error(
                    'ClaimsAutoPopulate',
                    'Failed to compute metrics',
                    err
                )
                toast.error(
                    'Claims data saved, but auto-population failed. Please fill fields manually.'
                )
            } finally {
                setIsProcessing(false)
            }
        },
        [formData, updateFormData]
    )

    return {
        handleClaimsUploaded,
        autoPopulatedFields,
        isProcessing,
        analyticsResult,
    }
}
