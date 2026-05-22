/**
 * useCollectionHandlers - Generic hook for managing collections in wizards
 *
 * Provides factory functions for add/remove/update operations on arrays
 * Used by Fire (locations), Life (beneficiaries), and other LOBs with collections
 */
import { useCallback } from 'react'
import { useUIStore } from '@/store'
import { useTranslation } from '@/context/LanguageContext'

/**
 * Base interface for collection items
 * Only requires an id property - other properties are type-specific
 */
export interface CollectionItem {
    id: string
}

/**
 * Configuration for collection handlers
 * @template T - The collection item type
 * @template Args - The arguments type for createItem (defaults to empty array)
 */
export interface CollectionConfig<
    T extends CollectionItem,
    Args extends unknown[] = [],
> {
    /** Key in form data where collection is stored (e.g., 'locations', 'beneficiaries') */
    collectionKey: string
    /** Factory function to create a new item */
    createItem: (...args: Args) => T
    /** Minimum number of items required (optional) */
    minItems?: number
    /** Message to show when trying to remove below minimum */
    minItemsMessage?: string
    /** Validation function before adding (optional) */
    validateAdd?: (
        items: T[],
        ...args: Args
    ) => { valid: boolean; message?: string }
    /** Validation function before removing (optional) */
    validateRemove?: (
        items: T[],
        id: string
    ) => { valid: boolean; message?: string }
}

/**
 * Result from useCollectionHandlers hook
 * @template T - The collection item type
 * @template Args - The arguments type for createItem
 */
export interface CollectionHandlersResult<
    T extends CollectionItem,
    Args extends unknown[] = [],
> {
    /** Factory to create bound add handler */
    createAddHandler: <F extends Record<string, unknown>>(
        formData: F,
        updateFormData: (updates: Partial<F>) => void
    ) => (...args: Args) => void
    /** Factory to create bound remove handler */
    createRemoveHandler: <F extends Record<string, unknown>>(
        formData: F,
        updateFormData: (updates: Partial<F>) => void
    ) => (id: string) => void
    /** Factory to create bound update handler */
    createUpdateHandler: <F extends Record<string, unknown>>(
        formData: F,
        updateFormData: (updates: Partial<F>) => void
    ) => (id: string, updates: Partial<T>) => void
}

/**
 * Hook for managing collections in quote wizards
 *
 * @example
 * ```tsx
 * const { createAddHandler, createRemoveHandler, createUpdateHandler } = useCollectionHandlers<FireLocation>({
 *   collectionKey: 'locations',
 *   createItem: (type: 'mandatory' | 'floater') => ({
 *     id: `${type}_${Date.now()}`,
 *     type,
 *     address: '',
 *     city: '',
 *     state: '',
 *     pincode: '',
 *   }),
 *   minItems: 1,
 *   minItemsMessage: 'At least one location is required',
 *   validateRemove: (items, id) => {
 *     const item = items.find(i => i.id === id);
 *     if (item?.type === 'mandatory' && items.filter(i => i.type === 'mandatory').length <= 1) {
 *       return { valid: false, message: 'At least one mandatory location is required' };
 *     }
 *     return { valid: true };
 *   },
 * });
 *
 * // In renderStep:
 * const addLocation = createAddHandler(formData, updateFormData);
 * const removeLocation = createRemoveHandler(formData, updateFormData);
 * const updateLocation = createUpdateHandler(formData, updateFormData);
 * ```
 */
export function useCollectionHandlers<
    T extends CollectionItem,
    Args extends unknown[] = [],
>(config: CollectionConfig<T, Args>): CollectionHandlersResult<T, Args> {
    const { showToast } = useUIStore()
    const { t } = useTranslation()

    const {
        collectionKey,
        createItem,
        minItems = 0,
        minItemsMessage,
        validateAdd,
        validateRemove,
    } = config

    // Create add handler factory
    const createAddHandler = useCallback(
        <F extends Record<string, unknown>>(
            formData: F,
            updateFormData: (updates: Partial<F>) => void
        ) =>
            (...args: Args) => {
                const items = (formData[collectionKey] as T[]) || []

                // Run validation if provided
                if (validateAdd) {
                    const validation = validateAdd(items, ...args)
                    if (!validation.valid) {
                        showToast(
                            validation.message ||
                                t('common.validationError', 'Validation error'),
                            'warning'
                        )
                        return
                    }
                }

                const newItem = createItem(...args)
                updateFormData({
                    [collectionKey]: [...items, newItem],
                } as Partial<F>)
            },
        [collectionKey, createItem, validateAdd, showToast, t]
    )

    // Create remove handler factory
    const createRemoveHandler = useCallback(
        <F extends Record<string, unknown>>(
            formData: F,
            updateFormData: (updates: Partial<F>) => void
        ) =>
            (id: string) => {
                const items = (formData[collectionKey] as T[]) || []

                // Check minimum items
                if (minItems > 0 && items.length <= minItems) {
                    showToast(
                        minItemsMessage ||
                            t(
                                'common.minItemsRequired',
                                'Minimum {{count}} item(s) required',
                                { count: minItems }
                            ),
                        'warning'
                    )
                    return
                }

                // Run custom validation if provided
                if (validateRemove) {
                    const validation = validateRemove(items, id)
                    if (!validation.valid) {
                        showToast(
                            validation.message ||
                                t(
                                    'common.cannotRemove',
                                    'Cannot remove this item'
                                ),
                            'warning'
                        )
                        return
                    }
                }

                updateFormData({
                    [collectionKey]: items.filter((item) => item.id !== id),
                } as Partial<F>)
            },
        [collectionKey, minItems, minItemsMessage, validateRemove, showToast, t]
    )

    // Create update handler factory
    const createUpdateHandler = useCallback(
        <F extends Record<string, unknown>>(
            formData: F,
            updateFormData: (updates: Partial<F>) => void
        ) =>
            (id: string, updates: Partial<T>) => {
                const items = (formData[collectionKey] as T[]) || []
                updateFormData({
                    [collectionKey]: items.map((item) =>
                        item.id === id ? { ...item, ...updates } : item
                    ),
                } as Partial<F>)
            },
        [collectionKey]
    )

    return {
        createAddHandler,
        createRemoveHandler,
        createUpdateHandler,
    }
}

export default useCollectionHandlers
