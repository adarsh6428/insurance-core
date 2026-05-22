import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

import { PATHS } from '@/routes/paths'

// ============ TYPES ============

type MotorPolicyStatus =
    | 'INFORCE'
    | 'LAPSED'
    | 'CANCELLED'
    | 'EXPIRED'
    | 'PENDING_ISSUANCE'
    | 'SUSPENDED'
type MotorCoverageType =
    | 'COMPREHENSIVE'
    | 'OD_ONLY'
    | 'TP_ONLY'
    | 'STANDALONE_OD'

export interface IMotorCustomerPolicy {
    policyId: string
    policyNumber: string
    policyStatus: MotorPolicyStatus
    registrationNumber: string
    makeModel: string
    policyStartDate: string
    policyEndDate: string
    totalPremium: number
    coverageType: MotorCoverageType
    daysToExpiry: number
    openClaims: number
}

export interface ICustomerKPI {
    activePolicies: number
    openClaims: number
    nextRenewal: {
        policyNumber: string
        daysAway: number
        registrationNumber: string
    } | null
    totalPremiumPaid: number
}

export interface IRecentActivity {
    id: string
    date: string
    description: string
    policyId?: string
}

export interface IUseMotorCustomerPortalReturn {
    customerName: string
    policies: IMotorCustomerPolicy[]
    kpi: ICustomerKPI
    recentActivity: IRecentActivity[]
    isLoading: boolean
    handleViewPolicy: (policyId: string) => void
    handleFileClaim: (policyId: string) => void
    handleViewDocuments: (policyId: string) => void
}

// ============ DEMO DATA ============

const DEMO_POLICIES: IMotorCustomerPolicy[] = [
    {
        policyId: 'POL001',
        policyNumber: 'POL000000001026',
        policyStatus: 'INFORCE',
        registrationNumber: 'MH12AB1234',
        makeModel: 'Hyundai Creta',
        policyStartDate: '2026-01-16',
        policyEndDate: '2027-01-15',
        totalPremium: 15453,
        coverageType: 'COMPREHENSIVE',
        daysToExpiry: 307,
        openClaims: 2,
    },
    {
        policyId: 'POL002',
        policyNumber: 'POL000000001028',
        policyStatus: 'EXPIRED',
        registrationNumber: 'DL8CAB2345',
        makeModel: 'Honda City',
        policyStartDate: '2025-01-01',
        policyEndDate: '2026-01-01',
        totalPremium: 18750,
        coverageType: 'COMPREHENSIVE',
        daysToExpiry: -71,
        openClaims: 0,
    },
    {
        policyId: 'POL003',
        policyNumber: 'POL000000001031',
        policyStatus: 'INFORCE',
        registrationNumber: 'KA01MK5678',
        makeModel: 'Maruti Swift',
        policyStartDate: '2026-02-10',
        policyEndDate: '2027-02-09',
        totalPremium: 4850,
        coverageType: 'TP_ONLY',
        daysToExpiry: 333,
        openClaims: 0,
    },
    {
        policyId: 'POL004',
        policyNumber: 'POL000000001033',
        policyStatus: 'INFORCE',
        registrationNumber: 'GJ05CD7890',
        makeModel: 'Honda Activa',
        policyStartDate: '2026-03-01',
        policyEndDate: '2027-02-28',
        totalPremium: 3250,
        coverageType: 'COMPREHENSIVE',
        daysToExpiry: 352,
        openClaims: 0,
    },
    {
        policyId: 'POL005',
        policyNumber: 'POL000000001090',
        policyStatus: 'LAPSED',
        registrationNumber: 'MH02BC3456',
        makeModel: 'Toyota Fortuner',
        policyStartDate: '2025-02-01',
        policyEndDate: '2026-01-31',
        totalPremium: 32100,
        coverageType: 'COMPREHENSIVE',
        daysToExpiry: -41,
        openClaims: 1,
    },
    {
        policyId: 'POL006',
        policyNumber: 'POL000000001096',
        policyStatus: 'INFORCE',
        registrationNumber: 'WB02AB4567',
        makeModel: 'Toyota Innova Crysta',
        policyStartDate: '2025-03-25',
        policyEndDate: '2026-03-25',
        totalPremium: 22450,
        coverageType: 'COMPREHENSIVE',
        daysToExpiry: 12,
        openClaims: 0,
    },
    {
        policyId: 'POL007',
        policyNumber: 'POL000000001105',
        policyStatus: 'INFORCE',
        registrationNumber: 'MH01AB5678',
        makeModel: 'Maruti Brezza',
        policyStartDate: '2026-03-12',
        policyEndDate: '2027-03-11',
        totalPremium: 13560,
        coverageType: 'COMPREHENSIVE',
        daysToExpiry: 363,
        openClaims: 0,
    },
    {
        policyId: 'POL008',
        policyNumber: 'POL000000001033',
        policyStatus: 'INFORCE',
        registrationNumber: 'KA01ST9012',
        makeModel: 'Bajaj Pulsar 150',
        policyStartDate: '2025-12-05',
        policyEndDate: '2026-12-04',
        totalPremium: 4560,
        coverageType: 'COMPREHENSIVE',
        daysToExpiry: 266,
        openClaims: 0,
    },
]

const DEMO_KPI: ICustomerKPI = {
    activePolicies: 5,
    openClaims: 3,
    nextRenewal: {
        policyNumber: 'POL000000001096',
        daysAway: 12,
        registrationNumber: 'WB02AB4567',
    },
    totalPremiumPaid: 127916,
}

const DEMO_ACTIVITY: IRecentActivity[] = [
    {
        id: 'ACT001',
        date: '2026-03-10',
        description: 'Renewal reminder sent for DL8CAB2345',
        policyId: 'POL002',
    },
    {
        id: 'ACT002',
        date: '2026-03-05',
        description: 'NCB Correction request filed for MH12AB1234',
        policyId: 'POL001',
    },
    {
        id: 'ACT003',
        date: '2026-02-28',
        description: 'Flood damage claim intimated for MH12AB1234',
        policyId: 'POL001',
    },
    {
        id: 'ACT004',
        date: '2026-02-15',
        description: 'Zero Depreciation add-on added for MH12AB1234',
        policyId: 'POL001',
    },
    {
        id: 'ACT005',
        date: '2026-02-03',
        description: 'Hypothecation added for MH12AB1234',
        policyId: 'POL001',
    },
    {
        id: 'ACT006',
        date: '2026-03-12',
        description:
            'New policy POL000000001105 issued for MH01AB5678 (Maruti Brezza)',
        policyId: 'POL007',
    },
    {
        id: 'ACT007',
        date: '2026-03-10',
        description:
            'Renewal reminder sent for WB02AB4567 — policy expiring in 12 days',
        policyId: 'POL006',
    },
    {
        id: 'ACT008',
        date: '2026-02-22',
        description:
            'NCB correction approved for GJ05CD7890 — refund ₹1,950 processed',
        policyId: 'POL004',
    },
    {
        id: 'ACT009',
        date: '2026-02-10',
        description: 'Nominee change request approved for MH12AB1234',
        policyId: 'POL001',
    },
    {
        id: 'ACT010',
        date: '2026-01-30',
        description:
            'Claim CLM-2026-00089 paid ₹38,500 for accident damage on MH12AB1234',
        policyId: 'POL001',
    },
]

// ============ HOOK ============

export const useMotorCustomerPortal = (): IUseMotorCustomerPortalReturn => {
    const navigate = useNavigate()

    const handleViewPolicy = useCallback(
        (policyId: string) => {
            navigate(
                PATHS.PRODUCT.MOTOR_CUSTOMER_POLICY.replace(':id', policyId)
            )
        },
        [navigate]
    )

    const handleFileClaim = useCallback(
        (policyId: string) => {
            navigate(
                `${PATHS.PRODUCT.MOTOR_CUSTOMER_CLAIMS}?policyId=${policyId}`
            )
        },
        [navigate]
    )

    const handleViewDocuments = useCallback(() => {
        navigate(PATHS.PRODUCT.MOTOR_CUSTOMER_DOCUMENTS)
    }, [navigate])

    return {
        customerName: 'Rahul Sharma',
        policies: DEMO_POLICIES,
        kpi: DEMO_KPI,
        recentActivity: DEMO_ACTIVITY,
        isLoading: false,
        handleViewPolicy,
        handleFileClaim,
        handleViewDocuments,
    }
}
