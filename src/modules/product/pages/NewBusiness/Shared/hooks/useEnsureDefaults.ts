/**
 * useEnsureDefaults Hook
 *
 * Defensive hook to ensure default values are stored in form state.
 * Handles timing issues where getDefaultValues may return empty during initial creation
 * (e.g., when ProductConfig is still loading asynchronously).
 *
 * This hook runs ONCE per entityId when config is loaded, filling in any missing defaults.
 * It's designed as a backup mechanism - primary initialization should happen during
 * entity creation (e.g., buildInitialCoverageData in PolicyInfoStep).
 *
 * Key design decisions:
 * 1. Uses ref to track initialization (prevents infinite loops)
 * 2. Minimal dependency array [entityId, config] - only re-runs when entity changes or config loads
 * 3. Marks as initialized BEFORE computing defaults (race condition prevention)
 * 4. Only fills MISSING values - never overwrites existing user data
 */

import { useRef, useEffect } from 'react'
import { useFormContext } from 'react-hook-form'
import { useProductConfig } from '@/context/ProductConfigContext'

interface UseEnsureDefaultsOptions {
    /**
     * Unique ID of the entity (e.g., location.id, repeater item ID)
     * Hook runs once per unique entityId
     */
    entityId: string

    /**
     * Section names to get defaults for (e.g., ['RISKLOCATIONADDRESS', 'SFSP'])
     * All fields from these sections will be checked for missing defaults
     */
    sectionNames: string[]

    /**
     * Current values object to check for missing defaults.
     * Optional when inside FormProvider — reads from useFormContext.
     * Only fields with undefined or empty string values will get defaults.
     */
    currentValues?: Record<string, unknown>

    /**
     * Callback to apply missing defaults.
     * Optional when inside FormProvider — writes via form.setValue().
     * Receives a Record<string, string> of only the missing defaults to merge.
     */
    onUpdate?: (defaults: Record<string, string>) => void

    /**
     * Optional flag to disable the hook (e.g., for existing quotes)
     * @default true
     */
    enabled?: boolean
}

/**
 * Defensive hook to ensure default values are stored in form state.
 *
 * @example
 * ```tsx
 * // Context mode (inside FormProvider — top-level form fields):
 * useEnsureDefaults({
 *   entityId: 'main',
 *   sectionNames: ['POLICYBASICINFO'],
 * });
 *
 * // Props mode (nested entities like LocationCard):
 * useEnsureDefaults({
 *   entityId: location.id,
 *   sectionNames: ['RISKLOCATIONADDRESS', ...enabledCoverageCodes],
 *   currentValues: location.coverageData || {},
 *   onUpdate: (defaults) => {
 *     updateLocation(location.id, {
 *       coverageData: { ...location.coverageData, ...defaults },
 *     });
 *   },
 * });
 * ```
 */
export function useEnsureDefaults({
    entityId,
    sectionNames,
    currentValues: propsCurrentValues,
    onUpdate: propsOnUpdate,
    enabled = true,
}: UseEnsureDefaultsOptions): void {
    const { config, getSectionFields, getFieldDefaultValue } =
        useProductConfig()
    const initializedRef = useRef<string | null>(null)

    // Resolve from FormProvider context when props not provided
    const formContext = useFormContext()
    const currentValues =
        propsCurrentValues ??
        (formContext?.getValues() as Record<string, unknown>) ??
        {}
    const onUpdate =
        propsOnUpdate ??
        ((defaults: Record<string, string>) => {
            if (formContext) {
                Object.entries(defaults).forEach(([key, value]) => {
                    formContext.setValue(key, value)
                })
            }
        })

    useEffect(() => {
        // Skip if disabled or no config loaded yet
        if (!enabled || !config) {
            return
        }

        // Skip if no sections specified
        if (sectionNames.length === 0) {
            return
        }

        // Skip if already initialized this entity (prevents infinite loops)
        if (initializedRef.current === entityId) {
            return
        }

        // Mark as initialized FIRST to prevent any race conditions
        initializedRef.current = entityId

        // Get all fields for the specified sections
        const allFields = getSectionFields(sectionNames)

        const missingDefaults: Record<string, string> = {}

        allFields.forEach((field) => {
            const currentValue = currentValues[field.keyword]

            // Only fill in missing/empty values (never overwrite existing data)
            if (currentValue === undefined || currentValue === '') {
                // Use centralized default value logic (evaluateDefaultValue via context)
                // Without formData, formula-based defaults (conditional/field-ref) return ''
                // but static defaults, date formulas, defaultselected, and Y/N defaults all work
                const defaultVal = getFieldDefaultValue(field.keyword)
                if (defaultVal) {
                    missingDefaults[field.keyword] = defaultVal
                }
            }
        })

        // Only call onUpdate if there are actually missing defaults to fill
        if (Object.keys(missingDefaults).length > 0) {
            onUpdate(missingDefaults)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [entityId, config]) // Minimal deps: only re-run when entity changes or config loads
}
