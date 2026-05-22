/**
 * EditableConfigTable - Column-driven inline-editable table
 * Uses shared Table component with per-row edit/save/discard actions
 */

import { useState, useCallback, useMemo, useRef } from 'react'
import { Plus, X, Save, Pencil, Trash2 } from 'lucide-react'
import { clsx } from 'clsx'
import { Button, IconButton } from '@/components/ui/Button'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { Input } from '@/components/ui/form-inputs/Input'
import { Textarea } from '@/components/ui/form-inputs/Textarea'
import { Select } from '@/components/ui/form-inputs/Select'
import type { SelectValue } from '@/components/ui/form-inputs/Select'
import { useTranslation } from '@/context/LanguageContext'
import type {
    EditableColumn,
    EditableConfigTableProps,
} from '../../../types/apiConfig/apiConfig.types'

// ============ Types ============

type RowData = Record<string, string>

// ============ Component ============

export function EditableConfigTable({
    columns,
    rows,
    onFieldChange,
    onAddRow,
    onDeleteRow,
    onSaveRow,
    onDiscardRow,
    stickyHeader = false,
    hideAddButton = false,
}: EditableConfigTableProps) {
    const { t } = useTranslation()
    const [editingIds, setEditingIds] = useState<Set<string>>(new Set())

    const startEditing = useCallback((id: string) => {
        setEditingIds((prev) => new Set(prev).add(id))
    }, [])

    const stopEditing = useCallback((id: string) => {
        setEditingIds((prev) => {
            const next = new Set(prev)
            next.delete(id)
            return next
        })
    }, [])

    const handleDiscard = useCallback(
        (id: string) => {
            stopEditing(id)
            onDiscardRow?.(id)
        },
        [stopEditing, onDiscardRow]
    )

    const handleSave = useCallback(
        async (id: string) => {
            await onSaveRow?.(id)
            stopEditing(id)
        },
        [stopEditing, onSaveRow]
    )

    const tableEndRef = useRef<HTMLDivElement>(null)

    const handleAdd = useCallback(() => {
        const newId = onAddRow()
        setEditingIds((prev) => new Set(prev).add(newId))
        // Auto-scroll to the new row at the bottom
        requestAnimationFrame(() => {
            tableEndRef.current?.scrollIntoView({ behavior: 'smooth' })
        })
    }, [onAddRow])

    const hasEditingRow = editingIds.size > 0

    // Pre-compute row index lookup to avoid O(n) findIndex in render
    const rowIndexMap = useMemo(() => {
        const map = new Map<string, number>()
        rows.forEach((r, i) => map.set(r.id, i))
        return map
    }, [rows])

    const tableColumns = useMemo(
        (): IDraggableColumn<RowData>[] => [
            {
                key: '_index',
                header: '#',
                width: '40px',
                align: 'center',
                render: (item) => (
                    <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                        {(rowIndexMap.get(item.id) ?? 0) + 1}
                    </span>
                ),
            },
            ...columns.map(
                (col): IDraggableColumn<RowData> => ({
                    key: col.key,
                    header: col.header,
                    width: col.minWidth,
                    render: (item) =>
                        renderCell(
                            col,
                            item,
                            onFieldChange,
                            !editingIds.has(item.id)
                        ),
                })
            ),
            {
                key: '_actions',
                header: t('common.actions', 'Actions'),
                width: '112px',
                align: 'center',
                render: (item) => {
                    const isEditing = editingIds.has(item.id)
                    const isDisabledByOther = hasEditingRow && !isEditing

                    if (isEditing) {
                        return (
                            <div className="flex items-center justify-center gap-1">
                                <IconButton
                                    icon={<X className="w-4 h-4" />}
                                    size="sm"
                                    variant="ghost"
                                    className="text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                                    aria-label={t('common.discard', 'Discard')}
                                    onClick={() => handleDiscard(item.id)}
                                />
                                {onSaveRow ? (
                                    <IconButton
                                        icon={<Save className="w-4 h-4" />}
                                        size="sm"
                                        variant="ghost"
                                        className="text-primary-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20"
                                        aria-label={t('common.save', 'Save')}
                                        onClick={() => handleSave(item.id)}
                                    />
                                ) : null}
                            </div>
                        )
                    }

                    return (
                        <div className="flex items-center justify-center gap-1">
                            <IconButton
                                icon={<Pencil className="w-3.5 h-3.5" />}
                                size="sm"
                                variant="ghost"
                                className="text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20"
                                aria-label={t('common.edit', 'Edit')}
                                disabled={isDisabledByOther}
                                onClick={() => startEditing(item.id)}
                            />
                            <IconButton
                                icon={<Trash2 className="w-3.5 h-3.5" />}
                                size="sm"
                                variant="ghost"
                                className="text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                                aria-label={t('common.delete', 'Delete')}
                                disabled={isDisabledByOther}
                                onClick={() => onDeleteRow(item.id)}
                            />
                        </div>
                    )
                },
            },
        ],
        [
            columns,
            rowIndexMap,
            editingIds,
            hasEditingRow,
            onFieldChange,
            onDeleteRow,
            onSaveRow,
            handleDiscard,
            handleSave,
            startEditing,
            t,
        ]
    )

    return (
        <div className="w-full">
            {hideAddButton ? null : (
                <div className="flex justify-end mb-1">
                    <Button
                        variant="ghost"
                        size="sm"
                        icon={<Plus className="w-4 h-4" />}
                        onClick={handleAdd}
                        disabled={hasEditingRow}
                        className={clsx(
                            'border border-dashed border-slate-200 dark:border-slate-700 rounded-lg',
                            hasEditingRow
                                ? 'text-slate-300 dark:text-slate-600'
                                : 'text-slate-400 dark:text-slate-500 hover:text-primary-600 hover:bg-primary-50/50 dark:hover:text-primary-400 dark:hover:bg-primary-900/10'
                        )}
                    >
                        {t('common.addNew', 'Add Item')}
                    </Button>
                </div>
            )}
            <div className="overflow-hidden [&_table]:table-fixed [&_table]:w-full [&_table]:min-w-0">
                <DraggableTable<RowData>
                    columns={tableColumns}
                    data={rows}
                    keyExtractor={(item) => item.id}
                    emptyMessage={t('common.noData', 'No data available')}
                    stickyHeader={stickyHeader}
                    config={{
                        enableDragDrop: false,
                        enableArrowReorder: false,
                        enableSequenceInput: false,
                    }}
                />
                <div ref={tableEndRef} />
            </div>
        </div>
    )
}

// ============ Helpers ============

function renderCell(
    col: EditableColumn,
    row: RowData,
    onFieldChange: (id: string, field: string, value: string) => void,
    disabled: boolean
) {
    const value = row[col.key] || ''

    // Read-only mode — show plain text
    if (disabled) {
        let displayValue = value
        if (col.type === 'select' && col.options && value) {
            if (col.multiSelect) {
                const vals = value.split(',')
                displayValue = vals
                    .map(
                        (v: string) =>
                            col.options?.find((o) => o.value === v.trim())
                                ?.label || v.trim()
                    )
                    .join(', ')
            } else {
                displayValue =
                    col.options.find((o) => o.value === value)?.label || value
            }
        }

        // Textarea — show as read-only Textarea component
        if (col.type === 'textarea') {
            return (
                <Textarea
                    size="sm"
                    value={displayValue}
                    readOnly
                    rows={3}
                    placeholder={col.placeholder}
                />
            )
        }

        return (
            <Input
                size="sm"
                value={displayValue}
                readOnly
                placeholder={col.placeholder}
            />
        )
    }

    switch (col.type) {
        case 'select':
            return (
                <Select
                    size="sm"
                    value={
                        col.multiSelect
                            ? value
                                ? value.split(',')
                                : []
                            : value
                    }
                    onChange={(val: SelectValue | SelectValue[]) =>
                        onFieldChange(
                            row.id,
                            col.key,
                            Array.isArray(val) ? val.join(',') : String(val)
                        )
                    }
                    options={col.options || []}
                    placeholder={col.placeholder}
                    multiSelect={col.multiSelect}
                    searchable={col.searchable}
                />
            )
        case 'textarea':
            return (
                <Textarea
                    size="sm"
                    value={value}
                    onChange={(e) =>
                        onFieldChange(row.id, col.key, e.target.value)
                    }
                    placeholder={col.placeholder}
                    rows={2}
                />
            )
        default:
            return (
                <Input
                    size="sm"
                    value={value}
                    onChange={(e) =>
                        onFieldChange(row.id, col.key, e.target.value)
                    }
                    placeholder={col.placeholder}
                />
            )
    }
}
