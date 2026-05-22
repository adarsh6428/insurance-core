/**
 * useClaimStatus Hook
 *
 * Loads a single claim by ID with full timeline data.
 * Falls back to mock data for development.
 */
import { useState, useEffect } from 'react'

import { logger } from '@/utils/logger'
import { useTranslation } from '@/i18n'
import type { IClaimStatus } from '../../types/ghiEmployeePortal.types'

// ============================================================================
// Types
// ============================================================================

interface IUseClaimStatusReturn {
    claim: IClaimStatus | null
    isLoading: boolean
    error: string | null
}

// ============================================================================
// Mock Data
// ============================================================================

const MOCK_CLAIM: IClaimStatus = {
    claimId: 'CLM-20260187',
    claimType: 'CASHLESS',
    status: 'UNDER_REVIEW',
    hospitalName: 'Apollo Hospitals, Bannerghatta Road',
    diagnosis: 'Acute Appendicitis - Emergency Appendectomy',
    claimedAmount: 185000,
    approvedAmount: undefined,
    settledAmount: undefined,
    submittedDate: '2026-02-10',
    lastUpdated: '2026-02-18',
    timeline: [
        {
            status: 'SUBMITTED',
            date: '2026-02-10T09:30:00Z',
            remarks:
                'Pre-authorization request submitted for emergency surgery.',
            actor: 'Employee',
        },
        {
            status: 'UNDER_REVIEW',
            date: '2026-02-12T14:15:00Z',
            remarks: 'Claim is under review by the TPA medical team.',
            actor: 'Medi Assist TPA',
        },
        {
            status: 'DOCUMENTS_REQUESTED',
            date: '2026-02-15T11:00:00Z',
            remarks: 'Additional discharge summary and final bill required.',
            actor: 'Medi Assist TPA',
        },
    ],
    deficiencies: [
        {
            documentType: 'DISCHARGE_SUMMARY',
            description:
                'Final discharge summary with doctor signature required.',
            requestedDate: '2026-02-15',
            fulfilled: false,
        },
        {
            documentType: 'BILLS',
            description: 'Itemized final hospital bill required.',
            requestedDate: '2026-02-15',
            fulfilled: false,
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
    const [claim, setClaim] = useState<IClaimStatus | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        let cancelled = false

        async function loadClaim() {
            if (!claimId) {
                setIsLoading(false)
                setError(
                    t('ghi.claimStatus.error.noClaimId', 'No claim ID provided')
                )
                return
            }

            setIsLoading(true)
            setError(null)

            try {
                // Mock API delay
                await new Promise((resolve) => setTimeout(resolve, 800))

                if (!cancelled) {
                    setClaim({ ...MOCK_CLAIM, claimId })
                }
            } catch (err) {
                logger.error('useClaimStatus', 'Failed to load claim', err)
                if (!cancelled) {
                    setError(
                        t(
                            'ghi.claimStatus.error.loadFailed',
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
    }, [claimId])

    return { claim, isLoading, error }
}
