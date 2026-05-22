/**
 * MappingSummarySection - Display mapped references for the receipt
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Link2, Hash, AlertCircle } from 'lucide-react'
import { FormSection } from '@/components/ui'
import { formatCurrency } from '@/constants/currency'
import type { SelectedMappingEntry } from '@/types/receipt.types'

interface MappingSummarySectionProps {
    mappings: SelectedMappingEntry[]
    isEditable?: boolean
    onEditMapping?: () => void
}

export const MappingSummarySection: React.FC<MappingSummarySectionProps> = ({
    mappings,
    isEditable = true,
    onEditMapping,
}) => {
    const { t } = useTranslation()

    return (
        <FormSection
            icon={<Link2 />}
            title={t('receipts.mappingSummary', 'Mapping Summary')}
            subtitle={
                isEditable
                    ? t(
                          'receipts.mappingSummaryDesc',
                          'Confirmed allocations for this receipt'
                      )
                    : t(
                          'receipts.mappingSummaryReadonly',
                          'Allocations for this receipt'
                      )
            }
            theme="primary"
            action={
                isEditable && onEditMapping ? (
                    <button
                        type="button"
                        onClick={onEditMapping}
                        className="text-xs font-semibold text-primary-600 hover:text-primary-700 transition-colors"
                    >
                        {t('common.edit', 'Edit Mapping')}
                    </button>
                ) : undefined
            }
        >
            {mappings.length > 0 ? (
                <div className="space-y-3">
                    {mappings.map((mapping, idx) => (
                        <div
                            key={idx}
                            className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700"
                        >
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-white dark:bg-slate-700 flex items-center justify-center shadow-xs">
                                    <Hash className="w-4 h-4 text-slate-400" />
                                </div>
                                <div>
                                    <p className="text-sm font-semibold font-body text-slate-900 dark:text-white">
                                        {typeof mapping.referenceid === 'string'
                                            ? mapping.referenceid
                                            : Object.values(
                                                  mapping.referenceid
                                              )[0]}
                                    </p>
                                    <p className="text-2xs text-slate-500 uppercase font-semibold font-body tracking-wider">
                                        {mapping.purpose}
                                    </p>
                                </div>
                            </div>
                            <div className="text-right">
                                <p className="text-sm font-bold font-body text-primary-600 dark:text-primary-400 tabular-nums">
                                    {formatCurrency(mapping.amount)}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center py-6 text-center bg-slate-50 dark:bg-slate-800/50 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700">
                    <div className="w-10 h-10 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-2">
                        <AlertCircle className="w-5 h-5 text-slate-400" />
                    </div>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                        {t(
                            'receipts.noMappingSelected',
                            'Proceeding without any mapping'
                        )}
                    </p>
                </div>
            )}
        </FormSection>
    )
}

export default MappingSummarySection
