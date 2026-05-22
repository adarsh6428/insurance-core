import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core'
import { arrayMove } from '@dnd-kit/sortable'
import { useState, useMemo, useCallback, useEffect, useRef } from 'react'

import type { IDraggableColumn } from './types/column.types'
import type { ISortState } from './types/config.types'
import type { IDraggableTableProps } from './types/index'

// ============================================================================
// useDraggableTable — core state & logic hook
// ============================================================================

/**
 * Encapsulates all state and event handlers for the DraggableTable:
 * - Controlled vs uncontrolled data mode
 * - Search filtering
 * - Pagination
 * - Drag-and-drop handlers
 * - Arrow / sequence-input reordering
 * - Dirty detection and save snapshot
 */
export function useDraggableTable<T>({
    data,
    defaultData,
    keyExtractor,
    onReorder,
    onSave,
    isDirty: isDirtyProp,
    searchTerm: controlledSearchTerm,
    onSearchChange,
    searchKeys,
    enablePagination = false,
    enableSort = false,
    columns,
    pagination,
    getExtraSearchValues,
}: Pick<
    IDraggableTableProps<T>,
    | 'data'
    | 'defaultData'
    | 'keyExtractor'
    | 'onReorder'
    | 'onSave'
    | 'isDirty'
    | 'searchTerm'
    | 'onSearchChange'
    | 'searchKeys'
    | 'pagination'
    | 'columns'
> & {
    enablePagination?: boolean
    enableSort?: boolean
    /** Returns extra searchable strings for an item (from column getSearchValue / formula). */
    getExtraSearchValues?: (item: T, allItems: T[]) => string[]
}) {
    // ── Data Mode ────────────────────────────────────────────────────────────
    // Internal state always holds the current working copy of the list.
    // When `data` is provided (controlled mode), we sync internal state
    // whenever the `data` reference changes. This ensures drag-drop and
    // arrow reordering work even when no `onReorder` callback is supplied.
    const [internalData, setInternalData] = useState<T[]>(
        data ?? defaultData ?? []
    )
    const [internalSearchTerm, setInternalSearchTerm] = useState('')
    const [activeId, setActiveId] = useState<string | null>(null)
    const [savedSnapshot, setSavedSnapshot] = useState<string[]>(() =>
        (data ?? defaultData ?? []).map((item) => {
            const id = keyExtractor(item)
            try {
                return id + ':' + JSON.stringify(item)
            } catch {
                return id
            }
        })
    )

    // Sync external data → internal state via useEffect.
    // Uses key comparison to skip unnecessary updates when data content hasn't changed.
    const prevDataKeysRef = useRef<string>(
        (data ?? defaultData ?? []).map(keyExtractor).join('\n')
    )

    const prevDataRef = useRef(data)
    // Note: we include `keyExtractor` in the dependency array in case it changes between renders,
    useEffect(() => {
        if (data === undefined) return
        const newKeys = data.map(keyExtractor).join('\n')
        if (
            newKeys !== prevDataKeysRef.current ||
            data !== prevDataRef.current
        ) {
            prevDataKeysRef.current = newKeys
            prevDataRef.current = data
            setInternalData(data)
        }
    }, [data, keyExtractor])

    const items = internalData
    const searchValue =
        controlledSearchTerm !== undefined
            ? controlledSearchTerm
            : internalSearchTerm

    // ── Search ───────────────────────────────────────────────────────────────
    const isSearchActive = searchValue.length > 0

    const displayItems = useMemo(() => {
        if (!searchValue) return items
        const term = searchValue.toLowerCase()
        return items.filter((item) => {
            // 1. Check extra searchable values (getSearchValue / formula columns)
            if (getExtraSearchValues) {
                const extras = getExtraSearchValues(item, items)
                if (extras.some((v) => v.toLowerCase().includes(term))) {
                    return true
                }
            }
            // 2. If explicit searchKeys are provided, try them
            if (searchKeys?.length) {
                const found = searchKeys.some((key) => {
                    const val = item[key]
                    return (
                        val != null && String(val).toLowerCase().includes(term)
                    )
                })
                if (found) return true
            }
            // 3. Fallback: search all enumerable string/number values of the item
            return Object.values(item as Record<string, unknown>).some(
                (val) => val != null && String(val).toLowerCase().includes(term)
            )
        })
    }, [items, searchValue, searchKeys, getExtraSearchValues])

    const handleSearchChange = useCallback(
        (term: string) => {
            if (onSearchChange) onSearchChange(term)
            else setInternalSearchTerm(term)
        },
        [onSearchChange]
    )

    // ── Sorting ──────────────────────────────────────────────────────────────
    const [sortState, setSortState] = useState<ISortState | null>(null)

    const handleSort = useCallback(
        (columnKey: string) => {
            if (!enableSort) return
            setSortState((prev) => {
                if (prev?.columnKey !== columnKey) {
                    return { columnKey, direction: 'asc' }
                }
                if (prev.direction === 'asc') {
                    return { columnKey, direction: 'desc' }
                }
                // Third click clears sort
                return null
            })
        },
        [enableSort]
    )

    const sortedItems = useMemo(() => {
        if (!enableSort || !sortState) return displayItems

        const col = columns.find(
            (c: IDraggableColumn<T>) => c.key === sortState.columnKey
        )
        if (!col) return displayItems

        const sorted = [...displayItems]
        const dir = sortState.direction === 'asc' ? 1 : -1

        sorted.sort((a, b) => {
            // Use custom comparator if provided
            if (col.sortComparator) {
                return col.sortComparator(a, b) * dir
            }
            // Default comparison using raw value
            const aVal = (a as Record<string, unknown>)[col.key]
            const bVal = (b as Record<string, unknown>)[col.key]
            if (aVal == null && bVal == null) return 0
            if (aVal == null) return 1
            if (bVal == null) return -1
            if (typeof aVal === 'number' && typeof bVal === 'number') {
                return (aVal - bVal) * dir
            }
            return String(aVal).localeCompare(String(bVal)) * dir
        })
        return sorted
    }, [displayItems, sortState, enableSort, columns])

    // ── Reordering ───────────────────────────────────────────────────────────
    const applyReorder = useCallback(
        (reordered: T[]) => {
            setInternalData(reordered)
            onReorder?.(reordered)
        },
        [onReorder]
    )

    const moveItem = useCallback(
        (fromIndex: number, toIndex: number) => {
            if (
                fromIndex === toIndex ||
                fromIndex < 0 ||
                toIndex < 0 ||
                fromIndex >= items.length ||
                toIndex >= items.length
            )
                return
            applyReorder(arrayMove([...items], fromIndex, toIndex))
        },
        [items, applyReorder]
    )

    const moveUp = useCallback(
        (index: number) => moveItem(index, index - 1),
        [moveItem]
    )

    const moveDown = useCallback(
        (index: number) => moveItem(index, index + 1),
        [moveItem]
    )

    const moveToPosition = useCallback(
        (fromIndex: number, newPosition: number) => {
            const targetIndex = Math.max(
                0,
                Math.min(items.length - 1, newPosition - 1)
            )
            moveItem(fromIndex, targetIndex)
        },
        [moveItem, items.length]
    )

    // ── Pagination ───────────────────────────────────────────────────────────
    const isServerBatched =
        pagination?.totalItems != null && pagination?.batchSize != null
    const [currentPage, setCurrentPage] = useState(1)
    const [pageSize, setPageSize] = useState(pagination?.pageSize ?? 10)
    const batchRef = useRef(1)

    // Reset to page 1 whenever the filtered list changes (client-side only)
    useEffect(() => {
        if (!isServerBatched) {
            setCurrentPage(1)
            pagination?.onPageChange?.(1)
        }
    }, [searchValue, displayItems.length, isServerBatched]) // eslint-disable-line react-hooks/exhaustive-deps

    const totalPages = isServerBatched
        ? Math.max(1, Math.ceil(pagination!.totalItems! / pageSize))
        : Math.max(1, Math.ceil(sortedItems.length / pageSize))

    const paginatedItems = useMemo(() => {
        if (!enablePagination) return sortedItems
        if (isServerBatched) {
            // Server-batched: data array holds one batch (e.g. 500 rows).
            // Offset the slice so UI page 51 maps to index 0 of batch 2.
            const batchSize = pagination!.batchSize!
            const batchStartRow =
                (Math.ceil((currentPage * pageSize) / batchSize) - 1) *
                batchSize
            const globalStart = (currentPage - 1) * pageSize
            const localStart = globalStart - batchStartRow
            return sortedItems.slice(localStart, localStart + pageSize)
        }
        const start = (currentPage - 1) * pageSize
        return sortedItems.slice(start, start + pageSize)
    }, [
        sortedItems,
        currentPage,
        pageSize,
        enablePagination,
        isServerBatched,
        pagination?.batchSize,
    ])

    const handlePageChange = useCallback(
        (page: number) => {
            const clamped = Math.max(1, Math.min(page, totalPages))
            setCurrentPage(clamped)
            pagination?.onPageChange?.(clamped)

            // If server-batched, check whether a new batch is needed
            if (isServerBatched && pagination?.batchSize) {
                const newBatch =
                    Math.ceil((clamped * pageSize) / pagination.batchSize) || 1
                if (newBatch !== batchRef.current) {
                    batchRef.current = newBatch
                    pagination.onBatchChange?.(newBatch)
                }
            }
        },
        [totalPages, pagination, isServerBatched, pageSize]
    )

    const handlePageSizeChange = useCallback(
        (size: number) => {
            setPageSize(size)
            setCurrentPage(1)
            pagination?.onPageSizeChange?.(size)
            pagination?.onPageChange?.(1)

            // Reset to batch 1 on page size change
            if (isServerBatched && batchRef.current !== 1) {
                batchRef.current = 1
                pagination?.onBatchChange?.(1)
            }
        },
        [pagination, isServerBatched]
    )

    // ── Drag Handlers ────────────────────────────────────────────────────────
    const itemIds = useMemo(
        () => paginatedItems.map(keyExtractor),
        [paginatedItems, keyExtractor]
    )

    const activeItem = useMemo(() => {
        if (!activeId) return null
        return (
            sortedItems.find((item) => keyExtractor(item) === activeId) ?? null
        )
    }, [activeId, sortedItems, keyExtractor])

    const activeIndex = useMemo(() => {
        if (!activeId) return -1
        return sortedItems.findIndex((item) => keyExtractor(item) === activeId)
    }, [activeId, sortedItems, keyExtractor])

    const handleDragStart = useCallback((event: DragStartEvent) => {
        setActiveId(String(event.active.id))
    }, [])

    const handleDragEnd = useCallback(
        (event: DragEndEvent) => {
            setActiveId(null)
            const { active, over } = event
            if (!over || active.id === over.id) return
            const oldIndex = items.findIndex(
                (item) => keyExtractor(item) === String(active.id)
            )
            const newIndex = items.findIndex(
                (item) => keyExtractor(item) === String(over.id)
            )
            if (oldIndex !== -1 && newIndex !== -1) {
                applyReorder(arrayMove([...items], oldIndex, newIndex))
            }
        },
        [items, keyExtractor, applyReorder]
    )

    const handleDragCancel = useCallback(() => setActiveId(null), [])

    // ── Dirty Detection ──────────────────────────────────────────────────────
    // Serialise each row so that cell-value edits (not just row
    // add/delete/reorder) are detected as dirty.
    const serialiseRow = useCallback(
        (item: T) => {
            const id = keyExtractor(item)
            try {
                return id + ':' + JSON.stringify(item)
            } catch {
                return id
            }
        },
        [keyExtractor]
    )

    const isDirtyInternal = useMemo(() => {
        const currentKeys = items.map(serialiseRow)
        if (currentKeys.length !== savedSnapshot.length) return true
        return currentKeys.some((key, i) => key !== savedSnapshot[i])
    }, [items, savedSnapshot, serialiseRow])

    const isDirtyValue =
        isDirtyProp !== undefined ? isDirtyProp : isDirtyInternal

    const handleSave = useCallback(() => {
        setSavedSnapshot(items.map(serialiseRow))
        onSave?.(items)
    }, [items, serialiseRow, onSave])

    return {
        items,
        internalData,
        setInternalData,
        displayItems: sortedItems,
        paginatedItems,
        isSearchActive,
        isDirty: isDirtyValue,
        handleSave,
        moveUp,
        moveDown,
        moveToPosition,
        searchValue,
        handleSearchChange,
        sortState,
        handleSort,
        currentPage,
        totalPages,
        pageSize,
        handlePageChange,
        handlePageSizeChange,
        itemIds,
        activeId,
        activeItem,
        activeIndex,
        handleDragStart,
        handleDragEnd,
        handleDragCancel,
    }
}
