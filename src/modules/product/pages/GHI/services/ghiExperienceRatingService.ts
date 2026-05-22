/**
 * GHI Experience Rating Service
 *
 * Pure functions for computing experience-based premium rating for GHI renewals.
 * Uses historical claims data to derive suggested premiums and loading factors.
 */
import i18next from 'i18next'

// ============================================================================
// Types
// ============================================================================

export interface IClaimRecord {
    claimId: string
    claimedAmount: number
    settledAmount: number
    claimDate: string
    diagnosis: string
    memberAge: number
    memberId: string
}

export interface IExperienceRatingInput {
    claimsData: IClaimRecord[]
    currentPremium: number
    memberCount: number
    policyDurationMonths: number
    medicalInflationRate?: number
    expenseLoading?: number
}

export interface IRatingFactor {
    name: string
    impact: number
    description: string
}

export interface IExperienceRatingOutput {
    incurredClaimsRatio: number
    claimFrequency: number
    averageClaimSize: number
    expectedClaimsNextYear: number
    pureRiskPremium: number
    suggestedPremium: number
    suggestedLoadingPercent: number
    ratingFactors: IRatingFactor[]
}

// ============================================================================
// Constants
// ============================================================================

const DEFAULT_MEDICAL_INFLATION = 0.14
const DEFAULT_EXPENSE_LOADING = 0.18
const TREND_FACTOR = 0.03

// ============================================================================
// Core Computation
// ============================================================================

/**
 * Compute experience rating from historical claims data.
 * All calculations are pure — no side effects or API calls.
 */
export function computeExperienceRating(
    input: IExperienceRatingInput
): IExperienceRatingOutput {
    const {
        claimsData,
        currentPremium,
        memberCount,
        policyDurationMonths,
        medicalInflationRate = DEFAULT_MEDICAL_INFLATION,
        expenseLoading = DEFAULT_EXPENSE_LOADING,
    } = input

    const totalClaims = claimsData.length
    const totalSettled = claimsData.reduce((sum, c) => sum + c.settledAmount, 0)
    const totalClaimed = claimsData.reduce((sum, c) => sum + c.claimedAmount, 0)

    // Earned premium = annualized from policy duration
    const safeDuration = Math.max(policyDurationMonths, 1)
    const earnedPremium =
        safeDuration >= 12
            ? currentPremium
            : (currentPremium / safeDuration) * 12

    // Incurred Claims Ratio = total settled / earned premium
    const incurredClaimsRatio =
        earnedPremium > 0 ? (totalSettled / earnedPremium) * 100 : 0

    // Claim frequency = claims per member
    const claimFrequency =
        memberCount > 0 ? (totalClaims / memberCount) * 100 : 0

    // Average claim size
    const averageClaimSize = totalClaims > 0 ? totalClaimed / totalClaims : 0

    // Expected claims next year = current claims * (1 + inflation) * (1 + trend)
    const expectedClaimsNextYear =
        totalSettled * (1 + medicalInflationRate) * (1 + TREND_FACTOR)

    // Pure risk premium = expected claims / member count
    const pureRiskPremium =
        memberCount > 0 ? expectedClaimsNextYear / memberCount : 0

    // Suggested premium = pure risk * (1 + expense loading)
    const suggestedPremium =
        pureRiskPremium * (1 + expenseLoading) * memberCount

    // Suggested loading vs current
    const suggestedLoadingPercent =
        currentPremium > 0
            ? ((suggestedPremium - currentPremium) / currentPremium) * 100
            : 0

    // Build rating factors
    const ratingFactors = buildRatingFactors(
        incurredClaimsRatio,
        medicalInflationRate,
        claimsData,
        memberCount
    )

    return {
        incurredClaimsRatio: round2(incurredClaimsRatio),
        claimFrequency: round2(claimFrequency),
        averageClaimSize: Math.round(averageClaimSize),
        expectedClaimsNextYear: Math.round(expectedClaimsNextYear),
        pureRiskPremium: Math.round(pureRiskPremium),
        suggestedPremium: Math.round(suggestedPremium),
        suggestedLoadingPercent: round2(suggestedLoadingPercent),
        ratingFactors,
    }
}

// ============================================================================
// Rating Factors
// ============================================================================

function buildRatingFactors(
    icr: number,
    inflationRate: number,
    claimsData: IClaimRecord[],
    memberCount: number
): IRatingFactor[] {
    const factors: IRatingFactor[] = []

    // 1. Claims experience factor
    const claimsImpact = icr > 100 ? 25 : icr > 80 ? 15 : icr > 60 ? 5 : -5
    factors.push({
        name: i18next.t('ghi.experienceRating.factor.claimsExperience', {
            defaultValue: 'Claims Experience',
        }),
        impact: claimsImpact,
        description:
            icr > 100
                ? i18next.t(
                      'ghi.experienceRating.description.highClaimsRatio',
                      {
                          defaultValue:
                              'High claims ratio indicates adverse experience',
                      }
                  )
                : icr > 80
                  ? i18next.t(
                        'ghi.experienceRating.description.moderateClaimsRatio',
                        {
                            defaultValue:
                                'Moderate claims ratio — watch closely',
                        }
                    )
                  : icr > 60
                    ? i18next.t(
                          'ghi.experienceRating.description.acceptableClaimsRatio',
                          {
                              defaultValue:
                                  'Claims ratio within acceptable range',
                          }
                      )
                    : i18next.t(
                          'ghi.experienceRating.description.favorableClaimsRatio',
                          { defaultValue: 'Favorable claims experience' }
                      ),
    })

    // 2. Medical inflation factor
    const inflationImpact = Math.round(inflationRate * 100)
    factors.push({
        name: i18next.t('ghi.experienceRating.factor.medicalInflation', {
            defaultValue: 'Medical Inflation',
        }),
        impact: inflationImpact,
        description: i18next.t(
            'ghi.experienceRating.description.medicalInflation',
            {
                defaultValue:
                    'Medical inflation at {{percent}}% applied to projected claims',
                percent: inflationImpact,
            }
        ),
    })

    // 3. Age mix factor
    const avgAge =
        claimsData.length > 0
            ? claimsData.reduce((sum, c) => sum + c.memberAge, 0) /
              claimsData.length
            : 35
    const ageMixImpact =
        avgAge > 50 ? 15 : avgAge > 40 ? 8 : avgAge > 30 ? 0 : -3
    factors.push({
        name: i18next.t('ghi.experienceRating.factor.ageMix', {
            defaultValue: 'Age Mix',
        }),
        impact: ageMixImpact,
        description: i18next.t(
            'ghi.experienceRating.description.averageClaimantAge',
            {
                defaultValue: 'Average claimant age: {{age}} years',
                age: Math.round(avgAge),
            }
        ),
    })

    // 4. Group size factor
    const groupSizeImpact =
        memberCount > 500
            ? -8
            : memberCount > 200
              ? -4
              : memberCount > 50
                ? 0
                : 5
    factors.push({
        name: i18next.t('ghi.experienceRating.factor.groupSize', {
            defaultValue: 'Group Size',
        }),
        impact: groupSizeImpact,
        description:
            memberCount > 200
                ? i18next.t('ghi.experienceRating.description.largeGroup', {
                      defaultValue: 'Large group — favorable risk pooling',
                  })
                : memberCount > 50
                  ? i18next.t('ghi.experienceRating.description.mediumGroup', {
                        defaultValue: 'Medium group — standard risk',
                    })
                  : i18next.t('ghi.experienceRating.description.smallGroup', {
                        defaultValue: 'Small group — limited risk pool',
                    }),
    })

    // 5. Industry risk factor (derived from claim frequency patterns)
    const uniqueClaimants = new Set(claimsData.map((c) => c.memberId)).size
    const claimantRatio =
        memberCount > 0 ? (uniqueClaimants / memberCount) * 100 : 0
    const industryImpact = claimantRatio > 30 ? 10 : claimantRatio > 20 ? 5 : 0
    factors.push({
        name: i18next.t('ghi.experienceRating.factor.industryRisk', {
            defaultValue: 'Industry Risk',
        }),
        impact: industryImpact,
        description:
            claimantRatio > 30
                ? i18next.t(
                      'ghi.experienceRating.description.highUtilization',
                      {
                          defaultValue:
                              'High utilization pattern suggests elevated industry risk',
                      }
                  )
                : claimantRatio > 20
                  ? i18next.t(
                        'ghi.experienceRating.description.moderateUtilization',
                        {
                            defaultValue:
                                'Moderate utilization — industry average',
                        }
                    )
                  : i18next.t(
                        'ghi.experienceRating.description.lowUtilization',
                        {
                            defaultValue:
                                'Low utilization — favorable industry profile',
                        }
                    ),
    })

    return factors
}

// ============================================================================
// Helpers
// ============================================================================

function round2(value: number): number {
    return Math.round(value * 100) / 100
}
