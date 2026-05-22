import React from 'react'
import { RHFTextInput, RHFDropdown } from '@/components/ui/form-inputs/rhf'

const REASON_OPTIONS = [
    { label: 'Spelling error in original policy', value: 'SPELLING_ERROR' },
    { label: 'Name change after marriage', value: 'MARRIAGE' },
    {
        label: 'Legal name change (Gazette notification)',
        value: 'LEGAL_CHANGE',
    },
    { label: 'Other', value: 'OTHER' },
]

export const NameCorrectionForm: React.FC = () => (
    <div className="space-y-4">
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">
            Current name: Arjun Mehta. Enter the corrected name.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <RHFTextInput
                name="correctedName"
                label="Corrected Full Name"
                required
            />
            <RHFDropdown
                name="reason"
                label="Reason for Correction"
                options={REASON_OPTIONS}
                required
            />
        </div>
    </div>
)
