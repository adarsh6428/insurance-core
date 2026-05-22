import { Minus, Plus } from 'lucide-react'

import { IconButton } from '@/components/ui/Button'
import { Input } from '@/components/ui/form-inputs/Input'
import { Select } from '@/components/ui/form-inputs/Select'
import { useTranslation } from '@/context/LanguageContext'

import type { useCreateMedicalGrid } from '../../../../hooks/STPRules/useCreateMedicalGrid'

export function MedicalsSection({
    panel,
}: {
    panel: ReturnType<typeof useCreateMedicalGrid>
}) {
    const { t } = useTranslation()

    return (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 overflow-hidden">
            {/* Header */}
            <div className="px-4 py-2.5 bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-700/60">
                <h4 className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                    {t('config.stp.medicalGrid.medicals', 'Medicals')}
                </h4>
            </div>

            <div className="p-4 space-y-3">
                {panel?.medicalRows?.map((row) => (
                    <div
                        key={row.id}
                        className="grid grid-cols-[1fr_1fr_56px] gap-3 items-center"
                    >
                        <Input
                            value={row.value}
                            onChange={(e) =>
                                panel.handleMedicalRowChange(
                                    row.id,
                                    'value',
                                    e.target.value
                                )
                            }
                            placeholder={t(
                                'common.enterValue',
                                'Enter value...'
                            )}
                            size="sm"
                        />
                        <Select
                            value={row.selectedValues}
                            onChange={(v) =>
                                panel.handleMedicalRowChange(
                                    row.id,
                                    'selectedValues',
                                    v as unknown as string[]
                                )
                            }
                            options={panel.medicalSelectOptions}
                            placeholder={t(
                                'common.selectValue',
                                'Select Value'
                            )}
                            size="sm"
                            searchable
                            multiSelect
                        />
                        <div className="flex items-center justify-center gap-0.5">
                            <IconButton
                                icon={<Plus className="w-3 h-3" />}
                                variant="ghost"
                                size="xs"
                                aria-label={t('common.add', 'Add')}
                                onClick={panel.handleAddMedicalRow}
                                className="text-primary-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 w-6! h-6!"
                            />
                            <IconButton
                                icon={<Minus className="w-3 h-3" />}
                                variant="ghost"
                                size="xs"
                                aria-label={t('common.remove', 'Remove')}
                                onClick={() =>
                                    panel.handleRemoveMedicalRow(row.id)
                                }
                                className="text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 w-6! h-6!"
                            />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}
