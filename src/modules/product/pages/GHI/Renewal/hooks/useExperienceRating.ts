/**
 * useExperienceRating - Loads claims data and computes experience rating
 *
 * Consumes ghiExperienceRatingService pure functions with mock claims data.
 */
import { useState, useEffect, useMemo } from 'react'
import {
    computeExperienceRating,
    type IClaimRecord,
    type IExperienceRatingOutput,
} from '../../services/ghiExperienceRatingService'
import { logger } from '@/utils/logger'

// ============================================================================
// Types
// ============================================================================

interface IUseExperienceRatingParams {
    claimsData: IClaimRecord[]
    currentPremium: number
    memberCount: number
    policyDurationMonths?: number
}

interface IUseExperienceRatingReturn {
    isLoading: boolean
    rating: IExperienceRatingOutput | null
}

// ============================================================================
// Hook
// ============================================================================

export function useExperienceRating(
    params: IUseExperienceRatingParams
): IUseExperienceRatingReturn {
    const [isLoading, setIsLoading] = useState(true)

    const rating = useMemo<IExperienceRatingOutput | null>(() => {
        if (
            !params.claimsData.length ||
            !params.currentPremium ||
            !params.memberCount
        ) {
            return null
        }

        try {
            return computeExperienceRating({
                claimsData: params.claimsData,
                currentPremium: params.currentPremium,
                memberCount: params.memberCount,
                policyDurationMonths: params.policyDurationMonths ?? 12,
            })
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
        params.policyDurationMonths,
    ])

    useEffect(() => {
        // Simulate async computation delay
        const timer = setTimeout(() => setIsLoading(false), 400)
        return () => clearTimeout(timer)
    }, [])

    return { isLoading, rating }
}
