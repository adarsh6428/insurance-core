/**
 * Mock Claims Data for GTL Claims Workspace + Claim Detail
 *
 * 10 demo death benefit claims with Indian names, realistic data.
 * Used by GTLClaimsWorkspace and GTLClaimDetail in demo mode.
 */

// ============================================================================
// Types
// ============================================================================

export interface IClaimRow {
    claimId: string
    memberName: string
    age: number
    causeOfDeath: string
    claimedAmount: number
    status: string
    submittedDate: string
}

export interface IClaimDetailData {
    memberInfo: {
        employeeId: string
        name: string
        age: number
        gender: string
        occupationClass: string
        department: string
        designation: string
    }
    deathInfo: {
        dateOfDeath: string
        causeOfDeath: string
        placeOfDeath: string
        accidentIndicator: boolean
        firFiled: boolean
    }
    financial: {
        sumAssured: number
        claimedAmount: number
        approvedAmount: number
        settledAmount: number
    }
    nominee: {
        name: string
        relationship: string
        sharePercent: number
    }
    status: string
    timeline: Array<{
        status: string
        date: string
        description: string
        isComplete: boolean
    }>
}

// ============================================================================
// Workspace Claims (10 records)
// ============================================================================

export const MOCK_GTL_CLAIMS: IClaimRow[] = [
    {
        claimId: 'GTL-CLM-2025-001',
        memberName: 'Ramesh Tiwari',
        age: 45,
        causeOfDeath: 'Natural (Cardiac Arrest)',
        claimedAmount: 5000000,
        status: 'PAID',
        submittedDate: '2025-08-15',
    },
    {
        claimId: 'GTL-CLM-2025-002',
        memberName: 'Vikram Desai',
        age: 38,
        causeOfDeath: 'Accidental (Road Accident)',
        claimedAmount: 10000000,
        status: 'PAID',
        submittedDate: '2025-09-22',
    },
    {
        claimId: 'GTL-CLM-2025-003',
        memberName: 'Suresh Patil',
        age: 52,
        causeOfDeath: 'Natural (Stroke)',
        claimedAmount: 3500000,
        status: 'APPROVED',
        submittedDate: '2025-10-10',
    },
    {
        claimId: 'GTL-CLM-2025-004',
        memberName: 'Mohan Kulkarni',
        age: 28,
        causeOfDeath: 'Accidental (Fall from Height)',
        claimedAmount: 7500000,
        status: 'DENIED',
        submittedDate: '2025-11-05',
    },
    {
        claimId: 'GTL-CLM-2025-005',
        memberName: 'Priya Nair',
        age: 34,
        causeOfDeath: 'Natural (Cancer - Stage IV)',
        claimedAmount: 2500000,
        status: 'UNDER_REVIEW',
        submittedDate: '2025-12-18',
    },
    {
        claimId: 'GTL-CLM-2026-006',
        memberName: 'Deepak Mehta',
        age: 55,
        causeOfDeath: 'Natural (Renal Failure)',
        claimedAmount: 4000000,
        status: 'OUTSTANDING',
        submittedDate: '2026-01-08',
    },
    {
        claimId: 'GTL-CLM-2025-007',
        memberName: 'Kavitha Rao',
        age: 42,
        causeOfDeath: 'Suicide',
        claimedAmount: 3000000,
        status: 'INVESTIGATION',
        submittedDate: '2025-11-28',
    },
    {
        claimId: 'GTL-CLM-2025-008',
        memberName: 'Arjun Reddy',
        age: 31,
        causeOfDeath: 'Accidental (Electrocution)',
        claimedAmount: 6000000,
        status: 'PAID',
        submittedDate: '2025-10-30',
    },
    {
        claimId: 'GTL-CLM-2026-009',
        memberName: 'Sunita Desai',
        age: 48,
        causeOfDeath: 'Natural (Liver Cirrhosis)',
        claimedAmount: 4500000,
        status: 'OUTSTANDING',
        submittedDate: '2026-01-20',
    },
    {
        claimId: 'GTL-CLM-2026-010',
        memberName: 'Anand Joshi',
        age: 62,
        causeOfDeath: 'Natural (Cardiac Arrest)',
        claimedAmount: 2000000,
        status: 'APPROVED',
        submittedDate: '2026-02-05',
    },
]

// ============================================================================
// Claim Detail Data (keyed by claimId)
// ============================================================================

export const MOCK_GTL_CLAIM_DETAILS: Record<string, IClaimDetailData> = {
    'GTL-CLM-2025-001': {
        memberInfo: {
            employeeId: 'EMP-10045',
            name: 'Ramesh Tiwari',
            age: 45,
            gender: 'Male',
            occupationClass: 'Class I',
            department: 'Operations',
            designation: 'Senior Manager',
        },
        deathInfo: {
            dateOfDeath: '2025-08-10',
            causeOfDeath: 'Natural - Cardiac Arrest',
            placeOfDeath: 'Mumbai, Maharashtra',
            accidentIndicator: false,
            firFiled: false,
        },
        financial: {
            sumAssured: 5000000,
            claimedAmount: 5000000,
            approvedAmount: 5000000,
            settledAmount: 5000000,
        },
        nominee: {
            name: 'Sunita Tiwari',
            relationship: 'Spouse',
            sharePercent: 100,
        },
        status: 'PAID',
        timeline: [
            {
                status: 'SUBMITTED',
                date: '2025-08-15',
                description: 'Claim submitted by nominee',
                isComplete: true,
            },
            {
                status: 'UNDER_REVIEW',
                date: '2025-08-18',
                description: 'Documents verified by claims team',
                isComplete: true,
            },
            {
                status: 'APPROVED',
                date: '2025-08-25',
                description: 'Claim approved by UW manager',
                isComplete: true,
            },
            {
                status: 'PAID',
                date: '2025-09-02',
                description: 'Settlement of Rs 50L credited to nominee',
                isComplete: true,
            },
        ],
    },
    'GTL-CLM-2025-002': {
        memberInfo: {
            employeeId: 'EMP-10061',
            name: 'Vikram Desai',
            age: 38,
            gender: 'Male',
            occupationClass: 'Class II',
            department: 'Sales',
            designation: 'Area Sales Manager',
        },
        deathInfo: {
            dateOfDeath: '2025-09-18',
            causeOfDeath: 'Accidental - Road Traffic Accident',
            placeOfDeath: 'Bangalore, Karnataka',
            accidentIndicator: true,
            firFiled: true,
        },
        financial: {
            sumAssured: 5000000,
            claimedAmount: 10000000,
            approvedAmount: 10000000,
            settledAmount: 10000000,
        },
        nominee: {
            name: 'Meera Desai',
            relationship: 'Spouse',
            sharePercent: 100,
        },
        status: 'PAID',
        timeline: [
            {
                status: 'SUBMITTED',
                date: '2025-09-22',
                description: 'Claim submitted with FIR copy',
                isComplete: true,
            },
            {
                status: 'UNDER_REVIEW',
                date: '2025-09-25',
                description: 'ADB rider verification initiated',
                isComplete: true,
            },
            {
                status: 'INVESTIGATION',
                date: '2025-10-01',
                description: 'Investigation for accidental death completed',
                isComplete: true,
            },
            {
                status: 'APPROVED',
                date: '2025-10-10',
                description: 'Base + ADB rider approved (2x SA)',
                isComplete: true,
            },
            {
                status: 'PAID',
                date: '2025-10-18',
                description: 'Settlement of Rs 1Cr credited to nominee',
                isComplete: true,
            },
        ],
    },
    'GTL-CLM-2025-003': {
        memberInfo: {
            employeeId: 'EMP-10062',
            name: 'Suresh Patil',
            age: 52,
            gender: 'Male',
            occupationClass: 'Class I',
            department: 'Engineering',
            designation: 'Chief Engineer',
        },
        deathInfo: {
            dateOfDeath: '2025-10-05',
            causeOfDeath: 'Natural - Cerebrovascular Stroke',
            placeOfDeath: 'Pune, Maharashtra',
            accidentIndicator: false,
            firFiled: false,
        },
        financial: {
            sumAssured: 3500000,
            claimedAmount: 3500000,
            approvedAmount: 3500000,
            settledAmount: 0,
        },
        nominee: {
            name: 'Asha Patil',
            relationship: 'Spouse',
            sharePercent: 100,
        },
        status: 'APPROVED',
        timeline: [
            {
                status: 'SUBMITTED',
                date: '2025-10-10',
                description: 'Claim submitted by family',
                isComplete: true,
            },
            {
                status: 'UNDER_REVIEW',
                date: '2025-10-14',
                description: 'Medical records under review',
                isComplete: true,
            },
            {
                status: 'APPROVED',
                date: '2025-10-22',
                description: 'Claim approved, awaiting settlement',
                isComplete: true,
            },
            {
                status: 'PAID',
                date: '--',
                description: 'Settlement pending',
                isComplete: false,
            },
        ],
    },
    'GTL-CLM-2025-004': {
        memberInfo: {
            employeeId: 'EMP-10063',
            name: 'Mohan Kulkarni',
            age: 28,
            gender: 'Male',
            occupationClass: 'Class III',
            department: 'Manufacturing',
            designation: 'Production Supervisor',
        },
        deathInfo: {
            dateOfDeath: '2025-10-30',
            causeOfDeath: 'Accidental - Fall from Height (at workplace)',
            placeOfDeath: 'Delhi, NCR',
            accidentIndicator: true,
            firFiled: true,
        },
        financial: {
            sumAssured: 7500000,
            claimedAmount: 7500000,
            approvedAmount: 0,
            settledAmount: 0,
        },
        nominee: {
            name: 'Radha Kulkarni',
            relationship: 'Mother',
            sharePercent: 100,
        },
        status: 'DENIED',
        timeline: [
            {
                status: 'SUBMITTED',
                date: '2025-11-05',
                description: 'Claim submitted with accident report',
                isComplete: true,
            },
            {
                status: 'UNDER_REVIEW',
                date: '2025-11-08',
                description: 'Workplace accident investigation initiated',
                isComplete: true,
            },
            {
                status: 'INVESTIGATION',
                date: '2025-11-15',
                description:
                    'Policy exclusion clause triggered (hazardous activity)',
                isComplete: true,
            },
            {
                status: 'DENIED',
                date: '2025-11-28',
                description: 'Claim denied - excluded occupation activity',
                isComplete: true,
            },
        ],
    },
    'GTL-CLM-2025-005': {
        memberInfo: {
            employeeId: 'EMP-10064',
            name: 'Priya Nair',
            age: 34,
            gender: 'Female',
            occupationClass: 'Class I',
            department: 'HR',
            designation: 'HR Business Partner',
        },
        deathInfo: {
            dateOfDeath: '2025-12-12',
            causeOfDeath: 'Natural - Metastatic Cancer (Stage IV)',
            placeOfDeath: 'Chennai, Tamil Nadu',
            accidentIndicator: false,
            firFiled: false,
        },
        financial: {
            sumAssured: 2500000,
            claimedAmount: 2500000,
            approvedAmount: 0,
            settledAmount: 0,
        },
        nominee: {
            name: 'Ravi Nair',
            relationship: 'Spouse',
            sharePercent: 100,
        },
        status: 'UNDER_REVIEW',
        timeline: [
            {
                status: 'SUBMITTED',
                date: '2025-12-18',
                description: 'Critical illness claim submitted',
                isComplete: true,
            },
            {
                status: 'UNDER_REVIEW',
                date: '2025-12-22',
                description: 'Medical board review in progress',
                isComplete: true,
            },
            {
                status: 'APPROVED',
                date: '--',
                description: 'Pending approval',
                isComplete: false,
            },
            {
                status: 'PAID',
                date: '--',
                description: 'Settlement pending',
                isComplete: false,
            },
        ],
    },
    'GTL-CLM-2026-006': {
        memberInfo: {
            employeeId: 'EMP-10065',
            name: 'Deepak Mehta',
            age: 55,
            gender: 'Male',
            occupationClass: 'Class I',
            department: 'Finance',
            designation: 'VP Finance',
        },
        deathInfo: {
            dateOfDeath: '2026-01-02',
            causeOfDeath: 'Natural - Chronic Renal Failure',
            placeOfDeath: 'Ahmedabad, Gujarat',
            accidentIndicator: false,
            firFiled: false,
        },
        financial: {
            sumAssured: 4000000,
            claimedAmount: 4000000,
            approvedAmount: 0,
            settledAmount: 0,
        },
        nominee: {
            name: 'Anjali Mehta',
            relationship: 'Spouse',
            sharePercent: 100,
        },
        status: 'OUTSTANDING',
        timeline: [
            {
                status: 'SUBMITTED',
                date: '2026-01-08',
                description: 'Claim submitted with hospital records',
                isComplete: true,
            },
            {
                status: 'UNDER_REVIEW',
                date: '2026-01-12',
                description: 'Documents under verification',
                isComplete: true,
            },
            {
                status: 'APPROVED',
                date: '--',
                description: 'Pending approval',
                isComplete: false,
            },
            {
                status: 'PAID',
                date: '--',
                description: 'Settlement pending',
                isComplete: false,
            },
        ],
    },
    'GTL-CLM-2025-007': {
        memberInfo: {
            employeeId: 'EMP-10066',
            name: 'Kavitha Rao',
            age: 42,
            gender: 'Female',
            occupationClass: 'Class I',
            department: 'Marketing',
            designation: 'Marketing Director',
        },
        deathInfo: {
            dateOfDeath: '2025-11-20',
            causeOfDeath: 'Suicide',
            placeOfDeath: 'Hyderabad, Telangana',
            accidentIndicator: false,
            firFiled: true,
        },
        financial: {
            sumAssured: 3000000,
            claimedAmount: 3000000,
            approvedAmount: 0,
            settledAmount: 0,
        },
        nominee: {
            name: 'Srinivas Rao',
            relationship: 'Spouse',
            sharePercent: 100,
        },
        status: 'INVESTIGATION',
        timeline: [
            {
                status: 'SUBMITTED',
                date: '2025-11-28',
                description: 'Claim submitted with FIR and post-mortem report',
                isComplete: true,
            },
            {
                status: 'UNDER_REVIEW',
                date: '2025-12-02',
                description:
                    'Suicide exclusion clause review (1-year policy age check)',
                isComplete: true,
            },
            {
                status: 'INVESTIGATION',
                date: '2025-12-10',
                description:
                    'Investigation ongoing - policy age > 1 year, exclusion may not apply',
                isComplete: true,
            },
            {
                status: 'APPROVED',
                date: '--',
                description: 'Pending investigation outcome',
                isComplete: false,
            },
            {
                status: 'PAID',
                date: '--',
                description: 'Settlement pending',
                isComplete: false,
            },
        ],
    },
    'GTL-CLM-2025-008': {
        memberInfo: {
            employeeId: 'EMP-10067',
            name: 'Arjun Reddy',
            age: 31,
            gender: 'Male',
            occupationClass: 'Class II',
            department: 'IT',
            designation: 'Software Engineer',
        },
        deathInfo: {
            dateOfDeath: '2025-10-25',
            causeOfDeath: 'Accidental - Electrocution',
            placeOfDeath: 'Bangalore, Karnataka',
            accidentIndicator: true,
            firFiled: true,
        },
        financial: {
            sumAssured: 3000000,
            claimedAmount: 6000000,
            approvedAmount: 6000000,
            settledAmount: 6000000,
        },
        nominee: {
            name: 'Lakshmi Reddy',
            relationship: 'Spouse',
            sharePercent: 100,
        },
        status: 'PAID',
        timeline: [
            {
                status: 'SUBMITTED',
                date: '2025-10-30',
                description: 'Claim submitted with accident report & FIR',
                isComplete: true,
            },
            {
                status: 'UNDER_REVIEW',
                date: '2025-11-03',
                description: 'ADB rider claim verified',
                isComplete: true,
            },
            {
                status: 'APPROVED',
                date: '2025-11-12',
                description: 'Base + ADB approved (2x SA)',
                isComplete: true,
            },
            {
                status: 'PAID',
                date: '2025-11-20',
                description: 'Settlement of Rs 60L credited to nominee',
                isComplete: true,
            },
        ],
    },
    'GTL-CLM-2026-009': {
        memberInfo: {
            employeeId: 'EMP-10068',
            name: 'Sunita Desai',
            age: 48,
            gender: 'Female',
            occupationClass: 'Class I',
            department: 'Legal',
            designation: 'Senior Legal Counsel',
        },
        deathInfo: {
            dateOfDeath: '2026-01-15',
            causeOfDeath: 'Natural - Hepatic Failure (Liver Cirrhosis)',
            placeOfDeath: 'Mumbai, Maharashtra',
            accidentIndicator: false,
            firFiled: false,
        },
        financial: {
            sumAssured: 4500000,
            claimedAmount: 4500000,
            approvedAmount: 0,
            settledAmount: 0,
        },
        nominee: {
            name: 'Rajesh Desai',
            relationship: 'Spouse',
            sharePercent: 100,
        },
        status: 'OUTSTANDING',
        timeline: [
            {
                status: 'SUBMITTED',
                date: '2026-01-20',
                description: 'Claim submitted with medical records',
                isComplete: true,
            },
            {
                status: 'UNDER_REVIEW',
                date: '2026-01-25',
                description: 'Pre-existing condition check in progress',
                isComplete: true,
            },
            {
                status: 'APPROVED',
                date: '--',
                description: 'Pending approval',
                isComplete: false,
            },
            {
                status: 'PAID',
                date: '--',
                description: 'Settlement pending',
                isComplete: false,
            },
        ],
    },
    'GTL-CLM-2026-010': {
        memberInfo: {
            employeeId: 'EMP-10069',
            name: 'Anand Joshi',
            age: 62,
            gender: 'Male',
            occupationClass: 'Class I',
            department: 'Admin',
            designation: 'General Manager - Admin',
        },
        deathInfo: {
            dateOfDeath: '2026-01-30',
            causeOfDeath: 'Natural - Myocardial Infarction',
            placeOfDeath: 'Kolkata, West Bengal',
            accidentIndicator: false,
            firFiled: false,
        },
        financial: {
            sumAssured: 2000000,
            claimedAmount: 2000000,
            approvedAmount: 2000000,
            settledAmount: 0,
        },
        nominee: {
            name: 'Kamala Joshi',
            relationship: 'Spouse',
            sharePercent: 100,
        },
        status: 'APPROVED',
        timeline: [
            {
                status: 'SUBMITTED',
                date: '2026-02-05',
                description: 'Claim submitted by family',
                isComplete: true,
            },
            {
                status: 'UNDER_REVIEW',
                date: '2026-02-08',
                description: 'Standard death claim review',
                isComplete: true,
            },
            {
                status: 'APPROVED',
                date: '2026-02-15',
                description: 'Claim approved, settlement processing',
                isComplete: true,
            },
            {
                status: 'PAID',
                date: '--',
                description: 'Settlement in progress',
                isComplete: false,
            },
        ],
    },
}
