import React from 'react'
import { RHFNumberInput, RHFTextarea } from '@/components/ui/form-inputs/rhf'
import { formatCurrencyByCode } from '@/constants/currency'

import { DEMO_ENDORSEMENT_POLICY } from '../../constants/endorsement.constants'

const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)
const MIN_IDV = 500000
const MAX_IDV = 900000

export const IDVRevisionForm: React.FC = () => (
    <div className="space-y-4">
        <RHFNumberInput
            name="newIDV"
            label="New IDV Amount (₹)"
            required
            min={MIN_IDV}
            max={MAX_IDV}
            integer
            placeholder="e.g. 700000"
            helperText={`Allowed: ${fmt(MIN_IDV)} – ${fmt(MAX_IDV)} | Current IDV: ${fmt(DEMO_ENDORSEMENT_POLICY.idv)}`}
        />
        <RHFTextarea
            name="reason"
            label="Reason (optional)"
            rows={2}
            placeholder="Describe why the IDV needs to be revised"
        />
    </div>
)
