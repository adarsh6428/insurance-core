/**
 * useClaimStatus Hook (GTL)
 *
 * Loads a single death benefit claim by ID with timeline data.
 * Uses mock data for development.
 */
import { useState, useEffect } from 'react'

import { useTranslation } from '@/i18n'
import { logger } from '@/utils/logger'

// ============================================================================
// Types
// ============================================================================

interface IGTLClaimTimelineEntry {
    status: string
    date: string
    remarks: string
    actor: string
}

interface IGTLClaimStatusData {
    claimId: string
    claimType: string
    status: string
    deceasedName: string
    dateOfDeath: string
    causeOfDeath: string
    claimAmount: number
    approvedAmount?: number
    settledAmount?: number
    claimantName: string
    claimantRelationship: string
    submittedDate: string
    lastUpdated: string
    investigationFlag: boolean
    timeline: IGTLClaimTimelineEntry[]
}

interface IUseClaimStatusReturn {
    claim: IGTLClaimStatusData | null
    isLoading: boolean
    error: string | null
}

// ============================================================================
// Mock Data
// ============================================================================

const MOCK_CLAIM: IGTLClaimStatusData = {
    claimId: 'GTL-CLM-20260087',
    claimType: 'DEATH',
    status: 'UNDER_REVIEW',
    deceasedName: 'Ramesh Tiwari',
    dateOfDeath: '2026-01-15',
    causeOfDeath: 'NATURAL',
    claimAmount: 5000000,
    claimantName: 'Sunita Tiwari',
    claimantRelationship: 'Spouse',
    submittedDate: '2026-01-20',
    lastUpdated: '2026-02-10',
    investigationFlag: false,
    timeline: [
        {
            status: 'FILED',
            date: '2026-01-20T09:30:00Z',
            remarks: 'Death claim filed by HR department.',
            actor: 'HR Admin',
        },
        {
            status: 'UNDER_REVIEW',
            date: '2026-01-25T14:15:00Z',
            remarks: 'Claim documents under verification by claims team.',
            actor: 'Claims Department',
        },
    ],
}

// ============================================================================
// Hook
// ============================================================================

export function useClaimStatus(
    claimId: string | undefined
): IUseClaimStatusReturn {
    const { t } = useTranslation()
    const [claim, setClaim] = useState<IGTLClaimStatusData | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        let cancelled = false

        async function loadClaim() {
            if (!claimId) {
                setIsLoading(false)
                setError(
                    t('gtl.claimStatus.error.noClaimId', 'No claim ID provided')
                )
                return
            }

            setIsLoading(true)
            setError(null)

            try {
                await new Promise((resolve) => setTimeout(resolve, 800))

                if (!cancelled) {
                    setClaim({ ...MOCK_CLAIM, claimId })
                }
            } catch (err) {
                logger.error(
                    'useClaimStatus [GTL]',
                    'Failed to load claim',
                    err
                )
                if (!cancelled) {
                    setError(
                        t(
                            'gtl.claimStatus.error.loadFailed',
                            'Failed to load claim details'
                        )
                    )
                    setClaim(null)
                }
            } finally {
                if (!cancelled) setIsLoading(false)
            }
        }

        loadClaim()
        return () => {
            cancelled = true
        }
    }, [claimId, t])

    return { claim, isLoading, error }
}

export type { IGTLClaimStatusData, IGTLClaimTimelineEntry }
