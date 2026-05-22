/**
 * Motor Wizard — Step Definitions + Package Presets
 */
import { MOTOR_WIZARD_STEPS, MOTOR_CUSTOMER_STEPS } from '../../constants/motor'
import type { MotorPackageId } from '../../types/motor.types'

// ─── Package Presets ──────────────────────────────────────────────────────────

export const MOTOR_PACKAGE_PRESETS: Record<
    MotorPackageId,
    {
        id: MotorPackageId
        label: string
        tagline: string
        ncbRate: number
        idvMultiplier: number
        addOnCodes: string[]
        highlighted: boolean
        badge: string | null
        highlights: string[]
    }
> = {
    BASIC: {
        id: 'BASIC',
        label: 'Basic',
        tagline: 'Essential protection',
        ncbRate: 0,
        idvMultiplier: 0.85,
        addOnCodes: [],
        highlighted: false,
        badge: null,
        highlights: [
            'Third Party Liability',
            'Personal Accident Cover',
            'Own Damage Cover',
        ],
    },
    RECOMMENDED: {
        id: 'RECOMMENDED',
        label: 'Recommended',
        tagline: 'Best value for most drivers',
        ncbRate: 20,
        idvMultiplier: 1.0,
        addOnCodes: ['ZERODEP'],
        highlighted: true,
        badge: 'Most Popular',
        highlights: [
            'Comprehensive Cover',
            'Zero Depreciation',
            '20% NCB Applied',
        ],
    },
    PREMIUM: {
        id: 'PREMIUM',
        label: 'Premium',
        tagline: 'Maximum protection',
        ncbRate: 20,
        idvMultiplier: 1.1,
        addOnCodes: ['ZERODEP', 'ENGINEPROTECT', 'ROADSIDE'],
        highlighted: false,
        badge: null,
        highlights: [
            'Comprehensive Cover',
            'Zero Dep + Engine Protect',
            'Roadside Assistance',
        ],
    },
}

export interface IMotorWizardStep {
    key: string
    label: string
    description: string
    stepNumber: number
}

export const motorAgentWizardSteps: IMotorWizardStep[] = [
    {
        key: MOTOR_WIZARD_STEPS.VEHICLE,
        label: 'Vehicle Details',
        description: 'Segment, coverage type & vehicle info',
        stepNumber: 1,
    },
    {
        key: MOTOR_WIZARD_STEPS.CUSTOMISE,
        label: 'Choose Plan',
        description: 'Pick a package or customise',
        stepNumber: 2,
    },
    {
        key: MOTOR_WIZARD_STEPS.REVIEW,
        label: 'Review',
        description: 'Review your quote',
        stepNumber: 3,
    },
]

export const motorCustomerWizardSteps: IMotorWizardStep[] = [
    {
        key: MOTOR_CUSTOMER_STEPS.VEHICLE,
        label: 'Your Vehicle',
        description: 'Enter registration number',
        stepNumber: 1,
    },
    {
        key: MOTOR_CUSTOMER_STEPS.CUSTOMISE,
        label: 'Customise',
        description: 'Tailor your coverage',
        stepNumber: 2,
    },
    {
        key: MOTOR_CUSTOMER_STEPS.YOUR_DETAILS,
        label: 'Your Details',
        description: 'Basic information',
        stepNumber: 3,
    },
    {
        key: MOTOR_CUSTOMER_STEPS.PAY_AND_GET,
        label: 'Pay & Get Policy',
        description: 'Payment & instant issuance',
        stepNumber: 4,
    },
]
