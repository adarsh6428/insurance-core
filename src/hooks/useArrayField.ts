/**
 * @deprecated Use React Hook Form's `useFieldArray` or manual `form.setValue` for array management.
 * See SavePayout bank details management for migration example.
 *
 * useArrayField - Companion hook for useFormHandler
 * Manages array fields with add/remove/update/setPrimary operations
 */
import { useState, useCallback } from 'react'

export interface UseArrayFieldOptions<T> {
    /** Initial array items */
    initialItems?: T[]
    /** Factory function to create empty item */
    createEmpty: () => T
    /** Field name for the unique identifier (default: 'id') */
    idField?: keyof T
    /** Field name for primary flag (e.g., 'isprimary') */
    primaryField?: keyof T
    /** Callback when items change - use to sync with parent form state */
    onItemsChange?: (items: T[]) => void
}

export interface UseArrayFieldReturn<T> {
    /** Current array items */
    items: T[]
    /** Add a new empty item */
    add: () => void
    /** Remove item by ID */
    remove: (id: string) => void
    /** Update a field on a specific item */
    update: (id: string, field: keyof T, value: T[keyof T]) => void
    /** Set an item as primary (only one can be primary) */
    setPrimary: (id: string) => void
    /** Reset items to initial or provided state */
    reset: (items?: T[]) => void
    /** Set items directly (for external sync) */
    setItems: (items: T[]) => void
    /** Whether array is empty */
    isEmpty: boolean
    /** Number of items */
    count: number
}

export function useArrayField<T extends Record<string, unknown>>(
    options: UseArrayFieldOptions<T>
): UseArrayFieldReturn<T> {
    const {
        initialItems = [],
        createEmpty,
        idField = 'id' as keyof T,
        primaryField,
        onItemsChange,
    } = options

    const [items, setItemsInternal] = useState<T[]>(initialItems)

    // Wrapper to notify parent of changes - accepts value or updater function
    const setItems = useCallback(
        (newItemsOrUpdater: T[] | ((prev: T[]) => T[])) => {
            if (typeof newItemsOrUpdater === 'function') {
                setItemsInternal((prev) => {
                    const updated = newItemsOrUpdater(prev)
                    onItemsChange?.(updated)
                    return updated
                })
            } else {
                setItemsInternal(newItemsOrUpdater)
                onItemsChange?.(newItemsOrUpdater)
            }
        },
        [onItemsChange]
    )

    // Add new empty item
    const add = useCallback(() => {
        const newItem = createEmpty()
        // If this is the first item and primaryField exists, make it primary
        setItemsInternal((prev: T[]) => {
            const updated = [...prev, newItem]
            if (primaryField && prev.length === 0) {
                ;(updated[0] as Record<string, unknown>)[
                    primaryField as string
                ] = true
            }
            onItemsChange?.(updated)
            return updated
        })
    }, [createEmpty, primaryField, onItemsChange])

    // Remove item by ID
    const remove = useCallback(
        (id: string) => {
            setItemsInternal((prev: T[]) => {
                const filtered = prev.filter((item: T) => item[idField] !== id)
                // If we removed the primary item, make the first remaining one primary
                if (primaryField && filtered.length > 0) {
                    const hasPrimary = filtered.some(
                        (item: T) => item[primaryField]
                    )
                    if (!hasPrimary) {
                        ;(filtered[0] as Record<string, unknown>)[
                            primaryField as string
                        ] = true
                    }
                }
                onItemsChange?.(filtered)
                return filtered
            })
        },
        [idField, primaryField, onItemsChange]
    )

    // Update a field on a specific item
    const update = useCallback(
        (id: string, field: keyof T, value: T[keyof T]) => {
            setItemsInternal((prev: T[]) => {
                const updated = prev.map((item: T) =>
                    item[idField] === id ? { ...item, [field]: value } : item
                )
                onItemsChange?.(updated)
                return updated
            })
        },
        [idField, onItemsChange]
    )

    // Set an item as primary (clears primary from others)
    const setPrimary = useCallback(
        (id: string) => {
            if (!primaryField) return
            setItemsInternal((prev: T[]) => {
                const updated = prev.map((item: T) => ({
                    ...item,
                    [primaryField]: item[idField] === id,
                }))
                onItemsChange?.(updated)
                return updated
            })
        },
        [idField, primaryField, onItemsChange]
    )

    // Reset to initial or provided state
    const reset = useCallback(
        (newItems?: T[]) => {
            setItems(newItems ?? initialItems)
        },
        [initialItems, setItems]
    )

    // Computed values
    const isEmpty = items.length === 0
    const count = items.length

    return {
        items,
        add,
        remove,
        update,
        setPrimary,
        reset,
        setItems,
        isEmpty,
        count,
    }
}

export default useArrayField
