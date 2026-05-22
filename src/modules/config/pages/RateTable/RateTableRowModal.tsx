import { useMemo } from 'react'
import { FormProvider, Controller, useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/form-inputs/Input'
import { Plus, Trash2, Loader2, Rows, Edit3 } from 'lucide-react'
import { useRateTableRowForm } from '../../hooks/RateTable/useRateTableRowForm'
import type { RateTableRowModalProps } from '../../types/RateTable/RateTableRowModal.types'
import type { RateTableRowFormData } from '../../schemas/rateTableRow.schema'

const getModalSize = (colCount: number): 'sm' | 'md' | 'lg' | 'xl' => {
    if (colCount <= 1) return 'sm'
    if (colCount <= 2) return 'md'
    if (colCount <= 3) return 'lg'
    return 'xl'
}

const getGridCols = (colCount: number): string => {
    if (colCount <= 1) return 'grid-cols-1'
    if (colCount <= 2) return 'grid-cols-2'
    return 'grid-cols-2 sm:grid-cols-3'
}

// Isolated inner component so Controller can access FormProvider context
function RowFormFields({
    isAddMode,
    visibleKeys,
    gridCols,
    fields,
    removeRow,
    isSaving,
    t,
}: {
    isAddMode: boolean
    visibleKeys: string[]
    gridCols: string
    fields: { id: string }[]
    removeRow: (i: number) => void
    isSaving: boolean
    t: (key: string, fallback: string, vars?: Record<string, unknown>) => string
}) {
    const { control } = useFormContext<RateTableRowFormData>()

    return (
        <div className="space-y-4">
            {fields.map((field, rowIndex) => (
                <div
                    key={field.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 overflow-hidden"
                >
                    {/* Row header */}
                    {isAddMode && fields.length > 1 ? (
                        <div className="flex items-center justify-between px-4 py-2.5 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                            <div className="flex items-center gap-2">
                                <span className="flex items-center justify-center w-5 h-5 rounded-md bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 text-[10px] font-bold">
                                    {rowIndex + 1}
                                </span>
                                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                                    {t(
                                        'config.rateTables.rowNumber',
                                        `Row ${rowIndex + 1}`,
                                        { number: rowIndex + 1 }
                                    )}
                                </span>
                            </div>
                            <Button
                                variant="ghost"
                                size="xs"
                                onClick={() => removeRow(rowIndex)}
                                icon={<Trash2 className="w-3 h-3" />}
                                className="text-slate-400! hover:text-rose-600! hover:bg-rose-50! dark:hover:text-rose-400! dark:hover:bg-rose-900/20!"
                            >
                                {t('common.remove', 'Remove')}
                            </Button>
                        </div>
                    ) : null}

                    {/* Fields grid */}
                    <div className={`grid ${gridCols} gap-3 p-4`}>
                        {visibleKeys.map((key) => (
                            <Controller
                                key={key}
                                control={control}
                                name={
                                    `rows.${rowIndex}.${key}` as `rows.${number}.${string}`
                                }
                                render={({ field: cellField }) => (
                                    <Input
                                        label={key}
                                        value={
                                            (cellField.value as string) || ''
                                        }
                                        onChange={cellField.onChange}
                                        size="sm"
                                        disabled={isSaving}
                                    />
                                )}
                            />
                        ))}
                    </div>
                </div>
            ))}
        </div>
    )
}

export default function RateTableRowModal({
    isOpen,
    onClose,
    columnKeys,
    mode,
    editingRow,
    onSave,
    isSaving,
}: RateTableRowModalProps) {
    const { t } = useTranslation()
    const { form, fields, isAddMode, addRow, removeRow, handleSave } =
        useRateTableRowForm({
            isOpen,
            columnKeys,
            mode,
            editingRow,
            onSave,
        })

    // Fields visible in the form (exclude rowid — it's kept in row data for API but not editable)
    const visibleKeys = useMemo(
        () => columnKeys.filter((k) => k.toLowerCase() !== 'rowid'),
        [columnKeys]
    )
    const modalSize = useMemo(
        () => getModalSize(visibleKeys.length),
        [visibleKeys.length]
    )
    const gridCols = useMemo(
        () => getGridCols(visibleKeys.length),
        [visibleKeys.length]
    )

    const title = isAddMode
        ? t('config.rateTables.addRows', 'Add Rows')
        : t('config.rateTables.editRow', 'Edit Row')

    const subtitle = isAddMode
        ? t(
              'config.rateTables.addRowsSubtitle',
              `Fill in the values for ${visibleKeys.length} fields`,
              { count: visibleKeys.length }
          )
        : t(
              'config.rateTables.editRowSubtitle',
              'Modify the field values below'
          )

    const HeaderIcon = isAddMode ? Rows : Edit3

    return (
        <FormProvider {...form}>
            <Modal
                isOpen={isOpen}
                onClose={onClose}
                size={modalSize}
                stickyFooter
                closable={!isSaving}
                gradientHeader={{
                    icon: <HeaderIcon className="w-5 h-5" />,
                    title,
                    subtitle,
                }}
                footer={
                    <div className="flex items-center justify-end gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={onClose}
                            disabled={isSaving}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={handleSave}
                            disabled={isSaving}
                            icon={
                                isSaving ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : undefined
                            }
                        >
                            {isSaving
                                ? t('common.saving', 'Saving...')
                                : isAddMode
                                  ? t('config.rateTables.addRows', 'Add Rows')
                                  : t('common.save', 'Save')}
                        </Button>
                    </div>
                }
            >
                <RowFormFields
                    isAddMode={isAddMode}
                    visibleKeys={visibleKeys}
                    gridCols={gridCols}
                    fields={fields}
                    removeRow={removeRow}
                    isSaving={isSaving}
                    t={t}
                />

                {/* Add another row button */}
                {isAddMode ? (
                    <div className="mt-4">
                        <Button
                            variant="outline"
                            size="sm"
                            fullWidth
                            onClick={addRow}
                            disabled={isSaving}
                            icon={<Plus className="w-4 h-4" />}
                            className="border-dashed! border-slate-300! dark:border-slate-600! text-slate-500! dark:text-slate-400! hover:border-primary-400! hover:text-primary-600! hover:bg-primary-50/50! dark:hover:border-primary-500! dark:hover:text-primary-400! dark:hover:bg-primary-900/10! py-3!"
                        >
                            {t(
                                'config.rateTables.addAnotherRow',
                                'Add Another Row'
                            )}
                        </Button>
                    </div>
                ) : null}
            </Modal>
        </FormProvider>
    )
}
