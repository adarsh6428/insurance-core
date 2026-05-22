import { clsx } from 'clsx'
import { GripVertical } from 'lucide-react'
import React, { memo } from 'react'

import { TableCell } from './TableCell'
import type { TableOverlayRowProps } from './types/TableOverlayRow.types'
import { getColumnStyle } from './utils'

// ============================================================================
// TableOverlayRow
// ============================================================================

/**
 * The floating "ghost" row rendered inside `<DragOverlay>` while the user
 * is dragging a row. Uses a flex `<div>` (not a `<table>`) to avoid the
 * positional offset that table→tbody→tr nesting introduces in a portal.
 *
 * When `colWidths` is provided (captured from the real table at drag-start),
 * each cell gets an exact pixel width so the overlay matches the source
 * table pixel-for-pixel.
 */
function TableOverlayRowComponent<T>({
    item,
    index,
    columns,
    formulaValues,
    totalColWidth,
    config,
    tableWidth,
    colWidths,
}: TableOverlayRowProps<T>) {
    const borderCls = 'border-primary-200 dark:border-primary-900'
    const cellBase = clsx('bg-white dark:bg-slate-800 border-y-2', borderCls)
    const hasExactWidths = colWidths && colWidths.length > 0
    const isFirstCol = !config.enableDragDrop

    // Track which column index we're at within colWidths
    let colIdx = 0

    /** Get the next captured width (if available) and advance the counter */
    const nextWidth = (): React.CSSProperties | undefined => {
        if (!hasExactWidths) return undefined
        const w = colWidths[colIdx++]
        return w != null
            ? { width: w, minWidth: w, maxWidth: w, flexShrink: 0 }
            : undefined
    }

    return (
        <div
            className="flex shadow-2xl rounded-xl"
            style={tableWidth ? { width: tableWidth } : undefined}
        >
            {/* Drag handle */}
            {config.enableDragDrop ? (
                <div
                    className={clsx(
                        'flex items-center justify-center px-2 py-2',
                        cellBase,
                        `border-l-2 ${borderCls} rounded-l-xl`
                    )}
                    style={nextWidth()}
                >
                    <GripVertical className="w-4 h-4 text-primary-500" />
                </div>
            ) : null}

            {/* Sequence number */}
            {config.enableDragDrop ||
            config.enableArrowReorder ||
            config.enableSequenceInput ? (
                <td
                    className={clsx(
                        'px-2 py-2 text-center text-xs font-medium text-primary-500',
                        cellBase,
                        config.enableSequenceInput ? 'w-14' : 'w-12',
                        isFirstCol
                            ? `border-l-2 ${borderCls} rounded-l-xl`
                            : null
                    )}
                >
                    {index + 1}
                </td>
            ) : null}

            {/* Arrow reorder spacer */}
            {config.enableArrowReorder ? (
                <div
                    className={clsx('px-1 py-2', cellBase)}
                    style={nextWidth()}
                />
            ) : null}

            {/* Expand icon spacer (start) */}
            {config.enableExpandableRows &&
            config.expandIconPosition === 'start' ? (
                <div
                    className={clsx('px-2 py-2', cellBase)}
                    style={nextWidth()}
                />
            ) : null}

            {/* Data columns */}
            {columns.map((col, colIndex) => {
                const isLastDataCol = colIndex === columns.length - 1
                const isLastCol =
                    isLastDataCol &&
                    !(
                        config.enableExpandableRows &&
                        config.expandIconPosition === 'end'
                    )
                const widthStyle = hasExactWidths
                    ? nextWidth()
                    : getColumnStyle(col, totalColWidth)

                return (
                    <div
                        key={col.key}
                        className={clsx(
                            'flex items-center px-4 py-3 text-sm text-slate-700 dark:text-slate-200 overflow-hidden',
                            cellBase,
                            isLastCol
                                ? `border-r-2 ${borderCls} rounded-r-xl`
                                : null,
                            col.align === 'center' ? 'justify-center' : null,
                            col.align === 'right' ? 'justify-end' : null,
                            col.className
                        )}
                        style={widthStyle}
                    >
                        <TableCell
                            item={item}
                            column={col}
                            index={index}
                            computedValue={formulaValues[col.key]}
                        />
                    </div>
                )
            })}

            {/* Expand icon spacer (end) */}
            {config.enableExpandableRows &&
            config.expandIconPosition === 'end' ? (
                <div
                    className={clsx(
                        'px-2 py-2',
                        cellBase,
                        `border-r-2 ${borderCls} rounded-r-xl`
                    )}
                    style={nextWidth()}
                />
            ) : null}
        </div>
    )
}

export const TableOverlayRow = memo(
    TableOverlayRowComponent
) as typeof TableOverlayRowComponent
