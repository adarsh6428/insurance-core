/**
 * useExperienceRating - Computes GTL experience rating for a renewal policy
 *
 * Consumes gtlExperienceRatingService pure functions with claims data.
 * Inputs: claims data, premium, lives, policy period, total SA.
 * Returns: ICR, credibility factor, experience-adjusted rate, recommended premium.
 */
import { useState, useEffect, useMemo } from 'react'

import { logger } from '@/utils/logger'

import {
    computeExperienceRating,
    type IGTLExperienceRatingInput,
    type IGTLExperienceRatingResult,
} from '../../services/gtlExperienceRatingService'
import type { IClaimRecord } from '../../services/gtlRenewalService'

// ============================================================================
// Types
// ============================================================================

interface IUseExperienceRatingParams {
    claimsData: IClaimRecord[]
    currentPremium: number
    memberCount: number
    totalSA: number
    policyDurationMonths?: number
    yearsOfData?: number
}

interface IUseExperienceRatingReturn {
    isLoading: boolean
    rating: IGTLExperienceRatingResult | null
    totalClaimsPaid: number
    totalOutstanding: number
    expectedVsActual: {
        expectedClaims: number
        actualClaims: number
        variance: number
    } | null
}

// ============================================================================
// Hook
// ============================================================================

export function useExperienceRating(
    params: IUseExperienceRatingParams
): IUseExperienceRatingReturn {
    const [isLoading, setIsLoading] = useState(true)

    const totalClaimsPaid = useMemo(
        () => params.claimsData.reduce((sum, c) => sum + c.settledAmount, 0),
        [params.claimsData]
    )

    const totalOutstanding = useMemo(
        () =>
            params.claimsData.reduce(
                (sum, c) =>
                    sum + Math.max(0, c.claimedAmount - c.settledAmount),
                0
            ),
        [params.claimsData]
    )

    const rating = useMemo<IGTLExperienceRatingResult | null>(() => {
        if (
            !params.claimsData.length ||
            !params.currentPremium ||
            !params.memberCount ||
            !params.totalSA
        ) {
            return null
        }

        try {
            const input: IGTLExperienceRatingInput = {
                premiumPaid: params.currentPremium,
                claimsPaid: totalClaimsPaid,
                outstandingClaims: totalOutstanding,
                lives: params.memberCount,
                yearsOfData: params.yearsOfData ?? 1,
                totalSA: params.totalSA,
            }

            return computeExperienceRating(input)
        } catch (error) {
            logger.error(
                'useExperienceRating',
                'Failed to compute experience rating',
                error
            )
            return null
        }
    }, [
        params.claimsData,
        params.currentPremium,
        params.memberCount,
        params.totalSA,
        params.yearsOfData,
        totalClaimsPaid,
        totalOutstanding,
    ])

    const expectedVsActual = useMemo(() => {
        if (!rating || !params.currentPremium) return null

        // Expected claims based on industry mortality rate (~2.0 per mille)
        const expectedClaims = (params.totalSA / 1000) * 2.0
        const actualClaims = totalClaimsPaid + totalOutstanding
        const variance =
            expectedClaims > 0
                ? ((actualClaims - expectedClaims) / expectedClaims) * 100
                : 0

        return {
            expectedClaims: Math.round(expectedClaims),
            actualClaims: Math.round(actualClaims),
            variance: Math.round(variance * 100) / 100,
        }
    }, [
        rating,
        params.currentPremium,
        params.totalSA,
        totalClaimsPaid,
        totalOutstanding,
    ])

    useEffect(() => {
        // Simulate async computation delay
        const timer = setTimeout(() => setIsLoading(false), 400)
        return () => clearTimeout(timer)
    }, [])

    return {
        isLoading,
        rating,
        totalClaimsPaid,
        totalOutstanding,
        expectedVsActual,
    }
}
