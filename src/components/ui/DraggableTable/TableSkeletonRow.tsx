import React from 'react'
import { clsx } from 'clsx'
import type { TableSkeletonRowProps } from './types/TableSkeletonRow.types'

// ============================================================================
// TableSkeletonRow
// ============================================================================

/** Pre-defined set of widths cycled across skeleton cells to look more natural */
const SKELETON_WIDTHS = [60, 75, 50, 85, 70, 55, 90, 65]

/**
 * An animated loading placeholder row.
 * Shown while `loading={true}` is passed to the table.
 */
function TableSkeletonRowComponent({
    colCount,
    rowIndex,
    config,
}: TableSkeletonRowProps) {
    const cellBase =
        'bg-white dark:bg-slate-800/50 border-y-4 border-slate-100 dark:border-slate-900'
    const isFirstCol = !config.enableDragDrop

    return (
        <tr>
            {/* Drag handle placeholder */}
            {config.enableDragDrop ? (
                <td
                    className={clsx(
                        'w-10 px-2 py-3',
                        cellBase,
                        'border-l-4 rounded-l-xl'
                    )}
                >
                    <div className="w-5 h-5 rounded bg-slate-200 animate-pulse mx-auto" />
                </td>
            ) : null}

            {/* Sequence number placeholder */}
            <td
                className={clsx(
                    'w-10 px-1 py-3',
                    cellBase,
                    isFirstCol && 'border-l-4 rounded-l-xl'
                )}
            >
                <div className="w-6 h-4 rounded bg-slate-200 dark:bg-slate-700 animate-pulse mx-auto" />
            </td>

            {/* Arrow reorder placeholder */}
            {config.enableArrowReorder ? (
                <td className={clsx('w-16 px-1 py-3', cellBase)}>
                    <div className="w-5 h-8 rounded bg-slate-200 animate-pulse mx-auto" />
                </td>
            ) : null}

            {/* Expand icon placeholder (start) */}
            {config.enableExpandableRows &&
            config.expandIconPosition === 'start' ? (
                <td className={clsx('w-10 px-2 py-3', cellBase)}>
                    <div className="w-5 h-5 rounded bg-slate-200 animate-pulse mx-auto" />
                </td>
            ) : null}

            {/* Data column placeholders */}
            {Array.from({ length: colCount }).map((_, i) => {
                const isLastDataCol = i === colCount - 1
                const isLastCol =
                    isLastDataCol &&
                    !(
                        config.enableExpandableRows &&
                        config.expandIconPosition === 'end'
                    )
                return (
                    <td
                        key={`sk-${rowIndex}-${i}`}
                        className={clsx(
                            'px-4 py-3',
                            cellBase,
                            isLastCol && 'border-r-4 rounded-r-xl'
                        )}
                    >
                        <div
                            className="h-4 rounded bg-slate-200 dark:bg-slate-700 animate-pulse"
                            style={{
                                width: `${SKELETON_WIDTHS[(rowIndex + i) % SKELETON_WIDTHS.length]}%`,
                            }}
                        />
                    </td>
                )
            })}

            {/* Expand icon placeholder (end) */}
            {config.enableExpandableRows &&
            config.expandIconPosition === 'end' ? (
                <td
                    className={clsx(
                        'w-10 px-2 py-3',
                        cellBase,
                        'border-r-4 rounded-r-xl'
                    )}
                >
                    <div className="w-5 h-5 rounded bg-slate-200 animate-pulse mx-auto" />
                </td>
            ) : null}
        </tr>
    )
}

export const TableSkeletonRow = React.memo(TableSkeletonRowComponent)
