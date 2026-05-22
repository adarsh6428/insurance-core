import React from 'react'
import {
    RHFTextInput,
    RHFNumberInput,
    RHFCheckbox,
} from '@/components/ui/form-inputs/rhf'

export const CNGKitForm: React.FC = () => (
    <div className="space-y-4">
        <div className="px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-xs text-amber-700 dark:text-amber-300">
            CNG fitment adds TP liability to the policy. Additional premium
            ~₹443 (pro-rata).
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <RHFTextInput
                name="kitMake"
                label="CNG Kit Make"
                required
                placeholder="e.g. Lovato Smart"
            />
            <RHFTextInput
                name="kitSerialNo"
                label="Kit Serial No"
                required
                placeholder="Serial number from kit"
                transform={(v) => v.toUpperCase()}
            />
            <RHFNumberInput
                name="kitCapacity"
                label="Kit Capacity (kg)"
                required
                min={1}
                max={50}
                placeholder="e.g. 12"
            />
        </div>
        <RHFCheckbox
            name="installedByDealer"
            label="Kit installed at an authorised dealer / certified CNG workshop"
        />
    </div>
)
