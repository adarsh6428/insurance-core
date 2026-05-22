import React from 'react'
import { RHFTextInput, RHFDropdown } from '@/components/ui/form-inputs/rhf'

const REASON_OPTIONS = [
    { value: 'SPELLING_ERROR', label: 'Spelling Error' },
    { value: 'LEGAL_CHANGE', label: 'Legal Name Change' },
    { value: 'OTHER', label: 'Other' },
]

export const NameChangeForm: React.FC = () => (
    <div className="space-y-4">
        <RHFTextInput
            name="correctedName"
            label="Corrected Name"
            required
            placeholder="Enter corrected name as per ID proof"
        />
        <RHFDropdown
            name="reason"
            label="Reason for Change"
            options={REASON_OPTIONS}
            required
        />
    </div>
)
