/**
 * useClaimsAutoPopulate Hook (GTL)
 *
 * Computes death-claim analytics from uploaded claims data and auto-populates
 * the PREVIOUSPOLICYSECTION / CLAIMSHISTORY form fields in HistoryStep.
 *
 * GTL-specific adaptations (vs GHI):
 * - Mortality-focused: deaths per 1,000 lives, cause of death breakdown
 * - ICR computed as incurred claims / premium (not per-capita)
 * - Average claim = SA-based (not hospitalization)
 * - Mortality rate, EMR, investigation rate, early claim rate
 * - Uses gtlClaimsAnalyticsService (not ghiClaimsAnalyticsService)
 *
 * Used in the Sales Journey (HistoryStep) for ROLLOVER/RENEWAL quotations.
 */
import { useState, useCallback } from 'react'

import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

import {
    computeClaimsAnalytics,
    mapActuarialToFormFields,
} from '../../services/gtlClaimsAnalyticsService'
import type {
    ITransformedClaimsRecord,
    IGTLClaimsAnalyticsResult,
} from '../../services/gtlClaimsAnalyticsService'
import type { IGTLFormData } from '../../types/gtl.types'

// ============================================================================
// Types
// ============================================================================

interface IClaimsUploadSummary {
    totalClaims: number
    fileName?: string
}

interface IClaimsSummary {
    totalClaims: number
    totalClaimedAmount: number
    avgClaimSize: number
    icr: number | null
    mortalityRate: number | null
    claimFrequency: number
    deathClaimCount: number
    accidentalDeathCount: number
    investigationCount: number
    earlyClaimCount: number
}

interface IUseClaimsAutoPopulateReturn {
    /** Handle claims file upload and auto-populate form fields */
    autoPopulate: (
        claims: ITransformedClaimsRecord[],
        summary: IClaimsUploadSummary
    ) => void
    /** Summary of computed claims analytics */
    claimsSummary: IClaimsSummary | null
    /** Set of form field names that were auto-populated */
    autoPopulatedFields: Set<string>
    /** Whether claims processing is in progress */
    isProcessing: boolean
    /** Full analytics result for advanced display */
    analyticsResult: IGTLClaimsAnalyticsResult | null
}

// ============================================================================
// Hook
// ============================================================================

export function useClaimsAutoPopulate(
    formData: IGTLFormData,
    updateFormData: (updates: Partial<IGTLFormData>) => void
): IUseClaimsAutoPopulateReturn {
    const [autoPopulatedFields, setAutoPopulatedFields] = useState<Set<string>>(
        new Set()
    )
    const [isProcessing, setIsProcessing] = useState(false)
    const [analyticsResult, setAnalyticsResult] =
        useState<IGTLClaimsAnalyticsResult | null>(null)
    const [claimsSummary, setClaimsSummary] = useState<IClaimsSummary | null>(
        null
    )

    const autoPopulate = useCallback(
        (claims: ITransformedClaimsRecord[], summary: IClaimsUploadSummary) => {
            setIsProcessing(true)
            try {
                // Read premium, lives, and SA from formData (may be null if not yet filled)
                const formValues = formData as unknown as Record<string, string>
                const premiumAtInception =
                    parseFloat(
                        String(formValues['PREMIUMATINCEPTION'] ?? '')
                    ) || undefined
                const livesAtInception =
                    parseInt(String(formValues['LIVESATINCEPTION'] ?? '')) ||
                    undefined
                const totalSA =
                    parseFloat(
                        String(
                            formValues['TOTALSA'] ??
                                formValues['TOTALSUMASSURED'] ??
                                ''
                        )
                    ) || undefined

                // IBNR factor from LAG field or default 10%
                const lagField = parseFloat(String(formValues['LAG'] ?? ''))
                const ibnrFactor =
                    !isNaN(lagField) && lagField > 0 ? lagField / 100 : 0.1
                const lagFactor = 0.05

                const analytics = computeClaimsAnalytics({
                    claims,
                    premiumAtInception,
                    livesAtInception,
                    totalSA,
                    ibnrFactor,
                    lagFactor,
                })

                setAnalyticsResult(analytics)

                // Build summary for display
                const claimsSummaryData: IClaimsSummary = {
                    totalClaims: analytics.base.totalClaims,
                    totalClaimedAmount: analytics.base.totalClaimedAmount,
                    avgClaimSize: analytics.actuarial.avgClaimSize,
                    icr: analytics.actuarial.icr,
                    mortalityRate: analytics.actuarial.mortalityRate,
                    claimFrequency: analytics.actuarial.claimFrequency,
                    deathClaimCount: analytics.actuarial.deathClaimCount,
                    accidentalDeathCount:
                        analytics.actuarial.accidentalDeathCount,
                    investigationCount: analytics.actuarial.investigationCount,
                    earlyClaimCount: analytics.actuarial.earlyClaimCount,
                }
                setClaimsSummary(claimsSummaryData)

                // Map actuarial metrics to form fields
                const formFields = mapActuarialToFormFields(analytics.actuarial)
                updateFormData(formFields as Partial<IGTLFormData>)
                setAutoPopulatedFields(new Set(Object.keys(formFields)))

                toast.success(
                    `Auto-populated ${Object.keys(formFields).length} claims fields from ${summary.totalClaims} death claim records.`
                )
            } catch (err) {
                logger.error(
                    'GTLClaimsAutoPopulate',
                    'Failed to compute death claim metrics',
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
        autoPopulate,
        claimsSummary,
        autoPopulatedFields,
        isProcessing,
        analyticsResult,
    }
}
