/**
 * usePolicyDocuments Hook
 *
 * Manages policy data loading, document generation, and download states
 * for the GHI Policy Issuance feature.
 */
import { useState, useCallback, useMemo } from 'react'
import type { IMemberRecord } from '../../types/ghi.types'
import type {
    IPolicySchedulePdfOptions,
    ICOIPdfOptions,
    IPolicyCoverageDetail,
    IPremiumBreakdownItem,
} from '../../services/ghiPolicyDocService'
import {
    generatePolicySchedulePdf,
    generateCOIPdf,
    buildPolicyScheduleFilename,
    buildCOIFilename,
} from '../../services/ghiPolicyDocService'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'
import { useTranslation } from '@/i18n'

// ============================================================================
// Types
// ============================================================================

const LOG_TAG = 'usePolicyDocuments'

export interface IPolicyData {
    policyNumber: string
    insurerName: string
    policyholderName: string
    policyholderAddress?: string
    policyStartDate: string
    policyEndDate: string
    planName: string
    totalLives: number
    totalPremium: number
    sumInsured: number
    familyDefinition?: string
    coverages: IPolicyCoverageDetail[]
    premiumBreakdown: IPremiumBreakdownItem[]
    maternityBenefit?: string
    addOns?: string[]
    coPay?: string
    deductible?: string
}

interface IDownloadState {
    schedule: boolean
    coi: string | null
    allCois: boolean
}

interface IUsePolicyDocumentsReturn {
    policyData: IPolicyData
    members: IMemberRecord[]
    isLoading: boolean
    downloadState: IDownloadState
    downloadSchedule: () => Promise<void>
    downloadCOI: (member: IMemberRecord) => Promise<void>
    downloadAllCOIs: () => Promise<void>
}

// ============================================================================
// Mock Data for Development
// ============================================================================

const MOCK_MEMBERS: IMemberRecord[] = [
    {
        employeeId: 'EMP001',
        insuredName: 'Rajesh Kumar',
        insuredDOB: '1985-03-15',
        age: 40,
        gender: 'MALE',
        insuredRelationship: 'SELF',
        sumInsured: 500000,
    },
    {
        employeeId: 'EMP001',
        insuredName: 'Priya Kumar',
        insuredDOB: '1988-07-22',
        age: 37,
        gender: 'FEMALE',
        insuredRelationship: 'SPOUSE',
        sumInsured: 500000,
    },
    {
        employeeId: 'EMP001',
        insuredName: 'Arjun Kumar',
        insuredDOB: '2015-01-10',
        age: 11,
        gender: 'MALE',
        insuredRelationship: 'CHILD',
        sumInsured: 500000,
    },
    {
        employeeId: 'EMP002',
        insuredName: 'Suresh Patel',
        insuredDOB: '1990-11-05',
        age: 35,
        gender: 'MALE',
        insuredRelationship: 'SELF',
        sumInsured: 500000,
    },
    {
        employeeId: 'EMP002',
        insuredName: 'Anita Patel',
        insuredDOB: '1992-04-18',
        age: 33,
        gender: 'FEMALE',
        insuredRelationship: 'SPOUSE',
        sumInsured: 500000,
    },
    {
        employeeId: 'EMP003',
        insuredName: 'Vikram Singh',
        insuredDOB: '1982-09-30',
        age: 43,
        gender: 'MALE',
        insuredRelationship: 'SELF',
        sumInsured: 750000,
    },
    {
        employeeId: 'EMP003',
        insuredName: 'Meera Singh',
        insuredDOB: '1984-12-14',
        age: 41,
        gender: 'FEMALE',
        insuredRelationship: 'SPOUSE',
        sumInsured: 750000,
    },
    {
        employeeId: 'EMP003',
        insuredName: 'Aarav Singh',
        insuredDOB: '2012-06-25',
        age: 13,
        gender: 'MALE',
        insuredRelationship: 'CHILD',
        sumInsured: 750000,
    },
    {
        employeeId: 'EMP003',
        insuredName: 'Diya Singh',
        insuredDOB: '2016-03-08',
        age: 9,
        gender: 'FEMALE',
        insuredRelationship: 'CHILD',
        sumInsured: 750000,
    },
    {
        employeeId: 'EMP004',
        insuredName: 'Amit Sharma',
        insuredDOB: '1978-05-20',
        age: 47,
        gender: 'MALE',
        insuredRelationship: 'SELF',
        sumInsured: 1000000,
    },
]

const MOCK_COVERAGES: IPolicyCoverageDetail[] = [
    {
        coverName: 'In-Patient Hospitalization',
        coverCode: 'IPD',
        sumInsured: 500000,
        premium: 8500,
        benefits: ['Room & Board', 'ICU', 'Surgery'],
    },
    {
        coverName: 'Day Care Procedures',
        coverCode: 'DAYCARE',
        sumInsured: 500000,
        premium: 1200,
    },
    {
        coverName: 'Pre & Post Hospitalization',
        coverCode: 'PREPOST',
        sumInsured: 500000,
        premium: 950,
    },
    {
        coverName: 'Ambulance Cover',
        coverCode: 'AMBULANCE',
        sumInsured: 5000,
        premium: 200,
    },
    {
        coverName: 'Maternity Benefit',
        coverCode: 'MATERNITY',
        sumInsured: 75000,
        premium: 3500,
    },
]

const MOCK_PREMIUM_BREAKDOWN: IPremiumBreakdownItem[] = [
    { label: 'Base Premium', amount: 14350 },
    { label: 'Loading (Claims Experience)', amount: 1435 },
    { label: 'Discount (Group Size)', amount: -717 },
    { label: 'Net Premium', amount: 15068 },
    { label: 'GST (18%)', amount: 2712 },
]

const MOCK_POLICY_DATA: IPolicyData = {
    policyNumber: 'GHI/GMC/2026/000142',
    insurerName: 'National Insurance Co. Ltd.',
    policyholderName: 'TechCorp Solutions Pvt. Ltd.',
    policyholderAddress: '42 MG Road, Bengaluru, Karnataka 560001',
    policyStartDate: '2026-03-01',
    policyEndDate: '2027-02-28',
    planName: 'GMC Gold Plan',
    totalLives: 10,
    totalPremium: 17780,
    sumInsured: 500000,
    familyDefinition: 'Employee + Spouse + 2 Children',
    coverages: MOCK_COVERAGES,
    premiumBreakdown: MOCK_PREMIUM_BREAKDOWN,
    maternityBenefit: 'Normal: 50,000 | C-Section: 75,000',
    addOns: ['Dental Cover', 'OPD Cover', 'Wellness Program'],
    coPay: '10% for members above 60 years',
    deductible: 'Nil',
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

// ============================================================================
// Hook
// ============================================================================

export function usePolicyDocuments(
    quotationGroupId?: string,
    quotationId?: string
): IUsePolicyDocumentsReturn {
    const { t } = useTranslation()
    const [isLoading] = useState(false)
    const [downloadState, setDownloadState] = useState<IDownloadState>({
        schedule: false,
        coi: null,
        allCois: false,
    })

    // In development, use mock data. In production, this would load from API.
    const policyData = useMemo(() => MOCK_POLICY_DATA, [])
    const members = useMemo(() => MOCK_MEMBERS, [])

    const buildScheduleOptions = useCallback((): IPolicySchedulePdfOptions => {
        return {
            policyNumber: policyData.policyNumber,
            insurerName: policyData.insurerName,
            policyholderName: policyData.policyholderName,
            policyholderAddress: policyData.policyholderAddress,
            policyStartDate: policyData.policyStartDate,
            policyEndDate: policyData.policyEndDate,
            planName: policyData.planName,
            totalLives: policyData.totalLives,
            totalPremium: policyData.totalPremium,
            sumInsured: policyData.sumInsured,
            familyDefinition: policyData.familyDefinition,
            coverages: policyData.coverages,
            premiumBreakdown: policyData.premiumBreakdown,
            members,
            maternityBenefit: policyData.maternityBenefit,
            addOns: policyData.addOns,
            coPay: policyData.coPay,
            deductible: policyData.deductible,
        }
    }, [policyData, members])

    const buildCOIOptions = useCallback(
        (member: IMemberRecord): ICOIPdfOptions => {
            return {
                memberName: member.insuredName,
                memberId: member.memberId ?? member.employeeId,
                employeeId: member.employeeId,
                policyNumber: policyData.policyNumber,
                companyName: policyData.policyholderName,
                planName: policyData.planName,
                sumInsured: member.sumInsured,
                policyStartDate: policyData.policyStartDate,
                policyEndDate: policyData.policyEndDate,
                relationship: member.insuredRelationship,
                gender: member.gender,
                dateOfBirth: member.insuredDOB,
                coverageSummary: policyData.coverages.map((c) => c.coverName),
                insurerName: policyData.insurerName,
            }
        },
        [policyData]
    )

    const downloadSchedule = useCallback(async () => {
        setDownloadState((prev) => ({ ...prev, schedule: true }))
        try {
            const options = buildScheduleOptions()
            const blob = await generatePolicySchedulePdf(options)
            const filename = buildPolicyScheduleFilename(
                policyData.policyNumber
            )
            downloadBlob(blob, filename)
            toast.success(
                t(
                    'ghi.policyDocuments.toast.scheduleSuccess',
                    'Policy schedule downloaded successfully'
                )
            )
        } catch (error) {
            logger.error(LOG_TAG, 'Failed to download policy schedule', error)
            toast.error(
                t(
                    'ghi.policyDocuments.toast.scheduleFailed',
                    'Failed to generate policy schedule'
                )
            )
        } finally {
            setDownloadState((prev) => ({ ...prev, schedule: false }))
        }
    }, [buildScheduleOptions, policyData.policyNumber])

    const downloadCOI = useCallback(
        async (member: IMemberRecord) => {
            setDownloadState((prev) => ({
                ...prev,
                coi: member.employeeId + member.insuredName,
            }))
            try {
                const options = buildCOIOptions(member)
                const blob = await generateCOIPdf(options)
                const filename = buildCOIFilename(
                    member.insuredName,
                    policyData.policyNumber
                )
                downloadBlob(blob, filename)
                toast.success(
                    t(
                        'ghi.policyDocuments.toast.coiSuccess',
                        'COI downloaded for {{name}}',
                        { name: member.insuredName }
                    )
                )
            } catch (error) {
                logger.error(LOG_TAG, 'Failed to download COI', error)
                toast.error(
                    t(
                        'ghi.policyDocuments.toast.coiFailed',
                        'Failed to generate certificate of insurance'
                    )
                )
            } finally {
                setDownloadState((prev) => ({ ...prev, coi: null }))
            }
        },
        [buildCOIOptions, policyData.policyNumber]
    )

    const downloadAllCOIs = useCallback(async () => {
        setDownloadState((prev) => ({ ...prev, allCois: true }))
        try {
            for (const member of members) {
                const options = buildCOIOptions(member)
                const blob = await generateCOIPdf(options)
                const filename = buildCOIFilename(
                    member.insuredName,
                    policyData.policyNumber
                )
                downloadBlob(blob, filename)
            }
            toast.success(
                t(
                    'ghi.policyDocuments.toast.allCoisSuccess',
                    '{{count}} COIs downloaded successfully',
                    { count: members.length }
                )
            )
        } catch (error) {
            logger.error(LOG_TAG, 'Failed to download all COIs', error)
            toast.error(
                t(
                    'ghi.policyDocuments.toast.allCoisFailed',
                    'Failed to generate certificates of insurance'
                )
            )
        } finally {
            setDownloadState((prev) => ({ ...prev, allCois: false }))
        }
    }, [members, buildCOIOptions, policyData.policyNumber])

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
