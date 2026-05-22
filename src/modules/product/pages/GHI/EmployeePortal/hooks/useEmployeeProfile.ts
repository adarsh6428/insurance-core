/**
 * useEmployeeProfile Hook
 *
 * Loads employee profile from MEMBERDATA attribute filtered by employee ID.
 * Falls back to mock data for development.
 */
import { useState, useEffect } from 'react'

import { getQuotationAttribute } from '../../services/ghiQuotationService'
import { logger } from '@/utils/logger'
import type {
    IEmployeeProfile,
    IHealthCard,
} from '../../types/ghiEmployeePortal.types'

// ============================================================================
// Types
// ============================================================================

interface IUseEmployeeProfileReturn {
    profile: IEmployeeProfile | null
    healthCard: IHealthCard | null
    isLoading: boolean
    error: string | null
}

// ============================================================================
// Mock Data
// ============================================================================

const MOCK_PROFILE: IEmployeeProfile = {
    employeeId: 'EMP-10042',
    memberId: 'MBR-100420001',
    policyId: 'POL-GHI-2025-0087',
    quotationgroupid: 'QG-2025-0087',
    name: 'Rajesh Kumar Sharma',
    email: 'rajesh.sharma@acmecorp.com',
    phone: '+91 98765 43210',
    dateOfBirth: '1988-06-15',
    gender: 'MALE',
    relationship: 'SELF',
    sumInsured: 500000,
    planName: 'Gold Plus Family Floater',
    policyNumber: 'GHI/2025/MUM/00872',
    policyStartDate: '2025-04-01',
    policyEndDate: '2026-03-31',
    coverageStatus: 'ACTIVE',
    dependents: [
        {
            memberId: 'MBR-100420002',
            name: 'Priya Sharma',
            relationship: 'SPOUSE',
            dateOfBirth: '1990-11-22',
            gender: 'FEMALE',
            sumInsured: 500000,
            coverageStatus: 'ACTIVE',
        },
        {
            memberId: 'MBR-100420003',
            name: 'Arjun Sharma',
            relationship: 'CHILD',
            dateOfBirth: '2015-03-10',
            gender: 'MALE',
            sumInsured: 500000,
            coverageStatus: 'ACTIVE',
        },
        {
            memberId: 'MBR-100420004',
            name: 'Ananya Sharma',
            relationship: 'CHILD',
            dateOfBirth: '2018-09-05',
            gender: 'FEMALE',
            sumInsured: 500000,
            coverageStatus: 'ACTIVE',
        },
    ],
}

const MOCK_HEALTH_CARD: IHealthCard = {
    policyNumber: 'GHI/2025/MUM/00872',
    memberId: 'MBR-100420001',
    memberName: 'Rajesh Kumar Sharma',
    companyName: 'Acme Corporation Pvt. Ltd.',
    planName: 'Gold Plus Family Floater',
    sumInsured: 500000,
    policyValidFrom: '2025-04-01',
    policyValidTo: '2026-03-31',
    tpaName: 'Medi Assist TPA',
    tpaContact: '1800-200-3030',
    insurerName: 'ICICI Lombard General Insurance',
    insurerHelpline: '1800-266-9725',
    emergencyNumber: '108',
}

// ============================================================================
// Hook
// ============================================================================

export function useEmployeeProfile(
    groupId: string | undefined,
    employeeId?: string
): IUseEmployeeProfileReturn {
    const [profile, setProfile] = useState<IEmployeeProfile | null>(null)
    const [healthCard, setHealthCard] = useState<IHealthCard | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        let cancelled = false

        async function loadProfile() {
            setIsLoading(true)
            setError(null)

            try {
                if (groupId) {
                    const response = await getQuotationAttribute(groupId, [
                        'MEMBERDATA',
                    ])
                    const responseData = response?.data?.response
                    const attrs = Array.isArray(responseData)
                        ? responseData
                        : responseData &&
                            'quotationattributelist' in responseData
                          ? responseData.quotationattributelist
                          : []

                    if (attrs?.length) {
                        const memberAttr = attrs.find(
                            (a) => a.attributetype === 'MEMBERDATA'
                        )
                        if (memberAttr) {
                            const rawData = memberAttr.quotationdata
                            const parsed =
                                typeof rawData === 'string'
                                    ? JSON.parse(rawData)
                                    : rawData
                            if (!cancelled && parsed) {
                                // Find employee by ID if provided, otherwise use first record
                                const members = Array.isArray(parsed)
                                    ? parsed
                                    : []
                                const employee = employeeId
                                    ? members.find(
                                          (m: Record<string, unknown>) =>
                                              m.employeeId === employeeId
                                      )
                                    : members[0]

                                if (employee) {
                                    setProfile(employee as IEmployeeProfile)
                                    setHealthCard(
                                        buildHealthCard(
                                            employee as IEmployeeProfile
                                        )
                                    )
                                    setIsLoading(false)
                                    return
                                }
                            }
                        }
                    }
                }

                // Fall back to mock data
                if (!cancelled) {
                    logger.info(
                        'useEmployeeProfile',
                        'Using mock employee profile for development'
                    )
                    setProfile(MOCK_PROFILE)
                    setHealthCard(MOCK_HEALTH_CARD)
                }
            } catch (err) {
                logger.warn(
                    'useEmployeeProfile',
                    'Failed to load employee profile, using mock data',
                    err
                )
                if (!cancelled) {
                    setProfile(MOCK_PROFILE)
                    setHealthCard(MOCK_HEALTH_CARD)
                    setError(null)
                }
            } finally {
                if (!cancelled) setIsLoading(false)
            }
        }

        loadProfile()
        return () => {
            cancelled = true
        }
    }, [groupId, employeeId])

    return { profile, healthCard, isLoading, error }
}

// ============================================================================
// Helpers
// ============================================================================

function buildHealthCard(profile: IEmployeeProfile): IHealthCard {
    return {
        policyNumber: profile.policyNumber,
        memberId: profile.memberId,
        memberName: profile.name,
        companyName: 'Acme Corporation Pvt. Ltd.',
        planName: profile.planName,
        sumInsured: profile.sumInsured,
        policyValidFrom: profile.policyStartDate,
        policyValidTo: profile.policyEndDate,
        insurerName: 'ICICI Lombard General Insurance',
        insurerHelpline: '1800-266-9725',
        tpaName: 'Medi Assist TPA',
        tpaContact: '1800-200-3030',
        emergencyNumber: '108',
    }
}
