import React from 'react'
import { RHFRadio } from '@/components/ui/form-inputs/rhf'

const COVER_TYPE_OPTIONS = [
    {
        value: 'PACKAGE',
        label: 'Comprehensive (Package)',
        note: 'OD + TP cover. Current policy type.',
    },
    {
        value: 'BUNDLED',
        label: 'Bundled',
        note: '1-year OD + 3-year TP. Additional premium may apply.',
    },
    {
        value: 'LIABILITY',
        label: 'Third Party Only',
        note: 'Switching to TP Only results in a refund of ~₹6,589.',
    },
    {
        value: 'SAOD',
        label: 'Standalone OD',
        note: 'OD only — requires separate TP policy.',
    },
]

export const CoverTypeChangeForm: React.FC = () => (
    <div className="space-y-4">
        <RHFRadio
            name="newCoverType"
            label="New Cover Type"
            options={COVER_TYPE_OPTIONS}
            required
        />
        <div className="space-y-2">
            {COVER_TYPE_OPTIONS.map(({ value, label, note }) => (
                <div
                    key={value}
                    className="flex gap-2 text-xs text-slate-500 dark:text-slate-400"
                >
                    <span className="font-semibold text-slate-700 dark:text-slate-300 min-w-[140px]">
                        {label}:
                    </span>
                    <span>{note}</span>
                </div>
            ))}
        </div>
    </div>
)
