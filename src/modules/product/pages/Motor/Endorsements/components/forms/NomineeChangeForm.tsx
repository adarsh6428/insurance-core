import React from 'react'
import {
    RHFTextInput,
    RHFDropdown,
    RHFDateInput,
    RHFNumberInput,
} from '@/components/ui/form-inputs/rhf'

const RELATIONSHIP_OPTIONS = [
    { value: 'SPOUSE', label: 'Spouse' },
    { value: 'PARENT', label: 'Parent' },
    { value: 'CHILD', label: 'Child' },
    { value: 'SIBLING', label: 'Sibling' },
    { value: 'OTHER', label: 'Other' },
]

export const NomineeChangeForm: React.FC = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <RHFTextInput
            name="nomineeName"
            label="Nominee Name"
            required
            placeholder="Full name"
        />
        <RHFDropdown
            name="relationship"
            label="Relationship"
            options={RELATIONSHIP_OPTIONS}
            required
        />
        <RHFDateInput
            name="nomineeDOB"
            label="Date of Birth"
            storeAsString
            required
        />
        <RHFNumberInput
            name="sharePercentage"
            label="Share %"
            required
            min={1}
            max={100}
            integer
            placeholder="100"
        />
    </div>
)
