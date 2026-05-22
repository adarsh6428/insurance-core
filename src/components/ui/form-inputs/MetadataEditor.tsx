import React, { useCallback, useRef } from 'react'
import { clsx } from 'clsx'
import { Plus, Minus } from 'lucide-react'
import { Input } from '@/components/ui/form-inputs/Input'
import { IconButton, Button } from '@/components/ui/Button'
import { Tooltip } from '@/components/ui'
import { Card } from '@/components/ui/Card'
import { CountBadge } from '@/components/ui/Badge'

// ============================================================================
// Types
// ============================================================================

export interface IMetadataItem {
    key: string
    value: string
}

export interface IMetadataEditorProps {
    /** Header label — defaults to "Metadata" */
    label?: string
    /** Current items */
    items: IMetadataItem[]
    /** Change callback */
    onChange: (items: IMetadataItem[]) => void
    /** Disable all editing */
    readOnly?: boolean
    /** Placeholder for key input */
    keyPlaceholder?: string
    /** Placeholder for value input */
    valuePlaceholder?: string
}

// ============================================================================
// Single Row
// ============================================================================

interface IMetadataRowProps {
    item: IMetadataItem
    index: number
    onUpdate: (index: number, updated: IMetadataItem) => void
    onAdd: () => void
    onRemove: (index: number) => void
    canRemove: boolean
    readOnly?: boolean
    keyPlaceholder: string
    valuePlaceholder: string
}

const MetadataRow: React.FC<IMetadataRowProps> = React.memo(
    ({
        item,
        index,
        onUpdate,
        onAdd,
        onRemove,
        canRemove,
        readOnly,
        keyPlaceholder,
        valuePlaceholder,
    }) => {
        const handleKeyChange = useCallback(
            (e: React.ChangeEvent<HTMLInputElement>) => {
                onUpdate(index, { ...item, key: e.target.value })
            },
            [index, item, onUpdate]
        )

        const handleValueChange = useCallback(
            (e: React.ChangeEvent<HTMLInputElement>) => {
                onUpdate(index, { ...item, value: e.target.value })
            },
            [index, item, onUpdate]
        )

        return (
            <div
                className={clsx(
                    'flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors',
                    'bg-white dark:bg-slate-800/60',
                    'border-slate-200 dark:border-slate-700',
                    'hover:border-slate-300 dark:hover:border-slate-600'
                )}
            >
                <span className="text-[10px] font-bold text-slate-300 dark:text-slate-600 w-4 text-center flex-shrink-0">
                    {index + 1}
                </span>

                <div className="flex-1 min-w-0">
                    <Input
                        value={item.key}
                        onChange={handleKeyChange}
                        placeholder={keyPlaceholder}
                        size="sm"
                        disabled={readOnly}
                    />
                </div>

                <div className="flex-1 min-w-0">
                    <Input
                        value={item.value}
                        onChange={handleValueChange}
                        placeholder={valuePlaceholder}
                        size="sm"
                        disabled={readOnly}
                    />
                </div>

                {!readOnly && (
                    <div className="flex items-center gap-0.5 flex-shrink-0">
                        <Tooltip content="Add row">
                            <IconButton
                                variant="ghost"
                                size="xs"
                                aria-label="Add row"
                                icon={<Plus />}
                                onClick={onAdd}
                                className="!text-slate-400 hover:!text-primary-600 hover:!bg-primary-50 dark:!text-slate-500 dark:hover:!text-primary-400 dark:hover:!bg-primary-900/20"
                            />
                        </Tooltip>
                        <Tooltip
                            content={
                                canRemove
                                    ? 'Remove row'
                                    : 'At least one row required'
                            }
                        >
                            <IconButton
                                variant="ghost"
                                size="xs"
                                aria-label="Remove row"
                                icon={<Minus />}
                                onClick={() => canRemove && onRemove(index)}
                                disabled={!canRemove}
                                className={clsx(
                                    canRemove
                                        ? '!text-slate-400 hover:!text-red-500 hover:!bg-red-50 dark:!text-slate-500 dark:hover:!text-red-400 dark:hover:!bg-red-900/20'
                                        : '!text-slate-200 dark:!text-slate-700'
                                )}
                            />
                        </Tooltip>
                    </div>
                )}
            </div>
        )
    }
)

MetadataRow.displayName = 'MetadataRow'

// ============================================================================
// MetadataEditor
// ============================================================================

const DEFAULT_ROW: IMetadataItem = { key: '', value: '' }

export const MetadataEditor: React.FC<IMetadataEditorProps> = React.memo(
    ({
        label,
        items,
        onChange,
        readOnly,
        keyPlaceholder = 'Key',
        valuePlaceholder = 'Value',
    }) => {
        const rows = items.length > 0 ? items : [DEFAULT_ROW]
        const filledCount = rows.filter((r) => r.key && r.value).length

        const handleUpdate = useCallback(
            (index: number, updated: IMetadataItem) => {
                const next = [...rows]
                next[index] = updated
                onChange(next)
            },
            [rows, onChange]
        )

        const handleRemove = useCallback(
            (index: number) => {
                const next = rows.filter((_, i) => i !== index)
                onChange(next.length > 0 ? next : [{ ...DEFAULT_ROW }])
            },
            [rows, onChange]
        )

        const handleAdd = useCallback(() => {
            onChange([...rows, { ...DEFAULT_ROW }])
        }, [rows, onChange])

        if (readOnly && items.length === 0) return null

        return (
            <Card variant="bordered" padding="sm" className="!rounded-lg">
                {/* Header */}
                <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                            {label ?? 'Metadata'}
                        </span>
                        {filledCount > 0 && (
                            <CountBadge
                                count={filledCount}
                                variant="primary"
                                size="sm"
                            />
                        )}
                    </div>
                    {!readOnly && (
                        <Button
                            variant="ghost"
                            size="xs"
                            icon={<Plus />}
                            onClick={handleAdd}
                            className="!text-primary-600 dark:!text-primary-400 !text-[10px]"
                        >
                            Add
                        </Button>
                    )}
                </div>

                {/* Column labels */}
                <div className="flex items-center gap-2 px-3 mb-1">
                    <span className="w-4 flex-shrink-0" />
                    <span className="flex-1 text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                        Key
                    </span>
                    <span className="flex-1 text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                        Value
                    </span>
                    {!readOnly && <span className="w-[52px] flex-shrink-0" />}
                </div>

                {/* Rows */}
                <div className="space-y-1.5">
                    {rows.map((item, index) => (
                        <MetadataRow
                            key={`meta-${index}`}
                            item={item}
                            index={index}
                            onUpdate={handleUpdate}
                            onAdd={handleAdd}
                            onRemove={handleRemove}
                            canRemove={rows.length > 1}
                            readOnly={readOnly}
                            keyPlaceholder={keyPlaceholder}
                            valuePlaceholder={valuePlaceholder}
                        />
                    ))}
                </div>
            </Card>
        )
    }
)

MetadataEditor.displayName = 'MetadataEditor'
