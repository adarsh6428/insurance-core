import React from 'react'

import type { HealthEndorsementType } from '../../types/health.types'
import { HEALTH_ENDORSEMENT_TYPE_CONFIG } from '../constants/healthEndorsementCreate.constants'

interface IProps {
    selected: HealthEndorsementType | null
    onSelect: (type: HealthEndorsementType) => void
}

export const HealthEndorsementTypeSelector: React.FC<IProps> = ({
    selected,
    onSelect,
}) => {
    const financial = (
        Object.entries(HEALTH_ENDORSEMENT_TYPE_CONFIG) as [
            HealthEndorsementType,
            (typeof HEALTH_ENDORSEMENT_TYPE_CONFIG)[HealthEndorsementType],
        ][]
    ).filter(([, c]) => c.group === 'financial')

    const nonFinancial = (
        Object.entries(HEALTH_ENDORSEMENT_TYPE_CONFIG) as [
            HealthEndorsementType,
            (typeof HEALTH_ENDORSEMENT_TYPE_CONFIG)[HealthEndorsementType],
        ][]
    ).filter(([, c]) => c.group === 'non-financial')

    const renderCard = ([type, config]: [
        HealthEndorsementType,
        (typeof HEALTH_ENDORSEMENT_TYPE_CONFIG)[HealthEndorsementType],
    ]) => {
        const isSelected = selected === type
        return (
            <button
                key={type}
                type="button"
                onClick={() => onSelect(type)}
                className={`flex items-start gap-3 p-4 rounded-xl border text-left transition-all ${
                    isSelected
                        ? 'border-primary-500 ring-2 ring-primary-500 bg-primary-50 dark:bg-primary-900/20'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-primary-300 dark:hover:border-primary-600 hover:shadow-sm'
                }`}
            >
                <div
                    className={`mt-0.5 p-2 rounded-lg flex-shrink-0 ${
                        isSelected
                            ? 'bg-primary-100 dark:bg-primary-900/40 text-primary-600 dark:text-primary-400'
                            : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                    }`}
                >
                    <config.Icon className="w-4 h-4" />
                </div>
                <div>
                    <p
                        className={`text-sm font-semibold ${
                            isSelected
                                ? 'text-primary-700 dark:text-primary-300'
                                : 'text-slate-800 dark:text-slate-200'
                        }`}
                    >
                        {config.label}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {config.description}
                    </p>
                </div>
            </button>
        )
    }

    return (
        <div className="space-y-6">
            <div>
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-3">
                    Financial Endorsements
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {financial.map(renderCard)}
                </div>
            </div>
            <div>
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-3">
                    Non-Financial Endorsements
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {nonFinancial.map(renderCard)}
                </div>
            </div>
        </div>
    )
}
