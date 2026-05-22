/**
 * useCoverageSummary Hook (GTL)
 *
 * Provides term life coverage details including base SA, SA type,
 * riders, and coverage terms. Uses mock data for development.
 */
import { useState, useEffect } from 'react'

import { logger } from '@/utils/logger'

// ============================================================================
// Types
// ============================================================================

interface IGTLRiderSummary {
    code: string
    name: string
    enabled: boolean
    sumAssured: number
    details?: string[]
}

interface IGTLCoverageSummary {
    planName: string
    sumAssured: number
    saType: string
    saMultiplier?: number
    occupationClass: string
    policyStartDate: string
    policyEndDate: string
    policyTerm: string
    freeCoverLimit: number
    riders: IGTLRiderSummary[]
    exclusions: string[]
    coverageTerms: Array<{ term: string; detail: string }>
}

interface IUseCoverageSummaryReturn {
    coverage: IGTLCoverageSummary | null
    isLoading: boolean
    error: string | null
}

// ============================================================================
// Mock Data
// ============================================================================

const MOCK_COVERAGE: IGTLCoverageSummary = {
    planName: 'GTL Gold - 3x CTC',
    sumAssured: 5000000,
    saType: 'Multiple of Salary',
    saMultiplier: 3,
    occupationClass: 'Class I (White Collar / Low Risk)',
    policyStartDate: '2025-04-01',
    policyEndDate: '2026-03-31',
    policyTerm: '1 Year (01 Apr 2025 - 31 Mar 2026)',
    freeCoverLimit: 2500000,
    riders: [
        {
            code: 'BASEGTL',
            name: 'Base GTL Cover',
            enabled: true,
            sumAssured: 5000000,
            details: [
                'Death benefit payable to nominees on death during policy term',
            ],
        },
        {
            code: 'ADB',
            name: 'Accidental Death Benefit',
            enabled: true,
            sumAssured: 5000000,
            details: ['Additional SA payable if death is due to accident'],
        },
        {
            code: 'ATPD',
            name: 'Accidental Total & Permanent Disability',
            enabled: true,
            sumAssured: 5000000,
            details: [
                'SA payable on total and permanent disability due to accident',
            ],
        },
        {
            code: 'CI',
            name: 'Critical Illness',
            enabled: true,
            sumAssured: 2500000,
            details: ['Lump sum on diagnosis of listed critical illnesses'],
        },
        {
            code: 'TI',
            name: 'Terminal Illness',
            enabled: false,
            sumAssured: 0,
            details: ['Not included in current plan'],
        },
        {
            code: 'WOP',
            name: 'Waiver of Premium',
            enabled: false,
            sumAssured: 0,
            details: ['Not included in current plan'],
        },
        {
            code: 'SPOUSECOVER',
            name: 'Spouse Cover',
            enabled: false,
            sumAssured: 0,
            details: ['Not included in current plan'],
        },
        {
            code: 'CHILDEDU',
            name: 'Children Education Benefit',
            enabled: false,
            sumAssured: 0,
            details: ['Not included in current plan'],
        },
    ],
    exclusions: [
        'Suicide within first 12 months of policy commencement',
        'Death due to participation in hazardous activities (unless occupation class covers it)',
        'Death caused by war, terrorism, or nuclear perils',
        'Death under influence of drugs or alcohol (non-prescribed)',
        'Death due to pre-existing conditions not disclosed at enrollment',
        'Intentional self-inflicted injuries',
        'Death while committing a criminal act',
    ],
    coverageTerms: [
        {
            term: 'Waiting Period',
            detail: '30 days for natural death (nil for accidental death)',
        },
        {
            term: 'Free Cover Limit',
            detail: 'Rs. 25,00,000 — medical evidence required for SA above FCL',
        },
        {
            term: 'Coverage Start',
            detail: 'From date of enrollment or policy inception, whichever is later',
        },
        {
            term: 'Nomination Requirement',
            detail: 'At least one nominee required; total share must equal 100%',
        },
        {
            term: 'Premium Payment',
            detail: 'Non-contributory (employer funded)',
        },
    ],
}

// ============================================================================
// Hook
// ============================================================================

export function useCoverageSummary(): IUseCoverageSummaryReturn {
    const [coverage, setCoverage] = useState<IGTLCoverageSummary | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        let cancelled = false

        async function loadCoverage() {
            setIsLoading(true)
            setError(null)

            try {
                await new Promise((resolve) => setTimeout(resolve, 500))

                if (!cancelled) {
                    logger.info(
                        'useCoverageSummary [GTL]',
                        'Using mock coverage data for development'
                    )
                    setCoverage(MOCK_COVERAGE)
                }
            } catch (err) {
                logger.warn(
                    'useCoverageSummary [GTL]',
                    'Failed to load coverage, using mock',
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
    }, [])

    return { coverage, isLoading, error }
}

export type { IGTLCoverageSummary, IGTLRiderSummary }
