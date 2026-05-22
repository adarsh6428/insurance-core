/**
 * GTL Policy Detail Demo Data
 *
 * Comprehensive mock data for demo mode. Reuses same member names and policy number
 * as usePolicyDocuments.ts for consistency. Every tab has rich, realistic data.
 */
import { GTL_RIDER_CODES, GTL_RIDER_LABELS } from '../../constants/gtl'
import type { IGTLNomineeDetails, IGTLEndorsement } from '../../types/gtl.types'
import type {
    IGTLPolicyDetailData,
    IPolicyOverview,
    IGroupProfile,
    ISAConfig,
    IPolicyMember,
    ICoverageItem,
    IOccupationCoverage,
    IClaimsKPI,
    IPolicyClaim,
    IPremiumBreakdown,
    IPremiumScheduleItem,
    IPaymentInfo,
    IPremiumAccountEntry,
    ITimelineEvent,
} from '../types'

// ============================================================================
// Overview
// ============================================================================

const DEMO_OVERVIEW: IPolicyOverview = {
    policyNumber: 'GTL/LIFE/2026/000087',
    status: 'INFORCE',
    policyholderName: 'TechCorp Solutions Pvt. Ltd.',
    insurerName: 'National Insurance Co. Ltd.',
    policyStartDate: '2026-03-01',
    policyEndDate: '2027-02-28',
    planName: 'GTL Base Plan',
    businessType: 'New Business',
    fundingType: 'Non-Contributory',
    schemeType: 'Employer-Employee',
    rmName: 'Rajesh Sharma',
    rmCode: 'RM-2045',
    imdName: 'Aon India Insurance Brokers',
    imdCode: 'IMD-8821',
}

const DEMO_GROUP_PROFILE: IGroupProfile = {
    totalLives: 312,
    avgSalary: 1250000,
    avgAge: 36.4,
    industry: 'Information Technology',
    occupationDistribution: [
        { class: 'Class I', count: 220, percentage: 70.5 },
        { class: 'Class II', count: 65, percentage: 20.8 },
        { class: 'Class III', count: 22, percentage: 7.1 },
        { class: 'Class IV', count: 5, percentage: 1.6 },
    ],
}

const DEMO_SA_CONFIG: ISAConfig = {
    saType: 'Multiple of Salary (2x)',
    totalSA: 780000000,
    freeCoverLimit: 25000000,
    aboveFCLCount: 8,
    salaryMultiplier: 2,
}

// ============================================================================
// Members (12 members — diverse departments, ages, genders, riders, nominees)
// ============================================================================

const DEMO_MEMBERS: IPolicyMember[] = [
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
        nominees: [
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
        ],
        riders: [
            {
                code: GTL_RIDER_CODES.ADB,
                name: GTL_RIDER_LABELS[GTL_RIDER_CODES.ADB],
                sumAssured: 2400000,
            },
            {
                code: GTL_RIDER_CODES.TI,
                name: GTL_RIDER_LABELS[GTL_RIDER_CODES.TI],
                sumAssured: 2400000,
            },
        ],
        claimHistory: [],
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
        riders: [
            {
                code: GTL_RIDER_CODES.ADB,
                name: GTL_RIDER_LABELS[GTL_RIDER_CODES.ADB],
                sumAssured: 1800000,
            },
        ],
        claimHistory: [],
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
        riders: [
            {
                code: GTL_RIDER_CODES.ADB,
                name: GTL_RIDER_LABELS[GTL_RIDER_CODES.ADB],
                sumAssured: 3000000,
            },
            {
                code: GTL_RIDER_CODES.CI,
                name: GTL_RIDER_LABELS[GTL_RIDER_CODES.CI],
                sumAssured: 500000,
            },
            {
                code: GTL_RIDER_CODES.TI,
                name: GTL_RIDER_LABELS[GTL_RIDER_CODES.TI],
                sumAssured: 3000000,
            },
        ],
        claimHistory: [],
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
        riders: [
            {
                code: GTL_RIDER_CODES.ADB,
                name: GTL_RIDER_LABELS[GTL_RIDER_CODES.ADB],
                sumAssured: 4000000,
            },
            {
                code: GTL_RIDER_CODES.CI,
                name: GTL_RIDER_LABELS[GTL_RIDER_CODES.CI],
                sumAssured: 500000,
            },
        ],
        claimHistory: [
            { claimId: 'CLM-2026-041', status: 'DENIED', amount: 4000000 },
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
        riders: [
            {
                code: GTL_RIDER_CODES.ADB,
                name: GTL_RIDER_LABELS[GTL_RIDER_CODES.ADB],
                sumAssured: 1600000,
            },
        ],
        claimHistory: [],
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
        riders: [
            {
                code: GTL_RIDER_CODES.ADB,
                name: GTL_RIDER_LABELS[GTL_RIDER_CODES.ADB],
                sumAssured: 2200000,
            },
            {
                code: GTL_RIDER_CODES.TI,
                name: GTL_RIDER_LABELS[GTL_RIDER_CODES.TI],
                sumAssured: 2200000,
            },
        ],
        claimHistory: [],
    },
    {
        employeeId: 'EMP007',
        insuredName: 'Divya Nair',
        insuredDOB: '1991-06-08',
        age: 34,
        gender: 'FEMALE',
        salary: 950000,
        occupationClass: 'CLASS1',
        sumAssured: 1900000,
        designation: 'Product Manager',
        grade: 'E3',
        department: 'Product',
        location: 'Hyderabad',
        nominees: [
            {
                name: 'Mohan Nair',
                dob: '1988-03-15',
                relationship: 'SPOUSE',
                sharePercent: 80,
            },
            {
                name: 'Sanjay Nair',
                dob: '2020-09-10',
                relationship: 'CHILD',
                sharePercent: 20,
                isMinor: true,
                appointeeName: 'Mohan Nair',
                appointeeRelationship: 'FATHER',
            },
        ],
        riders: [
            {
                code: GTL_RIDER_CODES.ADB,
                name: GTL_RIDER_LABELS[GTL_RIDER_CODES.ADB],
                sumAssured: 1900000,
            },
            {
                code: GTL_RIDER_CODES.CI,
                name: GTL_RIDER_LABELS[GTL_RIDER_CODES.CI],
                sumAssured: 500000,
            },
        ],
        claimHistory: [],
    },
    {
        employeeId: 'EMP008',
        insuredName: 'Manoj Tiwari',
        insuredDOB: '1975-12-01',
        age: 50,
        gender: 'MALE',
        salary: 2500000,
        occupationClass: 'CLASS2',
        sumAssured: 5000000,
        designation: 'CTO',
        grade: 'E7',
        department: 'Engineering',
        location: 'Bengaluru',
        isAboveFCL: true,
        medicalEvidenceStatus: 'APPROVED',
        nominees: [
            {
                name: 'Kavita Tiwari',
                dob: '1978-05-22',
                relationship: 'SPOUSE',
                sharePercent: 50,
            },
            {
                name: 'Rohan Tiwari',
                dob: '2005-11-15',
                relationship: 'CHILD',
                sharePercent: 25,
            },
            {
                name: 'Riya Tiwari',
                dob: '2008-03-20',
                relationship: 'CHILD',
                sharePercent: 25,
                isMinor: true,
                appointeeName: 'Kavita Tiwari',
                appointeeRelationship: 'MOTHER',
            },
        ],
        riders: [
            {
                code: GTL_RIDER_CODES.ADB,
                name: GTL_RIDER_LABELS[GTL_RIDER_CODES.ADB],
                sumAssured: 5000000,
            },
            {
                code: GTL_RIDER_CODES.CI,
                name: GTL_RIDER_LABELS[GTL_RIDER_CODES.CI],
                sumAssured: 1000000,
            },
            {
                code: GTL_RIDER_CODES.TI,
                name: GTL_RIDER_LABELS[GTL_RIDER_CODES.TI],
                sumAssured: 5000000,
            },
        ],
        claimHistory: [],
    },
    {
        employeeId: 'EMP009',
        insuredName: 'Sneha Reddy',
        insuredDOB: '1995-04-25',
        age: 30,
        gender: 'FEMALE',
        salary: 700000,
        occupationClass: 'CLASS1',
        sumAssured: 1400000,
        designation: 'Software Engineer',
        grade: 'E2',
        department: 'Engineering',
        location: 'Bengaluru',
        nominees: [
            {
                name: 'Padma Reddy',
                dob: '1965-10-12',
                relationship: 'PARENT',
                sharePercent: 100,
            },
        ],
        riders: [
            {
                code: GTL_RIDER_CODES.ADB,
                name: GTL_RIDER_LABELS[GTL_RIDER_CODES.ADB],
                sumAssured: 1400000,
            },
        ],
        claimHistory: [],
    },
    {
        employeeId: 'EMP010',
        insuredName: 'Farhan Khan',
        insuredDOB: '1984-08-14',
        age: 41,
        gender: 'MALE',
        salary: 1350000,
        occupationClass: 'CLASS2',
        sumAssured: 2700000,
        designation: 'Senior Manager',
        grade: 'E4',
        department: 'HR',
        location: 'Mumbai',
        nominees: [
            {
                name: 'Saba Khan',
                dob: '1986-11-20',
                relationship: 'SPOUSE',
                sharePercent: 60,
            },
            {
                name: 'Zain Khan',
                dob: '2016-07-05',
                relationship: 'CHILD',
                sharePercent: 40,
                isMinor: true,
                appointeeName: 'Saba Khan',
                appointeeRelationship: 'MOTHER',
            },
        ],
        riders: [
            {
                code: GTL_RIDER_CODES.ADB,
                name: GTL_RIDER_LABELS[GTL_RIDER_CODES.ADB],
                sumAssured: 2700000,
            },
            {
                code: GTL_RIDER_CODES.TI,
                name: GTL_RIDER_LABELS[GTL_RIDER_CODES.TI],
                sumAssured: 2700000,
            },
        ],
        claimHistory: [],
    },
    {
        employeeId: 'EMP011',
        insuredName: 'Pradeep Joshi',
        insuredDOB: '1980-01-30',
        age: 46,
        gender: 'MALE',
        salary: 1800000,
        occupationClass: 'CLASS3',
        sumAssured: 3600000,
        designation: 'Field Engineer',
        grade: 'E5',
        department: 'Infrastructure',
        location: 'Pune',
        isAboveFCL: true,
        medicalEvidenceStatus: 'PENDING',
        nominees: [
            {
                name: 'Sunita Joshi',
                dob: '1982-06-08',
                relationship: 'SPOUSE',
                sharePercent: 100,
            },
        ],
        riders: [
            {
                code: GTL_RIDER_CODES.ADB,
                name: GTL_RIDER_LABELS[GTL_RIDER_CODES.ADB],
                sumAssured: 3600000,
            },
        ],
        claimHistory: [
            {
                claimId: 'CLM-2026-042',
                status: 'UNDER_REVIEW',
                amount: 3600000,
            },
        ],
    },
    {
        employeeId: 'EMP012',
        insuredName: 'Ananya Bhatt',
        insuredDOB: '1997-09-18',
        age: 28,
        gender: 'FEMALE',
        salary: 600000,
        occupationClass: 'CLASS1',
        sumAssured: 1200000,
        designation: 'Associate',
        grade: 'E1',
        department: 'Marketing',
        location: 'Bengaluru',
        nominees: [
            {
                name: 'Rakesh Bhatt',
                dob: '1968-02-14',
                relationship: 'PARENT',
                sharePercent: 50,
            },
            {
                name: 'Meena Bhatt',
                dob: '1970-08-30',
                relationship: 'PARENT',
                sharePercent: 50,
            },
        ],
        riders: [
            {
                code: GTL_RIDER_CODES.ADB,
                name: GTL_RIDER_LABELS[GTL_RIDER_CODES.ADB],
                sumAssured: 1200000,
            },
        ],
        claimHistory: [],
    },
]

// ============================================================================
// Coverage (all 7 rider codes + base)
// ============================================================================

const DEMO_COVERAGE: ICoverageItem[] = [
    {
        code: GTL_RIDER_CODES.BASE,
        name: GTL_RIDER_LABELS[GTL_RIDER_CODES.BASE],
        type: 'BASE',
        status: 'ACTIVE',
        sumAssured: 780000000,
        premium: 1014000,
        ratePerMille: 1.3,
    },
    {
        code: GTL_RIDER_CODES.ADB,
        name: GTL_RIDER_LABELS[GTL_RIDER_CODES.ADB],
        type: 'RIDER',
        status: 'ACTIVE',
        sumAssured: 780000000,
        premium: 156000,
        ratePerMille: 0.2,
    },
    {
        code: GTL_RIDER_CODES.ATPD,
        name: GTL_RIDER_LABELS[GTL_RIDER_CODES.ATPD],
        type: 'RIDER',
        status: 'INACTIVE',
        sumAssured: 0,
        premium: 0,
        ratePerMille: 0,
    },
    {
        code: GTL_RIDER_CODES.CI,
        name: GTL_RIDER_LABELS[GTL_RIDER_CODES.CI],
        type: 'RIDER',
        status: 'ACTIVE',
        sumAssured: 156000000,
        premium: 234000,
        ratePerMille: 1.5,
    },
    {
        code: GTL_RIDER_CODES.TI,
        name: GTL_RIDER_LABELS[GTL_RIDER_CODES.TI],
        type: 'RIDER',
        status: 'ACTIVE',
        sumAssured: 780000000,
        premium: 78000,
        ratePerMille: 0.1,
    },
    {
        code: GTL_RIDER_CODES.WOP,
        name: GTL_RIDER_LABELS[GTL_RIDER_CODES.WOP],
        type: 'RIDER',
        status: 'INACTIVE',
        sumAssured: 0,
        premium: 0,
        ratePerMille: 0,
    },
    {
        code: GTL_RIDER_CODES.SPOUSE_COVER,
        name: GTL_RIDER_LABELS[GTL_RIDER_CODES.SPOUSE_COVER],
        type: 'RIDER',
        status: 'INACTIVE',
        sumAssured: 0,
        premium: 0,
        ratePerMille: 0,
    },
    {
        code: GTL_RIDER_CODES.CHILD_EDU,
        name: GTL_RIDER_LABELS[GTL_RIDER_CODES.CHILD_EDU],
        type: 'RIDER',
        status: 'INACTIVE',
        sumAssured: 0,
        premium: 0,
        ratePerMille: 0,
    },
]

const DEMO_OCCUPATION_COVERAGE: IOccupationCoverage[] = [
    {
        class: 'Class I',
        lives: 220,
        totalSA: 550000000,
        avgSA: 2500000,
        loading: 0,
    },
    {
        class: 'Class II',
        lives: 65,
        totalSA: 162500000,
        avgSA: 2500000,
        loading: 10,
    },
    {
        class: 'Class III',
        lives: 22,
        totalSA: 55000000,
        avgSA: 2500000,
        loading: 25,
    },
    {
        class: 'Class IV',
        lives: 5,
        totalSA: 12500000,
        avgSA: 2500000,
        loading: 50,
    },
]

// ============================================================================
// Claims (6 claims — diverse statuses, types, departments)
// ============================================================================

const DEMO_CLAIMS: IPolicyClaim[] = [
    {
        claimId: 'CLM-2026-038',
        policyId: 'GTL/LIFE/2026/000087',
        memberEmployeeId: 'EMP089',
        memberName: 'Ravi Nair',
        claimType: 'DEATH',
        causeOfDeath: 'NATURAL',
        dateOfDeath: '2026-06-15',
        claimDate: '2026-06-20',
        claimAmount: 2800000,
        settledAmount: 2800000,
        status: 'PAID',
        investigationFlag: false,
        nomineeClaimant: 'Sita Nair',
        memberAge: 52,
        memberDepartment: 'Administration',
    },
    {
        claimId: 'CLM-2026-039',
        policyId: 'GTL/LIFE/2026/000087',
        memberEmployeeId: 'EMP134',
        memberName: 'Arun Verma',
        claimType: 'ADB',
        causeOfDeath: 'ACCIDENTAL',
        dateOfDeath: '2026-08-02',
        claimDate: '2026-08-10',
        claimAmount: 2400000,
        settledAmount: 2400000,
        status: 'PAID',
        investigationFlag: false,
        nomineeClaimant: 'Meena Verma',
        memberAge: 38,
        memberDepartment: 'Operations',
    },
    {
        claimId: 'CLM-2026-040',
        policyId: 'GTL/LIFE/2026/000087',
        memberEmployeeId: 'EMP201',
        memberName: 'Deepa Menon',
        claimType: 'DEATH',
        causeOfDeath: 'NATURAL',
        dateOfDeath: '2026-10-22',
        claimDate: '2026-10-28',
        claimAmount: 2300000,
        status: 'UNDER_REVIEW',
        investigationFlag: true,
        nomineeClaimant: 'Gopal Menon',
        memberAge: 45,
        memberDepartment: 'Sales',
    },
    {
        claimId: 'CLM-2026-041',
        policyId: 'GTL/LIFE/2026/000087',
        memberEmployeeId: 'EMP004',
        memberName: 'Amit Sharma',
        claimType: 'DEATH',
        causeOfDeath: 'SUICIDE',
        dateOfDeath: '2026-04-10',
        claimDate: '2026-04-15',
        claimAmount: 2000000,
        status: 'DENIED',
        investigationFlag: true,
        nomineeClaimant: 'Sunita Sharma',
        memberAge: 47,
        memberDepartment: 'Engineering',
    },
    {
        claimId: 'CLM-2026-042',
        policyId: 'GTL/LIFE/2026/000087',
        memberEmployeeId: 'EMP011',
        memberName: 'Pradeep Joshi',
        claimType: 'DEATH',
        causeOfDeath: 'NATURAL',
        dateOfDeath: '2026-11-05',
        claimDate: '2026-11-12',
        claimAmount: 3600000,
        status: 'INVESTIGATION',
        investigationFlag: true,
        nomineeClaimant: 'Sunita Joshi',
        memberAge: 46,
        memberDepartment: 'Infrastructure',
    },
    {
        claimId: 'CLM-2026-043',
        policyId: 'GTL/LIFE/2026/000087',
        memberEmployeeId: 'EMP256',
        memberName: 'Sandeep Rao',
        claimType: 'CI',
        claimDate: '2026-12-01',
        claimAmount: 500000,
        status: 'FILED',
        investigationFlag: false,
        nomineeClaimant: 'Self',
        memberAge: 42,
        memberDepartment: 'Finance',
    },
]

// KPI: 2 PAID, 1 UNDER_REVIEW, 1 DENIED, 1 INVESTIGATION, 1 FILED
// settledClaims = 2 (PAID), pendingClaims = 2 (UNDER_REVIEW + INVESTIGATION), denied = 1, filed = 1
const DEMO_CLAIMS_KPI: IClaimsKPI = {
    totalClaims: 6,
    settledClaims: 2,
    pendingClaims: 2,
    avgClaimAmount: 2266667,
    totalClaimedAmount: 13600000,
    totalSettledAmount: 5200000,
}

// ============================================================================
// Premium (verified: base + riders + loading - discount = net; net + GST = total)
// Base: 1,014,000 | ADB: 156,000 | CI: 234,000 | TI: 78,000
// Occupation Loading: +74,100 | Group Discount: -74,100 | Net: 1,482,000
// GST 18%: 266,760 | Total: 1,748,760
// Quarterly: 437,190 × 4 = 1,748,760 ✓
// ============================================================================

const DEMO_PREMIUM_BREAKDOWN: IPremiumBreakdown[] = [
    { label: 'Base GTL Premium', amount: 1014000 },
    { label: 'ADB Rider Premium', amount: 156000 },
    { label: 'Critical Illness Premium', amount: 234000 },
    { label: 'Terminal Illness Premium', amount: 78000 },
    { label: 'Occupation Class Loading', amount: 74100 },
    { label: 'Group Size Discount (312 lives)', amount: -74100 },
    { label: 'Net Premium', amount: 1482000, isSubtotal: true },
    { label: 'GST (18%)', amount: 266760 },
]

const DEMO_PREMIUM_SCHEDULE: IPremiumScheduleItem[] = [
    {
        installment: 1,
        dueDate: '2026-03-01',
        amount: 437190,
        status: 'PAID',
        paidDate: '2026-02-28',
        transactionRef: 'TXN-2026-001',
    },
    {
        installment: 2,
        dueDate: '2026-06-01',
        amount: 437190,
        status: 'PAID',
        paidDate: '2026-05-30',
        transactionRef: 'TXN-2026-002',
    },
    { installment: 3, dueDate: '2026-09-01', amount: 437190, status: 'DUE' },
    {
        installment: 4,
        dueDate: '2026-12-01',
        amount: 437190,
        status: 'UPCOMING',
    },
]

const DEMO_PAYMENT_INFO: IPaymentInfo = {
    frequency: 'Quarterly',
    mode: 'Bank Transfer (NEFT)',
    bankName: 'HDFC Bank',
    accountNumber: 'XXXX XXXX 4521',
}

// ============================================================================
// Premium Account (12 ledger entries — full policy year, all event types)
// Opening net premium: 1,482,000 | Policy start: 2026-03-01 | Initial lives: 300
// Credits: +17,400 +45,600 +118,560 +28,500 +32,000 +8,400 = +250,460
// Debits:  -5,200  -9,800  -19,000  -3,800              = -37,800
// Net change: +212,660 (+14.35%) | Current: 1,694,660 | Final lives: 312
// ============================================================================

const DEMO_PREMIUM_ACCOUNT: IPremiumAccountEntry[] = [
    {
        id: 'PA-001',
        date: '2026-03-01',
        eventType: 'INCEPTION',
        description:
            'Policy GTL/LIFE/2026/000087 issued for TechCorp Solutions Pvt. Ltd. — 300 enrolled lives, covering GTL Base + ADB + CI + TI riders at inception',
        livesAfter: 300,
        premiumChange: 1482000,
        runningBalance: 1482000,
    },
    {
        id: 'PA-002',
        date: '2026-04-05',
        eventType: 'MEMBER_ADDITION',
        description:
            '3 senior tech hires (Principal Engineers) enrolled; FCL medical evidence submitted and in review. Pro-rated for 11 months remaining in policy year',
        membersAffected: 3,
        livesAfter: 303,
        premiumChange: 17400,
        runningBalance: 1499400,
        isProRated: true,
    },
    {
        id: 'PA-003',
        date: '2026-04-20',
        eventType: 'MEMBER_DELETION',
        description:
            '2 members exited during probation period (did not confirm employment). Pro-rated refund for remaining 10.5 months',
        membersAffected: 2,
        livesAfter: 301,
        premiumChange: -5200,
        runningBalance: 1494200,
        isProRated: true,
    },
    {
        id: 'PA-004',
        date: '2026-05-15',
        eventType: 'MEMBER_ADDITION',
        description:
            'END-2026-001: 12 new members from Q1 campus hiring batch (IIT/NIT campuses) added across Engineering and Product teams. Pro-rated for ~9.5 months',
        membersAffected: 12,
        livesAfter: 313,
        premiumChange: 45600,
        runningBalance: 1539800,
        endorsementId: 'END-2026-001',
        isProRated: true,
    },
    {
        id: 'PA-005',
        date: '2026-06-10',
        eventType: 'MEMBER_DELETION',
        description:
            '3 mid-year voluntary resignations from Sales and Operations teams. Pro-rated refund computed for 8.7 months remaining in policy period',
        membersAffected: 3,
        livesAfter: 310,
        premiumChange: -9800,
        runningBalance: 1530000,
        isProRated: true,
    },
    {
        id: 'PA-006',
        date: '2026-07-01',
        eventType: 'SALARY_REVISION',
        description:
            'END-2026-002: Annual increment effective July 1 — 8% average salary increase across 280 members. Sum Assured revised proportionally under 2× salary multiple scheme',
        membersAffected: 280,
        livesAfter: 310,
        premiumChange: 118560,
        runningBalance: 1648560,
        endorsementId: 'END-2026-002',
    },
    {
        id: 'PA-007',
        date: '2026-08-01',
        eventType: 'MEMBER_DELETION',
        description:
            'END-2026-003: 5 resigned members from July attrition cycle removed from active membership. Pro-rated refund for remaining 7 months',
        membersAffected: 5,
        livesAfter: 305,
        premiumChange: -19000,
        runningBalance: 1629560,
        endorsementId: 'END-2026-003',
        isProRated: true,
    },
    {
        id: 'PA-008',
        date: '2026-09-15',
        eventType: 'NOMINATION_CHANGE',
        description:
            'END-2026-004: Nominee details updated for 3 members following marital status change. Administrative endorsement — no Sum Assured or premium adjustment',
        membersAffected: 3,
        livesAfter: 305,
        premiumChange: 0,
        runningBalance: 1629560,
        endorsementId: 'END-2026-004',
    },
    {
        id: 'PA-009',
        date: '2026-10-10',
        eventType: 'RIDER_CHANGE',
        description:
            '15 members opted into the Critical Illness (CI) rider during the mid-term open enrollment window. Pro-rated rider premium for 4.7 months remaining',
        membersAffected: 15,
        livesAfter: 305,
        premiumChange: 28500,
        runningBalance: 1658060,
        isProRated: true,
    },
    {
        id: 'PA-010',
        date: '2026-11-01',
        eventType: 'MEMBER_ADDITION',
        description:
            'END-2026-005: 8 lateral hires across Engineering and Product divisions onboarded. Pro-rated premium for 4 months remaining in policy term',
        membersAffected: 8,
        livesAfter: 313,
        premiumChange: 32000,
        runningBalance: 1690060,
        endorsementId: 'END-2026-005',
        isProRated: true,
    },
    {
        id: 'PA-011',
        date: '2026-11-25',
        eventType: 'MEMBER_DELETION',
        description:
            'Member cessation following claim settlement — EMP089 Ravi Nair (CLM-2026-038, settled ₹28,00,000). Membership terminated effective date of death; pro-rated refund for 3.2 months',
        membersAffected: 1,
        livesAfter: 312,
        premiumChange: -3800,
        runningBalance: 1686260,
        isProRated: true,
    },
    {
        id: 'PA-012',
        date: '2027-01-01',
        eventType: 'OCCUPATION_RECLASS',
        description:
            'END-2026-006: 4 field engineers in Infrastructure team reclassified from Occupation Class II to Class III. Additional loading of 25% applied on their SA. Pending UW final approval',
        membersAffected: 4,
        livesAfter: 312,
        premiumChange: 8400,
        runningBalance: 1694660,
        endorsementId: 'END-2026-006',
    },
]

// ============================================================================
// Endorsements (6 endorsements — various types, mixed status)
// ============================================================================

const DEMO_ENDORSEMENTS: IGTLEndorsement[] = [
    {
        endorsementId: 'END-2026-001',
        quotationgroupid: 'QG-001',
        type: 'MEMBER_ADDITION',
        status: 'APPROVED',
        effectiveDate: '2026-05-15',
        description: 'Addition of 12 new members from campus hiring batch',
        premiumImpact: 45600,
        membersAffected: 12,
        createdBy: 'HR Admin',
        createdAt: '2026-05-10',
        approvedBy: 'UW Team',
        approvedAt: '2026-05-14',
    },
    {
        endorsementId: 'END-2026-002',
        quotationgroupid: 'QG-001',
        type: 'SALARY_REVISION',
        status: 'APPROVED',
        effectiveDate: '2026-07-01',
        description:
            'Annual salary revision — 8% average increment across 280 members',
        premiumImpact: 118560,
        membersAffected: 280,
        createdBy: 'HR Admin',
        createdAt: '2026-06-25',
        approvedBy: 'UW Team',
        approvedAt: '2026-06-30',
    },
    {
        endorsementId: 'END-2026-003',
        quotationgroupid: 'QG-001',
        type: 'MEMBER_DELETION',
        status: 'APPROVED',
        effectiveDate: '2026-08-01',
        description: 'Deletion of 5 resigned members (July attrition)',
        premiumImpact: -19000,
        membersAffected: 5,
        createdBy: 'HR Admin',
        createdAt: '2026-07-28',
        approvedBy: 'UW Team',
        approvedAt: '2026-07-31',
    },
    {
        endorsementId: 'END-2026-004',
        quotationgroupid: 'QG-001',
        type: 'NOMINATION_CHANGE',
        status: 'APPROVED',
        effectiveDate: '2026-09-15',
        description: 'Nominee update for 3 members after marital status change',
        premiumImpact: 0,
        membersAffected: 3,
        createdBy: 'HR Admin',
        createdAt: '2026-09-10',
        approvedBy: 'UW Team',
        approvedAt: '2026-09-14',
    },
    {
        endorsementId: 'END-2026-005',
        quotationgroupid: 'QG-001',
        type: 'MEMBER_ADDITION',
        status: 'APPROVED',
        effectiveDate: '2026-11-01',
        description: 'Addition of 8 lateral hires',
        premiumImpact: 32000,
        membersAffected: 8,
        createdBy: 'HR Admin',
        createdAt: '2026-10-25',
        approvedBy: 'UW Team',
        approvedAt: '2026-10-30',
    },
    {
        endorsementId: 'END-2026-006',
        quotationgroupid: 'QG-001',
        type: 'OCCUPATION_RECLASS',
        status: 'PENDING',
        effectiveDate: '2027-01-01',
        description: 'Reclassification of 4 field engineers to Class III',
        premiumImpact: 8400,
        membersAffected: 4,
        createdBy: 'HR Admin',
        createdAt: '2026-12-20',
    },
]

// ============================================================================
// Timeline (chronologically ordered, 15 events)
// ============================================================================

const DEMO_TIMELINE: ITimelineEvent[] = [
    {
        id: 'TL-001',
        type: 'PREMIUM',
        title: 'Q1 Premium Received',
        description:
            'First quarterly installment of ₹4,37,190 received via NEFT',
        date: '2026-02-28',
        status: 'COMPLETED',
    },
    {
        id: 'TL-002',
        type: 'ISSUANCE',
        title: 'Policy Issued',
        description:
            'Policy GTL/LIFE/2026/000087 issued with 300 lives for TechCorp Solutions',
        date: '2026-03-01',
        status: 'COMPLETED',
    },
    {
        id: 'TL-003',
        type: 'CLAIM',
        title: 'Death Claim Filed (CLM-2026-041)',
        description:
            'Claim filed for Amit Sharma — Suicide — ₹20,00,000. Subsequently denied.',
        date: '2026-04-15',
        status: 'COMPLETED',
    },
    {
        id: 'TL-004',
        type: 'ENDORSEMENT',
        title: 'Member Addition (END-2026-001)',
        description: '12 new campus hires added — Premium impact: +₹45,600',
        date: '2026-05-15',
        status: 'COMPLETED',
    },
    {
        id: 'TL-005',
        type: 'PREMIUM',
        title: 'Q2 Premium Received',
        description:
            'Second quarterly installment of ₹4,37,190 received via NEFT',
        date: '2026-05-30',
        status: 'COMPLETED',
    },
    {
        id: 'TL-006',
        type: 'CLAIM',
        title: 'Death Claim Filed (CLM-2026-038)',
        description: 'Claim filed for Ravi Nair — Natural death — ₹28,00,000',
        date: '2026-06-20',
        status: 'COMPLETED',
    },
    {
        id: 'TL-007',
        type: 'ENDORSEMENT',
        title: 'Salary Revision (END-2026-002)',
        description:
            'Annual increment for 280 members — Premium impact: +₹1,18,560',
        date: '2026-07-01',
        status: 'COMPLETED',
    },
    {
        id: 'TL-008',
        type: 'CLAIM',
        title: 'Claim Settled (CLM-2026-038)',
        description:
            'Claim CLM-2026-038 settled — ₹28,00,000 paid to nominee Sita Nair',
        date: '2026-07-10',
        status: 'COMPLETED',
    },
    {
        id: 'TL-009',
        type: 'ENDORSEMENT',
        title: 'Member Deletion (END-2026-003)',
        description: '5 resigned members removed — Premium refund: -₹19,000',
        date: '2026-08-01',
        status: 'COMPLETED',
    },
    {
        id: 'TL-010',
        type: 'CLAIM',
        title: 'ADB Claim Filed & Settled (CLM-2026-039)',
        description:
            'Accidental death claim for Arun Verma — ₹24,00,000 settled',
        date: '2026-08-10',
        status: 'COMPLETED',
    },
    {
        id: 'TL-011',
        type: 'PREMIUM',
        title: 'Q3 Premium Due',
        description:
            'Third quarterly installment of ₹4,37,190 — awaiting payment',
        date: '2026-09-01',
        status: 'PENDING',
    },
    {
        id: 'TL-012',
        type: 'CLAIM',
        title: 'Death Claim Under Review (CLM-2026-040)',
        description: 'Claim for Deepa Menon under investigation — ₹23,00,000',
        date: '2026-10-28',
        status: 'IN_PROGRESS',
    },
    {
        id: 'TL-013',
        type: 'ENDORSEMENT',
        title: 'Lateral Hires Added (END-2026-005)',
        description: '8 new lateral hires added — Premium impact: +₹32,000',
        date: '2026-11-01',
        status: 'COMPLETED',
    },
    {
        id: 'TL-014',
        type: 'CLAIM',
        title: 'Death Claim Investigation (CLM-2026-042)',
        description: 'Claim for Pradeep Joshi under investigation — ₹36,00,000',
        date: '2026-11-12',
        status: 'IN_PROGRESS',
    },
    {
        id: 'TL-015',
        type: 'RENEWAL',
        title: 'Renewal Due',
        description:
            'Policy renewal due — experience rating review and renewal quote scheduled',
        date: '2027-02-28',
        status: 'PENDING',
    },
]

// ============================================================================
// Composite
// ============================================================================

export const DEMO_POLICY_DETAIL: IGTLPolicyDetailData = {
    overview: DEMO_OVERVIEW,
    groupProfile: DEMO_GROUP_PROFILE,
    saConfig: DEMO_SA_CONFIG,
    members: DEMO_MEMBERS,
    coverage: DEMO_COVERAGE,
    occupationCoverage: DEMO_OCCUPATION_COVERAGE,
    riders: [
        {
            code: GTL_RIDER_CODES.ADB,
            name: GTL_RIDER_LABELS[GTL_RIDER_CODES.ADB],
            enabled: true,
            sumAssured: 780000000,
            linkedToBase: true,
            ratePerMille: 0.2,
            premium: 156000,
        },
        {
            code: GTL_RIDER_CODES.CI,
            name: GTL_RIDER_LABELS[GTL_RIDER_CODES.CI],
            enabled: true,
            sumAssured: 156000000,
            linkedToBase: false,
            ratePerMille: 1.5,
            premium: 234000,
        },
        {
            code: GTL_RIDER_CODES.TI,
            name: GTL_RIDER_LABELS[GTL_RIDER_CODES.TI],
            enabled: true,
            sumAssured: 780000000,
            linkedToBase: true,
            ratePerMille: 0.1,
            premium: 78000,
        },
        {
            code: GTL_RIDER_CODES.ATPD,
            name: GTL_RIDER_LABELS[GTL_RIDER_CODES.ATPD],
            enabled: false,
            linkedToBase: true,
        },
        {
            code: GTL_RIDER_CODES.WOP,
            name: GTL_RIDER_LABELS[GTL_RIDER_CODES.WOP],
            enabled: false,
            linkedToBase: true,
        },
        {
            code: GTL_RIDER_CODES.SPOUSE_COVER,
            name: GTL_RIDER_LABELS[GTL_RIDER_CODES.SPOUSE_COVER],
            enabled: false,
            linkedToBase: false,
        },
        {
            code: GTL_RIDER_CODES.CHILD_EDU,
            name: GTL_RIDER_LABELS[GTL_RIDER_CODES.CHILD_EDU],
            enabled: false,
            linkedToBase: false,
        },
    ],
    claimsKPI: DEMO_CLAIMS_KPI,
    claims: DEMO_CLAIMS,
    premiumBreakdown: DEMO_PREMIUM_BREAKDOWN,
    premiumSchedule: DEMO_PREMIUM_SCHEDULE,
    paymentInfo: DEMO_PAYMENT_INFO,
    endorsements: DEMO_ENDORSEMENTS,
    premiumAccount: DEMO_PREMIUM_ACCOUNT,
    timeline: DEMO_TIMELINE,
    totalPremium: 1748760,
    totalSA: 780000000,
    totalLives: 312,
    nextDueDate: '2026-09-01',
}
