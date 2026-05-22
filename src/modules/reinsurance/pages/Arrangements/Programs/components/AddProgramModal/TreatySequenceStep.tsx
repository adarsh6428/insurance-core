/**
 * TreatySequenceStep - Step 3 of Add Program Modal
 * UI component for treaty sequencing and cession configuration
 */
import { useTranslation } from '@/context/LanguageContext'
import { GripVertical, FileText, Loader2, ChevronRight } from 'lucide-react'
import { Input, Select } from '@/components/ui/form-inputs'
import { FormField } from '@/components/ui'
import { useTreatySequence, getFieldVisibility } from '../../hooks'
import type {
    TreatyCardProps,
    TreatyMappingItem,
    TreatySequenceStepProps,
} from '../../types'
import { RETENTION_TYPE_OPTIONS } from '../../types'
import { useState } from 'react'

// ============================================================================
// TREATY CARD COMPONENT
// ============================================================================

function TreatyCard({
    treaty,
    index,
    isDragging,
    onDragStart,
    onDragEnter,
    onDragEnd,
    onUpdateTreaty,
    fieldErrors = {},
}: TreatyCardProps) {
    const { t } = useTranslation()
    const visibility = getFieldVisibility(treaty.treatyTypeCode)
    const [isExpanded, setIsExpanded] = useState(false)
    const hasErrors = Object.keys(fieldErrors).length > 0

    const handleNumberChange = (
        field: keyof TreatyMappingItem,
        value: string
    ) => {
        const numValue = value === '' ? null : parseFloat(value)
        onUpdateTreaty(index, field, numValue)
    }

    const toggleExpand = (e: React.MouseEvent) => {
        e.stopPropagation()
        setIsExpanded(!isExpanded)
    }

    return (
        <div
            className={`
                bg-white dark:bg-slate-800 border rounded-lg
                transition-all duration-200
                ${isDragging ? 'opacity-50 border-blue-400 bg-blue-50 dark:bg-blue-900/20' : hasErrors ? 'border-red-400 dark:border-red-500' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 hover:shadow-xs'}
            `}
        >
            {/* Accordion Header */}
            <div
                className="flex items-center gap-3 p-3 cursor-pointer select-none"
                onClick={toggleExpand}
            >
                {/* Drag Handle - separate from click area */}
                <div
                    draggable
                    onDragStart={(e) => {
                        e.stopPropagation()
                        onDragStart(index)
                    }}
                    onDragEnter={(e) => {
                        e.stopPropagation()
                        onDragEnter(index)
                    }}
                    onDragEnd={(e) => {
                        e.stopPropagation()
                        onDragEnd()
                    }}
                    onDragOver={(e) => e.preventDefault()}
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center justify-center w-7 h-7 bg-slate-100 dark:bg-slate-700 rounded text-slate-500 dark:text-slate-400 cursor-move hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                >
                    <GripVertical className="w-4 h-4" />
                </div>

                {/* Expand/Collapse Icon */}
                <ChevronRight
                    className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}
                />

                {/* Sequence Number */}
                <div className="flex items-center justify-center w-6 h-6 bg-blue-100 dark:bg-blue-900/30 rounded-full text-blue-600 dark:text-blue-400 font-semibold text-xs">
                    {treaty.sequence}
                </div>

                {/* Treaty Info */}
                <div className="flex-1 min-w-0 flex items-center gap-3">
                    <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                    <div className="min-w-0">
                        <span className="font-medium text-sm text-slate-900 dark:text-slate-100 truncate block">
                            {treaty.treatyName}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 truncate block">
                            {treaty.treatyCode}
                        </span>
                    </div>
                </div>
            </div>

            {/* Collapsible Cession Configuration Inputs */}
            <div
                className={`
                    overflow-hidden transition-all duration-200 ease-out
                    ${isExpanded ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}
                `}
            >
                <div className="px-4 pb-4 pt-2 border-t border-slate-100 dark:border-slate-700">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {visibility.showCessionPercentage && (
                            <FormField
                                label={t(
                                    'reinsurance.programs.form.cessionPercentage',
                                    'Cession %'
                                )}
                                error={fieldErrors.cessionpercentage}
                            >
                                <Input
                                    type="number"
                                    value={treaty.cessionpercentage ?? ''}
                                    onChange={(e) =>
                                        handleNumberChange(
                                            'cessionpercentage',
                                            e.target.value
                                        )
                                    }
                                    placeholder="0.00"
                                    min={0}
                                    max={100}
                                    step={0.01}
                                />
                            </FormField>
                        )}

                        {visibility.showMaxCessionLimit && (
                            <FormField
                                label={t(
                                    'reinsurance.programs.form.maxCessionLimit',
                                    'Max Cession Limit'
                                )}
                                error={fieldErrors.maxcessionlimit}
                            >
                                <Input
                                    type="number"
                                    value={treaty.maxcessionlimit ?? ''}
                                    onChange={(e) =>
                                        handleNumberChange(
                                            'maxcessionlimit',
                                            e.target.value
                                        )
                                    }
                                    placeholder="0.00"
                                    min={0}
                                    step={0.01}
                                />
                            </FormField>
                        )}

                        {visibility.showRetentionAmount && (
                            <FormField
                                label={t(
                                    'reinsurance.programs.form.retentionAmount',
                                    'Max Cession Limit'
                                )}
                                error={fieldErrors.retentionamount}
                            >
                                <Input
                                    type="number"
                                    value={treaty.retentionamount ?? ''}
                                    onChange={(e) =>
                                        handleNumberChange(
                                            'retentionamount',
                                            e.target.value
                                        )
                                    }
                                    placeholder="0.00"
                                    min={0}
                                    step={0.01}
                                />
                            </FormField>
                        )}

                        {visibility.showRetentionType && (
                            <FormField
                                label={t(
                                    'reinsurance.programs.form.retentionType',
                                    'Retention Type'
                                )}
                                error={fieldErrors.retentiontype}
                            >
                                <Select
                                    value={treaty.retentiontype ?? ''}
                                    onChange={(value) =>
                                        onUpdateTreaty(
                                            index,
                                            'retentiontype',
                                            (value as string) || null
                                        )
                                    }
                                    options={RETENTION_TYPE_OPTIONS}
                                    placeholder={t(
                                        'common.select',
                                        'Select...'
                                    )}
                                />
                            </FormField>
                        )}

                        {visibility.showSurplusLineSize && (
                            <FormField
                                label={t(
                                    'reinsurance.programs.form.surplusLineSize',
                                    'Line Size'
                                )}
                                error={fieldErrors.surpluslinesize}
                            >
                                <Input
                                    type="number"
                                    value={treaty.surpluslinesize ?? ''}
                                    onChange={(e) =>
                                        handleNumberChange(
                                            'surpluslinesize',
                                            e.target.value
                                        )
                                    }
                                    placeholder="0.00"
                                    min={0}
                                    step={0.01}
                                />
                            </FormField>
                        )}

                        {visibility.showNoOfLines && (
                            <FormField
                                label={t(
                                    'reinsurance.programs.form.noOfLines',
                                    'No. of Lines'
                                )}
                                error={fieldErrors.nooflines}
                            >
                                <Input
                                    type="number"
                                    value={treaty.nooflines ?? ''}
                                    onChange={(e) =>
                                        handleNumberChange(
                                            'nooflines',
                                            e.target.value
                                        )
                                    }
                                    placeholder="0"
                                    min={0}
                                    step={1}
                                />
                            </FormField>
                        )}

                        {visibility.showSurplusTotalCapacity && (
                            <FormField
                                label={t(
                                    'reinsurance.programs.form.surplusTotalCapacity',
                                    'Surplus Total Capacity'
                                )}
                            >
                                <Input
                                    type="number"
                                    value={treaty.surplustotalcapacity ?? ''}
                                    onChange={() => {}}
                                    placeholder="0.00"
                                    min={0}
                                    step={0.01}
                                    disabled
                                />
                            </FormField>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function TreatySequenceStep({
    formData,
    onUpdateField,
    errors,
    treatyErrors = [],
}: TreatySequenceStepProps) {
    const { t } = useTranslation()
    const {
        dragIndex,
        isLoading,
        scrollContainerRef,
        handleDragStart,
        handleDragEnter,
        handleDragEnd,
        handleDragOver,
        handleUpdateTreaty,
    } = useTreatySequence({ formData, onUpdateField })

    // Create a map of treaty errors by treatyId for quick lookup
    const treatyErrorsMap = treatyErrors.reduce<
        Record<string, Record<string, string>>
    >((acc, error) => {
        acc[error.treatyId] = error.fields
        return acc
    }, {})

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                <p className="mt-3 text-sm text-slate-500">
                    {t('common.loading', 'Loading...')}
                </p>
            </div>
        )
    }

    if (formData.treaties.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12">
                <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center mb-3">
                    <FileText className="w-6 h-6 text-slate-400" />
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    {t(
                        'reinsurance.programs.noTreatiesSelected',
                        'No treaties selected. Please go back and select treaties.'
                    )}
                </p>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                    {t(
                        'reinsurance.programs.form.sequenceHint',
                        'Drag and drop to set the cession sequence order'
                    )}
                </p>
                <span className="text-xs text-slate-400">
                    {formData.treaties.length}{' '}
                    {t('reinsurance.programs.treaties', 'treaties')}
                </span>
            </div>

            {errors.treaties && (
                <p className="text-sm text-red-600">{errors.treaties}</p>
            )}

            <div
                ref={scrollContainerRef}
                onDragOver={handleDragOver}
                className="space-y-2 max-h-[60vh] overflow-y-auto pr-1"
            >
                {formData.treaties.map((treaty, index) => (
                    <TreatyCard
                        key={treaty.treatyId}
                        treaty={treaty}
                        index={index}
                        isDragging={dragIndex === index}
                        onDragStart={handleDragStart}
                        onDragEnter={handleDragEnter}
                        onDragEnd={handleDragEnd}
                        onUpdateTreaty={handleUpdateTreaty}
                        fieldErrors={treatyErrorsMap[treaty.treatyId]}
                    />
                ))}
            </div>
        </div>
    )
}

export default TreatySequenceStep
