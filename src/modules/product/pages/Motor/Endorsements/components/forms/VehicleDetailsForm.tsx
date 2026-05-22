import React from 'react'
import { RHFTextInput, RHFDropdown } from '@/components/ui/form-inputs/rhf'
import { DEMO_ENDORSEMENT_POLICY } from '../../constants/endorsement.constants'

const CHANGE_REASON_OPTIONS = [
    { value: 'CORRECTION', label: 'Correction (data entry error)' },
    { value: 'REPLACEMENT', label: 'Replacement (engine/chassis replaced)' },
]

export const VehicleDetailsForm: React.FC = () => (
    <div className="space-y-4">
        <RHFTextInput
            name="newEngineNo"
            label="Engine Number"
            required
            placeholder="e.g. K12MNA1234567"
            helperText={`Current: ${DEMO_ENDORSEMENT_POLICY.engineNo}`}
            transform={(v) => v.toUpperCase()}
        />
        <RHFTextInput
            name="newChassisNo"
            label="Chassis Number"
            required
            placeholder="e.g. MA3FJEB1S00123456"
            helperText={`Current: ${DEMO_ENDORSEMENT_POLICY.chassisNo}`}
            transform={(v) => v.toUpperCase()}
        />
        <RHFDropdown
            name="changeReason"
            label="Reason for Change"
            options={CHANGE_REASON_OPTIONS}
            required
        />
    </div>
)
