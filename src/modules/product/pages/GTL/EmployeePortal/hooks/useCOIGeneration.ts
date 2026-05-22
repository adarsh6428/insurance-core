/**
 * useCOIGeneration Hook (GTL)
 *
 * Certificate of Insurance data and PDF download trigger.
 * Uses mock data for development.
 */
import { useState, useEffect, useCallback } from 'react'

import { useTranslation } from '@/i18n'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

// ============================================================================
// Types
// ============================================================================

interface IGTLCOIData {
    certificateNumber: string
    policyNumber: string
    memberName: string
    employeeId: string
    designation: string
    department: string
    companyName: string
    sumAssured: number
    saType: string
    planName: string
    policyStartDate: string
    policyEndDate: string
    activeRiders: Array<{ code: string; name: string; sumAssured: number }>
    nominees: Array<{
        name: string
        relationship: string
        sharePercent: number
    }>
    insurerName: string
    insurerAddress: string
    issuedDate: string
}

interface IUseCOIGenerationReturn {
    coiData: IGTLCOIData | null
    isLoading: boolean
    isDownloading: boolean
    error: string | null
    handleDownload: () => Promise<void>
    handleShare: () => Promise<void>
}

// ============================================================================
// Mock Data
// ============================================================================

const MOCK_COI: IGTLCOIData = {
    certificateNumber: 'GTL-COI-2025-054187',
    policyNumber: 'GTL/2025/MUM/00541',
    memberName: 'Rajesh Kumar Sharma',
    employeeId: 'EMP-10042',
    designation: 'Senior Software Engineer',
    department: 'Engineering',
    companyName: 'Acme Corporation Pvt. Ltd.',
    sumAssured: 5000000,
    saType: 'Multiple of Salary (3x)',
    planName: 'GTL Gold - 3x CTC',
    policyStartDate: '2025-04-01',
    policyEndDate: '2026-03-31',
    activeRiders: [
        { code: 'ADB', name: 'Accidental Death Benefit', sumAssured: 5000000 },
        {
            code: 'ATPD',
            name: 'Accidental Total & Permanent Disability',
            sumAssured: 5000000,
        },
        { code: 'CI', name: 'Critical Illness', sumAssured: 2500000 },
    ],
    nominees: [
        { name: 'Priya Sharma', relationship: 'Spouse', sharePercent: 50 },
        { name: 'Arjun Sharma', relationship: 'Son', sharePercent: 25 },
        { name: 'Ananya Sharma', relationship: 'Daughter', sharePercent: 25 },
    ],
    insurerName: 'ICICI Prudential Life Insurance Company Ltd.',
    insurerAddress:
        'ICICI PruLife Towers, 1089 Appasaheb Marathe Marg, Prabhadevi, Mumbai - 400025',
    issuedDate: '2025-04-15',
}

// ============================================================================
// Hook
// ============================================================================

export function useCOIGeneration(): IUseCOIGenerationReturn {
    const { t } = useTranslation()
    const [coiData, setCoiData] = useState<IGTLCOIData | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [isDownloading, setIsDownloading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        let cancelled = false

        async function loadCOI() {
            setIsLoading(true)
            setError(null)

            try {
                await new Promise((resolve) => setTimeout(resolve, 700))

                if (!cancelled) {
                    logger.info(
                        'useCOIGeneration',
                        'Using mock COI data for development'
                    )
                    setCoiData(MOCK_COI)
                }
            } catch (err) {
                logger.warn('useCOIGeneration', 'Failed to load COI data', err)
                if (!cancelled) {
                    setError(
                        t(
                            'gtl.coi.error.loadFailed',
                            'Failed to load certificate data'
                        )
                    )
                }
            } finally {
                if (!cancelled) setIsLoading(false)
            }
        }

        loadCOI()
        return () => {
            cancelled = true
        }
    }, [t])

    const handleDownload = useCallback(async () => {
        setIsDownloading(true)
        try {
            logger.info('useCOIGeneration', 'PDF download requested')
            await new Promise((resolve) => setTimeout(resolve, 1000))
            toast.info(
                t(
                    'gtl.coi.downloadPending',
                    'COI PDF download will be available soon.'
                )
            )
        } finally {
            setIsDownloading(false)
        }
    }, [t])

    const handleShare = useCallback(async () => {
        if (!coiData) return

        const text = [
            `Certificate of Insurance - ${coiData.memberName}`,
            `Certificate #: ${coiData.certificateNumber}`,
            `Policy: ${coiData.policyNumber}`,
            `Plan: ${coiData.planName}`,
            `Sum Assured: Rs. ${coiData.sumAssured.toLocaleString('en-IN')}`,
            `Valid: ${coiData.policyStartDate} to ${coiData.policyEndDate}`,
            `Insurer: ${coiData.insurerName}`,
        ].join('\n')

        try {
            await navigator.clipboard.writeText(text)
            toast.success(
                t(
                    'gtl.coi.copiedToClipboard',
                    'Certificate details copied to clipboard!'
                )
            )
        } catch {
            toast.error(
                t('gtl.coi.copyFailed', 'Failed to copy certificate details.')
            )
        }
    }, [coiData, t])

    return {
        coiData,
        isLoading,
        isDownloading,
        error,
        handleDownload,
        handleShare,
    }
}

export type { IGTLCOIData }
