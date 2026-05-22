import React from 'react'
import { clsx } from 'clsx'
import type { ITableLoadingStateProps } from './types/TableLoadingState.types'
import { TableHeader } from './TableHeader'
import { TableSkeletonRow } from './TableSkeletonRow'

// ============================================================================
// TableLoadingState
// ============================================================================

/**
 * Renders the loading skeleton state of the DraggableTable:
 * toolbar + table header + 8 skeleton rows.
 */
function TableLoadingStateComponent<T>({
    toolbar,
    columns,
    config,
    className,
    tableStyle,
    stickyHeader,
    totalColWidth,
}: ITableLoadingStateProps<T>) {
    return (
        <div>
            {toolbar}
            <div
                className={clsx(
                    'overflow-hidden rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 shadow-xs',
                    className
                )}
            >
                <table
                    className="min-w-full border-separate border-spacing-0"
                    style={tableStyle}
                >
                    <TableHeader
                        columns={columns}
                        config={config}
                        totalColWidth={totalColWidth}
                        stickyHeader={stickyHeader}
                    />
                    <tbody>
                        {Array.from({ length: 8 }).map((_, i) => (
                            <TableSkeletonRow
                                key={`sk-${i}`}
                                colCount={columns.length}
                                rowIndex={i}
                                config={config}
                            />
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

export const TableLoadingState = React.memo(
    TableLoadingStateComponent
) as typeof TableLoadingStateComponent
