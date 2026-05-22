import React, { useMemo } from 'react'
import { MoreVertical, Save } from 'lucide-react'
import { Button, IconButton } from '@/components/ui/Button'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { useTranslation } from '@/context/LanguageContext'
import type {
    ILockApplicabilitySectionProps,
    ILockApplicabilityRow,
} from '../types'
import { RadioButton } from '@/components/ui/RadioButton'

// TODO: Replace with actual options from API
const TYPE_OPTIONS = [
    { value: 'Permanent', label: 'Permanent' },
    { value: 'Temporary', label: 'Temporary' },
]
const TABLE_OPTIONS = [
    { value: 'table1', label: 'Table 1' },
    { value: 'table2', label: 'Table 2' },
]
const COLUMN_OPTIONS = [
    { value: 'column1', label: 'Column 1' },
    { value: 'column2', label: 'Column 2' },
]

export const LockApplicabilitySection: React.FC<
    ILockApplicabilitySectionProps
> = ({
    rows,
    lockApplicabilityType,
    onLockApplicabilityTypeChange,
    onAddRow,
    onUpdateRow,
    onRemoveRow,
}) => {
    const { t } = useTranslation()

    const toggleOptions = useMemo(
        () => [
            {
                label: t('config.execution.notApplicable', 'Not Applicable'),
                value: 'not-applicable',
            },
            {
                label: t('config.execution.applicable', 'Applicable'),
                value: 'applicable',
            },
        ],
        [t]
    )

    const columns = useMemo<IDraggableColumn<ILockApplicabilityRow>[]>(
        () => [
            {
                key: 'type',
                header: t('config.execution.type', 'Type'),
                cellType: 'select',
                options: TYPE_OPTIONS,
                placeholder: t('common.select', 'Select'),
                onCellChange: (item, _key, value) =>
                    onUpdateRow(item.id, 'type', value),
            },
            {
                key: 'table',
                header: t('config.execution.table', 'Table'),
                cellType: 'select',
                options: TABLE_OPTIONS,
                placeholder: t('common.select', 'Select'),
                onCellChange: (item, _key, value) =>
                    onUpdateRow(item.id, 'table', value),
            },
            {
                key: 'column',
                header: t('config.execution.column', 'Column'),
                cellType: 'select',
                options: COLUMN_OPTIONS,
                placeholder: t('common.select', 'Select'),
                onCellChange: (item, _key, value) =>
                    onUpdateRow(item.id, 'column', value),
            },
            {
                key: 'actions',
                header: '',
                width: '50px',
                render: (item) => (
                    <IconButton
                        icon={
                            item.isNew ? (
                                <Save className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                            ) : (
                                <MoreVertical className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                            )
                        }
                        variant="ghost"
                        size="sm"
                        aria-label={item.isNew ? 'Save row' : 'Row actions'}
                        onClick={() =>
                            item.isNew ? undefined : onRemoveRow(item.id)
                        }
                    />
                ),
            },
        ],
        [t, onUpdateRow, onRemoveRow]
    )

    return (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4">
            <div className="flex items-center gap-4">
                <h3 className="flex-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                    {t(
                        'config.execution.lockApplicability',
                        'Lock Applicability'
                    )}
                </h3>
                <div className="flex items-center gap-3 shrink-0">
                    <Button variant="outline" size="sm" onClick={onAddRow}>
                        {t('config.execution.addRow', 'Add Row')}
                    </Button>
                    <RadioButton
                        options={toggleOptions}
                        value={lockApplicabilityType}
                        onChange={onLockApplicabilityTypeChange}
                        className="[&>button]:flex-none [&>button]:px-4"
                    />
                </div>
            </div>

            <div className="mt-4">
                <DraggableTable<ILockApplicabilityRow>
                    columns={columns}
                    data={rows}
                    keyExtractor={(row) => row.id}
                    config={{
                        enableDragDrop: false,
                        enablePagination: false,
                        enableSearch: false,
                    }}
                    className="border-none shadow-none"
                />
            </div>
        </div>
    )
}
