import { clsx } from 'clsx'
import { ArrowUp, ArrowDown, ArrowUpDown } from 'lucide-react'
import React from 'react'

import type { TableHeaderProps } from './types/TableHeader.types'
import { getColumnStyle } from './utils'

// ============================================================================
// TableHeader
// ============================================================================

/**
 * Renders the `<thead>` for the DraggableTable.
 * Conditionally shows drag-handle, sequence, and arrow-reorder header cells
 * based on the table config — keeping column alignment consistent with rows.
 * Supports column sort indicators when `enableSort` is on.
 */
function TableHeaderComponent<T>({
    columns,
    config,
    totalColWidth,
    stickyHeader = false,
    sortState,
    onSort,
}: TableHeaderProps<T>) {
    return (
        <thead className={clsx(stickyHeader && 'sticky top-0 z-10')}>
            <tr
                className={clsx(
                    'border-b-4 border-slate-100 dark:border-slate-700',
                    'bg-linear-to-b from-slate-50 to-slate-100/80 dark:from-slate-800 dark:to-slate-800/80',
                    stickyHeader && 'shadow-xs'
                )}
            >
                {config.enableDragDrop ? (
                    <th className="w-10 px-2 py-2" />
                ) : null}
                {config.enableDragDrop ||
                config.enableArrowReorder ||
                config.enableSequenceInput ? (
                    <th className="w-10 px-1 py-2 text-[13px] font-semibold text-slate-600 dark:text-slate-400">
                        Sequence
                    </th>
                ) : null}
                {config.enableArrowReorder ? (
                    <th className="w-16 px-1 py-2" />
                ) : null}
                {config.enableExpandableRows &&
                config.expandIconPosition === 'start' ? (
                    <th className="w-10 px-2 py-2" />
                ) : null}
                {columns.map((col) => {
                    const isSortable = config.enableSort && col.sortable
                    const isActiveSort = sortState?.columnKey === col.key

                    return (
                        <th
                            key={col.key}
                            className={clsx(
                                'px-4 py-4 text-left text-[13px] font-semibold text-slate-600 dark:text-slate-400',
                                col.align === 'center' && 'text-center',
                                col.align === 'right' && 'text-right',
                                col.hideOnMobile && 'hidden md:table-cell',
                                isSortable &&
                                    'cursor-pointer select-none hover:text-slate-900 dark:hover:text-slate-200 transition-colors'
                            )}
                            style={getColumnStyle(col, totalColWidth)}
                            onClick={
                                isSortable ? () => onSort?.(col.key) : undefined
                            }
                        >
                            <span
                                className={clsx(
                                    'inline-flex items-center gap-1',
                                    col.align === 'right' && 'flex-row-reverse'
                                )}
                            >
                                {col.header}
                                {isSortable ? (
                                    isActiveSort ? (
                                        sortState.direction === 'asc' ? (
                                            <ArrowUp className="w-3.5 h-3.5 text-primary-500" />
                                        ) : (
                                            <ArrowDown className="w-3.5 h-3.5 text-primary-500" />
                                        )
                                    ) : (
                                        <ArrowUpDown className="w-3.5 h-3.5 opacity-30" />
                                    )
                                ) : null}
                            </span>
                        </th>
                    )
                })}
                {config.enableExpandableRows &&
                config.expandIconPosition === 'end' ? (
                    <th className="w-10 px-2 py-2" />
                ) : null}
            </tr>
        </thead>
    )
}

export const TableHeader = React.memo(
    TableHeaderComponent
) as typeof TableHeaderComponent
