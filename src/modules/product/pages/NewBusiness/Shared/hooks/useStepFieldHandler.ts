/**
 * useStepFieldHandler - Standardized field change handler for wizard steps
 *
 * Extracts common field handling patterns to reduce boilerplate across step components.
 *
 * Supports two modes:
 * 1. Props mode (compat): Pass formData + updateFormData explicitly
 * 2. Context mode (RHF): Omit formData/updateFormData — reads from FormProvider via useFormContext
 */
import { useCallback } from 'react'
import { useFormContext } from 'react-hook-form'

/**
 * Generic form data type constraint
 */
type FormData = Record<string, unknown>

/**
 * Props interface for step components
 * formData and updateFormData are optional — when omitted, uses useFormContext (RHF)
 */
export interface StepFieldHandlerConfig<T extends FormData> {
    formData?: T
    updateFormData?: (updates: Partial<T>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

/**
 * Return type for the hook
 */
export interface StepFieldHandlerResult {
    /** Handler for field value changes */
    handleFieldChange: (keyword: string, value: string) => void
    /** Form values as Record<string, string> for DynamicSectionRenderer */
    values: Record<string, string>
    /** Check if a field has an error */
    hasError: (keyword: string) => boolean
    /** Whether the form is in read-only mode */
    isReadOnly: boolean
    /** Error fields set */
    errorFields: Set<string>
}

/**
 * Hook for standardized field handling in wizard steps
 *
 * @example
 * ```tsx
 * // Context mode (preferred — inside FormProvider):
 * const { handleFieldChange, values, hasError, isReadOnly } = useStepFieldHandler({
 *   errorFields,
 *   readOnly,
 * });
 *
 * // Props mode (compat — still works):
 * const { handleFieldChange, values, hasError, isReadOnly } = useStepFieldHandler({
 *   formData,
 *   updateFormData,
 *   errorFields,
 *   readOnly,
 * });
 * ```
 */
export function useStepFieldHandler<T extends FormData>({
    formData: propsFormData,
    updateFormData: propsUpdateFormData,
    errorFields = new Set(),
    readOnly = false,
}: StepFieldHandlerConfig<T>): StepFieldHandlerResult {
    // Try to get form context (available when inside FormProvider)
    const formContext = useFormContext()

    // Resolve data source: props take precedence, fallback to FormProvider context, then empty object
    const resolvedFormData =
        propsFormData ?? (formContext?.getValues() as T) ?? ({} as T)
    const resolvedUpdateFormData =
        propsUpdateFormData ??
        ((updates: Partial<T>) => {
            if (formContext) {
                Object.entries(updates).forEach(([key, value]) => {
                    formContext.setValue(key, value)
                })
            }
        })

    // Memoized field change handler
    const handleFieldChange = useCallback(
        (keyword: string, value: string) => {
            resolvedUpdateFormData({ [keyword]: value } as Partial<T>)
        },
        [resolvedUpdateFormData]
    )

    // Type cast form data for DynamicSectionRenderer (no useMemo - type cast has zero cost)
    const values = resolvedFormData as unknown as Record<string, string>

    // Check if a field has an error
    const hasError = useCallback(
        (keyword: string) => errorFields.has(keyword),
        [errorFields]
    )

    return {
        handleFieldChange,
        values,
        hasError,
        isReadOnly: readOnly,
        errorFields,
    }
}

export default useStepFieldHandler
