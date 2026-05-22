/**
 * TrackedFormSection - FormSection wrapper with auto-registration for progress tracking
 *
 * Automatically registers with FormProgressContext when mounted:
 * - Provides FieldRegistryContext for Input/Select to self-register (works at any depth)
 * - Scans children for data-field-name attributes (for custom elements like button groups)
 * - Registers/unregisters section on mount/unmount
 * - Supports isVisible prop for section-level visibility
 * - Falls back to regular FormSection when no context
 */
import React, { useEffect, useId, useMemo, useState, useCallback } from 'react'
import { FormSection, type FormSectionProps } from './FormSection'
import {
    useFormProgressRegistry,
    FieldRegistryContext,
} from '@/context/FormProgressContext'

// Re-export FormSection props for convenience
export type { FormSectionProps }

interface TrackedFormSectionProps extends Omit<FormSectionProps, 'step'> {
    /**
     * Section visibility - when false, section is not registered for progress tracking
     * The section will still render but won't count toward progress
     */
    isVisible?: boolean
    /**
     * Optional custom section ID - auto-generated if not provided
     */
    sectionId?: string
    /**
     * Optional step number for display (passed to FormSection)
     */
    step?: number
}

/**
 * Extract data-field-name attributes from React children (recursive)
 * Used for custom elements like button groups that can't self-register
 *
 * Example: <div data-field-name="instrument" data-required="true">...</div>
 */
function extractDataFieldNames(children: React.ReactNode): string[] {
    const fields: string[] = []

    React.Children.forEach(children, (child) => {
        if (!React.isValidElement(child)) return

        const props = child.props as Record<string, unknown>

        // Check for data-field-name with data-required
        const dataFieldName = props['data-field-name']
        const dataRequired = props['data-required']
        if (
            dataFieldName &&
            typeof dataFieldName === 'string' &&
            (dataRequired === true || dataRequired === 'true')
        ) {
            fields.push(dataFieldName)
        }

        // Recursively check children
        if (props.children) {
            fields.push(
                ...extractDataFieldNames(props.children as React.ReactNode)
            )
        }
    })

    return fields
}

export const TrackedFormSection: React.FC<TrackedFormSectionProps> = ({
    isVisible = true,
    sectionId: customSectionId,
    title,
    children,
    step,
    ...formSectionProps
}) => {
    // Generate stable section ID
    const generatedId = useId()
    const sectionId = customSectionId || generatedId

    // Get registry context (may be null if outside provider)
    const registry = useFormProgressRegistry()

    // Track self-registered fields from nested components (via FieldRegistryContext)
    const [selfRegisteredFields, setSelfRegisteredFields] = useState<
        Set<string>
    >(new Set())

    // Field registry callbacks for nested Input/Select components
    const registerField = useCallback((fieldName: string) => {
        setSelfRegisteredFields((prev) => {
            if (prev.has(fieldName)) return prev
            const next = new Set(prev)
            next.add(fieldName)
            return next
        })
    }, [])

    const unregisterField = useCallback((fieldName: string) => {
        setSelfRegisteredFields((prev) => {
            if (!prev.has(fieldName)) return prev
            const next = new Set(prev)
            next.delete(fieldName)
            return next
        })
    }, [])

    // Memoize field registry context value
    const fieldRegistryValue = useMemo(
        () => ({
            registerField,
            unregisterField,
        }),
        [registerField, unregisterField]
    )

    // Extract data-field-name attributes for custom elements (button groups, etc.)
    const dataFieldNames = useMemo(() => {
        if (!isVisible) return []
        return extractDataFieldNames(children)
    }, [children, isVisible])

    // Combine data-field-names + self-registered fields (deduplicated)
    const allRequiredFields = useMemo(() => {
        const combined = new Set([...dataFieldNames, ...selfRegisteredFields])
        return Array.from(combined)
    }, [dataFieldNames, selfRegisteredFields])

    // Register/unregister section with context
    useEffect(() => {
        // Skip if no context or not visible
        if (!registry || !isVisible) return

        // Register this section
        registry.registerSection({
            id: sectionId,
            label: title ?? '',
            requiredFields: allRequiredFields,
            order: 0, // Provider will assign actual order
        })

        // Unregister on unmount or when becoming invisible
        return () => {
            registry.unregisterSection(sectionId)
        }
    }, [registry, sectionId, title, isVisible]) // Note: requiredFields handled separately

    // Update fields when they change (without re-registering)
    useEffect(() => {
        if (!registry || !isVisible) return
        registry.updateSection(sectionId, allRequiredFields)
    }, [registry, sectionId, allRequiredFields, isVisible])

    // Render FormSection with FieldRegistryContext provider
    return (
        <FieldRegistryContext.Provider value={fieldRegistryValue}>
            <FormSection title={title} step={step} {...formSectionProps}>
                {children}
            </FormSection>
        </FieldRegistryContext.Provider>
    )
}

export default TrackedFormSection
