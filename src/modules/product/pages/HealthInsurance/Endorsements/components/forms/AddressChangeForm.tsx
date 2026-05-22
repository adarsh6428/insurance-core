import React from 'react'
import { RHFTextInput, RHFTextarea } from '@/components/ui/form-inputs/rhf'

export const AddressChangeForm: React.FC = () => (
    <div className="space-y-4">
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">
            Enter the new registered address details.
        </p>
        <RHFTextarea name="newAddress" label="New Address" rows={2} />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <RHFTextInput name="newCity" label="City" required />
            <RHFTextInput name="newState" label="State" required />
            <RHFTextInput
                name="newPincode"
                label="Pincode"
                required
                transform={(v) => v.replace(/\D/g, '').slice(0, 6)}
            />
        </div>
    </div>
)
