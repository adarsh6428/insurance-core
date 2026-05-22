/**
 * useGTLPremiumCalc - Frontend rate-per-mille calculator with backend fallback
 *
 * NEW for GTL - provides instant premium calculation on the frontend
 * using the rate-per-mille method, with a fallback to the backend
 * EVALUATE_BI API when frontend calculation is insufficient.
 *
 * Frontend formula:
 *   Base Premium = (Total SA / 1000) x Rate per Mille
 *   Rider Premium = (Rider SA / 1000) x Rider Rate per Mille
 *   Loadings = occupation + claims experience + age-band adjustments
 *   Net Premium = (Base + Riders) x (1 + loadings) x (1 - discounts)
 *   GST = Net Premium x 18%
 *   Final Premium = Net Premium + GST
 */
import { useState, useCallback, useRef } from 'react'

import { storage } from '@/hooks/useStorage'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

import { calculateGTLPremium } from '../../services/gtlPremiumCalculator'
import type {
    IGTLPremiumCalcInput,
    IGTLPremiumCalcResult,
} from '../../services/gtlPremiumCalculator'
import {
    validateAndCalculate,
    parseGTLPremiumFromOutput,
} from '../../services/index'
import { useGTLStore } from '../../store/gtlStore'
import type {
    IGTLFormData,
    IGTLDemographyRow,
    IGTLRiderConfig,
    IGTLPlanPremiumSummary,
} from '../../types/gtl.types'

// ============================================================================
// Types
// ============================================================================

interface IUseGTLPremiumCalcParams {
    formData: IGTLFormData
}

interface IUseGTLPremiumCalcReturn {
    /** Trigger premium calculation (frontend first, backend fallback) */
    calculatePremium: (planId: string) => Promise<IGTLPlanPremiumSummary | null>
    /** Trigger frontend-only calculation (no API call) */
    calculateFrontend: (planId: string) => IGTLPremiumCalcResult | null
    /** Trigger backend-only calculation via EVALUATE_BI */
    calculateBackend: (planId: string) => Promise<IGTLPlanPremiumSummary | null>
    /** Latest premium result */
    premiumResult: IGTLPlanPremiumSummary | null
    /** Whether calculation is in progress */
    isCalculating: boolean
    /** Last calculation error */
    error: string | null
    /** Whether the last calculation used the backend fallback */
    usedBackend: boolean
}

// ============================================================================
// Helpers
// ============================================================================

/** Extract base rate per mille from formData or plan config */
function extractBaseRatePerMille(formData: IGTLFormData): number {
    const formRecord = formData as Record<string, unknown>
    const rate =
        formRecord.BASERATEPERMILLE ||
        formRecord.BASE_RATE_PER_MILLE ||
        formRecord.RATEPERMILLE
    return rate ? Number(rate) : 0
}

/** Extract loading percentages from formData */
function extractLoadings(formData: IGTLFormData): {
    occupationLoadingPercent: number
    groupSizeDiscountPercent: number
    experienceLoadingPercent: number
} {
    const formRecord = formData as Record<string, unknown>

    const occupationLoadingPercent = Number(formRecord.OCCUPATIONLOADING || 0)
    const groupSizeDiscountPercent = Number(formRecord.GROUPSIZEDISCOUNT || 0)
    const experienceLoadingPercent = Number(formRecord.EXPERIENCELOADING || 0)

    return {
        occupationLoadingPercent,
        groupSizeDiscountPercent,
        experienceLoadingPercent,
    }
}

/** Build rider config map from formData */
function extractRiderConfigs(
    formData: IGTLFormData
): Record<string, IGTLRiderConfig> {
    if (
        formData.riderConfigs &&
        Object.keys(formData.riderConfigs).length > 0
    ) {
        return formData.riderConfigs
    }
    return {}
}

/** Convert frontend calc result to plan premium summary */
function frontendResultToPremiumSummary(
    result: IGTLPremiumCalcResult
): IGTLPlanPremiumSummary {
    const riderPremiums = Object.entries(result.riderPremiums).map(
        ([code, premium]) => ({
            riderCode: code,
            riderName: code,
            premium,
        })
    )

    return {
        basePremium: result.basePremium,
        riderPremiums,
        totalRiderPremium: result.totalRiderPremium,
        netPremium: result.netPremium,
        gstAmount: result.gstAmount,
        finalPremium: result.finalPremium,
        ratePerMille: result.effectiveRatePerMille,
        totalSA: result.totalSA,
        totalLives: result.totalLives,
    }
}

// ============================================================================
// Hook
// ============================================================================

export function useGTLPremiumCalc({
    formData,
}: IUseGTLPremiumCalcParams): IUseGTLPremiumCalcReturn {
    const [premiumResult, setPremiumResult] =
        useState<IGTLPlanPremiumSummary | null>(null)
    const [isCalculating, setIsCalculating] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [usedBackend, setUsedBackend] = useState(false)

    // Prevent concurrent calculations
    const calcInProgressRef = useRef(false)

    const getGroupId = useCallback((): string => {
        const selectedConfig =
            storage.getData<Record<string, string>>('selectedConfig')
        return (
            (formData.quotationgroupid as string) ||
            selectedConfig?.quotationgroupid ||
            ''
        )
    }, [formData.quotationgroupid])

    /** Frontend-only calculation (synchronous, no API call) */
    const calculateFrontend = useCallback(
        (planId: string): IGTLPremiumCalcResult | null => {
            try {
                const demography: IGTLDemographyRow[] =
                    formData.demography || []
                if (demography.length === 0) {
                    logger.warn(
                        'GTL',
                        'Cannot calculate frontend premium: no demography data'
                    )
                    return null
                }

                const baseRatePerMille = extractBaseRatePerMille(formData)
                if (baseRatePerMille <= 0) {
                    logger.warn(
                        'GTL',
                        'Cannot calculate frontend premium: no base rate per mille'
                    )
                    return null
                }

                const riders = extractRiderConfigs(formData)
                const loadings = extractLoadings(formData)

                const input: IGTLPremiumCalcInput = {
                    demography,
                    baseRatePerMille,
                    riders,
                    ...loadings,
                }

                const result = calculateGTLPremium(input)

                logger.info(
                    'GTL',
                    `Frontend premium calculated for plan ${planId}: ${result.finalPremium}`
                )
                return result
            } catch (err) {
                logger.error('GTL', 'Frontend premium calculation failed', err)
                return null
            }
        },
        [formData]
    )

    /** Backend calculation via EVALUATE_BI API */
    const calculateBackend = useCallback(
        async (planId: string): Promise<IGTLPlanPremiumSummary | null> => {
            const groupId = getGroupId()
            if (!groupId || !planId) {
                logger.error(
                    'GTL',
                    'Cannot calculate backend premium: missing groupId or planId'
                )
                return null
            }

            try {
                const response = await validateAndCalculate(groupId, planId)
                const output = response.data?.response
                const premiumData = parseGTLPremiumFromOutput(output)

                if (premiumData) {
                    logger.info(
                        'GTL',
                        `Backend premium calculated for plan ${planId}: ${premiumData.finalPremium}`
                    )
                    return premiumData
                }

                logger.warn(
                    'GTL',
                    'Backend calculation returned no premium data'
                )
                return null
            } catch (err) {
                logger.error('GTL', 'Backend premium calculation failed', err)
                throw err
            }
        },
        [getGroupId]
    )

    /** Primary calculation: tries frontend first, falls back to backend */
    const calculatePremium = useCallback(
        async (planId: string): Promise<IGTLPlanPremiumSummary | null> => {
            if (calcInProgressRef.current) {
                logger.warn('GTL', 'Calculation already in progress, skipping')
                return premiumResult
            }

            calcInProgressRef.current = true
            setIsCalculating(true)
            setError(null)
            setUsedBackend(false)

            try {
                // Step 1: Try frontend calculation
                const frontendResult = calculateFrontend(planId)

                if (frontendResult && frontendResult.finalPremium > 0) {
                    const summary =
                        frontendResultToPremiumSummary(frontendResult)
                    setPremiumResult(summary)

                    // Update plan in store
                    useGTLStore.getState().updatePlanVariant(planId, {
                        premiumData: summary,
                        isCalculating: false,
                        calculationError: null,
                        lastCalculatedAt: new Date().toISOString(),
                    })

                    toast.success('Premium calculated (frontend)')
                    return summary
                }

                // Step 2: Fallback to backend
                logger.info(
                    'GTL',
                    'Frontend calc insufficient, falling back to backend'
                )
                setUsedBackend(true)

                const backendResult = await calculateBackend(planId)

                if (backendResult) {
                    setPremiumResult(backendResult)

                    useGTLStore.getState().updatePlanVariant(planId, {
                        premiumData: backendResult,
                        isCalculating: false,
                        calculationError: null,
                        lastCalculatedAt: new Date().toISOString(),
                    })

                    toast.success('Premium calculated (backend)')
                    return backendResult
                }

                // Both failed
                const errorMsg = 'Premium calculation returned no result'
                setError(errorMsg)
                useGTLStore.getState().updatePlanVariant(planId, {
                    isCalculating: false,
                    calculationError: errorMsg,
                })
                toast.error(errorMsg)
                return null
            } catch (err) {
                const errorMsg =
                    err instanceof Error
                        ? err.message
                        : 'Premium calculation failed'
                setError(errorMsg)

                useGTLStore.getState().updatePlanVariant(planId, {
                    isCalculating: false,
                    calculationError: errorMsg,
                })

                toast.error(errorMsg)
                return null
            } finally {
                setIsCalculating(false)
                calcInProgressRef.current = false
            }
        },
        [calculateFrontend, calculateBackend, premiumResult]
    )

    return {
        calculatePremium,
        calculateFrontend,
        calculateBackend,
        premiumResult,
        isCalculating,
        error,
        usedBackend,
    }
}
