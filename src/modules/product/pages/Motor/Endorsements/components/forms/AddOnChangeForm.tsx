import React from 'react'
import {
    useController,
    useFormContext,
    type FieldValues,
} from 'react-hook-form'
import { Check } from 'lucide-react'

import { formatCurrencyByCode } from '@/constants/currency'

import {
    ADD_ON_CATALOG,
    DEMO_ENDORSEMENT_POLICY,
} from '../../constants/endorsement.constants'

const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)
const REMAINING_FACTOR = DEMO_ENDORSEMENT_POLICY.remainingMonthsFactor

// useController is used directly here because no RHFMultiToggle wrapper exists
// and building one for this single use case would be over-engineering.
// This is the only legitimate direct useController usage in the endorsement forms.
export const AddOnChangeForm: React.FC = () => {
    const { control } = useFormContext<FieldValues>()
    const {
        field,
        fieldState: { error },
    } = useController({
        name: 'activeAddOns',
        control,
    })

    const selectedAddOns = Array.isArray(field.value)
        ? (field.value as string[])
        : []

    const handleToggle = (code: string) => {
        const next = selectedAddOns.includes(code)
            ? selectedAddOns.filter((c) => c !== code)
            : [...selectedAddOns, code]
        field.onChange(next)
    }

    return (
        <div className="space-y-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
                Select add-ons to activate. Pro-rata amounts shown for ~6 months
                remaining.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {Object.entries(ADD_ON_CATALOG).map(
                    ([code, { name, annualPremium }]) => {
                        const isSelected = selectedAddOns.includes(code)
                        const proRata = Math.round(
                            annualPremium * REMAINING_FACTOR * 1.18
                        )
                        return (
                            <button
                                key={code}
                                type="button"
                                onClick={() => handleToggle(code)}
                                className={`
                                flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border text-left transition-all text-sm
                                ${
                                    isSelected
                                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300'
                                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-primary-300'
                                }
                            `}
                            >
                                <div className="flex items-center gap-2 min-w-0">
                                    <div
                                        className={`
                                    w-4 h-4 rounded flex items-center justify-center flex-shrink-0 border
                                    ${
                                        isSelected
                                            ? 'bg-primary-500 border-primary-500'
                                            : 'border-slate-300 dark:border-slate-600'
                                    }
                                `}
                                    >
                                        {isSelected && (
                                            <Check className="w-2.5 h-2.5 text-white" />
                                        )}
                                    </div>
                                    <span className="truncate font-medium">
                                        {name}
                                    </span>
                                </div>
                                <div className="text-right flex-shrink-0 text-xs">
                                    <div className="text-slate-400">
                                        {fmt(annualPremium)}/yr
                                    </div>
                                    <div
                                        className={
                                            isSelected
                                                ? 'text-primary-600 dark:text-primary-400 font-semibold'
                                                : 'text-slate-500'
                                        }
                                    >
                                        +{fmt(proRata)}
                                    </div>
                                </div>
                            </button>
                        )
                    }
                )}
            </div>
            {error && (
                <p className="text-xs text-red-500 dark:text-red-400">
                    {error.message}
                </p>
            )}
        </div>
    )
}
