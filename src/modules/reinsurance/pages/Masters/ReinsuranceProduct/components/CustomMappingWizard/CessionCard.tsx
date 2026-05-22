/**
 * CessionCard Component
 * Card for a single cession with conditions and date range
 */
import { ChevronDown, ChevronRight, Plus, Trash2 } from 'lucide-react'

import { DatePicker } from '@/components/ui/form-inputs/DatePicker'
import { useTranslation } from '@/context/LanguageContext'

import type {
    ICessionRule,
    ICessionCondition,
    IConditionField,
} from '../../types'

import { ConditionRow } from './ConditionRow'

interface CessionCardProps {
    cession: ICessionRule
    index: number
    conditionFields: IConditionField[]
    errors: Record<string, string>
    onUpdateCession: (updates: Partial<ICessionRule>) => void
    onDeleteCession: () => void
    onToggleExpanded: () => void
    onAddCondition: () => void
    onUpdateCondition: (
        conditionId: string,
        updates: Partial<ICessionCondition>
    ) => void
    onDeleteCondition: (conditionId: string) => void
}

export function CessionCard({
    cession,
    index,
    conditionFields,
    errors,
    onUpdateCession,
    onDeleteCession,
    onToggleExpanded,
    onAddCondition,
    onUpdateCondition,
    onDeleteCondition,
}: CessionCardProps) {
    const { t } = useTranslation()

    const hasNameError = !!errors[`cession_${index}_name`]
    const hasConditionError = !!errors[`cession_${index}_conditions`]

    return (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-900/50">
                <div className="flex items-center gap-3">
                    {/* Expand/Collapse */}
                    <button
                        onClick={onToggleExpanded}
                        className="p-1 hover:bg-gray-200 dark:hover:bg-slate-700 rounded transition-colors"
                    >
                        {cession.isExpanded ? (
                            <ChevronDown className="w-5 h-5 text-gray-500" />
                        ) : (
                            <ChevronRight className="w-5 h-5 text-gray-500" />
                        )}
                    </button>

                    {/* Index Badge */}
                    <span className="flex items-center justify-center w-7 h-7 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 text-sm font-semibold">
                        {index + 1}
                    </span>

                    {/* Editable Name */}
                    <input
                        type="text"
                        value={cession.name}
                        onChange={(e) =>
                            onUpdateCession({ name: e.target.value })
                        }
                        className={`px-2 py-1 text-sm font-medium bg-transparent border-b-2 focus:outline-none transition-colors ${
                            hasNameError
                                ? 'border-rose-500 text-rose-600'
                                : 'border-transparent hover:border-gray-300 dark:hover:border-slate-600 focus:border-primary-500'
                        }`}
                        placeholder={t(
                            'reinsurance.reinsuranceProduct.cessionName',
                            'Cession Name'
                        )}
                    />

                    {/* Condition Count Badge */}
                    <span className="px-2 py-0.5 text-xs bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-400 rounded-full">
                        {cession.conditions.length}{' '}
                        {cession.conditions.length === 1
                            ? t('reinsurance.reinsuranceProduct.rule', 'rule')
                            : t(
                                  'reinsurance.reinsuranceProduct.rules',
                                  'rules'
                              )}
                    </span>
                </div>

                {/* Delete Button */}
                <button
                    onClick={onDeleteCession}
                    className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg transition-colors"
                    title={t('common.delete', 'Delete')}
                >
                    <Trash2 className="w-4 h-4" />
                </button>
            </div>

            {/* Expanded Content */}
            {cession.isExpanded && (
                <div className="p-4 space-y-4">
                    {/* Error Message */}
                    {hasConditionError && (
                        <div className="p-3 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 rounded-lg">
                            <p className="text-sm text-rose-600 dark:text-rose-400">
                                {errors[`cession_${index}_conditions`]}
                            </p>
                        </div>
                    )}

                    {/* Conditions */}
                    <div className="space-y-2">
                        {cession.conditions.map((condition, condIdx) => (
                            <ConditionRow
                                key={condition.id}
                                condition={condition}
                                isFirst={condIdx === 0}
                                conditionFields={conditionFields}
                                onUpdate={(updates) =>
                                    onUpdateCondition(condition.id, updates)
                                }
                                onDelete={() => onDeleteCondition(condition.id)}
                                hasError={
                                    !!errors[
                                        `cession_${index}_cond_${condIdx}_field`
                                    ]
                                }
                            />
                        ))}
                    </div>

                    {/* Add Condition Button */}
                    <button
                        onClick={onAddCondition}
                        className="flex items-center gap-2 px-4 py-2 text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-lg transition-colors"
                    >
                        <Plus className="w-4 h-4" />
                        {t(
                            'reinsurance.reinsuranceProduct.addCondition',
                            'Add Condition'
                        )}
                    </button>

                    {/* Date Range */}
                    <div className="flex items-center justify-end gap-4 pt-4 border-t border-gray-200 dark:border-slate-700">
                        <div className="flex items-center gap-2">
                            <label className="text-sm text-gray-500 dark:text-gray-400">
                                {t('common.from', 'From')}:
                            </label>
                            <DatePicker
                                value={null}
                                onChange={() => {}}
                                stringValue={cession.fromDate}
                                onStringChange={(value) =>
                                    onUpdateCession({
                                        fromDate: value,
                                    })
                                }
                                placeholder={t(
                                    'common.selectDate',
                                    'Select date'
                                )}
                                size="sm"
                            />
                        </div>

                        <div className="flex items-center gap-2">
                            <label className="text-sm text-gray-500 dark:text-gray-400">
                                {t('common.to', 'To')}:
                            </label>
                            <DatePicker
                                value={null}
                                onChange={() => {}}
                                stringValue={cession.toDate}
                                onStringChange={(value) =>
                                    onUpdateCession({ toDate: value })
                                }
                                placeholder={t(
                                    'common.selectDate',
                                    'Select date'
                                )}
                                size="sm"
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default CessionCard
