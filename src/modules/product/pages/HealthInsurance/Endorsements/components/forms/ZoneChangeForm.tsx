import React from 'react'
import { RHFDropdown, RHFTextInput } from '@/components/ui/form-inputs/rhf'

const ZONE_OPTIONS = [
    {
        label: 'Zone A — Metro (Mumbai, Delhi, Bengaluru, Chennai, Hyderabad, Kolkata, Pune)',
        value: 'Zone A',
    },
    { label: 'Zone B — Tier 2 cities', value: 'Zone B' },
    { label: 'Zone C — Rest of India', value: 'Zone C' },
]

export const ZoneChangeForm: React.FC = () => (
    <div className="space-y-4">
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">
            Current zone: Zone A. Select the new zone based on your residential
            city.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <RHFDropdown
                name="newZone"
                label="New Zone"
                options={ZONE_OPTIONS}
                required
            />
            <RHFTextInput name="newCity" label="New City" required />
        </div>
        <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-xs text-blue-700 dark:text-blue-400">
            Zone A (metros) has higher premium than Zone B/C due to higher
            hospital costs. Zone change requires address proof.
        </div>
    </div>
)
