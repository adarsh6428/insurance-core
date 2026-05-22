import React from 'react'
import { RHFRadio } from '@/components/ui/form-inputs/rhf'
import { formatCurrencyByCode } from '@/constants/currency'

import { DEMO_ENDORSEMENT_POLICY } from '../../constants/endorsement.constants'

const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)
const p = DEMO_ENDORSEMENT_POLICY

const NCB_OPTIONS = [
    { value: '0', label: '0%' },
    { value: '20', label: '20%' },
    { value: '25', label: '25%' },
    { value: '35', label: '35%' },
    { value: '45', label: '45%' },
    { value: '50', label: '50%' },
]

export const NCBCorrectionForm: React.FC = () => (
    <div className="space-y-3">
        <p className="text-xs text-slate-500 dark:text-slate-400">
            Current NCB:{' '}
            <span className="font-semibold text-slate-700 dark:text-slate-300">
                {p.ncbRate}%
            </span>{' '}
            ({fmt(p.ncbDiscount)} discount on OD base {fmt(p.odBase)})
        </p>
        <RHFRadio
            name="correctedNCB"
            label="Corrected NCB Rate"
            options={NCB_OPTIONS}
            orientation="horizontal"
            required
        />
    </div>
)
