import React from 'react'
import { RHFNumberInput, RHFTextInput } from '@/components/ui/form-inputs/rhf'

export const GVWRevisionForm: React.FC = () => (
    <div className="space-y-4">
        <div className="px-3 py-2 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 text-xs text-blue-700 dark:text-blue-300">
            Applicable for commercial vehicles. Revised GVW must match the RTO
            certificate. Premium brackets: &lt;5,000 kg (+₹472), 5,000–12,000 kg
            (+₹885), &gt;12,000 kg (+₹1,475).
        </div>
        <RHFNumberInput
            name="newGVW"
            label="Revised GVW (kg)"
            required
            min={1000}
            integer
            placeholder="e.g. 7500"
        />
        <RHFTextInput
            name="gvwCertificateNo"
            label="GVW Certificate No"
            required
            placeholder="RTO certificate number"
            transform={(v) => v.toUpperCase()}
        />
    </div>
)
