/**
 * useHRAnalytics Hook
 *
 * Loads claims data for a quotation group, computes analytics via
 * ghiClaimsAnalyticsService, and manages filter state.
 * Falls back to MOCK_CLAIMS_DATA for development when no API data is available.
 */
import { useState, useEffect, useMemo, useCallback } from 'react'

import { getQuotationAttribute } from '../../services/ghiQuotationService'
import {
    computeClaimsAnalytics,
    applyClaimsFilters,
    deriveFilterOptions,
} from '../../services/ghiClaimsAnalyticsService'
import type {
    ITransformedClaimsRecord,
    IClaimsAnalytics,
    IClaimsFilterState,
    IClaimsFilterOptions,
} from '../../services/ghiClaimsAnalyticsService'
import { logger } from '@/utils/logger'

// ============================================================================
// Types
// ============================================================================

interface IUseHRAnalyticsReturn {
    analytics: IClaimsAnalytics | null
    filteredAnalytics: IClaimsAnalytics | null
    filters: IClaimsFilterState
    setFilters: (filters: Partial<IClaimsFilterState>) => void
    filterOptions: IClaimsFilterOptions
    isLoading: boolean
    claimsData: ITransformedClaimsRecord[]
}

const INITIAL_FILTERS: IClaimsFilterState = {
    department: '',
    location: '',
    ageBand: '',
    dateFrom: '',
    dateTo: '',
}

// ============================================================================
// Mock data for development
// ============================================================================

const MOCK_CLAIMS_DATA: ITransformedClaimsRecord[] = [
    {
        claimId: 'CLM001',
        claimType: 'CASHLESS',
        status: 'SETTLED',
        memberId: 'M001',
        memberName: 'Rahul Sharma',
        employeeId: 'E001',
        age: 32,
        gender: 'MALE',
        relationship: 'SELF',
        department: 'Engineering',
        location: 'Mumbai',
        diagnosis: 'Dengue Fever',
        diagnosisCategory: 'Infectious Diseases',
        hospitalName: 'Apollo Hospital',
        admissionDate: '2025-08-15',
        dischargeDate: '2025-08-18',
        claimedAmount: 45000,
        approvedAmount: 42000,
        settledAmount: 42000,
        sumInsured: 500000,
        planName: 'Plan A',
        submittedDate: '2025-08-20',
        settlementDate: '2025-09-01',
        turnaroundDays: 12,
    },
    {
        claimId: 'CLM002',
        claimType: 'REIMBURSEMENT',
        status: 'SETTLED',
        memberId: 'M002',
        memberName: 'Priya Patel',
        employeeId: 'E002',
        age: 28,
        gender: 'FEMALE',
        relationship: 'SELF',
        department: 'Marketing',
        location: 'Delhi',
        diagnosis: 'Appendectomy',
        diagnosisCategory: 'Surgical',
        hospitalName: 'Fortis Hospital',
        admissionDate: '2025-09-10',
        dischargeDate: '2025-09-14',
        claimedAmount: 120000,
        approvedAmount: 110000,
        settledAmount: 110000,
        sumInsured: 500000,
        planName: 'Plan A',
        submittedDate: '2025-09-20',
        settlementDate: '2025-10-05',
        turnaroundDays: 15,
    },
    {
        claimId: 'CLM003',
        claimType: 'CASHLESS',
        status: 'APPROVED',
        memberId: 'M003',
        memberName: 'Amit Kumar',
        employeeId: 'E003',
        age: 45,
        gender: 'MALE',
        relationship: 'SELF',
        department: 'Engineering',
        location: 'Bangalore',
        diagnosis: 'Knee Replacement',
        diagnosisCategory: 'Orthopedic',
        hospitalName: 'Manipal Hospital',
        admissionDate: '2025-10-01',
        dischargeDate: '2025-10-08',
        claimedAmount: 350000,
        approvedAmount: 320000,
        settledAmount: 0,
        sumInsured: 1000000,
        planName: 'Plan B',
        submittedDate: '2025-10-10',
        turnaroundDays: 8,
    },
    {
        claimId: 'CLM004',
        claimType: 'CASHLESS',
        status: 'SETTLED',
        memberId: 'M004',
        memberName: 'Sneha Gupta',
        employeeId: 'E004',
        age: 55,
        gender: 'FEMALE',
        relationship: 'SELF',
        department: 'Finance',
        location: 'Mumbai',
        diagnosis: 'Cataract Surgery',
        diagnosisCategory: 'Ophthalmology',
        hospitalName: 'Narayana Health',
        admissionDate: '2025-07-20',
        dischargeDate: '2025-07-21',
        claimedAmount: 65000,
        approvedAmount: 60000,
        settledAmount: 60000,
        sumInsured: 500000,
        planName: 'Plan A',
        submittedDate: '2025-07-25',
        settlementDate: '2025-08-05',
        turnaroundDays: 11,
    },
    {
        claimId: 'CLM005',
        claimType: 'REIMBURSEMENT',
        status: 'REJECTED',
        memberId: 'M005',
        memberName: 'Vikram Singh',
        employeeId: 'E005',
        age: 38,
        gender: 'MALE',
        relationship: 'SELF',
        department: 'HR',
        location: 'Delhi',
        diagnosis: 'Dental Treatment',
        diagnosisCategory: 'Dental',
        hospitalName: 'Max Hospital',
        admissionDate: '2025-11-05',
        dischargeDate: '2025-11-05',
        claimedAmount: 25000,
        approvedAmount: 0,
        settledAmount: 0,
        sumInsured: 500000,
        planName: 'Plan A',
        submittedDate: '2025-11-10',
        turnaroundDays: 5,
    },
    {
        claimId: 'CLM006',
        claimType: 'CASHLESS',
        status: 'SETTLED',
        memberId: 'M006',
        memberName: 'Kavita Devi',
        employeeId: 'E001',
        age: 58,
        gender: 'FEMALE',
        relationship: 'SPOUSE',
        department: 'Engineering',
        location: 'Mumbai',
        diagnosis: 'Hypertension',
        diagnosisCategory: 'Cardiovascular',
        hospitalName: 'Kokilaben Hospital',
        admissionDate: '2025-06-12',
        dischargeDate: '2025-06-15',
        claimedAmount: 85000,
        approvedAmount: 80000,
        settledAmount: 80000,
        sumInsured: 500000,
        planName: 'Plan A',
        submittedDate: '2025-06-20',
        settlementDate: '2025-07-02',
        turnaroundDays: 12,
    },
    {
        claimId: 'CLM007',
        claimType: 'REIMBURSEMENT',
        status: 'UNDER_REVIEW',
        memberId: 'M007',
        memberName: 'Ravi Nair',
        employeeId: 'E006',
        age: 42,
        gender: 'MALE',
        relationship: 'SELF',
        department: 'Sales',
        location: 'Chennai',
        diagnosis: 'Typhoid',
        diagnosisCategory: 'Infectious Diseases',
        hospitalName: 'MIOT Hospital',
        admissionDate: '2025-12-01',
        dischargeDate: '2025-12-04',
        claimedAmount: 35000,
        approvedAmount: 0,
        settledAmount: 0,
        sumInsured: 500000,
        planName: 'Plan A',
        submittedDate: '2025-12-10',
        turnaroundDays: undefined,
    },
    {
        claimId: 'CLM008',
        claimType: 'CASHLESS',
        status: 'SETTLED',
        memberId: 'M008',
        memberName: 'Deepa Menon',
        employeeId: 'E007',
        age: 30,
        gender: 'FEMALE',
        relationship: 'SELF',
        department: 'Marketing',
        location: 'Bangalore',
        diagnosis: 'Maternity - Normal Delivery',
        diagnosisCategory: 'Maternity',
        hospitalName: 'Cloud Nine Hospital',
        admissionDate: '2025-05-15',
        dischargeDate: '2025-05-18',
        claimedAmount: 150000,
        approvedAmount: 140000,
        settledAmount: 140000,
        sumInsured: 500000,
        planName: 'Plan A',
        submittedDate: '2025-05-22',
        settlementDate: '2025-06-05',
        turnaroundDays: 14,
    },
    {
        claimId: 'CLM009',
        claimType: 'CASHLESS',
        status: 'SETTLED',
        memberId: 'M009',
        memberName: 'Suresh Rao',
        employeeId: 'E008',
        age: 48,
        gender: 'MALE',
        relationship: 'SELF',
        department: 'Operations',
        location: 'Hyderabad',
        diagnosis: 'Hernia Surgery',
        diagnosisCategory: 'Surgical',
        hospitalName: 'KIMS Hospital',
        admissionDate: '2025-09-25',
        dischargeDate: '2025-09-28',
        claimedAmount: 95000,
        approvedAmount: 90000,
        settledAmount: 90000,
        sumInsured: 1000000,
        planName: 'Plan B',
        submittedDate: '2025-10-02',
        settlementDate: '2025-10-15',
        turnaroundDays: 13,
    },
    {
        claimId: 'CLM010',
        claimType: 'REIMBURSEMENT',
        status: 'SETTLED',
        memberId: 'M010',
        memberName: 'Anita Joshi',
        employeeId: 'E009',
        age: 25,
        gender: 'FEMALE',
        relationship: 'SELF',
        department: 'Engineering',
        location: 'Pune',
        diagnosis: 'Fracture - Wrist',
        diagnosisCategory: 'Orthopedic',
        hospitalName: 'Sahyadri Hospital',
        admissionDate: '2025-11-20',
        dischargeDate: '2025-11-22',
        claimedAmount: 55000,
        approvedAmount: 50000,
        settledAmount: 50000,
        sumInsured: 500000,
        planName: 'Plan A',
        submittedDate: '2025-11-28',
        settlementDate: '2025-12-10',
        turnaroundDays: 12,
    },
    {
        claimId: 'CLM011',
        claimType: 'CASHLESS',
        status: 'SUBMITTED',
        memberId: 'M011',
        memberName: 'Manoj Tiwari',
        employeeId: 'E010',
        age: 62,
        gender: 'MALE',
        relationship: 'SELF',
        department: 'Finance',
        location: 'Delhi',
        diagnosis: 'Cardiac Bypass',
        diagnosisCategory: 'Cardiovascular',
        hospitalName: 'Medanta Hospital',
        admissionDate: '2026-01-05',
        dischargeDate: '2026-01-12',
        claimedAmount: 500000,
        approvedAmount: 0,
        settledAmount: 0,
        sumInsured: 1000000,
        planName: 'Plan B',
        submittedDate: '2026-01-15',
        turnaroundDays: undefined,
    },
    {
        claimId: 'CLM012',
        claimType: 'CASHLESS',
        status: 'SETTLED',
        memberId: 'M012',
        memberName: 'Lakshmi Iyer',
        employeeId: 'E011',
        age: 35,
        gender: 'FEMALE',
        relationship: 'SELF',
        department: 'Sales',
        location: 'Chennai',
        diagnosis: 'Kidney Stones',
        diagnosisCategory: 'Urology',
        hospitalName: 'Apollo Hospital',
        admissionDate: '2025-08-28',
        dischargeDate: '2025-08-30',
        claimedAmount: 75000,
        approvedAmount: 70000,
        settledAmount: 70000,
        sumInsured: 500000,
        planName: 'Plan A',
        submittedDate: '2025-09-05',
        settlementDate: '2025-09-18',
        turnaroundDays: 13,
    },
]

// ============================================================================
// Hook
// ============================================================================

export function useHRAnalytics(
    groupId: string | undefined
): IUseHRAnalyticsReturn {
    const [claimsData, setClaimsData] = useState<ITransformedClaimsRecord[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [filters, setFiltersState] =
        useState<IClaimsFilterState>(INITIAL_FILTERS)

    // Load claims data from attribute or fall back to mock
    useEffect(() => {
        let cancelled = false

        async function loadClaims() {
            setIsLoading(true)
            try {
                if (groupId) {
                    const response = await getQuotationAttribute(groupId, [
                        'CLAIMSDATA',
                    ])
                    const responseData = response?.data?.response
                    // Handle union type: response can be { quotationattributelist: [...] } or Array<...>
                    const attrs = Array.isArray(responseData)
                        ? responseData
                        : responseData &&
                            'quotationattributelist' in responseData
                          ? responseData.quotationattributelist
                          : []
                    if (attrs?.length) {
                        const claimsAttr = attrs.find(
                            (a) => a.attributetype === 'CLAIMSDATA'
                        )
                        if (claimsAttr) {
                            const rawData = claimsAttr.quotationdata
                            const parsed =
                                typeof rawData === 'string'
                                    ? JSON.parse(rawData)
                                    : rawData
                            const claimsArray = parsed?.CLAIMSDATA ?? parsed
                            if (
                                !cancelled &&
                                Array.isArray(claimsArray) &&
                                claimsArray.length > 0
                            ) {
                                setClaimsData(claimsArray)
                                setIsLoading(false)
                                return
                            }
                        }
                    }
                }
                // Fall back to mock data
                if (!cancelled) {
                    logger.info(
                        'useHRAnalytics',
                        'Using mock claims data for development'
                    )
                    setClaimsData(MOCK_CLAIMS_DATA)
                }
            } catch (err) {
                if (!cancelled) {
                    logger.warn(
                        'useHRAnalytics',
                        'Failed to load claims data, using mock',
                        err
                    )
                    setClaimsData(MOCK_CLAIMS_DATA)
                }
            } finally {
                if (!cancelled) setIsLoading(false)
            }
        }

        loadClaims()
        return () => {
            cancelled = true
        }
    }, [groupId])

    // Compute full analytics (unfiltered)
    const analytics = useMemo(() => {
        if (!claimsData.length) return null
        return computeClaimsAnalytics(claimsData)
    }, [claimsData])

    // Apply filters and recompute
    const filteredAnalytics = useMemo(() => {
        if (!claimsData.length) return null
        const hasActiveFilter = Object.values(filters).some(Boolean)
        if (!hasActiveFilter) return analytics
        const filtered = applyClaimsFilters(claimsData, filters)
        return computeClaimsAnalytics(filtered)
    }, [claimsData, filters, analytics])

    // Derive filter options from full dataset
    const filterOptions = useMemo(() => {
        return deriveFilterOptions(claimsData)
    }, [claimsData])

    // Update filters (partial update support)
    const setFilters = useCallback((update: Partial<IClaimsFilterState>) => {
        setFiltersState((prev) => ({ ...prev, ...update }))
    }, [])

    return {
        analytics,
        filteredAnalytics,
        filters,
        setFilters,
        filterOptions,
        isLoading,
        claimsData,
    }
}
