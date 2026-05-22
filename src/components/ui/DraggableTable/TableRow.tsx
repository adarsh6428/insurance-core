import React, { useMemo } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { clsx } from 'clsx'
import {
    GripVertical,
    ChevronUp,
    ChevronDown,
    ChevronRight,
} from 'lucide-react'
import { IconButton } from '../Button'
import type { TableRowProps } from './types/TableRow.types'
import { getColumnStyle } from './utils'
import { TableCell } from './TableCell'
import { SequenceInput } from './SequenceInput'

// ============================================================================
// TableRow
// ============================================================================

const CELL_BASE =
    'bg-white dark:bg-slate-900 border-y-2 border-slate-100 dark:border-slate-800'
const CELL_HOVER =
    'group-hover/row:bg-secondary-50 dark:group-hover/row:bg-slate-800/60'

/**
 * A single table row that supports drag-and-drop reordering via @dnd-kit.
 * Also renders optional arrow buttons and the sequence number / input.
 */
function TableRowComponent<T>({
    item,
    itemId,
    index,
    totalItems,
    columns,
    formulaValues,
    config,
    isReorderDisabled,
    totalColWidth,
    rowClassName,
    isExpanded = false,
    activeExpandKey,
    onToggleExpand,
    onMoveUp,
    onMoveDown,
    onMoveToPosition,
    onRowClick,
}: TableRowProps<T>) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({
        id: itemId,
        disabled: isReorderDisabled || !config.enableDragDrop,
    })

    const style: React.CSSProperties = useMemo(
        () => ({
            transform: CSS.Transform.toString(transform),
            transition,
            position: 'relative' as const,
            zIndex: isDragging ? 50 : ('auto' as const),
        }),
        [transform, transition, isDragging]
    )

    return (
        <tr
            ref={setNodeRef}
            style={style}
            onClick={onRowClick ? () => onRowClick(item) : undefined}
            className={clsx(
                'group/row transition-all duration-150',
                isDragging &&
                    'bg-primary-50/80 dark:bg-primary-900/30 shadow-xl ring-2 ring-primary-300/50 dark:ring-primary-600/50',
                onRowClick && 'cursor-pointer',
                rowClassName
            )}
        >
            {/* ── Drag-handle column ──────────────────────────────────────── */}
            {config.enableDragDrop ? (
                <td
                    className={clsx(
                        'w-10 px-2 py-1 text-center',
                        CELL_BASE,
                        'border-l-2 rounded-l-xl',
                        CELL_HOVER
                    )}
                >
                    <IconButton
                        {...attributes}
                        {...listeners}
                        variant="ghost"
                        size="xs"
                        disabled={isReorderDisabled}
                        icon={<GripVertical className="w-4 h-4" />}
                        aria-label="Drag to reorder"
                        className={clsx(
                            'w-7! h-7! rounded-md! text-slate-400!',
                            isReorderDisabled
                                ? 'cursor-not-allowed! opacity-30!'
                                : 'cursor-grab! active:cursor-grabbing! hover:bg-slate-100! dark:hover:bg-slate-700! hover:text-slate-600! dark:hover:text-slate-300!'
                        )}
                    />
                </td>
            ) : null}

            {/* ── Sequence column (editable input or plain number) ─────────── */}
            {config.enableDragDrop ||
            config.enableArrowReorder ||
            config.enableSequenceInput ? (
                config.enableSequenceInput ? (
                    <td
                        className={clsx(
                            'w-10 px-1 py-1 text-center',
                            CELL_BASE,
                            !config.enableDragDrop && 'border-l-2 rounded-l-xl',
                            CELL_HOVER
                        )}
                    >
                        <SequenceInput
                            index={index}
                            totalItems={totalItems}
                            onMoveToPosition={onMoveToPosition}
                            disabled={isReorderDisabled}
                        />
                    </td>
                ) : (
                    <td
                        className={clsx(
                            'w-10 px-1 py-2 text-center text-xs font-medium text-slate-400',
                            CELL_BASE,
                            !config.enableDragDrop && 'border-l-2 rounded-l-xl',
                            CELL_HOVER
                        )}
                    >
                        {index + 1}
                    </td>
                )
            ) : null}

            {/* ── Arrow up/down buttons ────────────────────────────────────── */}
            {config.enableArrowReorder ? (
                <td
                    className={clsx(
                        'w-16 px-1 py-1 text-center',
                        CELL_BASE,
                        CELL_HOVER
                    )}
                >
                    <div className="inline-flex flex-col gap-0.5">
                        <IconButton
                            variant="ghost"
                            size="xs"
                            icon={<ChevronUp />}
                            onClick={() => onMoveUp(index)}
                            disabled={isReorderDisabled || index === 0}
                            aria-label="Move up"
                            className="w-5! h-5! !rounded"
                        />
                        <IconButton
                            variant="ghost"
                            size="xs"
                            icon={<ChevronDown />}
                            onClick={() => onMoveDown(index)}
                            disabled={
                                isReorderDisabled || index === totalItems - 1
                            }
                            aria-label="Move down"
                            className="w-5! h-5! !rounded"
                        />
                    </div>
                </td>
            ) : null}

            {/* ── Expand icon (start position) ─────────────────────────────── */}
            {config.enableExpandableRows &&
            config.expandIconPosition === 'start' ? (
                <td
                    className={clsx(
                        'w-10 px-2 py-1 text-center',
                        CELL_BASE,
                        CELL_HOVER
                    )}
                >
                    <IconButton
                        variant="ghost"
                        size="xs"
                        icon={
                            <ChevronRight
                                className={clsx(
                                    'transition-transform duration-200',
                                    isExpanded &&
                                        activeExpandKey === '__icon__' &&
                                        'rotate-90'
                                )}
                            />
                        }
                        onClick={() => onToggleExpand?.(itemId, '__icon__')}
                        aria-label={isExpanded ? 'Collapse row' : 'Expand row'}
                        className="w-6! h-6! rounded-md!"
                    />
                </td>
            ) : null}

            {/* ── Data columns ─────────────────────────────────────────────── */}
            {columns.map((col, colIndex) => {
                const isLastDataCol = colIndex === columns.length - 1
                const isLastCol =
                    isLastDataCol &&
                    !(
                        config.enableExpandableRows &&
                        config.expandIconPosition === 'end'
                    )
                const isExpandable =
                    config.enableExpandableRows && col.expandable
                const isActiveExpand =
                    isExpandable && isExpanded && activeExpandKey === col.key
                return (
                    <td
                        key={col.key}
                        onClick={
                            isExpandable
                                ? () => onToggleExpand?.(itemId, col.key)
                                : undefined
                        }
                        className={clsx(
                            'px-4 py-3 text-sm text-slate-700 dark:text-slate-200',
                            CELL_BASE,
                            isLastCol && 'border-r-2 rounded-r-xl',
                            CELL_HOVER,
                            col.align === 'center' && 'text-center',
                            col.align === 'right' && 'text-right',
                            col.hideOnMobile && 'hidden md:table-cell',
                            isExpandable && 'cursor-pointer select-none',
                            isActiveExpand &&
                                'bg-primary-50/60 dark:bg-primary-900/20',
                            col.className
                        )}
                        style={getColumnStyle(col, totalColWidth)}
                    >
                        <TableCell
                            item={item}
                            column={col}
                            index={index}
                            computedValue={formulaValues[col.key]}
                        />
                    </td>
                )
            })}

            {/* ── Expand icon (end position) ───────────────────────────────── */}
            {config.enableExpandableRows &&
            config.expandIconPosition === 'end' ? (
                <td
                    className={clsx(
                        'w-10 px-2 py-1 text-center',
                        CELL_BASE,
                        'border-r-2 rounded-r-xl',
                        CELL_HOVER
                    )}
                >
                    <IconButton
                        variant="ghost"
                        size="xs"
                        icon={
                            <ChevronRight
                                className={clsx(
                                    'transition-transform duration-200',
                                    isExpanded &&
                                        activeExpandKey === '__icon__' &&
                                        'rotate-90'
                                )}
                            />
                        }
                        onClick={() => onToggleExpand?.(itemId, '__icon__')}
                        aria-label={isExpanded ? 'Collapse row' : 'Expand row'}
                        className="w-6! h-6! rounded-md!"
                    />
                </td>
            ) : null}
        </tr>
    )
}

export const TableRow = React.memo(
    TableRowComponent
) as typeof TableRowComponent
