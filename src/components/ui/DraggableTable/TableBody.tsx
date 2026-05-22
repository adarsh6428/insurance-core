import React from 'react'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import type { ITableBodyProps } from './types/TableBody.types'
import { TableRow } from './TableRow'

// ============================================================================
// TableBody
// ============================================================================

/** Stable empty object used when a row has no formula columns (avoids re-renders) */
const EMPTY_FORMULA_VALUES: Record<string, unknown> = {}

/**
 * Renders the `<tbody>` for the DraggableTable, including:
 * - SortableContext wrapper for drag-and-drop
 * - Row iteration with global-index calculation
 * - Expanded row content below each row
 */
function TableBodyComponent<T>({
    paginatedItems,
    displayItems,
    columns,
    keyExtractor,
    config,
    itemIds,
    currentPage,
    pageSize,
    isReorderDisabled,
    totalColWidth,
    rowClassName,
    formulaValuesMap,
    expandedMap,
    totalColSpan,
    onToggleExpand,
    renderExpandedRow,
    moveUp,
    moveDown,
    moveToPosition,
    onRowClick,
}: ITableBodyProps<T>) {
    return (
        <tbody>
            <SortableContext
                items={itemIds}
                strategy={verticalListSortingStrategy}
            >
                {paginatedItems.map((item, index) => {
                    const id = keyExtractor(item)
                    // When paginated, the global index must account for page offset
                    const globalIndex = config.enablePagination
                        ? (currentPage - 1) * pageSize + index
                        : index
                    const expandedColumnKey = expandedMap.get(id)
                    const isRowExpanded = expandedColumnKey != null
                    return (
                        <React.Fragment key={id}>
                            <TableRow<T>
                                item={item}
                                itemId={id}
                                index={globalIndex}
                                totalItems={displayItems.length}
                                columns={columns}
                                formulaValues={
                                    formulaValuesMap.get(id) ??
                                    EMPTY_FORMULA_VALUES
                                }
                                config={config}
                                isReorderDisabled={isReorderDisabled}
                                totalColWidth={totalColWidth}
                                rowClassName={rowClassName?.(item)}
                                isExpanded={isRowExpanded}
                                activeExpandKey={expandedColumnKey}
                                onToggleExpand={
                                    config.enableExpandableRows
                                        ? onToggleExpand
                                        : undefined
                                }
                                onMoveUp={moveUp}
                                onMoveDown={moveDown}
                                onMoveToPosition={moveToPosition}
                                onRowClick={onRowClick}
                            />
                            {config.enableExpandableRows &&
                            isRowExpanded &&
                            renderExpandedRow ? (
                                <tr>
                                    <td
                                        colSpan={totalColSpan}
                                        className="bg-slate-50/80 dark:bg-slate-800/60 border-y border-slate-200/60 dark:border-slate-700/60 px-4 py-3"
                                    >
                                        {renderExpandedRow(
                                            item,
                                            globalIndex,
                                            expandedColumnKey
                                        )}
                                    </td>
                                </tr>
                            ) : null}
                        </React.Fragment>
                    )
                })}
            </SortableContext>
        </tbody>
    )
}

export const TableBody = React.memo(
    TableBodyComponent
) as typeof TableBodyComponent
