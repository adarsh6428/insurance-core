/**
 * RateTableSection
 * Dynamic rate table grid whose columns are derived from variant dependency items.
 * Uses DraggableTable for consistent styling. Shown after dependencies are saved.
 */

import { useMemo } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/form-inputs/Input'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { useTranslation } from '@/context/LanguageContext'
import type { RateTableRowFormItem } from '../schemas/docConfigEditor.schema'
import type { IRateTableSectionProps } from '../types'
import { RATE_TABLE_CONFIG } from '../constants'

// ============================================================================
// Component
// ============================================================================

export function RateTableSection({
    columns,
    rows,
    onAddRow,
    onRemoveRow,
    onUpdateCell,
}: IRateTableSectionProps) {
    const { t } = useTranslation()

    // ─── Build DraggableTable columns from dynamic rate table columns
    const tableColumns: IDraggableColumn<RateTableRowFormItem>[] = useMemo(
        () => [
            {
                key: '_index',
                header: '#',
                width: '40px',
                render: (_item, index) => (
                    <span className="text-xs text-slate-400">
                        {(index ?? 0) + 1}
                    </span>
                ),
            },
            ...columns.map(
                (col): IDraggableColumn<RateTableRowFormItem> => ({
                    key: col.key,
                    header: `${col.label} *`,
                    minWidth: '160px',
                    render: (item) => (
                        <Input
                            value={item.values[col.key] || ''}
                            onChange={(e) =>
                                onUpdateCell(item.id, col.key, e.target.value)
                            }
                            size="sm"
                            placeholder={col.label}
                        />
                    ),
                })
            ),
            {
                key: '_actions',
                header: '',
                width: '40px',
                render: (item) => (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onRemoveRow(item.id)}
                        title={t('common.remove', 'Remove')}
                    >
                        <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                    </Button>
                ),
            },
        ],
        [columns, onUpdateCell, onRemoveRow, t]
    )

    if (columns.length === 0) return null

    return (
        <div className="space-y-4">
            {/* Section Header */}
            <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {t('config.docConfig.rateTable', 'Rate Table')}
                </h4>
                <Button variant="outline" size="sm" onClick={onAddRow}>
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    {t('config.docConfig.addRow', 'Add Row')}
                </Button>
            </div>

            {/* Table */}
            {rows.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-4 text-center">
                    {t(
                        'config.docConfig.noRateTableRows',
                        'No rows added. Click "Add Row" to start.'
                    )}
                </p>
            ) : (
                <DraggableTable<RateTableRowFormItem>
                    columns={tableColumns}
                    data={rows}
                    keyExtractor={(row) => row.id}
                    config={RATE_TABLE_CONFIG}
                    className="text-sm"
                />
            )}
        </div>
    )
}
