import React from 'react'
import { RHFTextarea, RHFTextInput } from '@/components/ui/form-inputs/rhf'

export const AddressChangeForm: React.FC = () => (
    <div className="space-y-4">
        <RHFTextarea
            name="newAddress"
            label="New Address"
            rows={3}
            required
            placeholder="Full street address"
        />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <RHFTextInput
                name="newCity"
                label="City"
                required
                placeholder="City"
            />
            <RHFTextInput
                name="newState"
                label="State"
                required
                placeholder="State"
            />
            <RHFTextInput
                name="newPincode"
                label="Pincode"
                required
                placeholder="6-digit pincode"
                transform={(v) => v.replace(/\D/g, '').slice(0, 6)}
            />
        </div>
    </div>
)
