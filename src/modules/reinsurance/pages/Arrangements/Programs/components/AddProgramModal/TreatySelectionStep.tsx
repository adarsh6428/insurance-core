/**
 * TreatySelectionStep - Step 2 of Add Program Modal
 * Allows user to select which treaties are applicable for the program
 */
import { useTranslation } from '@/context/LanguageContext'
import { FileText, Loader2, Check } from 'lucide-react'
import { useTreatiesForProgram, getTreatyKey } from '../../hooks'
import type { TreatySelectionStepProps } from '../../types'

export function TreatySelectionStep({
    formData,
    onUpdateField,
    errors,
}: TreatySelectionStepProps) {
    const { t } = useTranslation()
    const { treaties, isLoading, error } = useTreatiesForProgram()

    const handleToggleTreaty = (treatyKey: string) => {
        const currentSelected = formData.selectedTreatyIds
        const isSelected = currentSelected.includes(treatyKey)

        if (isSelected) {
            // Remove from selection
            onUpdateField(
                'selectedTreatyIds',
                currentSelected.filter((id) => id !== treatyKey)
            )
        } else {
            // Add to selection
            onUpdateField('selectedTreatyIds', [...currentSelected, treatyKey])
        }
    }

    const handleSelectAll = () => {
        if (formData.selectedTreatyIds.length === treaties.length) {
            // Deselect all
            onUpdateField('selectedTreatyIds', [])
        } else {
            // Select all
            onUpdateField(
                'selectedTreatyIds',
                treaties.map((t) => getTreatyKey(t))
            )
        }
    }

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                <p className="mt-3 text-sm text-slate-500">
                    {t('common.loading', 'Loading treaties...')}
                </p>
            </div>
        )
    }

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center py-12">
                <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mb-3">
                    <FileText className="w-6 h-6 text-red-500" />
                </div>
                <p className="text-sm text-red-600">{error}</p>
            </div>
        )
    }

    if (treaties.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12">
                <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-3">
                    <FileText className="w-6 h-6 text-slate-400" />
                </div>
                <p className="text-sm text-slate-500">
                    {t(
                        'reinsurance.programs.noTreatiesAvailable',
                        'No treaties available'
                    )}
                </p>
            </div>
        )
    }

    const allSelected = formData.selectedTreatyIds.length === treaties.length

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <p className="text-sm text-slate-600">
                    {t(
                        'reinsurance.programs.form.selectTreatiesHint',
                        'Select the treaties applicable for this program'
                    )}
                </p>
                <button
                    type="button"
                    onClick={handleSelectAll}
                    className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                >
                    {allSelected
                        ? t('common.deselectAll', 'Deselect All')
                        : t('common.selectAll', 'Select All')}
                </button>
            </div>

            {errors.selectedTreatyIds && (
                <p className="text-sm text-red-600">
                    {errors.selectedTreatyIds}
                </p>
            )}

            <div className="space-y-2">
                {treaties.map((treaty) => {
                    const treatyKey = getTreatyKey(treaty)
                    const isSelected =
                        formData.selectedTreatyIds.includes(treatyKey)

                    return (
                        <div
                            key={treatyKey}
                            onClick={() => handleToggleTreaty(treatyKey)}
                            className={`
                                flex items-center gap-3 p-4 border rounded-lg cursor-pointer
                                transition-all duration-200
                                ${
                                    isSelected
                                        ? 'border-blue-400 bg-blue-50 dark:bg-blue-900/20'
                                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-700'
                                }
                            `}
                        >
                            <div
                                className={`
                                    flex items-center justify-center w-5 h-5 rounded border-2
                                    transition-all duration-200
                                    ${
                                        isSelected
                                            ? 'bg-blue-500 border-blue-500'
                                            : 'border-slate-300 dark:border-slate-600'
                                    }
                                `}
                            >
                                {isSelected && (
                                    <Check className="w-3 h-3 text-white" />
                                )}
                            </div>

                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                    <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                                    <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                                        {treaty.treatyname}
                                    </span>
                                </div>
                                <p className="text-sm text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                    {treaty.treatycode}
                                </p>
                            </div>
                        </div>
                    )
                })}
            </div>

            <div className="pt-2 text-sm text-slate-500">
                {formData.selectedTreatyIds.length} of {treaties.length}{' '}
                {t(
                    'reinsurance.programs.treatiesSelected',
                    'treaties selected'
                )}
            </div>
        </div>
    )
}

export default TreatySelectionStep
