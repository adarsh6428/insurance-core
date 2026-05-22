/**
 * endorsement.constants.ts
 * Single source of truth for endorsement type configuration, field labels,
 * demo policy data, and add-on catalog.
 *
 * Eliminates ENDORSEMENT_TYPE_LABELS duplication across EndorsementRow,
 * EndorsementInfoSection, EndorsementPreviewPanel, MotorEndorsementDetail,
 * and EndorsementTypeSelector.
 */
import {
    MapPin,
    Pencil,
    Users,
    BarChart2,
    Percent,
    Plus,
    Building2,
    Shield,
    Car,
    Zap,
    Truck,
} from 'lucide-react'
import type { ElementType } from 'react'

import type {
    MotorEndorsementType,
    MotorCoverageType,
} from '../../types/motor.types'

// ─── Type Config (icon + label + premium flag + group) ────────────────────────

export interface IEndorsementTypeConfig {
    label: string
    description: string
    Icon: ElementType
    hasPremiumImpact: boolean
    group: 'personal' | 'premium' | 'hypothecation' | 'vehicle'
    requiredDocument: { name: string; hint: string }
    successContent: {
        heading: string
        tagline: string
        nextSteps: string
    }
}

export const ENDORSEMENT_TYPE_CONFIG: Record<
    MotorEndorsementType,
    IEndorsementTypeConfig
> = {
    ADDRESS_CHANGE: {
        label: 'Address Change',
        description: 'Update policyholder registered address',
        Icon: MapPin,
        hasPremiumImpact: false,
        group: 'personal',
        requiredDocument: {
            name: 'Address Proof',
            hint: 'Aadhaar Card, Utility Bill, or Rent Agreement',
        },
        successContent: {
            heading: 'Address Change Submitted',
            tagline: 'Your registered address update is under review.',
            nextSteps:
                'Address proof document is being verified. The change will reflect in your policy within 2–3 business days.',
        },
    },
    NAME_CHANGE: {
        label: 'Name Correction',
        description: 'Correct policyholder name spelling',
        Icon: Pencil,
        hasPremiumImpact: false,
        group: 'personal',
        requiredDocument: {
            name: 'Name Change Document',
            hint: 'Marriage Certificate, Gazette Notification, or Legal Deed',
        },
        successContent: {
            heading: 'Name Correction Submitted',
            tagline: 'Policyholder name correction is pending verification.',
            nextSteps:
                'Submitted name change document is under legal review. This typically takes 3–5 business days.',
        },
    },
    NOMINEE_CHANGE: {
        label: 'Nominee Change',
        description: 'Update or change nominee details',
        Icon: Users,
        hasPremiumImpact: false,
        group: 'personal',
        requiredDocument: {
            name: 'Nominee Identity Proof',
            hint: 'PAN Card, Aadhaar Card, or Passport of nominee',
        },
        successContent: {
            heading: 'Nominee Details Updated',
            tagline: 'Nominee change request has been received.',
            nextSteps:
                'No further documentation needed. Nominee update will be processed within 1 business day.',
        },
    },
    IDV_REVISION: {
        label: 'IDV Revision',
        description: 'Revise the insured declared value',
        Icon: BarChart2,
        hasPremiumImpact: true,
        group: 'premium',
        requiredDocument: {
            name: 'Vehicle Valuation Certificate',
            hint: 'Dealer valuation certificate or invoice for accessories',
        },
        successContent: {
            heading: 'IDV Revision Requested',
            tagline: 'Revised insured declared value is pending UW approval.',
            nextSteps:
                'Underwriter is reviewing the new IDV. Any additional premium will be collected or refund issued upon approval.',
        },
    },
    NCB_CORRECTION: {
        label: 'NCB Correction',
        description: 'Correct the no-claim bonus rate',
        Icon: Percent,
        hasPremiumImpact: true,
        group: 'premium',
        requiredDocument: {
            name: 'Previous Policy Copy',
            hint: "Last year's policy document showing NCB entitlement",
        },
        successContent: {
            heading: 'NCB Correction Submitted',
            tagline: 'No-claim bonus correction is under verification.',
            nextSteps:
                'Your previous policy document is being verified. Corrected NCB will be applied within 2 business days.',
        },
    },
    ADD_ON_CHANGE: {
        label: 'Add-On Change',
        description: 'Add or remove optional covers',
        Icon: Plus,
        hasPremiumImpact: true,
        group: 'premium',
        requiredDocument: {
            name: 'Supporting Document',
            hint: 'No mandatory document required for add-on changes',
        },
        successContent: {
            heading: 'Add-On Change Submitted',
            tagline: 'Selected add-on cover changes are pending approval.',
            nextSteps:
                'Premium adjustment will be calculated and applied upon approval. Revised policy schedule will be issued.',
        },
    },
    COVER_TYPE_CHANGE: {
        label: 'Cover Type Change',
        description: 'Modify the type of coverage',
        Icon: Shield,
        hasPremiumImpact: true,
        group: 'premium',
        requiredDocument: {
            name: 'Cover Change Request Form',
            hint: 'Signed request letter from policyholder',
        },
        successContent: {
            heading: 'Cover Type Change Submitted',
            tagline: 'Coverage type revision is pending underwriter approval.',
            nextSteps:
                'This change requires underwriter sign-off and may attract a premium difference. You will be notified within 2 business days.',
        },
    },
    HYPOTHECATION_ADD: {
        label: 'Add Hypothecation',
        description: 'Add a financier to the policy',
        Icon: Building2,
        hasPremiumImpact: true,
        group: 'hypothecation',
        requiredDocument: {
            name: 'Loan Agreement',
            hint: 'Loan sanction letter and hypothecation deed',
        },
        successContent: {
            heading: 'Hypothecation Addition Submitted',
            tagline: 'New financier endorsement is being processed.',
            nextSteps:
                'Submit the original loan sanction letter to your nearest branch within 15 days of this request.',
        },
    },
    HYPOTHECATION_CHANGE: {
        label: 'Change Hypothecation',
        description: 'Update financier details',
        Icon: Building2,
        hasPremiumImpact: true,
        group: 'hypothecation',
        requiredDocument: {
            name: 'Revised Loan Agreement',
            hint: 'New loan agreement with updated financier details',
        },
        successContent: {
            heading: 'Hypothecation Change Submitted',
            tagline: 'Financier details update is under review.',
            nextSteps:
                'Submit the revised loan agreement to your nearest branch within 15 days for completion.',
        },
    },
    HYPOTHECATION_REMOVE: {
        label: 'Remove Hypothecation',
        description: 'Remove hypothecation on loan closure',
        Icon: Building2,
        hasPremiumImpact: true,
        group: 'hypothecation',
        requiredDocument: {
            name: 'NOC from Bank',
            hint: 'No-Objection Certificate issued by the financier',
        },
        successContent: {
            heading: 'Hypothecation Removal Submitted',
            tagline: 'Hypothecation removal is pending NOC verification.',
            nextSteps:
                'Original NOC from your financier is required. Submit it within 30 days to complete removal.',
        },
    },
    VEHICLE_DETAILS: {
        label: 'Vehicle Details',
        description: 'Correct vehicle registration details',
        Icon: Car,
        hasPremiumImpact: false,
        group: 'vehicle',
        requiredDocument: {
            name: 'Updated RC Copy',
            hint: 'RTO-endorsed Registration Certificate with corrected details',
        },
        successContent: {
            heading: 'Vehicle Details Update Submitted',
            tagline: 'Vehicle record correction is pending RTO verification.',
            nextSteps:
                'RTO records will be cross-verified with your submission. This typically takes 5–7 business days.',
        },
    },
    CNG_KIT_ADDITION: {
        label: 'CNG Kit Addition',
        description: 'Endorse CNG kit fitment on vehicle',
        Icon: Zap,
        hasPremiumImpact: true,
        group: 'vehicle',
        requiredDocument: {
            name: 'CNG Kit Certificate',
            hint: 'ARAI-approved CNG kit installation certificate from dealer',
        },
        successContent: {
            heading: 'CNG Kit Addition Submitted',
            tagline: 'CNG kit endorsement is pending approval.',
            nextSteps:
                'ARAI-approved installation certificate is under verification. Premium revision will be applied upon approval.',
        },
    },
    GVW_REVISION: {
        label: 'GVW Revision',
        description: 'Revise gross vehicle weight',
        Icon: Truck,
        hasPremiumImpact: true,
        group: 'vehicle',
        requiredDocument: {
            name: 'RTO Weight Certificate',
            hint: 'Form 22A or revised RC showing updated GVW from RTO',
        },
        successContent: {
            heading: 'GVW Revision Submitted',
            tagline:
                'Gross vehicle weight revision is pending RTO certification.',
            nextSteps:
                'RTO weight certificate is under verification. This typically takes 3–5 business days.',
        },
    },
}

// ─── Field Labels per Type ────────────────────────────────────────────────────
// Used by EndorsementPreviewPanel to render "New Address" not "newAddress"

export const ENDORSEMENT_FIELD_LABELS: Record<
    MotorEndorsementType,
    Record<string, string>
> = {
    ADDRESS_CHANGE: {
        newAddress: 'New Address',
        newCity: 'City',
        newState: 'State',
        newPincode: 'Pincode',
    },
    NAME_CHANGE: {
        correctedName: 'Corrected Name',
        reason: 'Reason for Change',
    },
    NOMINEE_CHANGE: {
        nomineeName: 'Nominee Name',
        relationship: 'Relationship',
        nomineeDOB: 'Date of Birth',
        sharePercentage: 'Share %',
    },
    IDV_REVISION: {
        newIDV: 'New IDV (₹)',
        reason: 'Reason',
    },
    NCB_CORRECTION: {
        correctedNCB: 'Corrected NCB %',
    },
    ADD_ON_CHANGE: {
        activeAddOns: 'Selected Add-Ons',
    },
    COVER_TYPE_CHANGE: {
        newCoverType: 'New Cover Type',
    },
    HYPOTHECATION_ADD: {
        bankName: 'Bank Name',
        branchName: 'Branch Name',
        loanAccountNo: 'Loan Account No',
        agreementDate: 'Agreement Date',
        financeCity: 'Finance City',
    },
    HYPOTHECATION_CHANGE: {
        bankName: 'Bank Name',
        branchName: 'Branch Name',
        loanAccountNo: 'Loan Account No',
        agreementDate: 'Agreement Date',
        financeCity: 'Finance City',
    },
    HYPOTHECATION_REMOVE: {
        removalReason: 'Reason for Removal',
        nocAcknowledged: 'NOC Acknowledged',
    },
    VEHICLE_DETAILS: {
        newEngineNo: 'Engine Number',
        newChassisNo: 'Chassis Number',
        changeReason: 'Reason for Change',
    },
    CNG_KIT_ADDITION: {
        kitMake: 'CNG Kit Make',
        kitCapacity: 'Kit Capacity (kg)',
        kitSerialNo: 'Kit Serial No',
        installedByDealer: 'Installed by Dealer',
    },
    GVW_REVISION: {
        newGVW: 'Revised GVW (kg)',
        gvwCertificateNo: 'GVW Certificate No',
    },
}

// ─── Demo Policy Fixture ──────────────────────────────────────────────────────
// Source of truth for the left panel (EndorsementCurrentValues)

export interface IDemoPolicyData {
    policyNumber: string
    registrationNumber: string
    policyholderName: string
    address: string
    city: string
    state: string
    pincode: string
    engineNo: string
    chassisNo: string
    idv: number
    odBasePremium: number
    tpPremium: number
    ncbRate: number
    ncbDiscount: number
    odBase: number
    totalPremium: number
    coverType: MotorCoverageType
    activeAddOns: string[]
    nomineeName: string
    nomineeRelationship: string
    nomineeDOB: string
    nomineeShare: number
    fuelType: string
    remainingMonthsFactor: number
    hypothecation: null | {
        bankName: string
        branchName: string
        loanAccountNo: string
    }
}

export const DEMO_ENDORSEMENT_POLICY: IDemoPolicyData = {
    policyNumber: 'POL000000001026',
    registrationNumber: 'KA-01-MN-4521',
    policyholderName: 'Rahul Sharma',
    address: '12/3, MG Road, Indira Nagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560038',
    engineNo: 'K12MNA1234567',
    chassisNo: 'MA3FJEB1S00123456',
    idv: 682500,
    odBasePremium: 5801,
    tpPremium: 2094,
    ncbRate: 20,
    ncbDiscount: 1450,
    odBase: 7251,
    totalPremium: 17629,
    coverType: 'PACKAGE',
    activeAddOns: ['ZERO_DEP', 'ENGINE_PROT', 'RSA'],
    nomineeName: 'Priya Sharma',
    nomineeRelationship: 'Spouse',
    nomineeDOB: '1988-03-22',
    nomineeShare: 100,
    fuelType: 'Petrol',
    remainingMonthsFactor: 0.5,
    hypothecation: null,
}

// ─── Add-On Catalog ───────────────────────────────────────────────────────────

export const ADD_ON_CATALOG: Record<
    string,
    { name: string; annualPremium: number }
> = {
    ZERO_DEP: { name: 'Zero Depreciation', annualPremium: 3200 },
    ENGINE_PROT: { name: 'Engine Protection', annualPremium: 1800 },
    RSA: { name: 'Roadside Assistance', annualPremium: 350 },
    PA_COVER: { name: 'PA Cover (Owner-Driver)', annualPremium: 750 },
    CONSUMABLES: { name: 'Consumables Cover', annualPremium: 1200 },
    KEY_REPLACEMENT: { name: 'Key Replacement', annualPremium: 800 },
    RTI: { name: 'Return to Invoice', annualPremium: 2500 },
    TYRE: { name: 'Tyre Protection', annualPremium: 1500 },
}
