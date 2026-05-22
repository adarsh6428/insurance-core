import { useCallback } from 'react'
import type { FireLocation } from '@/pages/NewBusiness/Shared/types'
import type { RepeaterItem } from './types'

interface UseLocationHelpersProps {
    locations: FireLocation[]
    updateLocation: (id: string, updates: Partial<FireLocation>) => void
    getRepeaterChildFields: (
        repeaterKeyword: string
    ) => Array<{ keyword: string }>
    getAddonRelatedFields: (addonKeyword: string) => Array<{ keyword: string }>
    getFieldDefaultValue: (
        keyword: string,
        formData?: Record<string, string>
    ) => string
}

export function useLocationHelpers({
    locations,
    updateLocation,
    getRepeaterChildFields,
    getAddonRelatedFields,
    getFieldDefaultValue,
}: UseLocationHelpersProps) {
    /** Get repeater items from location.coverageData */
    const getRepeaterItems = useCallback(
        (locationId: string, repeaterKeyword: string): RepeaterItem[] => {
            const location = locations.find((l) => l.id === locationId)
            if (!location) return []
            const items = location.coverageData[repeaterKeyword]
            if (!Array.isArray(items)) return []
            return items.map((item: Record<string, unknown>) => ({
                id: String(item.id || ''),
                values: Object.fromEntries(
                    Object.entries(item)
                        .filter(([k]) => k !== 'id')
                        .map(([k, v]) => [k, String(v || '')])
                ),
            }))
        },
        [locations]
    )

    /** Add repeater item */
    const addRepeaterItem = useCallback(
        (locationId: string, repeaterKeyword: string) => {
            const location = locations.find((l) => l.id === locationId)
            if (!location) return

            const childFields = getRepeaterChildFields(repeaterKeyword)
            const initialValues: Record<string, string> = {}
            childFields.forEach((f) => {
                initialValues[f.keyword] = getFieldDefaultValue(f.keyword)
            })

            const existingItems =
                (location.coverageData[repeaterKeyword] as Array<
                    Record<string, string>
                >) || []
            const newItem = {
                id: `${repeaterKeyword}_${Date.now()}`,
                ...initialValues,
            }

            updateLocation(locationId, {
                coverageData: {
                    ...location.coverageData,
                    [repeaterKeyword]: [...existingItems, newItem],
                },
            })
        },
        [
            locations,
            updateLocation,
            getRepeaterChildFields,
            getFieldDefaultValue,
        ]
    )

    /** Remove repeater item */
    const removeRepeaterItem = useCallback(
        (locationId: string, repeaterKeyword: string, itemId: string) => {
            const location = locations.find((l) => l.id === locationId)
            if (!location) return

            const existingItems =
                (location.coverageData[repeaterKeyword] as Array<
                    Record<string, string>
                >) || []
            const filteredItems = existingItems.filter(
                (item) => item.id !== itemId
            )

            updateLocation(locationId, {
                coverageData: {
                    ...location.coverageData,
                    [repeaterKeyword]: filteredItems,
                },
            })
        },
        [locations, updateLocation]
    )

    /** Update repeater item field */
    const updateRepeaterItemField = useCallback(
        (
            locationId: string,
            repeaterKeyword: string,
            itemId: string,
            fieldKeyword: string,
            value: string
        ) => {
            const location = locations.find((l) => l.id === locationId)
            if (!location) return

            const existingItems =
                (location.coverageData[repeaterKeyword] as Array<
                    Record<string, string>
                >) || []
            const updatedItems = existingItems.map((item) =>
                item.id === itemId ? { ...item, [fieldKeyword]: value } : item
            )

            updateLocation(locationId, {
                coverageData: {
                    ...location.coverageData,
                    [repeaterKeyword]: updatedItems,
                },
            })
        },
        [locations, updateLocation]
    )

    /** Check if addon is selected */
    const isAddonSelected = useCallback(
        (locationId: string, addonKeyword: string): boolean => {
            const location = locations.find((l) => l.id === locationId)
            return location?.coverageData[addonKeyword] === 'Y'
        },
        [locations]
    )

    /** Toggle addon selection */
    const toggleAddon = useCallback(
        (locationId: string, addonKeyword: string) => {
            const location = locations.find((l) => l.id === locationId)
            if (!location) return

            const currentValue = location.coverageData[addonKeyword]
            const isTogglingOn = currentValue !== 'Y'
            const newValue = isTogglingOn ? 'Y' : 'N'

            // Build updates object starting with the addon flag
            const updates: Record<
                string,
                string | Record<string, unknown> | Array<Record<string, string>>
            > = {
                ...location.coverageData,
                [addonKeyword]: newValue,
            }

            // When toggling ON, initialize addon-related fields with their default values
            if (isTogglingOn) {
                const relatedFields = getAddonRelatedFields(addonKeyword)
                // Build working values for formula evaluation (e.g., field references)
                const workingValues: Record<string, string> = {}
                Object.entries(updates).forEach(([k, v]) => {
                    if (typeof v === 'string') workingValues[k] = v
                })

                relatedFields.forEach((field) => {
                    // Only set default if field doesn't already have a value
                    if (
                        !updates[field.keyword] ||
                        updates[field.keyword] === ''
                    ) {
                        const defaultValue = getFieldDefaultValue(
                            field.keyword,
                            workingValues
                        )
                        if (defaultValue) {
                            updates[field.keyword] = defaultValue
                            // Add to workingValues for subsequent field dependencies
                            workingValues[field.keyword] = defaultValue
                        }
                    }
                })
            }

            updateLocation(locationId, {
                coverageData: updates,
            })
        },
        [locations, updateLocation, getAddonRelatedFields, getFieldDefaultValue]
    )

    /** Get addon field value */
    const getAddonFieldValue = useCallback(
        (locationId: string, fieldKeyword: string): string => {
            const location = locations.find((l) => l.id === locationId)
            return (location?.coverageData[fieldKeyword] as string) || ''
        },
        [locations]
    )

    /** Update addon field value */
    const updateAddonValue = useCallback(
        (locationId: string, fieldKeyword: string, value: string) => {
            const location = locations.find((l) => l.id === locationId)
            if (!location) return

            updateLocation(locationId, {
                coverageData: {
                    ...location.coverageData,
                    [fieldKeyword]: value,
                },
            })
        },
        [locations, updateLocation]
    )

    return {
        getRepeaterItems,
        addRepeaterItem,
        removeRepeaterItem,
        updateRepeaterItemField,
        isAddonSelected,
        toggleAddon,
        getAddonFieldValue,
        updateAddonValue,
    }
}

/** Block non-numeric input for number fields */
export function handleNumericKeyDown(
    e: React.KeyboardEvent<HTMLInputElement>,
    isInteger: boolean
): void {
    const blockedKeys = isInteger ? ['e', 'E', '+', '-', '.'] : ['e', 'E', '+']
    if (blockedKeys.includes(e.key)) {
        e.preventDefault()
    }
}
