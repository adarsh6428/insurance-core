import React from 'react'

import type { MotorEndorsementType } from '../../types/motor.types'
import { ENDORSEMENT_TYPE_CONFIG } from '../constants/endorsement.constants'

interface IEndorsementTypeSelectorProps {
    selected: MotorEndorsementType | null
    onSelect: (type: MotorEndorsementType) => void
}

export const EndorsementTypeSelector: React.FC<
    IEndorsementTypeSelectorProps
> = ({ selected, onSelect }) => {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {(
                Object.entries(ENDORSEMENT_TYPE_CONFIG) as [
                    MotorEndorsementType,
                    (typeof ENDORSEMENT_TYPE_CONFIG)[MotorEndorsementType],
                ][]
            ).map(([type, { label, description, Icon }]) => {
                const isSelected = selected === type
                return (
                    <button
                        key={type}
                        type="button"
                        onClick={() => onSelect(type)}
                        className={`
                                flex items-start gap-3 p-4 rounded-xl border text-left transition-all
                                ${
                                    isSelected
                                        ? 'border-primary-500 ring-2 ring-primary-500 bg-primary-50 dark:bg-primary-900/20'
                                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-primary-300 dark:hover:border-primary-600 hover:shadow-sm'
                                }
                            `}
                    >
                        <div
                            className={`mt-0.5 p-2 rounded-lg flex-shrink-0 ${
                                isSelected
                                    ? 'bg-primary-100 dark:bg-primary-900/40 text-primary-600 dark:text-primary-400'
                                    : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                            }`}
                        >
                            <Icon className="w-4 h-4" />
                        </div>
                        <div>
                            <p
                                className={`text-sm font-semibold ${
                                    isSelected
                                        ? 'text-primary-700 dark:text-primary-300'
                                        : 'text-slate-800 dark:text-slate-200'
                                }`}
                            >
                                {label}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {description}
                            </p>
                        </div>
                    </button>
                )
            })}
        </div>
    )
}
