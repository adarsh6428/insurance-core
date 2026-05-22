import React from 'react'
import { RHFDropdown, RHFTextarea } from '@/components/ui/form-inputs/rhf'

const SI_OPTIONS = [
    { label: '₹1,00,000', value: '100000' },
    { label: '₹2,00,000', value: '200000' },
    { label: '₹3,00,000', value: '300000' },
    { label: '₹5,00,000', value: '500000' },
    { label: '₹7,50,000', value: '750000' },
    { label: '₹10,00,000', value: '1000000' },
    { label: '₹15,00,000', value: '1500000' },
    { label: '₹20,00,000', value: '2000000' },
    { label: '₹25,00,000', value: '2500000' },
    { label: '₹50,00,000', value: '5000000' },
    { label: '₹1,00,00,000', value: '10000000' },
]

export const SumInsuredEnhancementForm: React.FC = () => (
    <div className="space-y-4">
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">
            Select the new (higher) sum insured. Current SI: ₹10,00,000.
        </p>
        <RHFDropdown
            name="newSumInsured"
            label="New Sum Insured"
            options={SI_OPTIONS.filter((o) => Number(o.value) > 1000000)}
            required
        />
        <RHFTextarea name="reason" label="Reason for Enhancement" rows={2} />
    </div>
)

export const SumInsuredReductionForm: React.FC = () => (
    <div className="space-y-4">
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">
            Select the new (lower) sum insured. Current SI: ₹10,00,000.
        </p>
        <RHFDropdown
            name="newSumInsured"
            label="New Sum Insured"
            options={SI_OPTIONS.filter((o) => Number(o.value) < 1000000)}
            required
        />
        <RHFTextarea name="reason" label="Reason for Reduction" rows={2} />
    </div>
)
