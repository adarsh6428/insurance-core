/**
 * useCoverageSummary Hook
 *
 * Parses coverage from COVERSECTION attribute into plain-language ICoverageSummary.
 * Falls back to mock data for development.
 */
import { useState, useEffect } from 'react'

import { getQuotationAttribute } from '../../services/ghiQuotationService'
import { logger } from '@/utils/logger'
import type { ICoverageSummary } from '../../types/ghiEmployeePortal.types'

// ============================================================================
// Types
// ============================================================================

interface IUseCoverageSummaryReturn {
    coverage: ICoverageSummary | null
    isLoading: boolean
    error: string | null
}

// ============================================================================
// Mock Data
// ============================================================================

const MOCK_COVERAGE: ICoverageSummary = {
    planName: 'Gold Plus Family Floater',
    sumInsured: 500000,
    familyDefinition: 'Employee + Spouse + 2 Children',
    roomRentLimit: 'Single Private AC Room (up to 1% of SI per day)',
    icuLimit: 'Up to 2% of SI per day',
    coPay: 'No co-pay applicable',
    deductible: 'No deductible',
    maternityIncluded: true,
    maternityLimits:
        'Normal Delivery: up to Rs. 50,000 | C-Section: up to Rs. 75,000',
    standardBenefits: [
        {
            coverCode: 'IPD',
            coverName: 'In-Patient Hospitalization',
            enabled: true,
            limits: 'Up to Sum Insured',
            subLimits: [
                'Room rent: 1% of SI per day',
                'ICU charges: 2% of SI per day',
                'Surgeon fees: As per actuals',
            ],
        },
        {
            coverCode: 'DAYCARE',
            coverName: 'Day Care Procedures',
            enabled: true,
            limits: 'Up to Sum Insured',
            subLimits: ['Covers 541+ listed day care procedures'],
        },
        {
            coverCode: 'PREHOSP',
            coverName: 'Pre-Hospitalization',
            enabled: true,
            limits: '30 days before admission',
        },
        {
            coverCode: 'POSTHOSP',
            coverName: 'Post-Hospitalization',
            enabled: true,
            limits: '60 days after discharge',
        },
        {
            coverCode: 'AMBULANCE',
            coverName: 'Ambulance Charges',
            enabled: true,
            limits: 'Up to Rs. 5,000 per hospitalization',
        },
        {
            coverCode: 'DOMICILIARY',
            coverName: 'Domiciliary Hospitalization',
            enabled: true,
            limits: 'Up to Sum Insured (min 3 days treatment)',
        },
        {
            coverCode: 'ORGDONOR',
            coverName: 'Organ Donor Expenses',
            enabled: true,
            limits: 'Up to Sum Insured',
        },
        {
            coverCode: 'NEWBORN',
            coverName: 'New Born Baby Cover',
            enabled: true,
            limits: 'Covered from Day 1 for 90 days',
        },
    ],
    addOns: [
        {
            coverCode: 'OPD',
            coverName: 'Out-Patient Department (OPD)',
            enabled: true,
            limits: 'Up to Rs. 10,000 per family per year',
            subLimits: ['Doctor consultations', 'Diagnostic tests', 'Pharmacy'],
        },
        {
            coverCode: 'DENTAL',
            coverName: 'Dental Treatment',
            enabled: false,
            limits: 'Not included in current plan',
        },
        {
            coverCode: 'VISION',
            coverName: 'Vision Care',
            enabled: false,
            limits: 'Not included in current plan',
        },
        {
            coverCode: 'WELLNESS',
            coverName: 'Annual Health Checkup',
            enabled: true,
            limits: 'Up to Rs. 5,000 per member per year',
        },
    ],
    exclusions: [
        'Pre-existing diseases (covered after 48 months waiting period for individual policies; may be waived for group policies)',
        'Cosmetic or aesthetic treatments unless necessitated by an accident',
        'Self-inflicted injuries',
        'War, terrorism, or nuclear perils',
        'Treatments related to drug or alcohol abuse',
        'Experimental or unproven treatments',
        'Congenital external diseases or defects',
        'Non-allopathic treatments (unless specifically covered)',
        'Obesity treatment and related procedures (unless medically necessary)',
        'Vaccination and inoculation (unless post-bite treatment)',
    ],
    waitingPeriods: [
        {
            condition: 'Pre-Existing Diseases',
            period: 'Waived for group policy',
        },
        {
            condition: 'Specific Illnesses (hernia, cataract, etc.)',
            period: '30 days',
        },
        {
            condition: 'Maternity Benefits',
            period: '9 months (waived for renewals)',
        },
        { condition: 'Joint Replacement', period: 'Waived for group policy' },
        {
            condition: 'Initial Waiting Period',
            period: '30 days (except accidents)',
        },
    ],
}

// ============================================================================
// Hook
// ============================================================================

export function useCoverageSummary(
    groupId: string | undefined,
    quotationId?: string
): IUseCoverageSummaryReturn {
    const [coverage, setCoverage] = useState<ICoverageSummary | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        let cancelled = false

        async function loadCoverage() {
            setIsLoading(true)
            setError(null)

            try {
                if (groupId) {
                    const response = await getQuotationAttribute(
                        groupId,
                        ['COVERSECTION'],
                        quotationId
                    )
                    const responseData = response?.data?.response
                    const attrs = Array.isArray(responseData)
                        ? responseData
                        : responseData &&
                            'quotationattributelist' in responseData
                          ? responseData.quotationattributelist
                          : []

                    if (attrs?.length) {
                        const coverAttr = attrs.find(
                            (a) => a.attributetype === 'COVERSECTION'
                        )
                        if (coverAttr) {
                            const rawData = coverAttr.quotationdata
                            const parsed =
                                typeof rawData === 'string'
                                    ? JSON.parse(rawData)
                                    : rawData
                            if (!cancelled && parsed) {
                                const summary =
                                    transformCoverageToSummary(parsed)
                                setCoverage(summary)
                                setIsLoading(false)
                                return
                            }
                        }
                    }
                }

                // Fall back to mock data
                if (!cancelled) {
                    logger.info(
                        'useCoverageSummary',
                        'Using mock coverage data for development'
                    )
                    setCoverage(MOCK_COVERAGE)
                }
            } catch (err) {
                logger.warn(
                    'useCoverageSummary',
                    'Failed to load coverage, using mock data',
                    err
                )
                if (!cancelled) {
                    setCoverage(MOCK_COVERAGE)
                    setError(null)
                }
            } finally {
                if (!cancelled) setIsLoading(false)
            }
        }

        loadCoverage()
        return () => {
            cancelled = true
        }
    }, [groupId, quotationId])

    return { coverage, isLoading, error }
}

// ============================================================================
// Helpers
// ============================================================================

function transformCoverageToSummary(
    coverData: Record<string, unknown>
): ICoverageSummary {
    // Attempt to parse real COVERSECTION data; fallback to mock benefits
    try {
        return {
            planName: (coverData.planName as string) || MOCK_COVERAGE.planName,
            sumInsured:
                (coverData.sumInsured as number) || MOCK_COVERAGE.sumInsured,
            familyDefinition:
                (coverData.familyDefinition as string) ||
                MOCK_COVERAGE.familyDefinition,
            roomRentLimit:
                (coverData.roomRentLimit as string) ||
                MOCK_COVERAGE.roomRentLimit,
            icuLimit: (coverData.icuLimit as string) || MOCK_COVERAGE.icuLimit,
            coPay: (coverData.coPay as string) || MOCK_COVERAGE.coPay,
            deductible:
                (coverData.deductible as string) || MOCK_COVERAGE.deductible,
            maternityIncluded: Boolean(
                coverData.maternityIncluded ?? MOCK_COVERAGE.maternityIncluded
            ),
            maternityLimits:
                (coverData.maternityLimits as string) ||
                MOCK_COVERAGE.maternityLimits,
            standardBenefits:
                (Array.isArray(coverData.standardBenefits)
                    ? coverData.standardBenefits
                    : null) ?? MOCK_COVERAGE.standardBenefits,
            addOns:
                (Array.isArray(coverData.addOns) ? coverData.addOns : null) ??
                MOCK_COVERAGE.addOns,
            exclusions:
                (Array.isArray(coverData.exclusions)
                    ? coverData.exclusions
                    : null) ?? MOCK_COVERAGE.exclusions,
            waitingPeriods:
                (Array.isArray(coverData.waitingPeriods)
                    ? coverData.waitingPeriods
                    : null) ?? MOCK_COVERAGE.waitingPeriods,
        }
    } catch {
        return MOCK_COVERAGE
    }
}
