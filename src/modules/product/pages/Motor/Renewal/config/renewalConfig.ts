/**
 * Motor Renewal Wizard — Step Definitions
 */
import { MOTOR_RENEWAL_STEPS } from '../../constants/motor'
import type { IMotorWizardStep } from '../../NewBusiness/config/motorConfig'

export const motorRenewalWizardSteps: IMotorWizardStep[] = [
    {
        key: MOTOR_RENEWAL_STEPS.VEHICLE,
        label: 'Vehicle',
        description: 'Confirm vehicle details',
        stepNumber: 1,
    },
    {
        key: MOTOR_RENEWAL_STEPS.PREVIOUS_POLICY,
        label: 'Previous Policy',
        description: 'Previous policy & NCB details',
        stepNumber: 2,
    },
    {
        key: MOTOR_RENEWAL_STEPS.CUSTOMISE,
        label: 'Customise',
        description: 'Coverage & add-ons',
        stepNumber: 3,
    },
    {
        key: MOTOR_RENEWAL_STEPS.REVIEW,
        label: 'Review',
        description: 'Review your renewal quote',
        stepNumber: 4,
    },
]
