import { useCallback, useMemo } from 'react'
import { Minus, Plus } from 'lucide-react'
import { useFormContext, useWatch } from 'react-hook-form'
import { IconButton } from '@/components/ui/Button'
import { DraggableTable } from '@/components/ui/DraggableTable/DraggableTable'
import type { IDraggableColumn } from '@/components/ui/DraggableTable/types'
import { RHFTextInput, RHFDropdown } from '@/components/ui/form-inputs/rhf'
import { useTranslation } from '@/context/LanguageContext'
import type { MedicalGridFormData } from '../../../../schemas/medicalGrid.schema'
import type { useCreateMedicalGrid } from '../../../../hooks/STPRules/useCreateMedicalGrid'
import type { ParamInputRow } from '@/modules/config/types'

export function ParameterCard({
    paramIndex,
    panel,
}: {
    paramIndex: 0 | 1
    panel: ReturnType<typeof useCreateMedicalGrid>
}) {
    const { t } = useTranslation()
    const { control } = useFormContext<MedicalGridFormData>()

    const fieldPrefix = paramIndex === 0 ? 'param1' : 'param2'
    const selectedKeyword = useWatch({
        control,
        name: `${fieldPrefix}.keyword`,
    })
    const selectedComparer = useWatch({
        control,
        name: `${fieldPrefix}.comparer`,
    })
    const inputFields =
        paramIndex === 0 ? panel.param1Inputs : panel.param2Inputs

    const columnLabel =
        selectedKeyword || t('config.stp.medicalGrid.keyword', 'Keyword')

    const isRange = selectedComparer === 'BET'

    // Map field array to table data — no useMemo so it stays in sync with field array
    const tableData: ParamInputRow[] = inputFields.fields.map((field, idx) => ({
        id: field.id,
        from: field.from ?? '',
        to: field.to ?? '',
        _rowIndex: idx,
    }))

    const keyExtractor = useCallback((row: ParamInputRow) => row.id, [])

    // Resolve the real field array index from the item's id
    // (DraggableTable's internal index can lag behind by one render)
    const getFieldIndex = useCallback(
        (item: ParamInputRow) =>
            inputFields.fields.findIndex((f) => f.id === item.id),
        [inputFields.fields]
    )

    // render columns with add/remove buttons
    const columns = useMemo<IDraggableColumn<ParamInputRow>[]>(() => {
        const cols: IDraggableColumn<ParamInputRow>[] = [
            {
                key: 'from',
                header: isRange
                    ? `${columnLabel} (${t('config.stp.medicalGrid.from', 'FROM')})`
                    : columnLabel,
                render: (item) => {
                    const idx = getFieldIndex(item)
                    if (idx === -1) return null
                    return (
                        <RHFTextInput
                            name={`${fieldPrefix}.inputs.${idx}.from`}
                            placeholder={t(
                                'common.enterValue',
                                'Enter value...'
                            )}
                            size="sm"
                        />
                    )
                },
            },
        ]

        // If comparer is 'BET', show 'to' column
        if (isRange) {
            cols.push({
                key: 'to',
                header: `${columnLabel} (${t('config.stp.medicalGrid.to', 'TO')})`,
                render: (item) => {
                    const idx = getFieldIndex(item)
                    if (idx === -1) return null
                    return (
                        <RHFTextInput
                            name={`${fieldPrefix}.inputs.${idx}.to`}
                            placeholder={t(
                                'common.enterValue',
                                'Enter value...'
                            )}
                            size="sm"
                        />
                    )
                },
            })
        }
        // Add action buttons column
        cols.push({
            key: '__actions__',
            header: '',
            width: '56px',
            align: 'center',
            cellType: 'actions',
            render: (item) => {
                const idx = getFieldIndex(item)
                if (idx === -1) return null
                return (
                    <div className="flex items-center justify-center gap-0.5">
                        <IconButton
                            icon={<Plus className="w-3 h-3" />}
                            variant="ghost"
                            size="xs"
                            aria-label={t('common.add', 'Add')}
                            onClick={() =>
                                panel.handleAddParamInput(paramIndex)
                            }
                            className="text-primary-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 w-6! h-6!"
                        />
                        <IconButton
                            icon={<Minus className="w-3 h-3" />}
                            variant="ghost"
                            size="xs"
                            aria-label={t('common.remove', 'Remove')}
                            onClick={() =>
                                panel.handleRemoveParamInput(paramIndex, idx)
                            }
                            className="text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 w-6! h-6!"
                        />
                    </div>
                )
            },
        })

        return cols
    }, [isRange, columnLabel, fieldPrefix, paramIndex, panel, t, getFieldIndex])

    return (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 overflow-hidden">
            {/* Header */}
            <div className="px-4 py-2.5 bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-700/60">
                <h4 className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                    {t('config.stp.medicalGrid.parameter', 'Parameter')}{' '}
                    {String(paramIndex + 1).padStart(2, '0')}
                </h4>
            </div>

            <div className="p-4 space-y-4">
                {/* Keyword + Comparer */}
                <div className="grid grid-cols-2 gap-3">
                    <RHFDropdown
                        name={`${fieldPrefix}.keyword`}
                        label={t('config.rateTables.keyword', 'Keyword')}
                        options={panel.keywordOptions}
                        placeholder={t(
                            'config.rateTables.selectKeyword',
                            'Select Keyword'
                        )}
                        required
                        size="sm"
                    />
                    <RHFDropdown
                        name={`${fieldPrefix}.comparer`}
                        label={t('config.rateTables.comparer', 'Comparer')}
                        options={panel.comparerOptions}
                        placeholder={t(
                            'config.rateTables.selectComparer',
                            'Select Comparer'
                        )}
                        required
                        size="sm"
                    />
                </div>

                {/* Parameter Input Table */}
                <DraggableTable<ParamInputRow>
                    columns={columns}
                    data={tableData}
                    keyExtractor={keyExtractor}
                    emptyMessage={t(
                        'config.stp.medicalGrid.noInputs',
                        'No inputs added'
                    )}
                />
            </div>
        </div>
    )
}
