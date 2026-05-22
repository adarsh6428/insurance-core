import React from 'react'
import {
    RHFTextInput,
    RHFDropdown,
    RHFDateInput,
    RHFNumberInput,
    RHFCheckbox,
} from '@/components/ui/form-inputs/rhf'

const RELATIONSHIP_OPTIONS = [
    { label: 'Spouse', value: 'Spouse' },
    { label: 'Son', value: 'Son' },
    { label: 'Daughter', value: 'Daughter' },
    { label: 'Father', value: 'Father' },
    { label: 'Mother', value: 'Mother' },
    { label: 'Brother', value: 'Brother' },
    { label: 'Sister', value: 'Sister' },
    { label: 'Other', value: 'Other' },
]

export const NomineeChangeForm: React.FC = () => (
    <div className="space-y-4">
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">
            Current nominee: Sunita Mehta (Spouse). Enter new nominee details.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <RHFTextInput name="nomineeName" label="Nominee Name" required />
            <RHFDropdown
                name="nomineeRelationship"
                label="Relationship"
                options={RELATIONSHIP_OPTIONS}
                required
            />
            <RHFDateInput
                name="nomineeDob"
                label="Date of Birth"
                storeAsString
                required
            />
            <RHFNumberInput
                name="sharePercentage"
                label="Share Percentage (%)"
                required
            />
        </div>
        <RHFCheckbox
            name="isMinor"
            label="Nominee is a minor (below 18 years)"
        />
        <RHFTextInput
            name="appointeeName"
            label="Appointee Name (if nominee is minor)"
        />
    </div>
)
