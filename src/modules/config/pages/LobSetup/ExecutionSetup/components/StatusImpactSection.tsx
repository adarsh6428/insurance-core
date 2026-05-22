import React, { useMemo } from 'react'
import { MoreVertical, Save } from 'lucide-react'
import { Button, IconButton } from '@/components/ui/Button'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { useTranslation } from '@/context/LanguageContext'
import type { IStatusImpactSectionProps, IStatusImpactRow } from '../types'
import { RadioButton } from '@/components/ui/RadioButton'

// TODO: Replace with actual options from API
const TABLE_OPTIONS = [
    { value: 'table1', label: 'Table 1' },
    { value: 'table2', label: 'Table 2' },
]
const STATUS_TYPE_OPTIONS = [
    { value: 'status1', label: 'Status 1' },
    { value: 'status2', label: 'Status 2' },
]
const TO_STATUS_OPTIONS = [
    { value: 'status1', label: 'Status 1' },
    { value: 'status2', label: 'Status 2' },
]
const APPLIED_ON_OPTIONS = [
    { value: 'datapoint1', label: 'Datapoint 1' },
    { value: 'datapoint2', label: 'Datapoint 2' },
]

export const StatusImpactSection: React.FC<IStatusImpactSectionProps> = ({
    rows,
    statusImpactType,
    onStatusImpactTypeChange,
    onAddRow,
    onUpdateRow,
    onRemoveRow,
}) => {
    const { t } = useTranslation()

    const toggleOptions = useMemo(
        () => [
            {
                label: t('config.execution.custom', 'Custom'),
                value: 'custom',
            },
            {
                label: t('config.execution.standard', 'Standard'),
                value: 'standard',
            },
        ],
        [t]
    )

    const columns = useMemo<IDraggableColumn<IStatusImpactRow>[]>(
        () => [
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
                key: 'statusType',
                header: t('config.execution.statusType', 'Status Type'),
                cellType: 'select',
                options: STATUS_TYPE_OPTIONS,
                placeholder: t('common.select', 'Select'),
                onCellChange: (item, _key, value) =>
                    onUpdateRow(item.id, 'statusType', value),
            },
            {
                key: 'toStatus',
                header: t('config.execution.toStatus', 'To Status'),
                cellType: 'select',
                options: TO_STATUS_OPTIONS,
                placeholder: t('common.select', 'Select'),
                onCellChange: (item, _key, value) =>
                    onUpdateRow(item.id, 'toStatus', value),
            },
            {
                key: 'appliedOn',
                header: t('config.execution.appliedOn', 'Applied On'),
                cellType: 'select',
                options: APPLIED_ON_OPTIONS,
                placeholder: t('common.select', 'Select'),
                onCellChange: (item, _key, value) =>
                    onUpdateRow(item.id, 'appliedOn', value),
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
                    {t('config.execution.statusImpact', 'Status Impact')}
                </h3>
                <div className="flex items-center gap-3 shrink-0">
                    <Button variant="outline" size="sm" onClick={onAddRow}>
                        {t('config.execution.addRow', 'Add Row')}
                    </Button>
                    <RadioButton
                        options={toggleOptions}
                        value={statusImpactType}
                        onChange={onStatusImpactTypeChange}
                        className="[&>button]:flex-none [&>button]:px-4"
                    />
                </div>
            </div>

            <div className="mt-4">
                <DraggableTable<IStatusImpactRow>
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
