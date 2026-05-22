/**
 * healthEndorsementCreate.constants.ts
 * Type config, field labels, and demo policy fixture for health endorsement create wizard.
 */
import {
    MapPin,
    Pencil,
    Users,
    TrendingUp,
    TrendingDown,
    Shield,
    Home,
    Phone,
    User,
} from 'lucide-react'
import type { ElementType } from 'react'

import type { HealthEndorsementType } from '../../types/health.types'

// ─── Type Config ─────────────────────────────────────────────────────────────

export interface IHealthEndorsementTypeConfig {
    label: string
    description: string
    Icon: ElementType
    hasPremiumImpact: boolean
    group: 'financial' | 'non-financial'
    requiredDocument: { name: string; hint: string }
    successContent: {
        heading: string
        tagline: string
        nextSteps: string
    }
}

export const HEALTH_ENDORSEMENT_TYPE_CONFIG: Record<
    HealthEndorsementType,
    IHealthEndorsementTypeConfig
> = {
    MEMBER_ADDITION: {
        label: 'Member Addition',
        description: 'Add a new member to the family floater policy',
        Icon: Users,
        hasPremiumImpact: true,
        group: 'financial',
        requiredDocument: {
            name: 'Member Identity Proof',
            hint: 'Birth certificate (newborn), Aadhaar, or Passport',
        },
        successContent: {
            heading: 'Member Addition Submitted',
            tagline: 'New member addition is pending underwriting review.',
            nextSteps:
                'Medical screening may be required for members above 45 years. Additional premium will be calculated based on age and risk profile.',
        },
    },
    MEMBER_DELETION: {
        label: 'Member Deletion',
        description: 'Remove an insured member from the policy',
        Icon: Users,
        hasPremiumImpact: true,
        group: 'financial',
        requiredDocument: {
            name: 'Deletion Request Form',
            hint: 'Signed request from policyholder for member removal',
        },
        successContent: {
            heading: 'Member Deletion Submitted',
            tagline: 'Member removal is pending approval.',
            nextSteps:
                'Pro-rata refund premium will be calculated and credited upon approval. Policy schedule will be revised.',
        },
    },
    SUM_INSURED_ENHANCEMENT: {
        label: 'Sum Insured Enhancement',
        description: 'Increase the sum insured for better coverage',
        Icon: TrendingUp,
        hasPremiumImpact: true,
        group: 'financial',
        requiredDocument: {
            name: 'Income Proof',
            hint: 'Salary slip, ITR, or bank statement for sum above ₹10 Lakh',
        },
        successContent: {
            heading: 'SI Enhancement Submitted',
            tagline: 'Sum insured enhancement is under UW review.',
            nextSteps:
                'Additional premium will be calculated pro-rata for the remaining policy period. Medical check-up may be required for enhancements above ₹25 Lakh.',
        },
    },
    SUM_INSURED_REDUCTION: {
        label: 'Sum Insured Reduction',
        description: 'Reduce the sum insured to lower premium',
        Icon: TrendingDown,
        hasPremiumImpact: true,
        group: 'financial',
        requiredDocument: {
            name: 'Reduction Request Form',
            hint: 'Signed request letter from policyholder',
        },
        successContent: {
            heading: 'SI Reduction Submitted',
            tagline: 'Sum insured reduction is pending approval.',
            nextSteps:
                'Refund premium will be calculated and credited. Note: cumulative bonus may be affected by this change.',
        },
    },
    PLAN_UPGRADE: {
        label: 'Plan Upgrade',
        description: 'Upgrade to a higher plan tier with enhanced benefits',
        Icon: Shield,
        hasPremiumImpact: true,
        group: 'financial',
        requiredDocument: {
            name: 'Upgrade Request Form',
            hint: 'Signed upgrade request from policyholder',
        },
        successContent: {
            heading: 'Plan Upgrade Submitted',
            tagline: 'Plan tier upgrade is pending UW review.',
            nextSteps:
                'Differential premium will be calculated based on the new plan benefits. Revised policy schedule will be issued upon approval.',
        },
    },
    PLAN_DOWNGRADE: {
        label: 'Plan Downgrade',
        description: 'Downgrade to a lower plan tier',
        Icon: Shield,
        hasPremiumImpact: true,
        group: 'financial',
        requiredDocument: {
            name: 'Downgrade Request Form',
            hint: 'Signed request; not allowed during active claims',
        },
        successContent: {
            heading: 'Plan Downgrade Submitted',
            tagline: 'Plan downgrade request is under review.',
            nextSteps:
                'Refund premium will be credited upon approval. Note: downgrade is not allowed if an active claim exists on the policy.',
        },
    },
    ROOM_CATEGORY_CHANGE: {
        label: 'Room Category Change',
        description: 'Change the eligible hospital room category',
        Icon: Home,
        hasPremiumImpact: true,
        group: 'financial',
        requiredDocument: {
            name: 'Room Change Request',
            hint: 'Signed request form',
        },
        successContent: {
            heading: 'Room Category Change Submitted',
            tagline: 'Room category update is pending approval.',
            nextSteps:
                'Premium adjustment will be calculated based on the new room entitlement. Revised policy will be issued.',
        },
    },
    ZONE_CHANGE: {
        label: 'Zone Change',
        description: 'Update policy zone due to relocation',
        Icon: MapPin,
        hasPremiumImpact: true,
        group: 'financial',
        requiredDocument: {
            name: 'Address Proof',
            hint: 'Aadhaar Card, Utility Bill, or Employer relocation letter',
        },
        successContent: {
            heading: 'Zone Change Submitted',
            tagline: 'Zone update is under review.',
            nextSteps:
                'Premium will be recalculated based on the new zone. Zone A (metro) attracts higher premium than Zone B/C.',
        },
    },
    ADDRESS_CHANGE: {
        label: 'Address Change',
        description: 'Update registered address on the policy',
        Icon: MapPin,
        hasPremiumImpact: false,
        group: 'non-financial',
        requiredDocument: {
            name: 'Address Proof',
            hint: 'Aadhaar Card, Utility Bill, or Rent Agreement',
        },
        successContent: {
            heading: 'Address Change Submitted',
            tagline: 'Address update is under review.',
            nextSteps:
                'Document verification will be completed within 2–3 business days. Updated policy schedule will be issued.',
        },
    },
    NAME_CORRECTION: {
        label: 'Name Correction',
        description: 'Correct the name spelling in policy records',
        Icon: Pencil,
        hasPremiumImpact: false,
        group: 'non-financial',
        requiredDocument: {
            name: 'ID Proof',
            hint: 'PAN Card, Passport, or Gazette notification',
        },
        successContent: {
            heading: 'Name Correction Submitted',
            tagline: 'Name correction is pending verification.',
            nextSteps:
                'ID proof will be verified. Corrected policy schedule will be issued within 3–5 business days.',
        },
    },
    NOMINEE_CHANGE: {
        label: 'Nominee Change',
        description: 'Update nominee details on the policy',
        Icon: User,
        hasPremiumImpact: false,
        group: 'non-financial',
        requiredDocument: {
            name: 'Nominee ID Proof',
            hint: 'Aadhaar or PAN of new nominee; Marriage certificate if spouse',
        },
        successContent: {
            heading: 'Nominee Updated',
            tagline: 'Nominee change request has been received.',
            nextSteps:
                'Nominee details will be updated within 1 business day. No premium impact.',
        },
    },
    CONTACT_UPDATE: {
        label: 'Contact Update',
        description: 'Update mobile number or email address',
        Icon: Phone,
        hasPremiumImpact: false,
        group: 'non-financial',
        requiredDocument: {
            name: 'No document required',
            hint: 'OTP verification will be sent to the new contact',
        },
        successContent: {
            heading: 'Contact Updated',
            tagline: 'Contact details update is pending OTP verification.',
            nextSteps:
                'OTP will be sent to the new mobile/email. Contact will be updated after successful verification.',
        },
    },
}

// ─── Field Labels per Type ───────────────────────────────────────────────────

export const HEALTH_ENDORSEMENT_FIELD_LABELS: Record<
    HealthEndorsementType,
    Record<string, string>
> = {
    MEMBER_ADDITION: {
        memberName: 'Member Name',
        memberDob: 'Date of Birth',
        memberGender: 'Gender',
        memberRelationship: 'Relationship',
    },
    MEMBER_DELETION: {
        memberToDelete: 'Member to Remove',
        deletionReason: 'Reason',
    },
    SUM_INSURED_ENHANCEMENT: {
        newSumInsured: 'New Sum Insured (₹)',
        reason: 'Reason',
    },
    SUM_INSURED_REDUCTION: {
        newSumInsured: 'New Sum Insured (₹)',
        reason: 'Reason',
    },
    PLAN_UPGRADE: {
        newPlanTier: 'New Plan Tier',
    },
    PLAN_DOWNGRADE: {
        newPlanTier: 'New Plan Tier',
    },
    ROOM_CATEGORY_CHANGE: {
        newRoomCategory: 'New Room Category',
    },
    ZONE_CHANGE: {
        newZone: 'New Zone',
        newCity: 'New City',
    },
    ADDRESS_CHANGE: {
        newAddress: 'New Address',
        newCity: 'City',
        newState: 'State',
        newPincode: 'Pincode',
    },
    NAME_CORRECTION: {
        correctedName: 'Corrected Name',
        reason: 'Reason for Correction',
    },
    NOMINEE_CHANGE: {
        nomineeName: 'Nominee Name',
        nomineeRelationship: 'Relationship',
        nomineeDob: 'Date of Birth',
        sharePercentage: 'Share %',
        isMinor: 'Is Minor',
        appointeeName: 'Appointee Name (if minor)',
    },
    CONTACT_UPDATE: {
        newMobile: 'New Mobile Number',
        newEmail: 'New Email Address',
    },
}

// ─── Demo Policy Data for Current Values Panel ──────────────────────────────

export interface IHealthDemoMember {
    name: string
    relationship: string
    age: number
    dob: string
    gender: 'Male' | 'Female'
    // Health profile
    bloodGroup: string
    height: string
    weight: string
    bmi: number
    bmiCategory: 'Underweight' | 'Normal' | 'Overweight' | 'Obese'
    // Medical history
    preExistingConditions: string[]
    surgeries: string[]
    currentMedications: string[]
    allergies: string[]
    // Habits
    smoker: boolean
    alcoholConsumption: 'None' | 'Occasional' | 'Regular'
    tobaccoUse: boolean
    // Family medical history
    familyHistory: { condition: string; relation: string }[]
    // Insurance history
    claimHistory: { year: string; amount: number; reason: string }[]
    lastHealthCheckup: string
    healthCheckupStatus: 'Normal' | 'Under Observation' | 'Requires Follow-up'
}

export interface IHealthDemoCreatePolicyData {
    policyNumber: string
    policyHolderName: string
    planName: string
    planTier: string
    planType: string
    sumInsured: number
    totalPremium: number
    basePremium: number
    zone: string
    roomCategory: string
    memberCount: number
    members: IHealthDemoMember[]
    nomineeName: string
    nomineeRelationship: string
    nomineeDob: string
    address: string
    city: string
    state: string
    pincode: string
    mobile: string
    email: string
    // Policy period
    inceptionDate: string
    expiryDate: string
    // Insurer & TPA
    insurerName: string
    insurerCode: string
    tpaName: string
    // Health-specific
    copayPercentage: number
    deductible: number
    cumulativeBonus: number
    cumulativeBonusPercentage: number
    waitingPeriodPED: string
    waitingPeriodInitial: string
    hospitalNetworkCount: number
    cashlessHospitals: number
    preExistingConditions: string[]
    // Agent
    agentName: string
    agentCode: string
    // Renewal
    renewalDueDate: string
    policyYear: number
    previousClaimCount: number
}

export const DEMO_CREATE_POLICY: IHealthDemoCreatePolicyData = {
    policyNumber: 'POL000000002047',
    policyHolderName: 'Arjun Mehta',
    planName: 'Family Floater Gold',
    planTier: 'GOLD',
    planType: 'FAMILY_FLOATER',
    sumInsured: 1000000,
    totalPremium: 28450,
    basePremium: 24110,
    zone: 'Zone A (Metro)',
    roomCategory: 'Single AC Room',
    memberCount: 4,
    members: [
        {
            name: 'Arjun Mehta',
            relationship: 'Self',
            age: 35,
            dob: '1991-04-12',
            gender: 'Male',
            bloodGroup: 'B+',
            height: '5\'10" (178 cm)',
            weight: '76 kg',
            bmi: 24.0,
            bmiCategory: 'Normal',
            preExistingConditions: [],
            surgeries: [],
            currentMedications: [],
            allergies: ['Penicillin'],
            smoker: false,
            alcoholConsumption: 'Occasional',
            tobaccoUse: false,
            familyHistory: [
                { condition: 'Type 2 Diabetes', relation: 'Father' },
                { condition: 'Hypertension', relation: 'Mother' },
            ],
            claimHistory: [],
            lastHealthCheckup: '2025-02-10',
            healthCheckupStatus: 'Normal',
        },
        {
            name: 'Sunita Mehta',
            relationship: 'Spouse',
            age: 32,
            dob: '1994-08-25',
            gender: 'Female',
            bloodGroup: 'A+',
            height: '5\'4" (163 cm)',
            weight: '58 kg',
            bmi: 21.9,
            bmiCategory: 'Normal',
            preExistingConditions: ['Mild Thyroid (Hypothyroidism)'],
            surgeries: [],
            currentMedications: ['Thyroxine 50mcg'],
            allergies: [],
            smoker: false,
            alcoholConsumption: 'None',
            tobaccoUse: false,
            familyHistory: [{ condition: 'Asthma', relation: 'Father' }],
            claimHistory: [],
            lastHealthCheckup: '2025-02-10',
            healthCheckupStatus: 'Normal',
        },
        {
            name: 'Aarav Mehta',
            relationship: 'Son',
            age: 8,
            dob: '2018-01-15',
            gender: 'Male',
            bloodGroup: 'B+',
            height: '4\'2" (127 cm)',
            weight: '25 kg',
            bmi: 15.5,
            bmiCategory: 'Normal',
            preExistingConditions: [],
            surgeries: [],
            currentMedications: [],
            allergies: ['Dust mites'],
            smoker: false,
            alcoholConsumption: 'None',
            tobaccoUse: false,
            familyHistory: [],
            claimHistory: [],
            lastHealthCheckup: '2025-03-05',
            healthCheckupStatus: 'Normal',
        },
        {
            name: 'Anaya Mehta',
            relationship: 'Daughter',
            age: 5,
            dob: '2021-06-03',
            gender: 'Female',
            bloodGroup: 'A+',
            height: '3\'6" (107 cm)',
            weight: '18 kg',
            bmi: 15.7,
            bmiCategory: 'Normal',
            preExistingConditions: [],
            surgeries: [],
            currentMedications: [],
            allergies: [],
            smoker: false,
            alcoholConsumption: 'None',
            tobaccoUse: false,
            familyHistory: [],
            claimHistory: [],
            lastHealthCheckup: '2025-03-05',
            healthCheckupStatus: 'Normal',
        },
    ],
    nomineeName: 'Sunita Mehta',
    nomineeRelationship: 'Spouse',
    nomineeDob: '1994-08-25',
    address: '47, Sector 18, NOIDA',
    city: 'Noida',
    state: 'Uttar Pradesh',
    pincode: '201301',
    mobile: '9876543210',
    email: 'arjun.mehta@email.com',
    // Policy period
    inceptionDate: '2025-04-01',
    expiryDate: '2026-03-31',
    // Insurer & TPA
    insurerName: 'Star Health & Allied Insurance Co. Ltd.',
    insurerCode: 'STAR',
    tpaName: 'Medi Assist Healthcare Services',
    // Health-specific
    copayPercentage: 0,
    deductible: 0,
    cumulativeBonus: 100000,
    cumulativeBonusPercentage: 10,
    waitingPeriodPED: '3 Years (ends 01-Apr-2028)',
    waitingPeriodInitial: '30 Days (completed)',
    hospitalNetworkCount: 14200,
    cashlessHospitals: 11800,
    preExistingConditions: [],
    // Agent
    agentName: 'Ramesh Kumar',
    agentCode: 'AGT-NDA-0472',
    // Renewal
    renewalDueDate: '2026-03-31',
    policyYear: 2,
    previousClaimCount: 0,
}
