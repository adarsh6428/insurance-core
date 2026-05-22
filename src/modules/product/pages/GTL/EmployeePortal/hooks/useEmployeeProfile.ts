/**
 * useEmployeeProfile Hook (GTL)
 *
 * Loads GTL employee profile with term life coverage details.
 * Uses mock data for development — no real API calls.
 */
import { useState, useEffect } from 'react'

import { logger } from '@/utils/logger'

// ============================================================================
// Types
// ============================================================================

interface IGTLNominee {
    name: string
    relationship: string
    sharePercent: number
    isMinor: boolean
}

interface IGTLActiveRider {
    code: string
    name: string
    sumAssured: number
}

interface IGTLEmployeeProfile {
    employeeId: string
    memberId: string
    policyId: string
    name: string
    email: string
    phone: string
    dateOfBirth: string
    gender: string
    designation: string
    department: string
    salary: number
    sumAssured: number
    saType: string
    planName: string
    policyNumber: string
    policyStartDate: string
    policyEndDate: string
    coverageStatus: 'ACTIVE' | 'INACTIVE' | 'LAPSED'
    occupationClass: string
    nominees: IGTLNominee[]
    activeRiders: IGTLActiveRider[]
    companyName: string
}

interface IUseEmployeeProfileReturn {
    profile: IGTLEmployeeProfile | null
    isLoading: boolean
    error: string | null
}

// ============================================================================
// Mock Data
// ============================================================================

const MOCK_PROFILE: IGTLEmployeeProfile = {
    employeeId: 'EMP-10042',
    memberId: 'GTL-MBR-100420001',
    policyId: 'POL-GTL-2025-0054',
    name: 'Rajesh Kumar Sharma',
    email: 'rajesh.sharma@acmecorp.com',
    phone: '+91 98765 43210',
    dateOfBirth: '1988-06-15',
    gender: 'Male',
    designation: 'Senior Software Engineer',
    department: 'Engineering',
    salary: 1800000,
    sumAssured: 5000000,
    saType: 'Multiple of Salary (3x)',
    planName: 'GTL Gold - 3x CTC',
    policyNumber: 'GTL/2025/MUM/00541',
    policyStartDate: '2025-04-01',
    policyEndDate: '2026-03-31',
    coverageStatus: 'ACTIVE',
    occupationClass: 'Class I (White Collar / Low Risk)',
    nominees: [
        {
            name: 'Priya Sharma',
            relationship: 'Spouse',
            sharePercent: 50,
            isMinor: false,
        },
        {
            name: 'Arjun Sharma',
            relationship: 'Son',
            sharePercent: 25,
            isMinor: true,
        },
        {
            name: 'Ananya Sharma',
            relationship: 'Daughter',
            sharePercent: 25,
            isMinor: true,
        },
    ],
    activeRiders: [
        { code: 'ADB', name: 'Accidental Death Benefit', sumAssured: 5000000 },
        {
            code: 'ATPD',
            name: 'Accidental Total & Permanent Disability',
            sumAssured: 5000000,
        },
        { code: 'CI', name: 'Critical Illness', sumAssured: 2500000 },
    ],
    companyName: 'Acme Corporation Pvt. Ltd.',
}

// ============================================================================
// Hook
// ============================================================================

export function useEmployeeProfile(): IUseEmployeeProfileReturn {
    const [profile, setProfile] = useState<IGTLEmployeeProfile | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        let cancelled = false

        async function loadProfile() {
            setIsLoading(true)
            setError(null)

            try {
                // Mock API delay
                await new Promise((resolve) => setTimeout(resolve, 600))

                if (!cancelled) {
                    logger.info(
                        'useEmployeeProfile [GTL]',
                        'Using mock employee profile for development'
                    )
                    setProfile(MOCK_PROFILE)
                }
            } catch (err) {
                logger.warn(
                    'useEmployeeProfile [GTL]',
                    'Failed to load profile, using mock',
                    err
                )
                if (!cancelled) {
                    setProfile(MOCK_PROFILE)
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
    }, [])

    return { profile, isLoading, error }
}

export type { IGTLEmployeeProfile, IGTLNominee, IGTLActiveRider }
