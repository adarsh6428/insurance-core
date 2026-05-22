import {
    useMemo,
    useCallback,
    memo,
    type Dispatch,
    type SetStateAction,
} from 'react'
import { Trash2 } from 'lucide-react'
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { clsx } from 'clsx'

import { useIsMobile } from '@/hooks/useIsMobile'

import { MobileDraggableTable } from './MobileDraggableTable'
import { useDraggableTableActions } from './useDraggableTableActions'
import { TableBody } from './TableBody'
import { TableEmptyState } from './TableEmptyState'
import { TableHeader } from './TableHeader'
import { TableLoadingState } from './TableLoadingState'
import { TablePagination } from './TablePagination'
import { TableToolbar } from './TableToolbar'
import type { IDraggableColumn, IDraggableTableProps } from './types/index'
import { DEFAULT_CONFIG, PAGINATION_TYPE_DEFAULTS } from './types/index'
import { useDraggableTable } from './useDraggableTable'
import { useTableComputations } from './useTableComputations'

// ============================================================================
// DraggableTable
// ============================================================================

/**
 * A feature-rich, drag-and-drop sortable table.
 *
 * Key features:
 * - Drag-and-drop row reordering (via @dnd-kit)
 * - Arrow-button and sequence-input reordering
 * - Search / filter
 * - Pagination (arrow, page, arrowpage, formatted)
 * - Upload / Download / Save toolbar actions
 * - Column formula computation
 * - Cell types: text, chip, input, select, formatted number/currency
 * - Loading skeleton
 * - Empty state
 * - Controlled and uncontrolled data modes
 */
function DraggableTableInner<T>({
    columns,
    data,
    defaultData,
    keyExtractor,
    onReorder,
    config: configProp,
    searchTerm,
    onSearchChange,
    searchPlaceholder,
    searchKeys,
    onUpload,
    uploadAccept,
    onDownload,
    onSave,
    isDirty: isDirtyProp,
    loading = false,
    emptyMessage,
    emptyIcon,
    className,
    rowClassName,
    stickyHeader = false,
    disabled = false,
    toolbarExtra,
    pagination: paginationProp,
    renderExpandedRow,
    mobileConfig,
    showTableHeader = true,
    onAddRow,
    onDeleteRow,
    onDataChange,
    downloadFileName,
    onRowClick,
}: IDraggableTableProps<T>) {
    // Merge caller's config with defaults
    const config = useMemo(
        () => ({ ...DEFAULT_CONFIG, ...configProp }),
        [configProp]
    )

    // Build effective columns BEFORE useDraggableTable (needed for search/sort)

    // If no explicit searchKeys, default to all column keys when search is on
    const effectiveSearchKeys = useMemo(
        () =>
            searchKeys ??
            (config.enableSearch
                ? columns.map((col) => col.key as keyof T)
                : undefined),
        [searchKeys, config.enableSearch, columns]
    )

    // Build a function that extracts extra searchable text from columns that
    // define `getSearchValue` or `formula`. This lets the search match what
    // users actually see (formatted dates, computed values, etc.).
    const getExtraSearchValues = useMemo(() => {
        const extractors = columns.filter(
            (col) => col.getSearchValue || col.formula
        )
        if (extractors.length === 0) return undefined
        return (item: T, allItems: T[]) => {
            const values: string[] = []
            for (const col of extractors) {
                if (col.getSearchValue) {
                    const v = col.getSearchValue(item)
                    if (v != null) values.push(v)
                } else if (col.formula) {
                    const v = col.formula(item, allItems)
                    if (v != null) values.push(String(v))
                }
            }
            return values
        }
    }, [columns])

    // All state & handlers live in the hook
    const {
        displayItems,
        paginatedItems,
        isSearchActive,
        isDirty,
        handleSave,
        moveUp,
        moveDown,
        moveToPosition,
        searchValue,
        handleSearchChange,
        currentPage,
        totalPages,
        pageSize,
        handlePageChange,
        handlePageSizeChange,
        itemIds,
        handleDragStart,
        handleDragEnd,
        handleDragCancel,
        setInternalData,
    } = useDraggableTable({
        data,
        defaultData,
        keyExtractor,
        onReorder,
        onSave,
        isDirty: isDirtyProp,
        searchTerm,
        onSearchChange,
        searchKeys: effectiveSearchKeys,
        columns,
        enablePagination: config.enablePagination,
        enableSort: config.enableSort,
        pagination: paginationProp,
        getExtraSearchValues,
    })

    // ── Internal actions (works directly with table's internal state) ────
    const internalActions = useDraggableTableActions(
        columns as unknown as { key: string }[],
        setInternalData as unknown as Dispatch<
            SetStateAction<Record<string, string>[]>
        >,
        onDataChange as unknown as
            | ((newData: Record<string, string>[]) => void)
            | undefined,
        downloadFileName
    )

    // functions to download/upload data, add/delete rows
    const effectiveOnAddRow = useMemo(
        () =>
            onAddRow ??
            (config.enableAddRow ? internalActions.addRow : undefined),
        [onAddRow, config.enableAddRow, internalActions.addRow]
    )
    const effectiveOnDeleteRow = useMemo(
        () =>
            onDeleteRow ??
            (config.enableDeleteRow
                ? (internalActions.removeRow as (item: T) => void)
                : undefined),
        [onDeleteRow, config.enableDeleteRow, internalActions.removeRow]
    )
    const effectiveOnDownload = useMemo(
        () =>
            onDownload ??
            (config.enableDownload ? internalActions.download : undefined),
        [onDownload, config.enableDownload, internalActions.download]
    )
    const effectiveOnUpload = useMemo(
        () =>
            onUpload ??
            (config.enableUpload ? internalActions.upload : undefined),
        [onUpload, config.enableUpload, internalActions.upload]
    )

    // Auto-wire onCellChange for input/select columns when config flags are on
    const columnsWithCellChange = useMemo(() => {
        if (
            !config.enableAddRow &&
            !config.enableDeleteRow &&
            !config.enableUpload &&
            !config.enableDownload
        )
            return columns
        return columns.map((col) => {
            if (
                (col.cellType === 'input' || col.cellType === 'select') &&
                !col.onCellChange
            ) {
                return {
                    ...col,
                    onCellChange:
                        internalActions.handleCellChange as unknown as typeof col.onCellChange,
                }
            }
            return col
        })
    }, [
        columns,
        config.enableAddRow,
        config.enableDeleteRow,
        config.enableUpload,
        config.enableDownload,
        internalActions.handleCellChange,
    ])

    // Auto-append delete column when enableDeleteRow config flag is true
    const effectiveColumns = useMemo(() => {
        if (!config.enableDeleteRow || !effectiveOnDeleteRow)
            return columnsWithCellChange
        const deleteCol: IDraggableColumn<T> = {
            key: '__delete__',
            header: '',
            width: '50px',
            align: 'center',
            cellType: 'actions',
            render: (item) => (
                <button
                    type="button"
                    onClick={() => effectiveOnDeleteRow(item)}
                    className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20 text-slate-400 hover:text-red-500 transition-colors"
                >
                    <Trash2 className="w-3.5 h-3.5" />
                </button>
            ),
        }
        return [...columnsWithCellChange, deleteCol]
    }, [columnsWithCellChange, effectiveOnDeleteRow, config.enableDeleteRow])

    // Reorder is blocked when explicitly disabled or when search is active (order becomes meaningless)
    const isReorderDisabled = disabled || isSearchActive

    // ── Mobile detection (opt-in via mobileConfig prop) ────────────────────
    // Hook is always called (rules of hooks) but only used when mobileConfig exists.
    const isMobile = useIsMobile(mobileConfig?.breakpoint ?? 768)
    const showMobile = isMobile && !!mobileConfig

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    )

    // Derived computations: expanded state, col spans, formula values, col widths
    const {
        expandedMap,
        handleToggleExpand,
        clearExpanded,
        totalColSpan,
        formulaValuesMap,
        totalColWidth,
        hasColWidths,
    } = useTableComputations({
        columns: effectiveColumns,
        config,
        displayItems,
        keyExtractor,
    })

    // Collapse expanded rows when drag starts — extra <tr> elements break verticalListSortingStrategy
    const wrappedHandleDragStart = useCallback(
        (event: Parameters<typeof handleDragStart>[0]) => {
            if (config.enableExpandableRows && expandedMap.size > 0) {
                clearExpanded()
            }
            handleDragStart(event)
        },
        [
            handleDragStart,
            config.enableExpandableRows,
            expandedMap.size,
            clearExpanded,
        ]
    )

    // ── Shared toolbar (shown in all states) ────────────────────────────────
    const effectiveUploadAccept = uploadAccept || '.xlsx,.xls'
    const toolbar = useMemo(
        () => (
            <TableToolbar
                config={config}
                searchValue={searchValue}
                onSearchChange={handleSearchChange}
                searchPlaceholder={searchPlaceholder}
                onUpload={effectiveOnUpload}
                uploadAccept={effectiveUploadAccept}
                onDownload={effectiveOnDownload}
                isDirty={isDirty}
                onSave={handleSave}
                toolbarExtra={toolbarExtra}
                onAddRow={effectiveOnAddRow}
            />
        ),
        [
            config,
            searchValue,
            handleSearchChange,
            searchPlaceholder,
            effectiveOnUpload,
            effectiveUploadAccept,
            effectiveOnDownload,
            isDirty,
            handleSave,
            toolbarExtra,
            effectiveOnAddRow,
        ]
    )

    // Shared table style
    const tableStyle = hasColWidths
        ? { tableLayout: 'fixed' as const }
        : undefined

    // ── Mobile card view (opt-in) ──────────────────────────────────────────
    if (showMobile) {
        return (
            <div>
                {toolbar}
                <MobileDraggableTable<T>
                    items={displayItems}
                    paginatedItems={paginatedItems}
                    columns={effectiveColumns}
                    keyExtractor={keyExtractor}
                    config={config}
                    mobileConfig={mobileConfig!}
                    loading={loading}
                    emptyMessage={emptyMessage}
                    emptyIcon={emptyIcon}
                    disabled={disabled}
                    moveUp={moveUp}
                    moveDown={moveDown}
                    isSearchActive={isSearchActive}
                    paginationProp={paginationProp}
                    currentPage={currentPage}
                    totalPages={totalPages}
                    pageSize={pageSize}
                    onPageChange={handlePageChange}
                    onPageSizeChange={handlePageSizeChange}
                    renderExpandedRow={renderExpandedRow}
                />
            </div>
        )
    }

    // ── Render ─────────────────────────────────────────────────────────────
    // Toolbar is always rendered at the same DOM position so the search
    // input never unmounts (prevents focus loss when switching states).
    return (
        <div>
            {toolbar}

            {loading ? (
                <TableLoadingState<T>
                    columns={effectiveColumns}
                    config={config}
                    className={className}
                    tableStyle={tableStyle}
                    stickyHeader={stickyHeader}
                    totalColWidth={totalColWidth}
                />
            ) : displayItems.length === 0 ? (
                <TableEmptyState
                    className={className}
                    emptyMessage={emptyMessage}
                    emptyIcon={emptyIcon}
                />
            ) : (
                <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragStart={wrappedHandleDragStart}
                    onDragEnd={handleDragEnd}
                    onDragCancel={handleDragCancel}
                >
                    <div
                        className={clsx(
                            'overflow-hidden rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 shadow-xs',
                            className
                        )}
                    >
                        <div className="overflow-x-auto bg-slate-100 dark:bg-slate-900">
                            <table
                                className="min-w-full border-separate border-spacing-0"
                                style={tableStyle}
                            >
                                {showTableHeader ? (
                                    <TableHeader
                                        columns={effectiveColumns}
                                        config={config}
                                        totalColWidth={totalColWidth}
                                        stickyHeader={stickyHeader}
                                    />
                                ) : null}
                                <TableBody<T>
                                    paginatedItems={paginatedItems}
                                    displayItems={displayItems}
                                    columns={effectiveColumns}
                                    keyExtractor={keyExtractor}
                                    config={config}
                                    itemIds={itemIds}
                                    currentPage={currentPage}
                                    pageSize={pageSize}
                                    isReorderDisabled={isReorderDisabled}
                                    totalColWidth={totalColWidth}
                                    rowClassName={rowClassName}
                                    formulaValuesMap={formulaValuesMap}
                                    expandedMap={expandedMap}
                                    totalColSpan={totalColSpan}
                                    onToggleExpand={handleToggleExpand}
                                    renderExpandedRow={renderExpandedRow}
                                    moveUp={moveUp}
                                    moveDown={moveDown}
                                    moveToPosition={moveToPosition}
                                    onRowClick={onRowClick}
                                />
                            </table>
                        </div>

                        {/* Pagination bar */}
                        {config.enablePagination
                            ? (() => {
                                  const pType =
                                      paginationProp?.type ?? 'arrowpage'
                                  const defaults =
                                      PAGINATION_TYPE_DEFAULTS[pType]
                                  return (
                                      <TablePagination
                                          type={pType}
                                          currentPage={currentPage}
                                          totalPages={totalPages}
                                          pageSize={pageSize}
                                          totalItems={
                                              paginationProp?.totalItems ??
                                              displayItems.length
                                          }
                                          pageSizeOptions={
                                              paginationProp?.pageSizeOptions ??
                                              defaults.pageSizeOptions
                                          }
                                          showPageSize={
                                              paginationProp?.showPageSize ??
                                              defaults.showPageSize
                                          }
                                          format={
                                              paginationProp?.format ??
                                              defaults.format
                                          }
                                          onPageChange={handlePageChange}
                                          onPageSizeChange={
                                              handlePageSizeChange
                                          }
                                      />
                                  )
                              })()
                            : null}
                    </div>
                </DndContext>
            )}
        </div>
    )
}

export const DraggableTable = memo(
    DraggableTableInner
) as typeof DraggableTableInner
