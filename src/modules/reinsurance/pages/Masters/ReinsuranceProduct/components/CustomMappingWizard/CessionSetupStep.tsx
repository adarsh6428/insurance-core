/**
 * CessionSetupStep Component
 * Step 1: Define cession eligibility rules
 */
import { Info, Plus } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'

import type {
    ICessionRule,
    ICessionCondition,
    IConditionField,
} from '../../types'

import { CessionCard } from './CessionCard'

interface CessionSetupStepProps {
    cessionRules: ICessionRule[]
    conditionFields: IConditionField[]
    errors: Record<string, string>
    onAddCession: () => void
    onUpdateCession: (cessionId: string, updates: Partial<ICessionRule>) => void
    onDeleteCession: (cessionId: string) => void
    onToggleCessionExpanded: (cessionId: string) => void
    onAddCondition: (cessionId: string) => void
    onUpdateCondition: (
        cessionId: string,
        conditionId: string,
        updates: Partial<ICessionCondition>
    ) => void
    onDeleteCondition: (cessionId: string, conditionId: string) => void
}

export function CessionSetupStep({
    cessionRules,
    conditionFields,
    errors,
    onAddCession,
    onUpdateCession,
    onDeleteCession,
    onToggleCessionExpanded,
    onAddCondition,
    onUpdateCondition,
    onDeleteCondition,
}: CessionSetupStepProps) {
    const { t } = useTranslation()

    return (
        <div className="space-y-6">
            {/* General Error */}
            {errors.cessions && (
                <div className="p-3 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 rounded-lg">
                    <p className="text-sm text-rose-600 dark:text-rose-400">
                        {errors.cessions}
                    </p>
                </div>
            )}

            {/* Cession Cards */}
            <div className="space-y-4">
                {cessionRules.map((cession, index) => (
                    <CessionCard
                        key={cession.id}
                        cession={cession}
                        index={index}
                        conditionFields={conditionFields}
                        errors={errors}
                        onUpdateCession={(updates) =>
                            onUpdateCession(cession.id, updates)
                        }
                        onDeleteCession={() => onDeleteCession(cession.id)}
                        onToggleExpanded={() =>
                            onToggleCessionExpanded(cession.id)
                        }
                        onAddCondition={() => onAddCondition(cession.id)}
                        onUpdateCondition={(conditionId, updates) =>
                            onUpdateCondition(cession.id, conditionId, updates)
                        }
                        onDeleteCondition={(conditionId) =>
                            onDeleteCondition(cession.id, conditionId)
                        }
                    />
                ))}
            </div>

            {/* Add Cession Button */}
            <button
                onClick={onAddCession}
                className="w-full flex items-center justify-center gap-2 px-4 py-4 border-2 border-dashed border-gray-300 dark:border-slate-600 hover:border-primary-400 dark:hover:border-primary-500 text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 rounded-xl transition-colors"
            >
                <Plus className="w-5 h-5" />
                <span className="font-medium">
                    {t(
                        'reinsurance.reinsuranceProduct.addCession',
                        'Add Another Cession'
                    )}
                </span>
            </button>
        </div>
    )
}

export default CessionSetupStep
