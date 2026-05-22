/**
 * usePolicyDocuments Hook
 *
 * Manages policy data loading, document generation, and download states
 * for the GTL Policy Issuance feature.
 *
 * Uses mock data for development. Actual PDF services will be integrated
 * once backend endpoints are available.
 */
import { useState, useCallback, useMemo } from 'react'

import { useTranslation } from '@/i18n'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

import { GTL_RIDER_LABELS, GTL_RIDER_CODES } from '../../constants/gtl'
import type {
    IGTLMemberRecord,
    IGTLRiderConfig,
    IGTLNomineeDetails,
} from '../../types/gtl.types'

// ============================================================================
// Types
// ============================================================================

const LOG_TAG = 'useGTLPolicyDocuments'

export interface IGTLCoverageDetail {
    coverCode: string
    coverName: string
    sumAssured: number
    premium: number
    ratePerMille?: number
}

export interface IGTLPremiumBreakdownItem {
    label: string
    amount: number
}

export interface IGTLPolicyData {
    policyNumber: string
    insurerName: string
    policyholderName: string
    policyholderAddress?: string
    policyStartDate: string
    policyEndDate: string
    planName: string
    totalLives: number
    totalPremium: number
    totalSumAssured: number
    saType: string
    coverages: IGTLCoverageDetail[]
    premiumBreakdown: IGTLPremiumBreakdownItem[]
    riders: IGTLRiderConfig[]
    freeCoverLimit?: number
}

export interface IGTLDownloadState {
    schedule: boolean
    coi: string | null
    allCois: boolean
}

interface IUseGTLPolicyDocumentsReturn {
    policyData: IGTLPolicyData
    members: IGTLMemberRecord[]
    isLoading: boolean
    downloadState: IGTLDownloadState
    downloadSchedule: () => Promise<void>
    downloadCOI: (member: IGTLMemberRecord) => Promise<void>
    downloadAllCOIs: () => Promise<void>
}

// ============================================================================
// Mock Data for Development
// ============================================================================

const MOCK_NOMINEES: IGTLNomineeDetails[] = [
    {
        name: 'Priya Kumar',
        dob: '1988-07-22',
        relationship: 'SPOUSE',
        sharePercent: 60,
    },
    {
        name: 'Arjun Kumar',
        dob: '2015-01-10',
        relationship: 'CHILD',
        sharePercent: 40,
        isMinor: true,
        appointeeName: 'Priya Kumar',
        appointeeRelationship: 'MOTHER',
    },
]

const MOCK_MEMBERS: IGTLMemberRecord[] = [
    {
        employeeId: 'EMP001',
        insuredName: 'Rajesh Kumar',
        insuredDOB: '1985-03-15',
        age: 40,
        gender: 'MALE',
        salary: 1200000,
        occupationClass: 'CLASS1',
        sumAssured: 2400000,
        designation: 'Senior Engineer',
        grade: 'E4',
        department: 'Engineering',
        location: 'Bengaluru',
        nominees: MOCK_NOMINEES,
    },
    {
        employeeId: 'EMP002',
        insuredName: 'Suresh Patel',
        insuredDOB: '1990-11-05',
        age: 35,
        gender: 'MALE',
        salary: 900000,
        occupationClass: 'CLASS1',
        sumAssured: 1800000,
        designation: 'Manager',
        grade: 'E3',
        department: 'Operations',
        location: 'Mumbai',
        nominees: [
            {
                name: 'Anita Patel',
                dob: '1992-04-18',
                relationship: 'SPOUSE',
                sharePercent: 100,
            },
        ],
    },
    {
        employeeId: 'EMP003',
        insuredName: 'Vikram Singh',
        insuredDOB: '1982-09-30',
        age: 43,
        gender: 'MALE',
        salary: 1500000,
        occupationClass: 'CLASS2',
        sumAssured: 3000000,
        designation: 'Director',
        grade: 'E5',
        department: 'Sales',
        location: 'Delhi',
        nominees: [
            {
                name: 'Meera Singh',
                dob: '1984-12-14',
                relationship: 'SPOUSE',
                sharePercent: 50,
            },
            {
                name: 'Aarav Singh',
                dob: '2012-06-25',
                relationship: 'CHILD',
                sharePercent: 50,
                isMinor: true,
                appointeeName: 'Meera Singh',
                appointeeRelationship: 'MOTHER',
            },
        ],
    },
    {
        employeeId: 'EMP004',
        insuredName: 'Amit Sharma',
        insuredDOB: '1978-05-20',
        age: 47,
        gender: 'MALE',
        salary: 2000000,
        occupationClass: 'CLASS1',
        sumAssured: 4000000,
        designation: 'VP Engineering',
        grade: 'E6',
        department: 'Engineering',
        location: 'Bengaluru',
        isAboveFCL: true,
        medicalEvidenceStatus: 'APPROVED',
        nominees: [
            {
                name: 'Sunita Sharma',
                dob: '1980-08-12',
                relationship: 'SPOUSE',
                sharePercent: 100,
            },
        ],
    },
    {
        employeeId: 'EMP005',
        insuredName: 'Neha Gupta',
        insuredDOB: '1993-02-14',
        age: 32,
        gender: 'FEMALE',
        salary: 800000,
        occupationClass: 'CLASS1',
        sumAssured: 1600000,
        designation: 'Analyst',
        grade: 'E2',
        department: 'Finance',
        location: 'Mumbai',
        nominees: [
            {
                name: 'Rahul Gupta',
                dob: '1991-06-30',
                relationship: 'SPOUSE',
                sharePercent: 100,
            },
        ],
    },
    {
        employeeId: 'EMP006',
        insuredName: 'Karthik Rajan',
        insuredDOB: '1987-08-19',
        age: 38,
        gender: 'MALE',
        salary: 1100000,
        occupationClass: 'CLASS1',
        sumAssured: 2200000,
        designation: 'Tech Lead',
        grade: 'E4',
        department: 'Engineering',
        location: 'Chennai',
        nominees: [
            {
                name: 'Lakshmi Rajan',
                dob: '1989-11-03',
                relationship: 'SPOUSE',
                sharePercent: 70,
            },
            {
                name: 'Arun Rajan',
                dob: '2018-04-12',
                relationship: 'CHILD',
                sharePercent: 30,
                isMinor: true,
                appointeeName: 'Lakshmi Rajan',
                appointeeRelationship: 'MOTHER',
            },
        ],
    },
]

const MOCK_COVERAGES: IGTLCoverageDetail[] = [
    {
        coverCode: GTL_RIDER_CODES.BASE,
        coverName: GTL_RIDER_LABELS[GTL_RIDER_CODES.BASE],
        sumAssured: 2400000,
        premium: 3120,
        ratePerMille: 1.3,
    },
    {
        coverCode: GTL_RIDER_CODES.ADB,
        coverName: GTL_RIDER_LABELS[GTL_RIDER_CODES.ADB],
        sumAssured: 2400000,
        premium: 480,
        ratePerMille: 0.2,
    },
    {
        coverCode: GTL_RIDER_CODES.CI,
        coverName: GTL_RIDER_LABELS[GTL_RIDER_CODES.CI],
        sumAssured: 500000,
        premium: 750,
        ratePerMille: 1.5,
    },
    {
        coverCode: GTL_RIDER_CODES.TI,
        coverName: GTL_RIDER_LABELS[GTL_RIDER_CODES.TI],
        sumAssured: 2400000,
        premium: 240,
        ratePerMille: 0.1,
    },
]

const MOCK_RIDERS: IGTLRiderConfig[] = [
    {
        code: GTL_RIDER_CODES.ADB,
        name: GTL_RIDER_LABELS[GTL_RIDER_CODES.ADB],
        enabled: true,
        sumAssured: 2400000,
        linkedToBase: true,
        ratePerMille: 0.2,
        premium: 480,
    },
    {
        code: GTL_RIDER_CODES.CI,
        name: GTL_RIDER_LABELS[GTL_RIDER_CODES.CI],
        enabled: true,
        sumAssured: 500000,
        linkedToBase: false,
        ratePerMille: 1.5,
        premium: 750,
    },
    {
        code: GTL_RIDER_CODES.TI,
        name: GTL_RIDER_LABELS[GTL_RIDER_CODES.TI],
        enabled: true,
        sumAssured: 2400000,
        linkedToBase: true,
        ratePerMille: 0.1,
        premium: 240,
    },
    {
        code: GTL_RIDER_CODES.ATPD,
        name: GTL_RIDER_LABELS[GTL_RIDER_CODES.ATPD],
        enabled: false,
        linkedToBase: true,
    },
]

const MOCK_PREMIUM_BREAKDOWN: IGTLPremiumBreakdownItem[] = [
    { label: 'Base GTL Premium', amount: 18720 },
    { label: 'ADB Rider Premium', amount: 2880 },
    { label: 'Critical Illness Premium', amount: 4500 },
    { label: 'Terminal Illness Premium', amount: 1440 },
    { label: 'Loading (Occupation Class)', amount: 1380 },
    { label: 'Discount (Group Size)', amount: -1380 },
    { label: 'Net Premium', amount: 27540 },
    { label: 'GST (18%)', amount: 4957 },
]

const MOCK_POLICY_DATA: IGTLPolicyData = {
    policyNumber: 'GTL/LIFE/2026/000087',
    insurerName: 'National Insurance Co. Ltd.',
    policyholderName: 'TechCorp Solutions Pvt. Ltd.',
    policyholderAddress: '42 MG Road, Bengaluru, Karnataka 560001',
    policyStartDate: '2026-03-01',
    policyEndDate: '2027-02-28',
    planName: 'GTL Base Plan',
    totalLives: 6,
    totalPremium: 32497,
    totalSumAssured: 14000000,
    saType: 'MULTIPLESAL',
    coverages: MOCK_COVERAGES,
    premiumBreakdown: MOCK_PREMIUM_BREAKDOWN,
    riders: MOCK_RIDERS,
    freeCoverLimit: 2500000,
}

// ============================================================================
// File Download Helper
// ============================================================================

function downloadBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
}

/** Mock PDF generation — returns a placeholder blob */
async function generateMockPdf(title: string): Promise<Blob> {
    // Simulate async PDF generation delay
    await new Promise((resolve) => setTimeout(resolve, 1200))
    const content = `%PDF-1.4 Mock PDF: ${title}\nGenerated at ${new Date().toISOString()}`
    return new Blob([content], { type: 'application/pdf' })
}

// ============================================================================
// Hook
// ============================================================================

export function useGTLPolicyDocuments(
    quotationGroupId?: string,
    quotationId?: string
): IUseGTLPolicyDocumentsReturn {
    const { t } = useTranslation()
    const [isLoading] = useState(false)
    const [downloadState, setDownloadState] = useState<IGTLDownloadState>({
        schedule: false,
        coi: null,
        allCois: false,
    })

    // In development, use mock data. In production, this would load from API.
    const policyData = useMemo(() => {
        logger.info(LOG_TAG, 'Loading policy data', {
            quotationGroupId,
            quotationId,
        })
        return MOCK_POLICY_DATA
    }, [quotationGroupId, quotationId])

    const members = useMemo(() => MOCK_MEMBERS, [])

    const downloadSchedule = useCallback(async () => {
        setDownloadState((prev) => ({ ...prev, schedule: true }))
        try {
            const blob = await generateMockPdf(
                `Policy Schedule - ${policyData.policyNumber}`
            )
            const filename = `GTL_PolicySchedule_${policyData.policyNumber.replace(/\//g, '_')}.pdf`
            downloadBlob(blob, filename)
            toast.success(
                t(
                    'gtl.policyIssuance.toast.scheduleSuccess',
                    'Policy schedule downloaded successfully'
                )
            )
        } catch (error) {
            logger.error(LOG_TAG, 'Failed to download policy schedule', error)
            toast.error(
                t(
                    'gtl.policyIssuance.toast.scheduleFailed',
                    'Failed to generate policy schedule'
                )
            )
        } finally {
            setDownloadState((prev) => ({ ...prev, schedule: false }))
        }
    }, [policyData.policyNumber, t])

    const downloadCOI = useCallback(
        async (member: IGTLMemberRecord) => {
            const memberKey = member.employeeId + member.insuredName
            setDownloadState((prev) => ({ ...prev, coi: memberKey }))
            try {
                const blob = await generateMockPdf(
                    `COI - ${member.insuredName} (${member.employeeId})`
                )
                const safeName = member.insuredName.replace(/\s+/g, '_')
                const filename = `GTL_COI_${safeName}_${policyData.policyNumber.replace(/\//g, '_')}.pdf`
                downloadBlob(blob, filename)
                toast.success(
                    t(
                        'gtl.policyIssuance.toast.coiSuccess',
                        'COI downloaded for {{name}}',
                        { name: member.insuredName }
                    )
                )
            } catch (error) {
                logger.error(LOG_TAG, 'Failed to download COI', error)
                toast.error(
                    t(
                        'gtl.policyIssuance.toast.coiFailed',
                        'Failed to generate certificate of insurance'
                    )
                )
            } finally {
                setDownloadState((prev) => ({ ...prev, coi: null }))
            }
        },
        [policyData.policyNumber, t]
    )

    const downloadAllCOIs = useCallback(async () => {
        setDownloadState((prev) => ({ ...prev, allCois: true }))
        try {
            for (const member of members) {
                const blob = await generateMockPdf(
                    `COI - ${member.insuredName} (${member.employeeId})`
                )
                const safeName = member.insuredName.replace(/\s+/g, '_')
                const filename = `GTL_COI_${safeName}_${policyData.policyNumber.replace(/\//g, '_')}.pdf`
                downloadBlob(blob, filename)
            }
            toast.success(
                t(
                    'gtl.policyIssuance.toast.allCoisSuccess',
                    '{{count}} COIs downloaded successfully',
                    { count: members.length }
                )
            )
        } catch (error) {
            logger.error(LOG_TAG, 'Failed to download all COIs', error)
            toast.error(
                t(
                    'gtl.policyIssuance.toast.allCoisFailed',
                    'Failed to generate certificates of insurance'
                )
            )
        } finally {
            setDownloadState((prev) => ({ ...prev, allCois: false }))
        }
    }, [members, policyData.policyNumber, t])

    return {
        policyData,
        members,
        isLoading,
        downloadState,
        downloadSchedule,
        downloadCOI,
        downloadAllCOIs,
    }
}
