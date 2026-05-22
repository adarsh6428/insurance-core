import React from 'react'
import { Calendar } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { EndorsementTypeSelector } from './EndorsementTypeSelector'
import type { GHIEndorsementType } from '../../types/ghiEndorsement.types'

interface IEndorsementStepTypeProps {
    selectedType: GHIEndorsementType | null
    effectiveDate: string
    onSelectType: (type: GHIEndorsementType) => void
    onSetDate: (date: string) => void
}

export const EndorsementStepType: React.FC<IEndorsementStepTypeProps> = ({
    selectedType,
    effectiveDate,
    onSelectType,
    onSetDate,
}) => {
    const { t } = useTranslation()

    return (
        <div className="space-y-6">
            <EndorsementTypeSelector
                selectedType={selectedType}
                onSelect={onSelectType}
            />

            <div className="max-w-sm">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    <Calendar className="w-4 h-4 inline-block mr-1.5 -mt-0.5" />
                    {t('endorsement.effectiveDate', 'Effective Date')}
                </label>
                <input
                    type="date"
                    value={effectiveDate}
                    onChange={(e) => onSetDate(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm py-2 px-3 text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {t(
                        'endorsement.effectiveDateHint',
                        'Date from which the endorsement takes effect'
                    )}
                </p>
            </div>
        </div>
    )
}
